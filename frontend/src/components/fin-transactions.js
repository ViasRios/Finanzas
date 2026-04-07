import { LitElement, html, css } from 'https://cdn.jsdelivr.net/gh/lit/dist@3/core/lit-core.min.js';
import { API } from '../api.js';

export class FinTransactions extends LitElement {
  static properties = {
    mes:       { type: Number },
    anio:      { type: Number },
    _items:    { state: true },
    _loading:  { state: true },
    _filter:   { state: true },
  };

  static styles = css`
    :host { display: block; }
    .toolbar {
      display: flex; gap: 10px; flex-wrap: wrap; align-items: center;
      margin-bottom: 1.5rem;
    }
    .filter-btn {
      padding: 6px 16px; border-radius: 20px; border: 1px solid var(--border);
      background: transparent; color: var(--text-muted);
      font-family: 'Syne', sans-serif; font-size: 12px; font-weight: 600;
      cursor: pointer; transition: all 0.15s;
    }
    .filter-btn:hover { border-color: var(--accent); color: var(--accent); }
    .filter-btn.active { background: var(--accent); border-color: var(--accent); color: #111; }

    .count { margin-left: auto; font-size: 12px; color: var(--text-muted); }

    /* table */
    .table-wrap { overflow-x: auto; border-radius: 12px; border: 1px solid var(--border); }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    thead { background: var(--surface); }
    th {
      text-align: left; padding: 12px 16px;
      font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase;
      color: var(--text-muted); font-weight: 700; border-bottom: 1px solid var(--border);
    }
    td { padding: 13px 16px; border-bottom: 1px solid var(--border); color: var(--text); vertical-align: middle; }
    tr:last-child td { border-bottom: none; }
    tbody tr { background: var(--bg); transition: background 0.12s; }
    tbody tr:hover { background: var(--surface); }

    .tipo-badge {
      display: inline-block; padding: 3px 10px; border-radius: 20px;
      font-size: 10px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;
    }
    .tipo-badge.ingreso { background: rgba(34,197,94,0.15); color: var(--green); }
    .tipo-badge.gasto   { background: rgba(239,68,68,0.15);  color: var(--red);   }

    .monto.pos { color: var(--green); font-weight: 700; font-family: 'Playfair Display', serif; }
    .monto.neg { color: var(--red);   font-weight: 700; font-family: 'Playfair Display', serif; }

    .del-btn {
      background: none; border: none; cursor: pointer;
      color: var(--text-muted); padding: 4px; border-radius: 4px;
      display: inline-flex; align-items: center;
      transition: color 0.15s, background 0.15s;
    }
    .del-btn:hover { color: var(--red); background: rgba(239,68,68,0.1); }
    .del-btn svg { width: 14px; height: 14px; }

    .cat-tag {
      display: inline-block; padding: 2px 8px; border-radius: 4px;
      background: var(--surface); border: 1px solid var(--border);
      font-size: 11px; color: var(--text-muted);
    }

    .loading, .empty {
      text-align: center; padding: 4rem;
      color: var(--text-muted); font-size: 14px; letter-spacing: 0.04em;
    }
    .empty svg { width: 40px; height: 40px; margin-bottom: 1rem; opacity: 0.3; }
  `;

  connectedCallback() { super.connectedCallback(); this._filter = 'all'; this._load(); }
  updated(ch) { if (ch.has('mes') || ch.has('anio')) this._load(); }

  async _load() {
    this._loading = true;
    try { this._items = await API.listar(this.mes, this.anio); }
    catch(e) { console.error(e); }
    finally { this._loading = false; }
  }

  async _delete(id) {
    if (!confirm('¿Eliminar esta transacción?')) return;
    await API.eliminar(id);
    this._load();
  }

  _filtered() {
    if (!this._items) return [];
    if (this._filter === 'all') return this._items;
    return this._items.filter(i => i.tipo === this._filter);
  }

  _fmt(n, tipo) {
    const s = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);
    return tipo === 'ingreso' ? `+${s}` : `-${s}`;
  }

  render() {
    if (this._loading) return html`<div class="loading">Cargando transacciones...</div>`;
    const items = this._filtered();

    return html`
      <div class="toolbar">
        ${['all','ingreso','gasto'].map(f => html`
          <button class="filter-btn ${this._filter === f ? 'active' : ''}" @click=${() => this._filter = f}>
            ${f === 'all' ? 'Todas' : f === 'ingreso' ? 'Ingresos' : 'Gastos'}
          </button>
        `)}
        <span class="count">${items.length} registro${items.length !== 1 ? 's' : ''}</span>
      </div>

      ${!items.length ? html`
        <div class="empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 17H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v3"/><path d="M13 21l9-9-3-3-9 9v3h3z"/></svg>
          <div>Sin transacciones en este período</div>
        </div>
      ` : html`
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Categoría</th>
                <th>Descripción</th>
                <th style="text-align:right">Monto</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${items.map(item => html`
                <tr>
                  <td style="color:var(--text-muted);font-size:12px">${item.fecha}</td>
                  <td><span class="tipo-badge ${item.tipo}">${item.tipo}</span></td>
                  <td><span class="cat-tag">${item.categoria}</span></td>
                  <td>${item.descripcion}</td>
                  <td style="text-align:right">
                    <span class="monto ${item.tipo === 'ingreso' ? 'pos' : 'neg'}">
                      ${this._fmt(item.monto, item.tipo)}
                    </span>
                  </td>
                  <td>
                    <button class="del-btn" @click=${() => this._delete(item.id)} title="Eliminar">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
                    </button>
                  </td>
                </tr>
              `)}
            </tbody>
          </table>
        </div>
      `}
    `;
  }
}

customElements.define('fin-transactions', FinTransactions);
