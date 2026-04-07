/**
 * API client — apunta al backend FastAPI.
 * En desarrollo: http://localhost:8000
 * En producción: misma URL base (backend sirve el frontend)
 */
const BASE = window.location.hostname === 'localhost'
  ? 'http://localhost:8000'
  : '';                         // misma origen en prod

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...opts.headers },
    ...opts,
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error(detail.detail || res.statusText);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const API = {
  categorias: ()             => req('/api/categorias'),

  listar: (mes, anio, tipo) => {
    const p = new URLSearchParams();
    if (mes)  p.set('mes',  mes);
    if (anio) p.set('anio', anio);
    if (tipo) p.set('tipo', tipo);
    return req(`/api/transacciones?${p}`);
  },

  crear: (data)  => req('/api/transacciones', { method: 'POST', body: JSON.stringify(data) }),
  eliminar: (id) => req(`/api/transacciones/${id}`, { method: 'DELETE' }),
  resumen: (mes, anio) => {
    const p = new URLSearchParams();
    if (mes)  p.set('mes',  mes);
    if (anio) p.set('anio', anio);
    return req(`/api/resumen?${p}`);
  },

  exportUrl: (mes, anio) => {
    const p = new URLSearchParams();
    if (mes)  p.set('mes',  mes);
    if (anio) p.set('anio', anio);
    return `${BASE}/api/exportar/csv?${p}`;
  },
};
