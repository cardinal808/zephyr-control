// The EVCC card in the tab *Laadpaal* (OPDRACHT-control-ui-evcc, mock approved 12-12): EVCC's
// state and plan, the power now, grid conflicts, the saving and warnings. No controls: EVCC steers.
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import type { EvccView } from "./api";
import { hhmmOf, kw, kwh } from "./charger-rules";
import { element } from "./define";
import { evccChip, evccModeKey, evccNotes, evccWindows } from "./evcc-rules";
import { euro } from "./format";
import { t, type Lang } from "./i18n";
import { kindBadge } from "./kinds";
import { theme } from "./theme";
import type { Hass } from "./types";
import { localeOf } from "./prefs";

/** "01:00 – 04:00" or "nu – 01:30" for a window that already runs. */
export function windowText(w: { start: string; end: string }, nowMs: number, nowWord: string): string {
  const from = Date.parse(w.start) <= nowMs ? nowWord : (hhmmOf(w.start) ?? "");
  return `${from} – ${hhmmOf(w.end) ?? ""}`;
}

@element("zephyr-control-evcc")
export class ZephyrControlEvcc extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) language: Lang = "en";
  @property({ attribute: false }) evcc: EvccView | null = null;
  @property({ attribute: false }) now = "";
  @property({ type: Boolean, reflect: true }) dark = false;
  /** A row in *Laden* on the overview (mock 20-12): the details open by tapping it. */
  @property({ type: Boolean, reflect: true }) compact = false;

  @state() private open = false;

  private get locale(): string {
    return localeOf(this.hass, this.language);
  }

  override render(): TemplateResult | typeof nothing {
    const e = this.evcc;
    if (!e) return nothing;
    const lang = this.language;
    const loc = this.locale;
    const nowMs = Date.parse(this.now || new Date().toISOString());
    const chip = evccChip(e);
    const sub: string[] = [];
    if (e.state === "unreachable") sub.push(t(lang, "evcc.no_answer"));
    else {
      sub.push(t(lang, "evcc.steers_itself"));
      const mk = evccModeKey(e.evcc_mode);
      if (mk) {
        const text = t(lang, mk);
        sub.push(t(lang, "evcc.mode_is", { mode: text === mk ? (e.evcc_mode ?? "") : text }));
      }
      if (e.connected) sub.push(t(lang, "evcc.car_connected"));
    }
    const windows = evccWindows(e).filter((w) => Date.parse(w.end) > nowMs);
    const plan = windows.map((w) => windowText(w, nowMs, t(lang, "evcc.now_word"))).join(` ${t(lang, "charger.and")} `);
    const ready = hhmmOf(e.plan_time);
    const saving = e.feedback?.saving_eur;
    const stats: [string, string, boolean][] = [];
    if (e.state !== "unreachable" && (e.charging || e.connected)) stats.push([t(lang, "evcc.power_now"), kw(e.power_w ?? 0, loc) ?? "", false]);
    if (ready && windows.length) stats.push([t(lang, "evcc.ready"), ready, false]);
    if (saving != null && saving > 0) stats.push([t(lang, "evcc.saved"), euro(saving, loc), true]);
    if (this.compact) {
      const line = [...sub];
      if (plan) line.push(t(lang, "charger.row.charges", { time: plan }));
      const notes = evccNotes(e);
      return html`<button
          type="button"
          class="what"
          aria-expanded=${this.open ? "true" : "false"}
          @click=${() => (this.open = !this.open)}
        >
          ${kindBadge("charger", 32)}
          <span class="lines">
            <span class="name"><b>${e.name}</b><span class="chip ${chip.tone}">${t(lang, chip.key)}</span></span>
            <span class="muted small">${line.join(" · ")}</span>
          </span>
        </button>
        ${notes
          .filter((n) => n.tone !== "info")
          .map((n) => html`<div class="note ${n.tone}">${t(lang, n.key)}</div>`)}
        ${this.open
          ? html`<div class="details">
              ${stats.length
                ? html`<div class="stats">
                    ${stats.map(
                      ([l, v, good]) => html`<div class="stat"><span class="muted small">${l}</span><span class="value ${good ? "good" : ""}">${v}</span></div>`,
                    )}
                  </div>`
                : nothing}
              ${(e.conflicts ?? []).map(
                (c) => html`<div class="note warn">
                  ${t(lang, "evcc.note.grid_limit", { from: hhmmOf(c.start) ?? "", to: hhmmOf(c.end) ?? "" })}
                </div>`,
              )}
              ${notes.filter((n) => n.tone === "info").map((n) => html`<div class="note">${t(lang, n.key)}</div>`)}
              ${e.state === "no_car" ? html`<span class="muted small">${t(lang, "evcc.no_car")}</span>` : nothing}
              ${e.state !== "unreachable" ? html`<span class="muted small">${t(lang, "evcc.not_steered")}</span>` : nothing}
            </div>`
          : nothing}`;
    }
    return html`<section class="card">
      <div class="head">
        ${kindBadge("charger")}
        <div class="title">
          <h2>${e.name}</h2>
          <span class="muted small">${sub.join(" · ")}</span>
        </div>
        <span class="chip ${chip.tone}">${t(lang, chip.key)}</span>
      </div>
      ${evccNotes(e)
        .filter((n) => n.tone !== "info")
        .map((n) => html`<div class="note ${n.tone}">${t(lang, n.key)}</div>`)}
      ${plan
        ? html`<div class="window">
            <span class="muted small">${t(lang, "evcc.charges")}</span>
            <span class="big">${plan}${e.planned_kwh != null ? ` · ${kwh(e.planned_kwh, loc)}` : ""}</span>
          </div>`
        : nothing}
      ${stats.length
        ? html`<div class="stats">
            ${stats.map(
              ([l, v, good]) => html`<div class="stat"><span class="muted small">${l}</span><span class="value ${good ? "good" : ""}">${v}</span></div>`,
            )}
          </div>`
        : nothing}
      ${(e.conflicts ?? []).map(
        (c) => html`<div class="note warn">
          ${t(lang, "evcc.note.grid_limit", { from: hhmmOf(c.start) ?? "", to: hhmmOf(c.end) ?? "" })}
        </div>`,
      )}
      ${evccNotes(e)
        .filter((n) => n.tone === "info")
        .map((n) => html`<div class="note">${t(lang, n.key)}</div>`)}
      ${e.state === "no_car" ? html`<span class="muted small">${t(lang, "evcc.no_car")}</span>` : nothing}
      ${e.state !== "unreachable" ? html`<span class="muted small">${t(lang, "evcc.not_steered")}</span>` : nothing}
    </section>`;
  }

  static override styles = [
    theme,
    css`
      :host {
        display: block;
        min-width: 0;
      }
      .card {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 16px 18px;
        display: grid;
        gap: 12px;
        color: var(--z-text);
        font-family: var(--z-font);
      }
      .head {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .title {
        flex: 1;
        display: grid;
        gap: 2px;
        min-width: 0;
      }
      h2 {
        margin: 0;
        font-size: 17px;
        font-weight: 600;
      }
      .chip {
        padding: 4px 12px;
        border-radius: 999px;
        background: var(--z-track);
        font-size: 13px;
        font-weight: 500;
        white-space: nowrap;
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
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
      }
      .window {
        display: grid;
        gap: 2px;
      }
      .big {
        font: 600 26px var(--z-font-head);
      }
      .stats {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 24px;
      }
      .stat {
        display: grid;
        gap: 2px;
      }
      .value {
        font-size: 17px;
        font-weight: 600;
      }
      .good {
        color: var(--z-good-text);
      }
      .note {
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-info-bg);
        color: var(--z-info-text);
        font-size: 14px;
      }
      .note.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .note.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
          :host([compact]) {
        display: grid;
        gap: 8px;
        padding: 10px 0;
        border-top: 1px solid var(--z-border);
        color: var(--z-text);
        font-family: var(--z-font);
      }
      button.what {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        padding: 0;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .lines {
        display: grid;
        gap: 2px;
        min-width: 0;
        flex: 1;
      }
      .name {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
      }
      .name b {
        font-weight: 600;
      }
      .name .chip {
        padding: 3px 10px;
        font-size: 12px;
      }
      .details {
        margin-left: 44px;
        padding: 12px 14px;
        border-radius: 12px;
        border: 1px solid var(--z-border);
        background: var(--z-bg);
        display: grid;
        gap: 10px;
      }
      @media (max-width: 600px) {
        .details {
          margin-left: 0;
        }
      }
`,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    "zephyr-control-evcc": ZephyrControlEvcc;
  }
}
