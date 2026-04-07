import { LitElement, html, css } from 'https://cdn.jsdelivr.net/gh/lit/dist@3/core/lit-core.min.js';
import { API } from '../api.js';

export class FinForm extends LitElement {
  static properties = {
    _tipo:       { state: true },
    _categoria:  { state: true },
    _desc:       { state: true },
    _monto:      { state: true },
    _fecha:      { state: true },
    _cats:       { state: true },
    _saving:     { state: true },
    _success:    { state: true },
    _error:      { state: true },
  };

  static styles = css`
    :host { display: block; max-width: 560px; }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 2rem;
    }

    /* tipo toggle */
    .tipo-toggle {
      display: grid; grid-template-columns: 1fr 1fr;
      gap: 0; border-radius: 10px; overflow: hidden;
      border: 1px solid var(--border);
      margin-bottom: 1.75rem;
    }
    .tipo-opt {
      padding: 12px; text-align: center;
      font-family: 'Syne', sans-serif; font-size: 13px; font-weight: 700; letter-spacing: 0.06em;
      cursor: pointer; transition: all 0.18s;
      color: var(--text-muted); background: transparent;
      border: none; outline: none;
    }
    .tipo-opt.ingreso.active  { background: rgba(34,197,94,0.18); color: var(--green); }
    .tipo-opt.gasto.active    { background: rgba(239,68,68,0.18);  color: var(--red); }
    .tipo-opt:first-child { border-right: 1px solid var(--border); }

    /* form fields */
    .field { margin-bottom: 1.25rem; }
    label { display: block; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--text-muted); margin-bottom: 6px; }
    input, select, textarea {
      width: 100%; padding: 11px 14px;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      color: var(--text);
      font-family: 'Syne', sans-serif; font-size: 14px;
      outline: none;
      transition: border-color 0.18s;
    }
    input:focus, select:focus { border-color: var(--accent); }
    input[type="number"]::placeholder { color: var(--text-muted); }

    .monto-wrap { position: relative; }
    .monto-prefix {
      position: absolute; left: 14px; top: 50%; transform: translateY(-50%);
      font-size: 16px; font-weight: 700; color: var(--text-muted);
      pointer-events: none;
    }
    .monto-wrap input { padding-left: 30px; font-size: 18px; font-weight: 700; font-family: 'Playfair Display', serif; }

    .submit-btn {
      width: 100%; padding: 14px;
      background: var(--accent);
      border: none; border-radius: 10px;
      color: #111; font-family: 'Syne', sans-serif;
      font-size: 14px; font-weight: 800; letter-spacing: 0.06em;
      cursor: pointer; transition: opacity 0.18s, transform 0.18s;
      margin-top: 0.5rem;
    }
    .submit-btn:hover:not(:disabled) { opacity: 0.88; transform: translateY(-1px); }
    .submit-btn:disabled { opacity: 0.5; cursor: not-allowed; }

    .feedback {
      padding: 12px 16px; border-radius: 8px; font-size: 13px;
      margin-top: 1rem; font-weight: 600;
    }
    .feedback.ok  { background: rgba(34,197,94,0.12); color: var(--green); border: 1px solid rgba(34,197,94,0.3); }
    .feedback.err { background: rgba(239,68,68,0.12);  color: var(--red);   border: 1px solid rgba(239,68,68,0.3); }
  `;

  connectedCallback() {
    super.connectedCallback();
    this._tipo = 'gasto';
    this._fecha = new Date().toISOString().slice(0, 10);
    this._loadCats();
  }

  async _loadCats() {
    this._cats = await API.categorias();
  }

  async _submit(e) {
    e.preventDefault();
    this._saving = true;
    this._success = null;
    this._error = null;
    try {
      await API.crear({
        tipo:        this._tipo,
        categoria:   this._categoria,
        descripcion: this._desc,
        monto:       parseFloat(this._monto),
        fecha:       this._fecha,
      });
      this._success = '¡Transacción guardada correctamente!';
      this._desc = ''; this._monto = ''; this._categoria = '';
      setTimeout(() => this.dispatchEvent(new CustomEvent('saved', { bubbles: true })), 1200);
    } catch (err) {
      this._error = 'Error al guardar. Revisa los datos e intenta de nuevo.';
    } finally {
      this._saving = false;
    }
  }

  _cats_for_tipo() {
    if (!this._cats) return [];
    return this._cats[this._tipo] || [];
  }

  render() {
    const cats = this._cats_for_tipo();
    const valid = this._categoria && this._desc?.trim() && this._monto > 0 && this._fecha;

    return html`
      <div class="card">
        <!-- Tipo toggle -->
        <div class="tipo-toggle">
          <button class="tipo-opt gasto  ${this._tipo==='gasto'   ?'active':''}" @click=${()=>{this._tipo='gasto';  this._categoria=''}}>Gasto</button>
          <button class="tipo-opt ingreso ${this._tipo==='ingreso' ?'active':''}" @click=${()=>{this._tipo='ingreso';this._categoria=''}}>Ingreso</button>
        </div>

        <form @submit=${this._submit}>
          <!-- Monto -->
          <div class="field">
            <label>Monto (MXN)</label>
            <div class="monto-wrap">
              <span class="monto-prefix">$</span>
              <input type="number" min="0.01" step="0.01" placeholder="0.00"
                .value=${this._monto || ''}
                @input=${e => this._monto = e.target.value}
                required />
            </div>
          </div>

          <!-- Categoría -->
          <div class="field">
            <label>Categoría</label>
            <select .value=${this._categoria || ''} @change=${e => this._categoria = e.target.value} required>
              <option value="" disabled selected>Seleccionar categoría...</option>
              ${cats.map(c => html`<option value="${c}">${c}</option>`)}
            </select>
          </div>

          <!-- Descripción -->
          <div class="field">
            <label>Descripción</label>
            <input type="text" placeholder="Ej. Supermercado Chedraui"
              .value=${this._desc || ''}
              @input=${e => this._desc = e.target.value}
              maxlength="120" required />
          </div>

          <!-- Fecha -->
          <div class="field">
            <label>Fecha</label>
            <input type="date"
              .value=${this._fecha || ''}
              @change=${e => this._fecha = e.target.value}
              required />
          </div>

          <button class="submit-btn" type="submit" ?disabled=${!valid || this._saving}>
            ${this._saving ? 'Guardando...' : '+ Guardar transacción'}
          </button>
        </form>

        ${this._success ? html`<div class="feedback ok">${this._success}</div>` : ''}
        ${this._error   ? html`<div class="feedback err">${this._error}</div>`   : ''}
      </div>
    `;
  }
}

customElements.define('fin-form', FinForm);
