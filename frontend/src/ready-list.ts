// "Witgoed" (mock 19-12): every appliance in one list. Nothing planned: ZEPHYR's proposal (the same
// as in the plan dialog) and one click to plan it (mock 18-12, B). Planned: time and cost, with
// change, clear and start now. Running: progress. Waiting or failed: the reason.
import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { errorCode, errorText, type ApplianceView, type Preview } from "./api";
import { actionsOf, minutesLeft, reasonKey, toneOf } from "./appliances";
import { minutesTo, runProgress, savedOf } from "./overview-rules";
import { element } from "./define";
import { clock, euro } from "./format";
import { t, type Lang } from "./i18n";
import { kindBadge } from "./kinds";
import { theme } from "./theme";
import type { Hass } from "./types";
import { localeOf } from "./prefs";

/** A proposal is asked again after this long, or once its start has passed. */
export const PROPOSAL_MAX_AGE_MS = 15 * 60_000;
/** A proposal whose start has passed (ZEPHYR's *start now* begins at the current quarter) is asked
 * again only after this long: at once asked it again on every snapshot, and the card blinked. Control
 * keeps ZEPHYR's answer as long. */
export const PROPOSAL_PASSED_RETRY_MS = 5 * 60_000;
const CHECK_EVERY_MS = 60_000;

export type Proposal =
  | { kind: "asking" }
  | { kind: "none" }
  | { kind: "error"; text: string; at: number }
  | { kind: "ok"; preview: Preview; at: number };

/** Whether a proposal must be asked (again): none yet, too old, or its start has passed. A refusal
 * of ZEPHYR is asked again after the same 15 minutes, not at once: at once made the card blink
 * between *asking* and *no proposal* with every change in Home Assistant. */
export function stale(p: Proposal | undefined, nowMs: number): boolean {
  if (!p) return true;
  if (p.kind === "asking" || p.kind === "none") return false;
  if (nowMs - p.at >= PROPOSAL_MAX_AGE_MS) return true;
  if (p.kind === "error") return false;
  const start = p.preview.start ? Date.parse(p.preview.start) : NaN;
  return !Number.isNaN(start) && start <= nowMs && nowMs - p.at >= PROPOSAL_PASSED_RETRY_MS;
}

/** The appliances with nothing planned or running, for a proposal. Also in *Plan only* (taken over
 * from ZEPHYR starts there): ZEPHYR plans it and you see what it saves; Control does not start it. */
export function readyToPlan(appliances: ApplianceView[]): ApplianceView[] {
  return appliances.filter((a) => (a.mode === "control" || a.mode === "shadow") && (a.state === "idle" || a.state === "done"));
}

