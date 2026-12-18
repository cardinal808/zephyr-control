// The dialog *Plan* (mock C8): not before, ready by, how many times, and ZEPHYR's proposal.
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import {
  errorCode,
  errorText,
  type ApplianceView,
  type PlanRequest,
  type Preview,
} from "./api";
import { actionsOf } from "./appliances";
import { element } from "./define";
import { clock, euro, number } from "./format";
import { t, type Lang } from "./i18n";
import { theme } from "./theme";
import type { Hass } from "./types";

type PreviewState =
  | { kind: "asking" }
  | { kind: "none" }
  | { kind: "error"; text: string }
  | { kind: "ok"; preview: Preview };

@element("zephyr-control-plan-dialog")
export class PlanDialog extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) appliance?: ApplianceView;
  @property({ attribute: false }) language: Lang = "en";
  @property({ type: Boolean, reflect: true }) dark = false;

  @state() private earliest = "";
  @state() private doneBy = "";
  @state() private runs = 1;
  @state() private preview: PreviewState = { kind: "asking" };
  @state() private busy = false;
  @state() private error = "";
  private seq = 0;
  private timer?: number;

  private onKey = (e: KeyboardEvent): void => {
    if (e.key === "Escape") this.close();
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.doneBy = this.appliance?.done_by ?? "";
    this.addEventListener("keydown", this.onKey);
    this.ask();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("keydown", this.onKey);
    window.clearTimeout(this.timer);
  }

  override firstUpdated(): void {
    this.renderRoot.querySelector("input")?.focus();
  }

  private request(): PlanRequest {
    return {
      appliance_id: this.appliance?.id ?? "",
      earliest: this.earliest || null,
      done_by: this.doneBy || null,
      runs: this.runs,
    };
  }

  /** Ask ZEPHYR for a proposal, 300 ms after the last change; older answers are dropped. */
  private ask(): void {
    window.clearTimeout(this.timer);
    if (this.preview.kind === "none") return; // ZEPHYR has no preview: do not ask again
    this.preview = { kind: "asking" };
    this.timer = window.setTimeout(async () => {
      const seq = ++this.seq;
      try {
        const preview = await this.hass!.callWS!<Preview>({
          type: "zephyr_control/plan_preview",
          ...this.request(),
        });
        if (seq === this.seq) this.preview = { kind: "ok", preview };
      } catch (err) {
        if (seq !== this.seq) return;
        this.preview =
          errorCode(err) === "preview_unsupported"
            ? { kind: "none" }
            : { kind: "error", text: errorText(err) };
      }
    }, 300);
  }

  private async plan(): Promise<void> {
    this.busy = true;
    this.error = "";
    try {
      await this.hass!.callWS!({ type: "zephyr_control/plan", ...this.request() });
      this.close();
    } catch (err) {
      this.error = t(this.language, "failed", { error: errorText(err) });
    } finally {
      this.busy = false;
    }
  }

  /** The overview has no appliance cards any more (18-12): start now and clearing the plan live here. */
  private extra(a: ApplianceView): TemplateResult | typeof nothing {
    const keys = actionsOf(a.state).filter((k) => k !== "plan");
    if (!keys.length) return nothing;
    return html`<div class="extra">
      ${keys.map(
        (k) => html`<button
          class=${k === "cancel" ? "danger" : "plain"}
          ?disabled=${this.busy}
          @click=${() => void this.act(k)}
        >
          ${t(this.language, k === "cancel" ? "dialog.clear_plan" : `button.${k}`)}
        </button>`,
      )}
    </div>`;
  }

  private async act(key: string): Promise<void> {
    this.busy = true;
    this.error = "";
    try {
      await this.hass!.callWS!({ type: `zephyr_control/${key}`, appliance_id: this.appliance?.id ?? "" });
      this.close();
    } catch (err) {
      this.error = t(this.language, "failed", { error: errorText(err) });
    } finally {
      this.busy = false;
    }
  }

  private close(): void {
    this.dispatchEvent(new CustomEvent("closed", { bubbles: true, composed: true }));
  }

  private get locale(): string {
    return this.hass?.locale?.language ?? this.hass?.language ?? this.language;
  }

  override render(): TemplateResult {
    const lang = this.language;
    const a = this.appliance;
    if (!a) return html``;
    return html`
      <div class="scrim" @click=${this.close}></div>
      <div class="box" role="dialog" aria-modal="true" aria-labelledby="title">
        <h2 id="title">${t(lang, "dialog.title", { name: a.name })}</h2>
        <div class="two">
          <label
            >${t(lang, "dialog.earliest")}
            <input
              type="time"
              .value=${this.earliest}
              @change=${(e: Event) => {
                this.earliest = (e.target as HTMLInputElement).value;
                this.ask();
              }}
            />${this.earliest ? nothing : html`<span class="hint">${t(lang, "dialog.earliest_hint")}</span>`}</label
          >
          <label
            >${t(lang, "dialog.done_by")}
            <input
              type="time"
              .value=${this.doneBy}
              @change=${(e: Event) => {
                this.doneBy = (e.target as HTMLInputElement).value;
                this.ask();
              }}
            />${this.doneBy ? nothing : html`<span class="hint">${t(lang, "dialog.done_by_hint")}</span>`}</label
          >
        </div>
        <label
          >${t(lang, "dialog.runs")}
          <select
            @change=${(e: Event) => {
              this.runs = Number((e.target as HTMLSelectElement).value);
              this.ask();
            }}
          >
            ${[1, 2, 3, 4, 5].map(
              (n) =>
                html`<option value=${n} ?selected=${n === this.runs}>
                  ${t(lang, "dialog.run_n", { n })}${n === 1
                    ? this.learned(a)
                    : ""}
                </option>`,
            )}
          </select>
        </label>
        ${this.proposal()}
        ${this.error ? html`<div class="note bad">${this.error}</div>` : nothing}
        ${this.extra(a)}
        <div class="actions">
          <button class="quiet" @click=${this.close}>
            ${t(lang, "dialog.cancel")}
          </button>
          <button class="main" ?disabled=${this.busy} @click=${this.plan}>
            ${this.planLabel()}
          </button>
        </div>
      </div>
    `;
  }

  private learned(a: ApplianceView): string {
    const p = a.profile;
    if (!p) return "";
    const parts: string[] = [];
    if (p.duration_min !== null)
      parts.push(t(this.language, "dialog.minutes", { n: p.duration_min }));
    if (p.energy_kwh !== null)
      parts.push(
        t(this.language, "dialog.kwh", { n: number(p.energy_kwh, this.locale, 1) }),
      );
    return parts.length
      ? ` (${t(this.language, "dialog.learned", { what: parts.join(", ") })})`
      : "";
  }

  /** *Plannen om 13:00* when ZEPHYR proposed a start, so the button says what it does. */
  private planLabel(): string {
    const p = this.preview;
    const start = p.kind === "ok" ? clock(p.preview.start, this.locale) : null;
    return start ? t(this.language, "dialog.plan_at", { time: start }) : t(this.language, "dialog.plan");
  }

  private proposal(): TemplateResult | typeof nothing {
    const lang = this.language;
    const p = this.preview;
    if (p.kind === "none") return nothing;
    if (p.kind === "asking")
      return html`<div class="proposal muted">${t(lang, "dialog.asking")}</div>`;
    if (p.kind === "error")
      return html`<div class="note bad">${t(lang, "failed", { error: p.text })}</div>`;
    const v = p.preview;
    const start = clock(v.start, this.locale);
    const finish = clock(v.finish, this.locale);
    const cheaper =
      v.cost_eur !== null && v.cost_now_eur !== null && v.cost_now_eur > v.cost_eur
        ? v.cost_now_eur - v.cost_eur
        : null;
    const notes: string[] = [];
    if (v.solar_share !== null && v.solar_share >= 0.05)
      notes.push(t(lang, "dialog.solar", { pct: Math.round(v.solar_share * 100) }));
    if (cheaper !== null)
      notes.push(t(lang, "dialog.cheaper", { amount: euro(cheaper, this.locale) }));
    return html`<div class="proposal">
      <span class="muted small">${t(lang, "dialog.proposal")}</span>
      <div class="stats">
        ${start ? stat(t(lang, "label.start"), start) : nothing}
        ${finish ? stat(t(lang, "label.finish"), finish) : nothing}
        ${v.cost_eur !== null
          ? stat(t(lang, "label.cost"), euro(v.cost_eur, this.locale))
          : nothing}
      </div>
      ${!v.reachable && this.doneBy
        ? html`<span class="warn-text"
            >${t(lang, "dialog.unreachable", { time: this.doneBy })}</span
          >`
        : notes.length
          ? html`<span class="good-text">${notes.join("; ")}.</span>`
          : nothing}
    </div>`;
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
      .proposal {
        background: var(--z-bg);
        border-radius: 12px;
        padding: 14px 16px;
        display: grid;
        gap: 10px;
      }
      .stats {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 28px;
      }
      .stat {
        display: grid;
        gap: 2px;
      }
      .value {
        font-size: 18px;
        font-weight: 600;
      }
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
      }
      .hint {
        font-size: 12px;
        color: var(--z-muted);
      }
      .good-text {
        font-size: 14px;
        color: var(--z-good-text);
      }
      .warn-text {
        font-size: 14px;
        color: var(--z-warn-text);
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
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
      }
      .extra {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        padding-top: 12px;
        border-top: 1px solid var(--z-border);
      }
      button.plain,
      button.danger {
        background: none;
        border: 1px solid var(--z-border);
        color: var(--z-text);
      }
      button.danger {
        color: var(--z-bad-text);
      }
      button {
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

function stat(label: string, value: string): TemplateResult {
  return html`<div class="stat">
    <span class="muted small">${label}</span><span class="value">${value}</span>
  </div>`;
}
