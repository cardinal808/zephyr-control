// The dialog *Apparaat toevoegen* / *wijzigen* (mock C8): draws the steps of Control's subentry
// flow in the panel's own style. Choices with up to four options become buttons, the limits fold
// under *Geavanceerd*, and the flow's own checks come back as messages under the fields.
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { errorText } from "./api";
import { element } from "./define";
import {
  abort,
  devicesFor,
  entitiesFor,
  flowText,
  flowTexts,
  initialValue,
  numberAttrs,
  isAdvanced,
  kindOf,
  optionsOf,
  payload,
  startAdd,
  startChange,
  stepNumber,
  submit,
  timeInput,
  unitOf,
  type FlowField,
  type FlowOption,
  type FlowStep,
} from "./flow";
import { t, type Lang } from "./i18n";
import { timeField } from "./time-field";

/** A charger's week: *ready by* per weekday, Monday first (``READY_BY_DAYS`` in the backend). */
const WEEK = ["ready_by_mon", "ready_by_tue", "ready_by_wed", "ready_by_thu", "ready_by_fri", "ready_by_sat", "ready_by_sun"];
import { theme } from "./theme";
import type { Hass } from "./types";

const BRANDS = new Set(["home_connect", "miele"]);

@element("zephyr-control-flow-dialog")
export class FlowDialog extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) language: Lang = "en";
  @property({ attribute: false }) entryId = "";
  /** What is added or changed: appliance, charger, climate or car (Control's subentry types). */
  @property({ attribute: false }) subentryType = "appliance";
  /** Change this appliance (reconfigure); empty = add a new one. */
  @property({ attribute: false }) subentryId = "";
  @property({ attribute: false }) applianceName = "";
  @property({ attribute: false }) entryDomains: Record<string, string> = {};
  @property({ type: Boolean, reflect: true }) dark = false;

  @state() private step: FlowStep | null = null;
  @state() private values: Record<string, unknown> = {};
  @state() private busy = false;
  @state() private error = "";
  @state() private open = false;
  /** A message that ends the flow without a change (Control's abort reason). */
  @state() private stopped = "";
  @state() private texts: Record<string, string> = {};
  private count = 0;
  private name = "";
  private adapter = "";
  private done = false;

  private onKey = (e: KeyboardEvent): void => {
    if (e.key === "Escape") void this.cancel();
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("keydown", this.onKey);
    this.name = this.applianceName;
    void this.begin();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("keydown", this.onKey);
  }

  private async begin(): Promise<void> {
    if (!this.hass) return;
    this.busy = true;
    try {
      this.texts = await flowTexts(this.hass, this.hass.language ?? this.language);
      this.show(
        this.subentryId
          ? await startChange(this.hass, this.entryId, this.subentryId, this.subentryType)
          : await startAdd(this.hass, this.entryId, this.subentryType),
      );
    } catch (err) {
      this.error = t(this.language, "failed", { error: errorText(err) });
    } finally {
      this.busy = false;
    }
  }

  private show(step: FlowStep): void {
    if (step.type === "abort" && step.reason !== "reconfigure_successful") {
      // e.g. "this version steers one charger": say why, and let the user close it
      this.done = true;
      this.step = null;
      this.stopped =
        this.haText(`abort.${step.reason}`, step.description_placeholders) ??
        t(this.language, "flow.stopped", { reason: step.reason ?? "" });
      return;
    }
    if (step.type !== "form") {
      this.done = true;
      this.close(step.type === "create_entry" || step.reason === "reconfigure_successful");
      return;
    }
    this.count += 1;
    this.step = step;
    // Control names the adapter in each step (description_placeholders), also when changing.
    const adapter = step.description_placeholders?.adapter;
    if (adapter) this.adapter = adapter;
    const values: Record<string, unknown> = {};
    for (const f of step.data_schema ?? []) values[f.name] = initialValue(f);
    this.values = values;
    this.open = Object.keys(step.errors ?? {}).some((k) =>
      (step.data_schema ?? []).some((f) => f.name === k && isAdvanced(f)),
    );
    this.updateComplete.then(() =>
      (this.renderRoot.querySelector("input, select, button.chip") as HTMLElement | null)?.focus(),
    );
  }

  private async next(): Promise<void> {
    if (!this.hass || !this.step) return;
    const fields = this.step.data_schema ?? [];
    if (this.step.step_id === "user") {
      this.name = String(this.values.name ?? "");
      this.adapter = String(this.values.adapter ?? "");
    }
    this.busy = true;
    this.error = "";
    try {
      this.show(await submit(this.hass, this.step.flow_id, payload(fields, this.values)));
    } catch (err) {
      this.error = t(this.language, "failed", { error: errorText(err) });
    } finally {
      this.busy = false;
    }
  }

  private async cancel(): Promise<void> {
    if (this.step && !this.done && this.hass) {
      try {
        await abort(this.hass, this.step.flow_id);
      } catch {
        // the flow may be gone already
      }
    }
    this.close(false);
  }

  private close(changed: boolean): void {
    this.dispatchEvent(
      new CustomEvent("closed", { detail: { changed }, bubbles: true, composed: true }),
    );
  }

  private get total(): number {
    return BRANDS.has(this.adapter) ? 3 : 2;
  }

  private get appliance(): boolean {
    return this.subentryType === "appliance";
  }

  /** Control's own text for this kind of flow (its translations), or null. */
  private haText(key: string, params?: Record<string, string> | null): string | null {
    return flowText(this.texts, `config_subentries.${this.subentryType}.${key}`, params ?? this.step?.description_placeholders);
  }

  /** The panel's own word (appliances, as in the mock), else Control's text, else the field name. */
  private label(name: string): string {
    const key = `flow.field.${name}`;
    const own = t(this.language, key, {
      adapter: t(this.language, `flow.option.adapter.${this.adapter}`),
    });
    if (this.appliance && own !== key) return own;
    return this.haText(`step.${this.step?.step_id}.data.${name}`) ?? (own !== key ? own : name);
  }

  private hint(name: string): string | null {
    const key = `flow.hint.${name}`;
    const own = t(this.language, key);
    if (this.appliance && own !== key) return own;
    return this.haText(`step.${this.step?.step_id}.data_description.${name}`) ?? (own !== key ? own : null);
  }

  /** The panel's own word for a known option, else Control's translation or label, else the value. */
  private optionLabel(f: FlowField, option: FlowOption): string {
    const key = `flow.option.${f.name}.${option.value}`;
    const own = t(this.language, key);
    if (this.appliance && own !== key) return own;
    const tk = f.selector?.select?.translation_key;
    const translated = typeof tk === "string" ? flowText(this.texts, `selector.${tk}.options.${option.value}`) : null;
    return translated ?? option.label ?? (own !== key ? own : option.value);
  }

  private errorFor(key: string | undefined): string | null {
    if (!key) return null;
    const k = `flow.error.${key}`;
    const own = t(this.language, k);
    if (own !== k) return own;
    return this.haText(`error.${key}`) ?? key;
  }

  override render(): TemplateResult {
    const lang = this.language;
    const step = this.step;
    const id = step?.step_id;
    const reconfigure = id === "reconfigure";
    const n = this.appliance ? stepNumber(id) : this.count;
    const last = this.appliance
      ? reconfigure || id === "entities" || (id === "details" && !BRANDS.has(this.adapter))
      : reconfigure || id?.startsWith("reconfigure");
    const title = this.appliance
      ? t(lang, `flow.title.${id ?? "user"}`, { name: this.name })
      : (this.haText(`step.${id}.title`) ??
        (this.subentryId
          ? t(lang, "flow.title.reconfigure", { name: this.name })
          : t(lang, `settings.kind.${this.subentryType}`)));
    const about = this.appliance ? null : this.haText(`step.${id}.description`);
    const fields = step?.data_schema ?? [];
    const main = fields.filter((f) => !isAdvanced(f));
    const advanced = fields.filter((f) => isAdvanced(f));
    const errors = step?.errors ?? {};
    return html`
      <div class="scrim" @click=${() => this.cancel()}></div>
      <form
        class="box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="title"
        @submit=${(e: Event) => {
          e.preventDefault();
          void this.next();
        }}
      >
        <div class="titles">
          ${step && !reconfigure
            ? html`<span class="muted small"
                >${this.appliance
                  ? t(lang, "flow.step", { n, total: this.total })
                  : t(lang, "flow.step_n", { n })}</span
              >`
            : nothing}
          <h2 id="title">${this.stopped ? t(lang, `settings.kind.${this.subentryType}`) : title}</h2>
        </div>
        ${about ? html`<p class="about muted small">${about}</p>` : nothing}
        ${this.stopped ? html`<div class="note">${this.stopped}</div>` : nothing}
        ${id === "entities"
          ? html`<div class="note">${t(lang, "flow.entities_note")}</div>`
          : nothing}
        ${main.map((f) =>
          WEEK.includes(f.name)
            ? f.name === WEEK[0]
              ? this.week(main, errors)
              : nothing
            : this.field(f, errors[f.name]),
        )}
        ${advanced.length
          ? html`<details ?open=${this.open} @toggle=${(e: Event) => (this.open = (e.target as HTMLDetailsElement).open)}>
              <summary>${t(lang, "flow.advanced")}</summary>
              <div class="advanced">
                ${advanced.map((f) => this.field(f, errors[f.name]))}
              </div>
            </details>`
          : nothing}
        ${errors.base
          ? html`<div class="note bad">${this.errorFor(errors.base)}</div>`
          : nothing}
        ${this.error ? html`<div class="note bad">${this.error}</div>` : nothing}
        <div class="actions">
          <button type="button" class="quiet" @click=${() => this.cancel()}>
            ${t(lang, this.stopped ? "flow.close" : "flow.cancel")}
          </button>
          ${this.stopped
            ? nothing
            : html`<button type="submit" class="main" ?disabled=${this.busy || !step}>
                ${t(lang, last && this.subentryId ? "flow.save" : last ? "flow.add" : "flow.next")}
              </button>`}
        </div>
      </form>
    `;
  }

  private set(name: string, value: unknown): void {
    this.values = { ...this.values, [name]: value };
  }

  /** *Ready by* per weekday (a charger): seven time fields in one row, the help below them. */
  private week(fields: FlowField[], errors: Record<string, string>): TemplateResult {
    const days = fields.filter((f) => WEEK.includes(f.name));
    const hint = this.hint(WEEK[0]);
    const err = days.map((f) => this.errorFor(errors[f.name])).find(Boolean);
    return html`<div class="field" role="group" aria-label=${this.label(WEEK[0])}>
      <span>${t(this.language, "flow.week")}</span>
      <div class="week">
        ${days.map(
          (f, i) => html`<label class="day"
            ><span class="muted small">${t(this.language, `flow.day.${i}`)}</span>
            ${timeField(this.language, timeInput(this.values[f.name]), (v) => this.set(f.name, v), { name: f.name })}</label
          >`,
        )}
      </div>
      ${hint ? html`<span class="hint">${hint}</span>` : nothing}
      ${err ? html`<span class="field-error">${err}</span>` : nothing}
    </div>`;
  }

  private field(f: FlowField, error: string | undefined): TemplateResult {
    const value = this.values[f.name];
    const hint = this.hint(f.name);
    const err = this.errorFor(error);
    const label = this.label(f.name);
    const below = html`${hint ? html`<span class="hint">${hint}</span>` : nothing}${err
      ? html`<span class="field-error">${err}</span>`
      : nothing}`;
    const kind = kindOf(f);
    if (kind === "choice") {
      const opts = optionsOf(f);
      if (opts.length <= 4)
        return html`<div class="field" role="group" aria-label=${label}>
          <span>${label}</span>
          <div class="chips">
            ${opts.map(
              (o) => html`<button
                type="button"
                class="chip ${o.value === value ? "on" : ""}"
                aria-pressed=${o.value === value ? "true" : "false"}
                @click=${() =>
                  // An optional choice can be cleared again by tapping it once more.
                  this.set(f.name, f.optional && o.value === value ? "" : o.value)}
              >
                ${this.optionLabel(f, o)}
              </button>`,
            )}
          </div>
          ${below}
        </div>`;
      return this.select(f, label, opts.map((o) => ({ id: o.value, name: this.optionLabel(f, o) })), below);
    }
    if (kind === "boolean")
      return html`<label class="check">
        <input
          type="checkbox"
          .checked=${Boolean(value)}
          @change=${(e: Event) => this.set(f.name, (e.target as HTMLInputElement).checked)}
        />
        <span>${label}</span>
        ${below}
      </label>`;
    if (kind === "multi") {
      const chosen = new Set(Array.isArray(value) ? (value as unknown[]).map(String) : []);
      const toggle = (v: string, on: boolean) => {
        const next = new Set(chosen);
        if (on) next.add(v);
        else next.delete(v);
        this.set(f.name, [...next]);
      };
      const opts = optionsOf(f);
      // Short options (weekdays): one row of chips to tap, instead of a long list of boxes.
      if (opts.every((o) => this.optionLabel(f, o).length <= 3))
        return html`<div class="field" role="group" aria-label=${label}>
          <span>${label}</span>
          <div class="chips">
            ${opts.map(
              (o) => html`<button
                type="button"
                class="chip ${chosen.has(o.value) ? "on" : ""}"
                aria-pressed=${chosen.has(o.value) ? "true" : "false"}
                @click=${() => toggle(o.value, !chosen.has(o.value))}
              >
                ${this.optionLabel(f, o)}
              </button>`,
            )}
          </div>
          ${below}
        </div>`;
      return html`<div class="field" role="group" aria-label=${label}>
        <span>${label}</span>
        <div class="checks">
          ${opts.map(
            (o) => html`<label class="check"
              ><input
                type="checkbox"
                .checked=${chosen.has(o.value)}
                @change=${(e: Event) => toggle(o.value, (e.target as HTMLInputElement).checked)}
              /><span>${this.optionLabel(f, o)}</span></label
            >`,
          )}
        </div>
        ${below}
      </div>`;
    }
    if (kind === "device") {
      const integration = f.selector?.device?.integration;
      return this.select(
        f,
        label,
        devicesFor(this.hass!, typeof integration === "string" ? integration : undefined, this.entryDomains),
        below,
      );
    }
    if (kind === "entity")
      return this.select(f, label, entitiesFor(this.hass!, f.selector?.entity), below);
    if (kind === "time")
      return html`<label class="field">
        <span>${label}</span>
        <span class="input-wrap">${timeField(this.language, timeInput(value), (v) => this.set(f.name, v), { name: f.name })}</span>
        ${below}
      </label>`;
    const unit = kind === "number" ? unitOf(f) : null;
    const nums = kind === "number" ? numberAttrs(f) : null;
    return html`<label class="field">
      <span>${label}</span>
      <span class="input-wrap">
        <input
          type=${kind === "number" ? "number" : "text"}
          step=${nums?.step ?? nothing}
          min=${nums?.min ?? nothing}
          max=${nums?.max ?? nothing}
          inputmode=${nums ? (nums.step === "any" || nums.step.includes(".") ? "decimal" : "numeric") : nothing}
          .value=${String(value ?? "")}
          ?required=${Boolean(f.required)}
          @input=${(e: Event) => this.set(f.name, (e.target as HTMLInputElement).value)}
        />${unit ? html`<span class="unit">${unit}</span>` : nothing}
      </span>
      ${below}
    </label>`;
  }

  private select(
    f: FlowField,
    label: string,
    options: { id: string; name: string }[],
    below: TemplateResult,
  ): TemplateResult {
    const value = String(this.values[f.name] ?? "");
    return html`<label class="field">
      <span>${label}</span>
      <select
        @change=${(e: Event) => this.set(f.name, (e.target as HTMLSelectElement).value)}
      >
        <option value="" ?selected=${value === ""}>
          ${f.required ? t(this.language, "flow.choose") : t(this.language, "flow.none")}
        </option>
        ${options.map(
          (o) => html`<option value=${o.id} ?selected=${o.id === value}>${o.name}</option>`,
        )}
      </select>
      ${below}
    </label>`;
  }

  static override styles = [
    theme,
    css`
      .check {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        font-size: 14px;
      }
      .check input {
        width: 20px;
        height: 20px;
        margin: 0;
        accent-color: var(--z-accent);
      }
      .check .hint,
      .check .field-error {
        flex-basis: 100%;
      }
      .checks {
        display: grid;
        gap: 6px;
      }
      .about {
        margin: 0;
      }
      :host {
        position: fixed;
        inset: 0;
        z-index: 10;
        display: grid;
        place-items: center;
        font-family: var(--z-font);
        color: var(--z-text);
        font-size: 15px;
      }
      .scrim {
        position: absolute;
        inset: 0;
        background: rgb(0 0 0 / 0.4);
      }
      .box {
        position: relative;
        width: min(560px, calc(100vw - 24px));
        max-height: calc(100vh - 24px);
        overflow: auto;
        box-sizing: border-box;
        background: var(--z-card);
        border-radius: 16px;
        padding: 24px;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      .titles {
        display: grid;
        gap: 4px;
      }
      h2 {
        margin: 0;
        font: 600 20px var(--z-font-head);
      }
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
      }
      .field {
        display: grid;
        gap: 6px;
        font-size: 13px;
        color: var(--z-muted);
      }
      .week {
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
        gap: 6px;
      }
      .week .day {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        min-width: 0;
      }
      .week .day input {
        width: 100% !important;
        min-width: 0;
        box-sizing: border-box;
        text-align: center;
        padding-left: 2px !important;
        padding-right: 2px !important;
        font-size: 14px;
        font-variant-numeric: tabular-nums;
      }
      @media (max-width: 480px) {
        .week {
          grid-template-columns: repeat(4, minmax(0, 1fr));
        }
      }
      .hint {
        font-size: 12px;
      }
      .field-error {
        font-size: 13px;
        color: var(--z-bad-text);
      }
      input,
      select {
        min-height: 44px;
        width: 100%;
        box-sizing: border-box;
        padding: 0 12px;
        border: 1px solid var(--z-border);
        border-radius: 10px;
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        font-size: 16px;
        color-scheme: light;
      }
      :host([dark]) input,
      :host([dark]) select {
        color-scheme: dark;
      }
      .input-wrap {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--z-text);
      }
      .unit {
        color: var(--z-muted);
        font-size: 14px;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .chip {
        min-height: 44px;
        padding: 0 14px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        cursor: pointer;
      }
      .chip.on {
        border: 2px solid var(--z-accent);
        background: var(--z-info-bg);
        color: var(--z-info-text);
        font-weight: 600;
      }
      details {
        border-top: 1px solid var(--z-border);
        padding-top: 12px;
      }
      summary {
        cursor: pointer;
        font-weight: 600;
        min-height: 32px;
      }
      .advanced {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 12px;
        padding-top: 12px;
      }
      .note {
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-info-bg);
        color: var(--z-info-text);
        font-size: 14px;
      }
      .note.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: auto;
      }
      .actions button {
        min-height: 44px;
        padding: 0 18px;
        border-radius: 10px;
        border: 0;
        font: inherit;
        cursor: pointer;
      }
      button.quiet {
        background: none;
        color: var(--z-text);
      }
      button.main {
        background: var(--z-accent);
        color: var(--z-on-accent);
        font-weight: 600;
      }
      button:disabled {
        opacity: 0.6;
        cursor: default;
      }
    `,
  ];
}
