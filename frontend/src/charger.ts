// The tab *Laadpaal* (mock C8): power now, the four modes, the session (ready by + goal, Adjust),
// the messages in plain language, progress and costs, and the plan's blocks on the 24-hour bar.
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { errorText, type ChargerView, type Snapshot } from "./api";
import { setMode } from "./charger-control";
import "./charger-dialog";
import {
  MODES,
  chargerTone,
  chipKey,
  hhmmOf,
  kw,
  kwh,
  markOf,
  notesOf,
  progressOf,
  spansOf,
} from "./charger-rules";
import { element } from "./define";
import { clock, euro, hhmm } from "./format";
import { t, type Lang } from "./i18n";
import { theme } from "./theme";
import type { Hass } from "./types";

const PLUG = html`<svg class="icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4" y="3" width="11" height="18" rx="2" /><path d="M7 7h5" /><path d="M10.5 10 8 14h3l-2 4" /><path d="M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-2-2" /></svg>`;

@element("zephyr-control-charger")
export class ChargerCard extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) language: Lang = "en";
  @property({ attribute: false }) data: Snapshot | null = null;
  @property({ attribute: false }) charger: ChargerView | null = null;
  @property({ type: Boolean, reflect: true }) dark = false;

  @state() private busy = false;
  @state() private error = "";
  @state() private adjusting = false;
  /** The mode just chosen, shown at once until Control confirms it. */
  @state() private chosen: string | null = null;

  private get locale(): string {
    return this.hass?.locale?.language ?? this.hass?.language ?? this.language;
  }

  override willUpdate(changed: Map<string, unknown>): void {
    if (changed.has("charger") && this.chosen && this.charger?.mode === this.chosen)
      this.chosen = null;
  }

  private async mode(m: string): Promise<void> {
    if (!this.hass || !this.charger) return;
    this.busy = true;
    this.error = "";
    this.chosen = m;
    try {
      await setMode(this.hass, this.charger.id, m);
    } catch (err) {
      this.chosen = null;
      this.error = t(this.language, "failed", { error: errorText(err) });
    } finally {
      this.busy = false;
    }
  }

  override render(): TemplateResult {
    const c = this.charger;
    const d = this.data;
    if (!c || !d) return html``;
    const lang = this.language;
    const loc = this.locale;
    const session = c.state !== "idle";
    const sub = session
      ? c.connected_at
        ? t(lang, "charger.connected_at", { time: clock(c.connected_at, loc) ?? "" })
        : null
      : c.last_session?.energy_kwh != null
        ? t(lang, "charger.last_session", {
            energy: kwh(c.last_session.energy_kwh, loc) ?? "",
            time: clock(c.last_session.finished_at ?? null, loc) ?? "",
          })
        : null;
    const active = c.state === "blocked" ? this.chosen : (this.chosen ?? c.mode);
    const power = kw(c.power_w, loc);
    const pct = progressOf(c);
    const spans = spansOf(d.now, d.horizon_end, c.blocks);
    const goalMark = markOf(d.now, d.horizon_end, c.ready_by);
    const ready = hhmmOf(c.ready_by) ?? c.default_ready_by ?? null;
    return html`
      <section class="card">
        <div class="head">
          ${PLUG}
          <div class="title">
            <h2>${c.name}</h2>
            ${sub ? html`<span class="muted small">${sub}</span>` : nothing}
          </div>
          <span class="chip ${chargerTone(c)}">${t(lang, chipKey(c))}</span>
        </div>
        ${notesOf(c)
          .filter((n) => n.key === "charger.reason.other_captain")
          .map((n) => this.note(n.key, n.tone, c, ready))}
        ${session && power
          ? html`<div class="power">
              <span class="big">${power}</span>
              <span class="muted"
                >${c.mode === "solar"
                  ? t(lang, "charger.solar_surplus")
                  : c.target_w && c.state !== "blocked"
                    ? t(lang, "charger.of_planned", { power: kw(c.target_w, loc) ?? "" })
                    : t(lang, "charger.now")}</span
              >
            </div>`
          : nothing}
        ${session ? nothing : html`<span class="muted small">${t(lang, "charger.on_connect")}</span>`}
        <div class="modes" role="group" aria-label=${t(lang, "charger.modes")}>
          ${MODES.map(
            (m) => html`<button
              class="mode ${m === active ? "on" : ""}"
              aria-pressed=${m === active ? "true" : "false"}
              ?disabled=${this.busy}
              @click=${() => this.mode(m)}
            >
              ${t(lang, `charger.mode.${m}`)}
            </button>`,
          )}
        </div>
        ${session && (c.mode === "plan" || c.mode === "solar")
          ? html`<div class="session">
              <span
                >${ready
                  ? html`<b>${t(lang, "charger.ready_by", { time: ready })}</b>`
                  : nothing}${ready && c.goal !== null ? " · " : ""}${c.goal !== null
                  ? html`<b>${c.goal_unit === "%"
                      ? t(lang, "charger.goal_soc", { n: c.goal })
                      : t(lang, "charger.goal_kwh", { n: c.goal })}</b>`
                  : nothing}</span
              >
              <button class="small-btn" @click=${() => (this.adjusting = true)}>
                ${t(lang, "charger.adjust")}
              </button>
            </div>`
          : nothing}
        ${!session
          ? html`<span class="muted small"
              >${ready ? t(lang, "charger.connect_hint", { time: ready }) : t(lang, "charger.connect_hint_plain")}</span
            >`
          : nothing}
        ${notesOf(c)
          .filter((n) => n.key !== "charger.reason.other_captain")
          .map((n) => this.note(n.key, n.tone, c, ready))}
        ${session && pct !== null
          ? html`<div class="progress">
              <div class="progress-text">
                <span
                  >${t(lang, "charger.charged_of", {
                    charged: kwh(c.charged_kwh, loc) ?? "",
                    total: kwh((c.charged_kwh ?? 0) + (c.remaining_kwh ?? 0), loc) ?? "",
                  })}</span
                ><span class="muted">${pct}%</span>
              </div>
              <div class="track"><div class="fill" style="width:${pct}%"></div></div>
            </div>`
          : nothing}
        ${session ? this.stats(c) : nothing}
        ${spans.length || (session && goalMark !== null)
          ? html`<div class="bar-wrap" aria-hidden="true">
              <div class="bar">
                ${spans.map(
                  (s) =>
                    html`<div
                      class="span ${c.mode === "solar" ? "solar" : ""}"
                      style="left:${s.from * 100}%;width:${Math.max(0.8, (s.to - s.from) * 100)}%"
                    ></div>`,
                )}
                <div class="mark now"></div>
                ${goalMark !== null
                  ? html`<div class="mark goal" style="left:${goalMark * 100}%"></div>`
                  : nothing}
              </div>
              <div class="ticks">${this.ticks(d)}</div>
              <div class="legend muted">
                <span><i class="swatch ${c.mode === "solar" ? "solar" : ""}"></i>${t(
                  lang,
                  c.mode === "solar" ? "charger.legend_solar" : "charger.legend_plan",
                )}</span>
                ${goalMark !== null
                  ? html`<span><i class="goal-line"></i>${t(lang, "charger.legend_ready")}</span>`
                  : nothing}
              </div>
            </div>`
          : nothing}
        ${this.error ? html`<div class="note bad">${this.error}</div>` : nothing}
      </section>
      ${this.adjusting
        ? html`<zephyr-control-charger-dialog
            .hass=${this.hass}
            .language=${lang}
            .charger=${c}
            ?dark=${this.dark}
            @closed=${() => (this.adjusting = false)}
          ></zephyr-control-charger-dialog>`
        : nothing}
    `;
  }

  private note(key: string, tone: string, c: ChargerView, ready: string | null): TemplateResult {
    const goal =
      c.goal === null ? "" : c.goal_unit === "%" ? `${c.goal}%` : kwh(c.goal, this.locale) ?? "";
    return html`<div class="note ${tone}">
      ${t(this.language, key, { goal, time: ready ?? "" })}
    </div>`;
  }

  private stats(c: ChargerView): TemplateResult | typeof nothing {
    const lang = this.language;
    const loc = this.locale;
    const parts: TemplateResult[] = [];
    const add = (label: string, value: string | null) => {
      if (value) parts.push(html`<div class="stat"><span class="muted small">${label}</span><span class="value">${value}</span></div>`);
    };
    add(t(lang, "charger.remaining"), kwh(c.remaining_kwh, loc));
    if (c.mode === "plan") {
      add(t(lang, "charger.planned"), kwh(c.planned_kwh, loc));
      add(t(lang, "charger.cost"), c.cost_eur === null ? null : euro(c.cost_eur, loc));
      if (c.reachable !== null)
        add(t(lang, "charger.on_time"), t(lang, c.reachable ? "charger.yes" : "charger.no"));
    }
    return parts.length ? html`<div class="stats">${parts}</div>` : nothing;
  }

  private ticks(d: Snapshot): TemplateResult[] {
    const now = Date.parse(d.now);
    const end = Date.parse(d.horizon_end);
    const out: TemplateResult[] = [html`<span style="left:0">${t(this.language, "label.now")}</span>`];
    const first = new Date(now);
    first.setMinutes(0, 0, 0);
    first.setHours(Math.ceil((first.getHours() + 1) / 6) * 6);
    for (let ms = first.getTime(); ms < end; ms += 6 * 3_600_000) {
      const x = (ms - now) / (end - now);
      if (x > 0.08 && x < 0.86)
        out.push(html`<span class="mid" style="left:${x * 100}%">${hhmm(ms, this.locale)}</span>`);
    }
    out.push(html`<span style="right:0">${hhmm(end, this.locale)}</span>`);
    return out;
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
        gap: 14px;
      }
      .head {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .icon {
        color: var(--z-muted);
        flex: none;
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
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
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
      .power {
        display: flex;
        align-items: baseline;
        flex-wrap: wrap;
        gap: 4px 10px;
      }
      .big {
        font: 600 34px var(--z-font-head);
      }
      .modes {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
      }
      .mode {
        min-height: 44px;
        padding: 0 10px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        cursor: pointer;
      }
      .mode.on {
        border: 2px solid var(--z-accent);
        background: var(--z-info-bg);
        color: var(--z-info-text);
        font-weight: 600;
      }
      .mode:disabled {
        cursor: default;
      }
      .session {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 16px;
        padding: 12px 14px;
        border-radius: 10px;
        background: var(--z-bg);
      }
      .small-btn {
        margin-left: auto;
        min-height: 40px;
        padding: 0 14px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        cursor: pointer;
      }
      .note {
        padding: 10px 12px;
        border-radius: 10px;
        font-size: 14px;
      }
      .note.info {
        background: var(--z-info-bg);
        color: var(--z-info-text);
      }
      .note.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .note.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
      .progress {
        display: grid;
        gap: 6px;
      }
      .progress-text {
        display: flex;
        justify-content: space-between;
        font-size: 14px;
      }
      .track {
        height: 8px;
        border-radius: 4px;
        background: var(--z-track);
      }
      .fill {
        height: 8px;
        border-radius: 4px;
        background: var(--z-ok);
      }
      .stats {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 32px;
      }
      .stat {
        display: grid;
        gap: 2px;
      }
      .value {
        font-size: 18px;
        font-weight: 600;
      }
      .bar-wrap {
        display: grid;
        gap: 4px;
      }
      .bar {
        position: relative;
        height: 14px;
        border-radius: 7px;
        background: var(--z-track);
      }
      .span {
        position: absolute;
        top: 0;
        bottom: 0;
        border-radius: 7px;
        background: var(--z-accent);
      }
      .span.solar {
        background: var(--z-solar);
      }
      .mark {
        position: absolute;
        top: -3px;
        bottom: -3px;
        width: 2px;
      }
      .mark.now {
        left: 0;
        background: var(--z-text);
      }
      .mark.goal {
        background: var(--z-goal);
      }
      .ticks {
        position: relative;
        height: 16px;
        color: var(--z-muted);
        font-size: 12px;
      }
      .ticks span {
        position: absolute;
        white-space: nowrap;
      }
      .ticks .mid {
        transform: translateX(-50%);
      }
      .legend {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        font-size: 12px;
      }
      .legend span {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .swatch {
        width: 12px;
        height: 8px;
        border-radius: 4px;
        background: var(--z-accent);
      }
      .swatch.solar {
        background: var(--z-solar);
      }
      .goal-line {
        width: 2px;
        height: 12px;
        background: var(--z-goal);
      }
      @media (max-width: 600px) {
        .card {
          padding: 14px;
        }
        .modes {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .big {
          font-size: 28px;
        }
      }
    `,
  ];
}
