import { LitElement, html, css } from 'https://cdn.jsdelivr.net/gh/lit/dist@3/core/lit-core.min.js';
import { API } from '../api.js';

export class FinDashboard extends LitElement {
  static properties = {
    mes:      { type: Number },
    anio:     { type: Number },
    _data:    { state: true },
    _loading: { state: true },
  };

  static styles = css`
    :host { display: block; }

    /* ── KPI cards ── */
    .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-bottom: 2rem; }
    .kpi {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 1.5rem;
      position: relative;
      overflow: hidden;
      transition: transform 0.18s, box-shadow 0.18s;
    }
    .kpi:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,0.12); }
    .kpi::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 3px;
    }
    .kpi.ingreso::before  { background: var(--green); }
    .kpi.gasto::before    { background: var(--red); }
    .kpi.balance::before  { background: var(--accent); }
    .kpi-label { font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--text-muted); margin-bottom: 0.5rem; font-weight: 600; }
    .kpi-value { font-family: 'Playfair Display', serif; font-size: 2rem; font-weight: 700; line-height: 1; }
    .kpi-value.pos { color: var(--green); }
    .kpi-value.neg { color: var(--red); }
    .kpi-value.accent { color: var(--accent); }

    /* ── charts area ── */
    .charts { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 2rem; }
    .chart-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 1.5rem;
    }
    .chart-title { font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-muted); margin-bottom: 1.25rem; }
    svg.chart { width: 100%; overflow: visible; }

    /* ── bar chart ── */
    .bar-income { fill: var(--green); opacity: 0.85; }
    .bar-expense { fill: var(--red); opacity: 0.85; }
    .bar-income:hover, .bar-expense:hover { opacity: 1; }
    .axis-label { font-size: 9px; fill: var(--text-muted); font-family: 'Syne', sans-serif; }
    .grid-line { stroke: var(--border); stroke-width: 1; stroke-dasharray: 4 4; }

    /* ── donut chart ── */
    .donut-legend { display: flex; flex-direction: column; gap: 6px; margin-top: 1rem; }
    .legend-item { display: flex; align-items: center; gap: 8px; font-size: 12px; }
    .legend-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
    .legend-name { flex: 1; color: var(--text-muted); }
    .legend-val { font-weight: 700; color: var(--text); }

    /* ── export button ── */
    .export-btn {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 10px 20px;
      background: var(--accent-dim);
      border: 1px solid var(--accent-border);
      border-radius: 8px;
      color: var(--accent);
      font-family: 'Syne', sans-serif;
      font-size: 12px; font-weight: 700; letter-spacing: 0.06em;
      cursor: pointer;
      transition: background 0.15s, transform 0.15s;
      text-decoration: none;
    }
    .export-btn:hover { background: var(--accent); color: #111; transform: translateY(-1px); }
    .export-btn svg { width: 14px; height: 14px; }

    .loading { text-align: center; padding: 4rem; color: var(--text-muted); font-size: 14px; letter-spacing: 0.06em; }
    .empty { text-align: center; padding: 3rem; color: var(--text-muted); font-size: 14px; }

    @media (max-width: 900px) {
      .kpi-grid { grid-template-columns: 1fr 1fr; }
      .charts { grid-template-columns: 1fr; }
    }
    @media (max-width: 500px) {
      .kpi-grid { grid-template-columns: 1fr; }
    }
  `;

  updated(changed) {
    if (changed.has('mes') || changed.has('anio')) this._load();
  }

  connectedCallback() {
    super.connectedCallback();
    this._load();
  }

  async _load() {
    this._loading = true;
    try {
      this._data = await API.resumen(this.mes, this.anio);
    } catch (e) {
      console.error(e);
    } finally {
      this._loading = false;
    }
  }

  _fmt(n) {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(n ?? 0);
  }

  render() {
    if (this._loading) return html`<div class="loading">Cargando datos...</div>`;
    if (!this._data)   return html`<div class="empty">Sin datos disponibles</div>`;
    const d = this._data;
    const balClass = d.balance >= 0 ? 'accent' : 'neg';

    return html`
      <!-- KPIs -->
      <div class="kpi-grid">
        <div class="kpi ingreso">
          <div class="kpi-label">Ingresos</div>
          <div class="kpi-value pos">${this._fmt(d.ingresos)}</div>
        </div>
        <div class="kpi gasto">
          <div class="kpi-label">Gastos</div>
          <div class="kpi-value neg">${this._fmt(d.gastos)}</div>
        </div>
        <div class="kpi balance">
          <div class="kpi-label">Balance</div>
          <div class="kpi-value ${balClass}">${this._fmt(d.balance)}</div>
        </div>
      </div>

      <!-- Charts -->
      <div class="charts">
        <div class="chart-card">
          <div class="chart-title">Flujo por mes</div>
          ${this._renderBarChart(d.por_mes)}
        </div>
        <div class="chart-card">
          <div class="chart-title">Gastos por categoría</div>
          ${this._renderDonut(d.por_categoria.filter(c => c.tipo === 'gasto'))}
        </div>
      </div>

      <!-- Export -->
      <a class="export-btn" href="${API.exportUrl(this.mes, this.anio)}" download>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        Exportar CSV
      </a>
    `;
  }

