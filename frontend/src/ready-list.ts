// "Klaar om te plannen" (mock 18-12, voorstel B): the appliances with nothing planned, each with
// ZEPHYR's proposal (the same proposal the plan dialog shows) and one click to plan it.
import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { errorCode, errorText, type ApplianceView, type Preview } from "./api";
import { element } from "./define";
import { clock, euro } from "./format";
import { t, type Lang } from "./i18n";
import { kindBadge } from "./kinds";
import { theme } from "./theme";
import type { Hass } from "./types";

/** A proposal is asked again after this long, or once its start has passed. */
export const PROPOSAL_MAX_AGE_MS = 15 * 60_000;
const CHECK_EVERY_MS = 60_000;

export type Proposal =
  | { kind: "asking" }
  | { kind: "none" }
  | { kind: "error"; text: string }
  | { kind: "ok"; preview: Preview; at: number };

/** Whether a proposal must be asked (again): none yet, too old, or its start has passed. */
export function stale(p: Proposal | undefined, nowMs: number): boolean {
  if (!p) return true;
  if (p.kind === "asking" || p.kind === "none") return false;
  if (p.kind === "error") return true;
  if (nowMs - p.at >= PROPOSAL_MAX_AGE_MS) return true;
  const start = p.preview.start ? Date.parse(p.preview.start) : NaN;
  return !Number.isNaN(start) && start <= nowMs;
}

/** The appliances in this list: nothing planned or running. Also in *Plan only* (taken over from
 * ZEPHYR starts there): ZEPHYR plans it and you see what it saves; Control just does not start it. */
export function readyToPlan(appliances: ApplianceView[]): ApplianceView[] {
  return appliances.filter((a) => (a.mode === "control" || a.mode === "shadow") && (a.state === "idle" || a.state === "done"));
}