@element("zephyr-control-ready")
export class ReadyList extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) language: Lang = "en";
  /** All appliances; those with nothing planned get a proposal. */
  @property({ attribute: false }) appliances: ApplianceView[] = [];
  @property({ type: Boolean, reflect: true }) dark = false;

  @state() private proposals = new Map<string, Proposal>();
  @state() private busy = "";
  @state() private error = "";
  private timer?: number;
  /** Proposals being asked; the one shown stays until the new answer is in (no blinking). */
  private asking = new Set<string>();

  private get locale(): string {
    return localeOf(this.hass, this.language);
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
    // New appliances (a snapshot), or hass for the first time; not every change of a state in HA.
    if (changed.has("appliances") || (changed.has("hass") && !changed.get("hass"))) this.refresh();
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
    for (const a of readyToPlan(this.appliances)) {
      const current = this.proposals.get(a.id);
      if (this.asking.has(a.id) || !stale(current, now)) continue;
      this.asking.add(a.id);
      if (current?.kind !== "ok") this.set(a.id, { kind: "asking" });
      void this.hass
        .callWS<Preview>({ type: "zephyr_control/plan_preview", appliance_id: a.id, earliest: null, done_by: null, runs: 1 })
        .finally(() => this.asking.delete(a.id))
        // No answer (an older Control or ZEPHYR): no proposal, the plan dialog still works.
        .then((preview) => this.set(a.id, preview ? { kind: "ok", preview, at: Date.now() } : { kind: "none" }))
        .catch((err: unknown) =>
          this.set(
            a.id,
            errorCode(err) === "preview_unsupported"
              ? { kind: "none" }
              : { kind: "error", text: errorText(err), at: Date.now() },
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

  private duration(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h ? t(this.language, "overview.hm", { h, m }) : t(this.language, "overview.m", { m });
  }

  private async act(a: ApplianceView, key: string): Promise<void> {
    if (!this.hass?.callWS) return;
    this.busy = a.id;
    this.error = "";
    try {
      await this.hass.callWS({ type: `zephyr_control/${key}`, appliance_id: a.id });
    } catch (err) {
      this.error = t(this.language, "failed", { error: `${a.name}: ${errorText(err)}` });
    } finally {
      this.busy = "";
    }
  }

  private chip(lang: Lang, a: ApplianceView): TemplateResult {
    const shadow = a.mode === "shadow" && a.state !== "shadow";
    const text = `${t(lang, `state.${a.state}`)}${shadow && a.state === "planned" ? ` · ${t(lang, "ready.plan_only")}` : ""}`;
    const tone = a.state === "planned" && shadow ? "warn" : toneOf(a.state);
    return html`<span class="chip ${tone}">${text}</span>`;
  }

  /** A running, planned, waiting or failed appliance: what it does and what you can do. */
  private busyRow(lang: Lang, a: ApplianceView): TemplateResult {
    const loc = this.locale;
    const nowMs = Date.now();
    const parts: string[] = [];
    let extra: TemplateResult | typeof nothing = nothing;
    if (a.state === "running" || a.state === "starting") {
      const left = minutesTo(a.planned_finish, nowMs);
      if (a.planned_finish) parts.push(t(lang, "overview.ready_at", { time: clock(a.planned_finish, loc) ?? "" }));
      if (left !== null) parts.push(t(lang, "overview.left", { time: this.duration(left) }));
      const pct = runProgress(a, nowMs);
      if (pct !== null) extra = html`<div class="track"><div class="fill" style="width:${pct}%"></div></div>`;
    } else {
      const start = a.planned_start ?? a.window_start;
      const end = a.planned_finish ?? a.window_end;
      if (start && end) parts.push(`${clock(start, loc)} – ${clock(end, loc)}`);
      if (a.cost_eur !== null) parts.push(euro(a.cost_eur, loc));
      const saved = savedOf(a);
      if (saved !== null) parts.push(t(lang, "ready.saves", { value: euro(saved, loc) }));
      if (a.done_by) parts.push(t(lang, "ready.ready_by", { time: a.done_by }));
      const reason = reasonKey(a.reason);
      if (reason && (a.state === "waiting" || a.state === "failed")) {
        const left = a.state === "waiting" ? minutesLeft(a.start_deadline, nowMs) : null;
        extra = html`<span class="reason ${a.state === "failed" ? "bad" : "warn"}"
          >${t(lang, `reason.${reason}`)}${left !== null ? ` ${t(lang, "left", { minutes: left })}` : ""}</span
        >`;
      }
    }
    const keys = actionsOf(a.state).filter((k) => !(k === "start_now" && a.mode === "shadow"));
    const busy = this.busy !== "";
    return html`<div class="row">
      ${kindBadge(a.kind, 32)}
      <div class="what">
        <span class="name"><b>${a.name}</b>${this.chip(lang, a)}</span>
        ${parts.length ? html`<span class="muted small">${parts.join(" · ")}</span>` : nothing}
        ${extra}
      </div>
      <div class="buttons">
        ${keys.includes("start_now")
          ? html`<button ?disabled=${busy} @click=${() => void this.act(a, "start_now")}>${t(lang, "button.start_now")}</button>`
          : nothing}
        ${keys.includes("cancel")
          ? html`<button class="quiet" ?disabled=${busy} @click=${() => void this.act(a, "cancel")}>${t(lang, "dialog.clear_plan")}</button>`
          : nothing}
        ${keys.includes("plan")
          ? html`<button ?disabled=${busy} @click=${() => this.other(a)}>${t(lang, a.state === "planned" ? "ready.change" : "button.plan")}</button>`
          : nothing}
      </div>
    </div>`;
  }

  private row(lang: Lang, a: ApplianceView): TemplateResult {
    if (!["idle", "done"].includes(a.state)) return this.busyRow(lang, a);
    const p = this.proposals.get(a.id);
    const loc = this.locale;
    let text: string;
    let start: string | null = null;
    if (a.mode === "control" && a.start_unavailable) {
      text = t(lang, "ready.start_unavailable");
    } else if (p?.kind === "ok" && p.preview.start) {
      start = clock(p.preview.start, loc);
      const parts = [`${start} – ${clock(p.preview.finish, loc) ?? "?"}`];
      if (p.preview.cost_eur !== null) parts.push(euro(p.preview.cost_eur, loc));
      if (a.mode === "shadow") parts.push(t(lang, "ready.plan_only"));
      text = t(lang, "ready.proposal", { plan: parts.join(" · ") });
    } else if (p?.kind === "error") {
      text = t(lang, "ready.no_proposal_why", { why: p.text });
    } else if (p?.kind === "none" || (p?.kind === "ok" && !p.preview.start)) {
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
    const ok = readyToPlan(this.appliances).filter((a) => {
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
      .name {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
      }
      .chip {
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 12px;
        white-space: nowrap;
        background: var(--z-track);
      }
      .chip.good {
        background: var(--z-good-bg);
        color: var(--z-good-text);
      }
      .chip.info {
        background: var(--z-info-bg);
        color: var(--z-info-text);
      }
      .chip.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .chip.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
      .track {
        height: 6px;
        max-width: 360px;
        margin-top: 4px;
        border-radius: 3px;
        background: var(--z-track);
      }
      .fill {
        height: 100%;
        border-radius: 3px;
        background: var(--z-ok);
      }
      .reason {
        margin-top: 4px;
        padding: 6px 10px;
        border-radius: 8px;
        font-size: 13px;
      }
      .reason.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .reason.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
      button.quiet {
        border: 0;
        background: none;
        color: var(--z-bad-text);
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
