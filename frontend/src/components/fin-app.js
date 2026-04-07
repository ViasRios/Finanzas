import { LitElement, html, css } from 'https://cdn.jsdelivr.net/gh/lit/dist@3/core/lit-core.min.js';

export class FinanzasApp extends LitElement {
  static properties = {
    _view: { state: true },
    _mes:  { state: true },
    _anio: { state: true },
  };

  static styles = css`
    :host {
      display: block;
      min-height: 100vh;
      background: var(--bg);
      color: var(--text);
      font-family: 'Syne', sans-serif;
    }
    .layout { display: grid; grid-template-columns: 220px 1fr; min-height: 100vh; }

    /* ── sidebar ── */
    aside {
      background: var(--surface);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      padding: 2rem 0;
      position: sticky;
      top: 0;
      height: 100vh;
    }
    .logo {
      font-family: 'Playfair Display', serif;
      font-size: 1.3rem;
      font-weight: 700;
      color: var(--accent);
      padding: 0 1.5rem 2rem;
      border-bottom: 1px solid var(--border);
      line-height: 1.2;
    }
    .logo span { display: block; font-size: 0.65rem; font-family: 'Syne', sans-serif; font-weight: 400; color: var(--text-muted); letter-spacing: 0.12em; text-transform: uppercase; margin-top: 4px; }
    nav { padding: 1.5rem 0; flex: 1; }
    .nav-item {
      display: flex; align-items: center; gap: 12px;
      padding: 0.75rem 1.5rem;
      font-size: 13px; font-weight: 600; letter-spacing: 0.04em;
      color: var(--text-muted);
      cursor: pointer;
      border-left: 3px solid transparent;
      transition: all 0.18s;
    }
    .nav-item:hover { color: var(--text); background: var(--hover); }
    .nav-item.active { color: var(--accent); border-left-color: var(--accent); background: var(--accent-dim); }
    .nav-item svg { width: 16px; height: 16px; flex-shrink: 0; }

    /* period selector in sidebar */
    .period-box {
      margin: 0 1rem 1rem;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 1rem;
    }
    .period-label { font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--text-muted); margin-bottom: 8px; }
    .period-selects { display: flex; flex-direction: column; gap: 6px; }
    select {
      width: 100%; padding: 7px 10px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      color: var(--text);
      font-family: 'Syne', sans-serif;
      font-size: 12px;
      outline: none;
      cursor: pointer;
    }
    select:focus { border-color: var(--accent); }

    /* ── main content ── */
    main { padding: 2.5rem 2.5rem; overflow-y: auto; }
    .page-header {
      display: flex; align-items: baseline; justify-content: space-between;
      margin-bottom: 2rem;
    }
    .page-title { font-family: 'Playfair Display', serif; font-size: 2rem; font-weight: 700; }
    .page-title span { color: var(--accent); font-style: italic; }

    @media (max-width: 768px) {
      .layout { grid-template-columns: 1fr; }
      aside { position: static; height: auto; flex-direction: row; flex-wrap: wrap; padding: 1rem; gap: 0.5rem; }
      .logo { border: none; padding: 0; }
      nav { display: flex; padding: 0; }
      .nav-item { border-left: none; border-bottom: 3px solid transparent; padding: 0.5rem 1rem; font-size: 12px; }
      .nav-item.active { border-left: none; border-bottom-color: var(--accent); }
      .period-box { display: none; }
      main { padding: 1.5rem 1rem; }
    }
  `;

  constructor() {
    super();
    this._view = 'dashboard';
    const now  = new Date();
    this._mes  = now.getMonth() + 1;
    this._anio = now.getFullYear();
  }

  _nav(view) {
    this._view = view;
  }

  _meses = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

  _anios() {
    const y = new Date().getFullYear();
    return [y - 2, y - 1, y, y + 1];
  }

  render() {
    return html`
      <div class="layout">
        <aside>
          <div class="logo">
            Fin<span style="color:var(--text)">anzas</span>
            <span>Dashboard personal</span>
          </div>
          <nav>
            ${this._navItem('dashboard', iconChart(), 'Resumen')}
            ${this._navItem('transacciones', iconList(), 'Transacciones')}
            ${this._navItem('nueva', iconPlus(), 'Nueva entrada')}
          </nav>
          <div class="period-box">
            <div class="period-label">Período</div>
            <div class="period-selects">
              <select @change=${e => this._mes = +e.target.value}>
                <option value="">Todos los meses</option>
                ${this._meses.map((m, i) => html`<option value="${i+1}" ?selected=${this._mes === i+1}>${m}</option>`)}
              </select>
              <select @change=${e => this._anio = +e.target.value}>
                ${this._anios().map(y => html`<option value="${y}" ?selected=${this._anio === y}>${y}</option>`)}
              </select>
            </div>
          </div>
        </aside>

        <main>
          <div class="page-header">
            <h1 class="page-title">
              ${this._view === 'dashboard'     ? html`<span>Resumen</span> financiero`    : ''}
              ${this._view === 'transacciones' ? html`Mis <span>transacciones</span>`     : ''}
              ${this._view === 'nueva'         ? html`Nueva <span>entrada</span>`         : ''}
            </h1>
            <span style="font-size:12px;color:var(--text-muted);font-weight:600;letter-spacing:0.06em">
              ${this._meses[(this._mes || 1) - 1]} ${this._anio}
            </span>
          </div>

          ${this._view === 'dashboard'     ? html`<fin-dashboard mes=${this._mes} anio=${this._anio}></fin-dashboard>`         : ''}
          ${this._view === 'transacciones' ? html`<fin-transactions mes=${this._mes} anio=${this._anio}></fin-transactions>`   : ''}
          ${this._view === 'nueva'         ? html`<fin-form @saved=${() => this._view = 'transacciones'}></fin-form>`          : ''}
        </main>
      </div>
    `;
  }

  _navItem(view, icon, label) {
    return html`
      <div class="nav-item ${this._view === view ? 'active' : ''}" @click=${() => this._nav(view)}>
        ${icon} ${label}
      </div>
    `;
  }
}

// ── inline SVG icons ──────────────────────────────────────────────────────
const iconChart = () => html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="12" width="4" height="8"/><rect x="10" y="7" width="4" height="13"/><rect x="17" y="3" width="4" height="17"/></svg>`;
const iconList  = () => html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3" cy="6" r="1" fill="currentColor"/><circle cx="3" cy="12" r="1" fill="currentColor"/><circle cx="3" cy="18" r="1" fill="currentColor"/></svg>`;
const iconPlus  = () => html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`;

customElements.define('finanzas-app', FinanzasApp);