@element("zephyr-control-ready")
export class ReadyList extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) language: Lang = "en";
  @property({ attribute: false }) appliances: ApplianceView[] = [];
  @property({ type: Boolean, reflect: true }) dark = false;

  @state() private proposals = new Map<string, Proposal>();
  @state() private busy = "";
  @state() private error = "";
  private timer?: number;

  private get locale(): string {
    return this.hass?.locale?.language ?? this.hass?.language ?? this.language;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.timer = window.setInterval(() => this.refresh(), CHECK_EVERY_MS);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.clearInterval(this.timer);
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has("appliances") || changed.has("hass")) this.refresh();
  }

  private set(id: string, p: Proposal): void {
    const next = new Map(this.proposals);
    next.set(id, p);
    this.proposals = next;
  }

  /** Ask ZEPHYR's proposal for every appliance whose proposal is missing or stale. */
  private refresh(): void {
    if (!this.hass?.callWS) return;
    const now = Date.now();
    for (const a of this.appliances) {
      if (!stale(this.proposals.get(a.id), now)) continue;
      this.set(a.id, { kind: "asking" });
      void this.hass
        .callWS<Preview>({ type: "zephyr_control/plan_preview", appliance_id: a.id, earliest: null, done_by: null, runs: 1 })
        .then((preview) => this.set(a.id, { kind: "ok", preview, at: Date.now() }))
        .catch((err: unknown) =>
          this.set(
            a.id,
            errorCode(err) === "preview_unsupported" ? { kind: "none" } : { kind: "error", text: errorText(err) },
          ),
        );
    }
  }

  private async plan(list: ApplianceView[]): Promise<void> {
    if (!this.hass?.callWS) return;
    this.busy = list.length > 1 ? "all" : list[0].id;
    this.error = "";
    const failed: string[] = [];
    for (const a of list) {
      try {
        await this.hass.callWS({ type: "zephyr_control/plan", appliance_id: a.id, earliest: null, done_by: null, runs: 1 });
      } catch (err) {
        failed.push(`${a.name}: ${errorText(err)}`);
      }
    }
    if (failed.length) this.error = t(this.language, "failed", { error: failed.join("; ") });
    this.busy = "";
  }

  private other(a: ApplianceView): void {
    this.dispatchEvent(new CustomEvent("plan-appliance", { detail: { id: a.id }, bubbles: true, composed: true }));
  }

  private row(lang: Lang, a: ApplianceView): TemplateResult {
    const p = this.proposals.get(a.id);
    const loc = this.locale;
    let text: string;
    let start: string | null = null;
    if (p?.kind === "ok" && p.preview.start) {
      start = clock(p.preview.start, loc);
      const parts = [`${start} – ${clock(p.preview.finish, loc) ?? "?"}`];
      if (p.preview.cost_eur !== null) parts.push(euro(p.preview.cost_eur, loc));
      if (a.mode === "shadow") parts.push(t(lang, "ready.plan_only"));
      text = t(lang, "ready.proposal", { plan: parts.join(" · ") });
    } else if (p?.kind === "none" || p?.kind === "error" || (p?.kind === "ok" && !p.preview.start)) {
      text = t(lang, "ready.no_proposal");
    } else text = t(lang, "ready.asking");
    const busy = this.busy !== "";
    return html`<div class="row">
      ${kindBadge(a.kind, 32)}
      <div class="what">
        <b>${a.name}</b>
        <span class="muted small">${text}</span>
      </div>
      <div class="buttons">
        ${start
          ? html`<button ?disabled=${busy} @click=${() => this.other(a)}>${t(lang, "ready.other")}</button>
              <button class="main" ?disabled=${busy} @click=${() => void this.plan([a])}>
                ${t(lang, "ready.plan_at", { time: start })}
              </button>`
          : html`<button class="main" ?disabled=${busy} @click=${() => this.other(a)}>${t(lang, "button.plan")}</button>`}
      </div>
    </div>`;
  }

  override render(): TemplateResult | typeof nothing {
    const lang = this.language;
    if (!this.appliances.length) return nothing;
    const ok = this.appliances.filter((a) => {
      const p = this.proposals.get(a.id);
      return p?.kind === "ok" && p.preview.start;
    });
    const costs = ok.map((a) => {
      const p = this.proposals.get(a.id);
      return p?.kind === "ok" ? p.preview.cost_eur : null;
    });
    const total = costs.every((c) => c !== null) ? costs.reduce<number>((s, c) => s + (c ?? 0), 0) : null;
    return html`<section class="card">
      <div class="head">
        <h2>${t(lang, "ready.title")}</h2>
        ${ok.length > 1
          ? html`<button class="main" ?disabled=${this.busy !== ""} @click=${() => void this.plan(ok)}>
              ${total !== null
                ? t(lang, "ready.all_cost", { cost: euro(total, this.locale) })
                : t(lang, "ready.all")}
            </button>`
          : nothing}
      </div>
      ${this.appliances.map((a) => this.row(lang, a))}
      ${this.error ? html`<div class="note bad">${this.error}</div>` : nothing}
    </section>`;
  }

  static override styles = [
    theme,
    css`
      :host {
        display: block;
      }
      .card {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 16px 18px;
        display: grid;
        gap: 4px;
        color: var(--z-text);
        font-family: var(--z-font);
      }
      .head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 12px;
        padding-bottom: 8px;
      }
      h2 {
        margin: 0;
        flex: 1;
        font-size: 17px;
        font-weight: 600;
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px 12px;
        padding: 10px 0;
        border-top: 1px solid var(--z-border);
      }
      .what {
        display: grid;
        gap: 2px;
        flex: 1 1 200px;
        min-width: 0;
      }
      .what b {
        font-weight: 600;
      }
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
        font-variant-numeric: tabular-nums;
      }
      .buttons {
        display: flex;
        gap: 8px;
        margin-left: auto;
      }
      button {
        min-height: 40px;
        padding: 0 16px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        cursor: pointer;
        white-space: nowrap;
      }
      button.main {
        border: 0;
        background: var(--z-accent);
        color: var(--z-on-accent);
        font-weight: 600;
      }
      button:disabled {
        opacity: 0.6;
        cursor: default;
      }
      .note {
        margin-top: 6px;
        padding: 10px 12px;
        border-radius: 10px;
        font-size: 14px;
      }
      .note.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
    `,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    "zephyr-control-ready": ReadyList;
  }
}