  _renderBarChart(porMes) {
    if (!porMes?.length) return html`<div class="empty">Sin datos de flujo mensual</div>`;

    // Agrupar por mes
    const meses = [...new Set(porMes.map(r => r.mes))].sort();
    const byMes = {};
    porMes.forEach(r => {
      if (!byMes[r.mes]) byMes[r.mes] = { ingreso: 0, gasto: 0 };
      byMes[r.mes][r.tipo] = r.total;
    });

    const maxVal = Math.max(...Object.values(byMes).flatMap(v => [v.ingreso, v.gasto]), 1);
    const W = 400, H = 160, padL = 10, padB = 24, barW = Math.min(24, (W - padL) / (meses.length * 2 + meses.length + 2));
    const barGroup = barW * 2 + 4;
    const groupSpacing = (W - padL - meses.length * barGroup) / (meses.length + 1);
    const scale = (v) => H - padB - (v / maxVal) * (H - padB - 8);

    const gridLines = [0.25, 0.5, 0.75, 1].map(f => f * maxVal);

    return html`
      <svg class="chart" viewBox="0 0 ${W} ${H}">
        <!-- grid lines -->
        ${gridLines.map(v => {
          const y = scale(v);
          return html`
            <line class="grid-line" x1="${padL}" x2="${W}" y1="${y}" y2="${y}"/>
            <text class="axis-label" x="${padL - 2}" y="${y + 3}" text-anchor="end">${this._shortFmt(v)}</text>
          `;
        })}
        <!-- baseline -->
        <line stroke="var(--border)" stroke-width="1" x1="${padL}" x2="${W}" y1="${H - padB}" y2="${H - padB}"/>

        ${meses.map((m, i) => {
          const x = padL + groupSpacing * (i + 1) + i * barGroup;
          const vals = byMes[m];
          const ing = vals.ingreso || 0, gas = vals.gasto || 0;
          const label = m.slice(5); // MM
          return html`
            <!-- income bar -->
            <rect class="bar-income" x="${x}" y="${scale(ing)}" width="${barW}" height="${H - padB - scale(ing)}" rx="2">
              <title>Ingreso: ${this._fmt(ing)}</title>
            </rect>
            <!-- expense bar -->
            <rect class="bar-expense" x="${x + barW + 4}" y="${scale(gas)}" width="${barW}" height="${H - padB - scale(gas)}" rx="2">
              <title>Gasto: ${this._fmt(gas)}</title>
            </rect>
            <text class="axis-label" x="${x + barW + 2}" y="${H - 6}" text-anchor="middle">${label}</text>
          `;
        })}
      </svg>
      <div style="display:flex;gap:1rem;margin-top:0.5rem">
        <span style="font-size:11px;color:var(--green);display:flex;align-items:center;gap:4px"><span style="width:8px;height:8px;background:var(--green);border-radius:2px;display:inline-block"></span>Ingresos</span>
        <span style="font-size:11px;color:var(--red);display:flex;align-items:center;gap:4px"><span style="width:8px;height:8px;background:var(--red);border-radius:2px;display:inline-block"></span>Gastos</span>
      </div>
    `;
  }

  _renderDonut(cats) {
    if (!cats?.length) return html`<div class="empty">Sin gastos registrados</div>`;
    const total = cats.reduce((s, c) => s + c.total, 0);
    const PALETTE = ['#f97316','#06b6d4','#a855f7','#ec4899','#84cc16','#f59e0b','#10b981','#3b82f6','#e11d48','#8b5cf6'];
    const R = 54, cx = 70, cy = 70, gap = 0.03;
    let angle = -Math.PI / 2;
    const slices = cats.map((c, i) => {
      const frac = c.total / total;
      const sweep = frac * Math.PI * 2 - gap;
      const x1 = cx + R * Math.cos(angle);
      const y1 = cy + R * Math.sin(angle);
      const x2 = cx + R * Math.cos(angle + sweep);
      const y2 = cy + R * Math.sin(angle + sweep);
      const large = sweep > Math.PI ? 1 : 0;
      const d = `M ${cx} ${cy} L ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2} Z`;
      const result = { d, color: PALETTE[i % PALETTE.length], ...c, frac };
      angle += frac * Math.PI * 2;
      return result;
    });

    return html`
      <div style="display:flex;gap:1.5rem;align-items:center;flex-wrap:wrap">
        <svg style="width:140px;height:140px;flex-shrink:0" viewBox="0 0 140 140">
          ${slices.map(s => html`
            <path d="${s.d}" fill="${s.color}" opacity="0.9" style="transition:opacity .15s;cursor:default" @mouseenter=${e=>e.target.setAttribute('opacity','1')} @mouseleave=${e=>e.target.setAttribute('opacity','0.9')}>
              <title>${s.categoria}: ${this._fmt(s.total)}</title>
            </path>
          `)}
          <circle cx="70" cy="70" r="30" fill="var(--surface)"/>
          <text x="70" y="66" text-anchor="middle" font-size="9" fill="var(--text-muted)" font-family="Syne,sans-serif">Total</text>
          <text x="70" y="79" text-anchor="middle" font-size="11" fill="var(--text)" font-family="Syne,sans-serif" font-weight="700">${this._shortFmt(total)}</text>
        </svg>
        <div class="donut-legend" style="flex:1;min-width:100px;max-height:150px;overflow-y:auto">
          ${slices.slice(0,8).map(s => html`
            <div class="legend-item">
              <span class="legend-dot" style="background:${s.color}"></span>
              <span class="legend-name">${s.categoria}</span>
              <span class="legend-val">${Math.round(s.frac * 100)}%</span>
            </div>
          `)}
        </div>
      </div>
    `;
  }

  _shortFmt(n) {
    if (n >= 1000) return `$${(n/1000).toFixed(0)}k`;
    return `$${Math.round(n)}`;
  }
}

customElements.define('fin-dashboard', FinDashboard);
