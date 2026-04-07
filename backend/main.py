"""
Dashboard de Finanzas Personales — Backend
FastAPI + SQLite (via aiosqlite)
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime
import aiosqlite
import csv
import io
import json
import os

app = FastAPI(title="Finanzas API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = "finanzas.db"

# ── Categorías disponibles ──────────────────────────────────────────────────
CATEGORIAS = {
    "ingreso": ["Salario", "Freelance", "Inversión", "Regalo", "Otro ingreso"],
    "gasto": ["Alimentación", "Transporte", "Renta", "Salud", "Entretenimiento",
              "Educación", "Ropa", "Servicios", "Tecnología", "Otro gasto"],
}

# ── Modelos Pydantic ────────────────────────────────────────────────────────
class TransaccionIn(BaseModel):
    tipo: str           # "ingreso" | "gasto"
    categoria: str
    descripcion: str
    monto: float
    fecha: date

class TransaccionOut(TransaccionIn):
    id: int
    created_at: str

# ── Base de datos ───────────────────────────────────────────────────────────
async def get_db():
    return await aiosqlite.connect(DB_PATH)

async def init_db():
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS transacciones (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                tipo        TEXT NOT NULL CHECK(tipo IN ('ingreso','gasto')),
                categoria   TEXT NOT NULL,
                descripcion TEXT NOT NULL,
                monto       REAL NOT NULL CHECK(monto > 0),
                fecha       TEXT NOT NULL,
                created_at  TEXT NOT NULL DEFAULT (datetime('now'))
            )
        """)
        await db.commit()

@app.on_event("startup")
async def startup():
    await init_db()

# ── Endpoints ───────────────────────────────────────────────────────────────
@app.get("/api/categorias")
async def get_categorias():
    return CATEGORIAS

@app.get("/api/transacciones")
async def listar(
    mes: Optional[int] = None,
    anio: Optional[int] = None,
    tipo: Optional[str] = None,
    categoria: Optional[str] = None,
):
    filters, params = [], []
    if mes:
        filters.append("strftime('%m', fecha) = ?")
        params.append(f"{mes:02d}")
    if anio:
        filters.append("strftime('%Y', fecha) = ?")
        params.append(str(anio))
    if tipo:
        filters.append("tipo = ?")
        params.append(tipo)
    if categoria:
        filters.append("categoria = ?")
        params.append(categoria)

    where = ("WHERE " + " AND ".join(filters)) if filters else ""
    query = f"SELECT * FROM transacciones {where} ORDER BY fecha DESC, id DESC"

    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(query, params) as cur:
            rows = await cur.fetchall()
    return [dict(r) for r in rows]

@app.post("/api/transacciones", status_code=201)
async def crear(t: TransaccionIn):
    if t.tipo not in ("ingreso", "gasto"):
        raise HTTPException(400, "tipo debe ser 'ingreso' o 'gasto'")
    if t.monto <= 0:
        raise HTTPException(400, "monto debe ser positivo")

    async with aiosqlite.connect(DB_PATH) as db:
        cur = await db.execute(
            "INSERT INTO transacciones (tipo,categoria,descripcion,monto,fecha) VALUES (?,?,?,?,?)",
            (t.tipo, t.categoria, t.descripcion, t.monto, t.fecha.isoformat()),
        )
        await db.commit()
        new_id = cur.lastrowid
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT * FROM transacciones WHERE id=?", (new_id,)) as c:
            row = await c.fetchone()
    return dict(row)

@app.delete("/api/transacciones/{tid}", status_code=204)
async def eliminar(tid: int):
    async with aiosqlite.connect(DB_PATH) as db:
        cur = await db.execute("DELETE FROM transacciones WHERE id=?", (tid,))
        await db.commit()
    if cur.rowcount == 0:
        raise HTTPException(404, "Transacción no encontrada")

@app.get("/api/resumen")
async def resumen(mes: Optional[int] = None, anio: Optional[int] = None):
    filters, params = [], []
    if mes:
        filters.append("strftime('%m', fecha) = ?")
        params.append(f"{mes:02d}")
    if anio:
        filters.append("strftime('%Y', fecha) = ?")
        params.append(str(anio))
    where = ("WHERE " + " AND ".join(filters)) if filters else ""

    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute(
            f"SELECT tipo, SUM(monto) as total FROM transacciones {where} GROUP BY tipo",
            params,
        ) as cur:
            totales = {r[0]: r[1] for r in await cur.fetchall()}

        async with db.execute(
            f"SELECT categoria, tipo, SUM(monto) as total FROM transacciones {where} GROUP BY categoria, tipo",
            params,
        ) as cur:
            por_cat = [{"categoria": r[0], "tipo": r[1], "total": r[2]} for r in await cur.fetchall()]

        async with db.execute(
            f"""SELECT strftime('%Y-%m', fecha) as mes, tipo, SUM(monto) as total
                FROM transacciones {where} GROUP BY mes, tipo ORDER BY mes""",
            params,
        ) as cur:
            por_mes = [{"mes": r[0], "tipo": r[1], "total": r[2]} for r in await cur.fetchall()]

    ingresos = totales.get("ingreso", 0)
    gastos   = totales.get("gasto",   0)
    return {
        "ingresos": ingresos,
        "gastos":   gastos,
        "balance":  ingresos - gastos,
        "por_categoria": por_cat,
        "por_mes":       por_mes,
    }

@app.get("/api/exportar/csv")
async def exportar_csv(mes: Optional[int] = None, anio: Optional[int] = None):
    transacciones = await listar(mes=mes, anio=anio)
    output = io.StringIO()
    campos = ["id", "fecha", "tipo", "categoria", "descripcion", "monto"]
    writer = csv.DictWriter(output, fieldnames=campos, extrasaction="ignore")
    writer.writeheader()
    writer.writerows(transacciones)
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=finanzas.csv"},
    )

# ── Servir frontend ─────────────────────────────────────────────────────────
FRONTEND = os.path.join(os.path.dirname(__file__), "..", "frontend")
if os.path.exists(FRONTEND):
    app.mount("/app", StaticFiles(directory=FRONTEND, html=True), name="frontend")

    @app.get("/")
    async def root():
        return FileResponse(os.path.join(FRONTEND, "index.html"))
