# 💰 Dashboard de Finanzas Personales

Aplicación web para registrar ingresos y gastos con gráficas interactivas.

## Stack

| Capa       | Tecnología                              |
|------------|-----------------------------------------|
| Backend    | Python · FastAPI · aiosqlite (SQLite)   |
| Frontend   | LitElement (Web Components) · CSS vars  |
| Gráficas   | SVG puro (sin librerías extra)          |
| Exportación| CSV via streaming FastAPI               |

## Estructura

```
finanzas/
├── backend/
│   ├── main.py            ← API REST completa (FastAPI)
│   └── requirements.txt
└── frontend/
    ├── index.html         ← Entry point
    └── src/
        ├── api.js                     ← Cliente HTTP centralizado
        └── components/
            ├── fin-app.js             ← Shell + navegación + sidebar
            ├── fin-dashboard.js       ← KPIs + gráfica barras + donut
            ├── fin-transactions.js    ← Tabla con filtros + eliminar
            └── fin-form.js            ← Formulario nueva transacción
```

## Correr en local

### 1 · Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

La API queda en `http://localhost:8000`
Swagger UI en `http://localhost:8000/docs`

### 2 · Frontend (desarrollo)

Abre `frontend/index.html` con cualquier servidor estático:

```bash
# opción A — Python
cd frontend
python -m http.server 5500

# opción B — VS Code Live Server
# Clic derecho en index.html → "Open with Live Server"
```

Visita `http://localhost:5500`

### 3 · Producción (todo junto)

El backend ya sirve el frontend si `frontend/` está al lado de `backend/`:

```bash
cd backend
uvicorn main:app --host 0.0.0.0 --port 8000
```

Visita `http://localhost:8000` → frontend completo.

## API Endpoints

| Método | Ruta                         | Descripción                          |
|--------|------------------------------|--------------------------------------|
| GET    | `/api/transacciones`         | Listar (filtros: mes, anio, tipo)    |
| POST   | `/api/transacciones`         | Crear transacción                    |
| DELETE | `/api/transacciones/{id}`    | Eliminar por ID                      |
| GET    | `/api/resumen`               | KPIs + datos para gráficas           |
| GET    | `/api/categorias`            | Categorías disponibles               |
| GET    | `/api/exportar/csv`          | Exportar CSV (filtros: mes, anio)    |

## Deploy sugerido (gratuito)

1. **Railway** — sube el repo, apunta a `backend/`, agrega variable `PORT`
2. El frontend se sirve estático desde el mismo proceso FastAPI

## Personalizar

- Categorías: edita `CATEGORIAS` en `backend/main.py`
- Colores: CSS variables en `frontend/index.html` `:root {}`
- Moneda: cambia `'MXN'` en los componentes LitElement
