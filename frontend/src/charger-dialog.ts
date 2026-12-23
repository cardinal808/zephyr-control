// The dialog *Laden aanpassen* (mock C8): ready by and the goal (kWh to add, or charge to %),
// with quick +10/+20/+40 kWh; ZEPHYR plans again after saving. *Ready by* has a date: by default the
// next moment at that time; a later date (up to the end of ZEPHYR's plan) holds for this session only.
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { errorText, type ChargerView, type NextGoalView } from "./api";
import { setGoal } from "./charger-control";
import { hhmmOf, kw } from "./charger-rules";
import { clock } from "./format";
import { dayLabel, dayOf, nextDateOf, notBeforeOf, ymd, ymdOf, type Day } from "./ready-by";
import { element } from "./define";
import { t, type Lang } from "./i18n";
import { timeField } from "./time-field";
import { theme } from "./theme";
import type { Hass } from "./types";

@element("zephyr-control-charger-dialog")
export class ChargerDialog extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) language: Lang = "en";
  @property({ attribute: false }) charger: ChargerView | null = null;
  @property({ type: Boolean, reflect: true }) dark = false;

  @state() private readyBy = "";
  @state() private readyDate = "";
  /** A date of its own (picked now or before): kept when the time changes. */
  private dateChosen = false;
  @state() private goal = "";
  /** *Niet laden vóór*: HH:MM, empty for from plugging in; on today or tomorrow. */
  @state() private notBefore = "";
  @state() private notBeforeDay: Day = "today";
  /** Laadstroom: empty for automatic (the settings' range), else a fixed current in A. */
  @state() private fixed = "";
  @state() private busy = false;
  @state() private error = "";

  private onKey = (e: KeyboardEvent): void => {
    if (e.key === "Escape") this.close();
  };

  /** No car: the dialog sets the goal of the next session (mock C8b). */
  private get upcoming(): boolean {
    return this.charger?.state === "idle";
  }

  /** What the dialog starts from and compares with: the session, or what is set for the next one. */
  private get source(): NextGoalView {
    const c = this.charger;
    if (!c) return { ready_by: null, goal: null, not_before: null, fixed_current: null };
    if (this.upcoming) return c.next ?? { ready_by: null, goal: null, not_before: null, fixed_current: null };
    return { ready_by: c.ready_by, goal: c.goal, not_before: c.not_before ?? null, fixed_current: c.fixed_current ?? null };
  }

  override connectedCallback(): void {
    super.connectedCallback();
    const v = this.source;
    this.readyBy = hhmmOf(v.ready_by) ?? this.charger?.default_ready_by ?? "";
    const next = this.readyBy ? nextDateOf(this.readyBy) : "";
    this.readyDate = ymdOf(v.ready_by) ?? next;
    this.dateChosen = this.readyDate !== next;
    this.goal = v.goal != null ? String(v.goal) : "";
    this.notBefore = hhmmOf(v.not_before) ?? "";
    this.notBeforeDay = dayOf(v.not_before);
    this.fixed = v.fixed_current != null ? String(v.fixed_current) : "";
    this.addEventListener("keydown", this.onKey);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("keydown", this.onKey);
  }

  override firstUpdated(): void {
    this.renderRoot.querySelector("input")?.focus();
  }

  private close(): void {
    this.dispatchEvent(new CustomEvent("closed", { bubbles: true, composed: true }));
  }

  private async save(): Promise<void> {
    const c = this.charger;
    if (!this.hass || !c) return;
    const v = this.source;
    const oldTime = hhmmOf(v.ready_by);
    const oldDate = ymdOf(v.ready_by);
    let ready: string | null = null;
    if (this.dateChosen && this.readyDate && this.readyBy) {
      if (this.readyDate !== oldDate || this.readyBy !== oldTime) ready = `${this.readyDate}T${this.readyBy}`;
    } else if (this.readyBy && this.readyBy !== oldTime) ready = this.readyBy;
    const goal = this.goal === "" ? null : Number(this.goal);
    const notBefore = this.notBefore ? notBeforeOf(this.notBefore, this.notBeforeDay) : null;
    const oldNotBefore = v.not_before ? `${ymdOf(v.not_before)}T${hhmmOf(v.not_before)}` : null;
    const fixed = this.fixed === "" ? null : Number(this.fixed);
    this.busy = true;
    this.error = "";
    try {
      await setGoal(
        this.hass,
        c.id,
        ready,
        goal !== null && !Number.isNaN(goal) && goal !== v.goal ? goal : null,
        c.goal_unit,
        notBefore !== oldNotBefore ? notBefore : undefined,
        { fixedCurrent: fixed !== v.fixed_current && !Number.isNaN(fixed) ? fixed : undefined },
      );
      this.close();
    } catch (err) {
      this.error = t(this.language, "failed", { error: errorText(err) });
    } finally {
      this.busy = false;
    }
  }

  /** Forget what is set for the next session. */
  private async clearNext(): Promise<void> {
    const c = this.charger;
    if (!this.hass || !c) return;
    this.busy = true;
    try {
      await setGoal(this.hass, c.id, null, null, c.goal_unit, undefined, { clearNext: true });
      this.close();
    } catch (err) {
      this.error = t(this.language, "failed", { error: errorText(err) });
    } finally {
      this.busy = false;
    }
  }

  /** *Laadstroom*: automatic (the settings' range) or fixed; only when Control sets the current. */
  private current(lang: Lang, loc: string): TemplateResult | typeof nothing {
    const range = this.charger?.current_range;
    if (!range) return nothing;
    const [min, max] = range;
    const amps = Number(this.fixed);
    const phases = this.charger?.phases ?? 1;
    return html`<div class="two">
        <label
          >${t(lang, "charger.dialog.current")}
          <span class="quick current">
            <button type="button" class="chip ${this.fixed === "" ? "on" : ""}" @click=${() => (this.fixed = "")}>
              ${t(lang, "charger.dialog.current_auto", { min, max })}
            </button>
            <button
              type="button"
              class="chip ${this.fixed !== "" ? "on" : ""}"
              @click=${() => (this.fixed = this.fixed || String(max))}
            >
              ${t(lang, "charger.dialog.current_fixed")}
            </button>
            ${this.fixed !== ""
              ? html`<span class="with-unit amps"
                  ><input
                    type="number"
                    min=${min}
                    max=${max}
                    step="1"
                    aria-label=${t(lang, "charger.dialog.current")}
                    .value=${this.fixed}
                    @input=${(e: Event) => (this.fixed = (e.target as HTMLInputElement).value || String(min))}
                  /><span class="unit">A</span></span
                >`
              : nothing}
          </span>
        </label>
      </div>
      ${this.fixed !== "" && amps > 0
        ? html`<div class="info">
            ${t(lang, "charger.dialog.current_info", {
              a: Math.min(max, Math.max(min, amps)),
              phases,
              kw: kw(Math.min(max, Math.max(min, amps)) * 230 * phases, loc) ?? "",
              when: t(lang, this.upcoming ? "charger.dialog.when_next" : "charger.dialog.when_session"),
            })}
          </div>`
        : nothing}`;
  }

  /** The moment *ready by* in the dialog points at (local ms), or NaN. */
  private readyMs(): number {
    if (!this.readyBy) return NaN;
    return new Date(`${this.readyDate || nextDateOf(this.readyBy)}T${this.readyBy}`).getTime();
  }

  /** The line under *Niet laden vóór*: from plugging in, the window, or why it cannot be. */
  private window(lang: Lang): { text: string; bad: boolean } {
    if (!this.notBefore) return { text: t(lang, "charger.dialog.not_before_empty"), bad: false };
    const from = notBeforeOf(this.notBefore, this.notBeforeDay);
    const ready = this.readyMs();
    if (Number.isNaN(ready) || new Date(from).getTime() >= ready)
      return { text: t(lang, "charger.dialog.not_before_late"), bad: true };
    const loc = this.hass?.locale?.language ?? this.hass?.language ?? lang;
    // Always with the weekday (no *today* to compare with), so a window over midnight reads well.
    const at = (ms: number) => clock(new Date(ms).toISOString(), loc, NaN) ?? "";
    return {
      text: t(lang, "charger.dialog.not_before_window", { from: at(new Date(from).getTime()), until: at(ready) }),
      bad: false,
    };
  }

  override render(): TemplateResult {
    const lang = this.language;
    const loc = this.hass?.locale?.language ?? this.hass?.language ?? lang;
    const window = this.window(lang);
    const soc = this.charger?.goal_unit === "%";
    const today = new Date();
    const last = ymdOf(this.charger?.latest_ready_by ?? null) ?? ymd(new Date(today.getTime() + 24 * 3600 * 1000));
    const once = !!this.readyBy && !!this.readyDate && this.readyDate !== nextDateOf(this.readyBy);
    return html`
      <div class="scrim" @click=${this.close}></div>
      <form
        class="box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="title"
        @submit=${(e: Event) => {
          e.preventDefault();
          void this.save();
        }}
      >
        <h2 id="title">${t(lang, this.upcoming ? "charger.dialog.title_next" : "charger.dialog.title")}</h2>
        ${this.upcoming ? html`<div class="info">${t(lang, "charger.dialog.next_info")}</div>` : nothing}
        <div class="two">
          <label
            >${t(lang, "charger.dialog.ready_date")}
            <input
              type="date"
              min=${ymd(today)}
              max=${last}
              .value=${this.readyDate}
              @input=${(e: Event) => {
                this.readyDate = (e.target as HTMLInputElement).value;
                this.dateChosen = true;
              }}
          /></label>
          <label
            >${t(lang, "charger.dialog.ready_by")}
            ${timeField(lang, this.readyBy, (v) => {
              this.readyBy = v;
              if (!this.dateChosen && this.readyBy) this.readyDate = nextDateOf(this.readyBy);
            })}</label
          >
        </div>
        <div class="two">
          <label
            >${t(lang, "charger.dialog.not_before")}
            ${timeField(lang, this.notBefore, (v) => (this.notBefore = v))}</label
          >
          <label
            >${t(lang, "charger.dialog.not_before_day")}
            <select
              .value=${this.notBeforeDay}
              ?disabled=${!this.notBefore}
              @change=${(e: Event) => (this.notBeforeDay = (e.target as HTMLSelectElement).value as Day)}
            >
              ${(["today", "tomorrow"] as const).map(
                (d) =>
                  html`<option value=${d} ?selected=${d === this.notBeforeDay}>
                    ${t(lang, `charger.dialog.${d}`, { date: dayLabel(d, loc) })}
                  </option>`,
              )}
            </select></label
          >
        </div>
        <div class="info ${window.bad ? "bad" : ""}">${window.text}</div>
        <div class="two">
          <label
            >${t(lang, soc ? "charger.dialog.goal_soc" : "charger.dialog.goal_kwh")}
            <span class="with-unit"
              ><input
                type="number"
                min=${soc ? 10 : 1}
                max=${soc ? 100 : 150}
                step=${soc ? 5 : 1}
                .value=${this.goal}
                @input=${(e: Event) => (this.goal = (e.target as HTMLInputElement).value)}
              /><span class="unit">${soc ? "%" : "kWh"}</span></span
            >
          </label>
        </div>
        ${soc
          ? nothing
          : html`<div class="quick">
              ${[10, 20, 40].map(
                (n) => html`<button
                  type="button"
                  class="chip ${String(n) === this.goal ? "on" : ""}"
                  @click=${() => (this.goal = String(n))}
                >
                  +${n} kWh
                </button>`,
              )}
            </div>`}
        ${this.current(lang, loc)}
        ${once ? html`<div class="info">${t(lang, "charger.dialog.date_once")}</div>` : nothing}
        <div class="info">${t(lang, "charger.dialog.replan")}</div>
        ${this.error ? html`<div class="note bad">${this.error}</div>` : nothing}
        <div class="actions">
          ${this.upcoming && this.charger?.next
            ? html`<button type="button" class="quiet forget" ?disabled=${this.busy} @click=${this.clearNext}>
                ${t(lang, "charger.dialog.clear_next")}
              </button>`
            : nothing}
          <button type="button" class="quiet" @click=${this.close}>
            ${t(lang, "charger.dialog.cancel")}
          </button>
          <button type="submit" class="main" ?disabled=${this.busy || window.bad}>
            ${t(lang, "charger.dialog.save")}
          </button>
        </div>
      </form>
    `;
  }

  static override styles = [
    theme,
    css`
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
        width: min(520px, calc(100vw - 24px));
        box-sizing: border-box;
        background: var(--z-card);
        border-radius: 16px;
        padding: 24px;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      h2 {
        margin: 0;
        font: 600 20px var(--z-font-head);
      }
      .two {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      label {
        display: grid;
        gap: 6px;
        font-size: 13px;
        color: var(--z-muted);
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
      .with-unit {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .unit {
        color: var(--z-muted);
        font-size: 14px;
      }
      .quick {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .chip {
        min-height: 40px;
        padding: 0 14px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        cursor: pointer;
      }
      .quick.current {
        margin: 0;
        align-items: center;
      }
      .amps {
        max-width: 110px;
      }
      .forget {
        margin-right: auto;
      }
      .chip.on {
        border: 2px solid var(--z-accent);
        background: var(--z-info-bg);
        color: var(--z-info-text);
        font-weight: 600;
      }
      .info {
        padding: 12px 14px;
        border-radius: 10px;
        background: var(--z-bg);
        color: var(--z-muted);
        font-size: 14px;
      }
      .info.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
      .note.bad {
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
        font-size: 14px;
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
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
