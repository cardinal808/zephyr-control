// *Komende 24 uur* (mock C8, Overzicht): a row per appliance and for the EV charger on one time
// axis, under a band with the electricity price (light = cheap, dark = dear) and solar. Without
// any plan it marks the best moments (cheapest hours, most sun) and offers *Plannen…* per row.
import { LitElement, css, html, nothing, svg, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";

import type { Snapshot } from "./api";
import { element } from "./define";
import { euro, hhmm } from "./format";
import { t, type Lang } from "./i18n";
import { kindBadge } from "./kinds";
import {
  applianceSpans,
  bandOf,
  bestMoments,
  chargerSpans,
  goalAt,
  type Span,
} from "./overview-rules";
import { theme } from "./theme";
import type { Hass } from "./types";

/** Keep a label above the band: centred on its block, but against the edge near either end. */
export function labelAlign(center: number): "start" | "end" | "mid" {
  return center < 0.15 ? "start" : center > 0.85 ? "end" : "mid";
}

function labelPos(center: number): string {
  const a = labelAlign(center);
  return a === "start" ? "left:0" : a === "end" ? "right:0" : `left:${center * 100}%`;
}

/** Asks the panel to open *Plannen* for an appliance. */
export const PLAN_EVENT = "plan-appliance";

interface Row {
  id: string;
  name: string;
  kind: string;
  spans: Span[];
  goal: number | null;
  charger: boolean;
}

@element("zephyr-control-timeline")
export class Timeline extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) language: Lang = "en";
  @property({ attribute: false }) data: Snapshot | null = null;
  @property({ type: Boolean, reflect: true }) dark = false;

  private get locale(): string {
    return this.hass?.locale?.language ?? this.hass?.language ?? this.language;
  }

  private rows(d: Snapshot): Row[] {
    const out: Row[] = d.appliances.map((a) => ({
      id: a.id,
      name: a.name,
      kind: a.kind ?? "washer",
      spans: applianceSpans(d, a),
      goal: ["planned", "waiting"].includes(a.state) ? goalAt(d, a.done_by) : null,
      charger: false,
    }));
    for (const c of d.chargers ?? [])
      out.push({
        id: c.id,
        name: c.name,
        kind: "charger",
        spans: chargerSpans(d, c),
        goal: c.state !== "idle" ? goalAt(d, c.ready_by) : null,
        charger: true,
      });
    return out;
  }

  override render(): TemplateResult {
    const d = this.data;
    if (!d) return html``;
    const lang = this.language;
    const rows = this.rows(d);
    const band = bandOf(d);
    const empty = rows.every((r) => !r.spans.length);
    const best = empty && band ? bestMoments(d) : { cheapest: null, solar: null };
    const kinds = new Set(rows.flatMap((r) => r.spans.map((s) => s.kind)));
    const anyGoal = rows.some((r) => r.goal !== null);
    if (!rows.length) return html``;
    return html`<section class="card">
      <div class="title">
        <h2>${t(lang, "overview.next24")}</h2>
        ${band
          ? html`<span class="muted small"
              >${t(lang, empty && (best.cheapest || best.solar) ? "overview.best_hint" : "overview.band_hint")}</span
            >`
          : nothing}
      </div>
      ${band
        ? html`<div class="line ${best.cheapest || best.solar ? "with-best" : ""}">
            <span class="label"></span>
            <div class="track band" aria-hidden="true">
              <div class="cells" style="background-image:${this.gradient(band.cells)}">
                <svg class="sun" viewBox="0 0 1000 100" preserveAspectRatio="none">
                  ${svg`<path d=${this.sunPath(band.cells)} />`}
                </svg>
              </div>
              <div class="now"></div>
              ${best.cheapest ? this.moment(best.cheapest, "cheap", t(lang, "overview.cheapest"), `${hhmm(Date.parse(best.cheapest.start), this.locale)} – ${hhmm(Date.parse(best.cheapest.end), this.locale)} · ${euro(best.cheapest.value, this.locale)}/kWh`) : nothing}
              ${best.solar ? this.moment(best.solar, "sunny", t(lang, "overview.most_sun"), `${hhmm(Date.parse(best.solar.start), this.locale)} – ${hhmm(Date.parse(best.solar.end), this.locale)} · ${t(lang, "overview.up_to", { kw: new Intl.NumberFormat(this.locale, { maximumFractionDigits: 1 }).format(best.solar.value) })}`) : nothing}
            </div>
          </div>`
        : nothing}
      ${rows.map((r) => this.row(r, empty))}
      <div class="line">
        <span class="label"></span>
        <div class="ticks">${this.ticks(d)}</div>
      </div>
      <div class="legend muted">
        ${band
          ? html`<span><i class="sw price-lo"></i>${t(lang, "overview.legend.cheap")}</span
              ><span><i class="sw price-hi"></i>${t(lang, "overview.legend.dear")}</span
              ><span><i class="sw sun-sw"></i>${t(lang, "overview.legend.sun")}</span>`
          : nothing}
        ${kinds.has("running") ? html`<span><i class="sw running"></i>${t(lang, "overview.legend.running")}</span>` : nothing}
        ${kinds.has("planned") ? html`<span><i class="sw planned"></i>${t(lang, "overview.legend.planned")}</span>` : nothing}
        ${kinds.has("window") ? html`<span><i class="sw window"></i>${t(lang, "overview.legend.window")}</span>` : nothing}
        ${kinds.has("solar") ? html`<span><i class="sw solar"></i>${t(lang, "overview.legend.solar")}</span>` : nothing}
        ${anyGoal ? html`<span><i class="goal-sw"></i>${t(lang, "overview.legend.ready_by")}</span>` : nothing}
      </div>
    </section>`;
  }

  /** The price band as one gradient with hard stops: no seams between the quarters. */
  private gradient(cells: { from: number; width: number; price: number | null }[]): string {
    const stops: string[] = [];
    for (const c of cells) {
      const pct = c.price === null ? 0 : Math.round(8 + c.price * 92);
      const col = `color-mix(in srgb, var(--z-price) ${pct}%, transparent)`;
      stops.push(`${col} ${(c.from * 100).toFixed(2)}%`, `${col} ${((c.from + c.width) * 100).toFixed(2)}%`);
    }
    return `linear-gradient(to right, ${stops.join(", ")})`;
  }

  private sunPath(cells: { from: number; width: number; solar: number }[]): string {
    if (!cells.some((c) => c.solar > 0)) return "";
    const pts = cells.map((c) => `${((c.from + c.width / 2) * 1000).toFixed(1)} ${(100 - c.solar * 90).toFixed(1)}`);
    const first = (cells[0].from * 1000).toFixed(1);
    const last = ((cells[cells.length - 1].from + cells[cells.length - 1].width) * 1000).toFixed(1);
    return `M${first} 100 L${pts.join(" L")} L${last} 100 Z`;
  }

  private moment(m: { from: number; to: number }, cls: string, label: string, sub: string): TemplateResult {
    return html`<div class="best ${cls}" style="left:${m.from * 100}%;width:${(m.to - m.from) * 100}%"></div>
      <div class="best-label ${labelAlign((m.from + m.to) / 2)}" style=${labelPos((m.from + m.to) / 2)}>
        <b>${label}</b><span>${sub}</span>
      </div>`;
  }

  private row(r: Row, empty: boolean): TemplateResult {
    const lang = this.language;
    return html`<div class="line">
      <span class="label">${kindBadge(r.kind, 24)}<span class="name">${r.name}</span></span>
      <div class="track">
        ${r.spans.map(
          (s) =>
            html`<div class="span ${s.kind}" style="left:${s.from * 100}%;width:${Math.max(0.8, (s.to - s.from) * 100)}%"></div>`,
        )}
        ${r.goal !== null ? html`<div class="goal" style="left:${r.goal * 100}%"></div>` : nothing}
        ${empty && !r.charger
          ? html`<span class="none muted">${t(lang, "overview.nothing_planned")}</span>
              ${html`<button
                    class="plan"
                    @click=${() =>
                      this.dispatchEvent(new CustomEvent(PLAN_EVENT, { detail: { id: r.id }, bubbles: true, composed: true }))}
                  >
                    ${t(lang, "button.plan")}
                  </button>`}`
          : nothing}
      </div>
    </div>`;
  }

  private ticks(d: Snapshot): TemplateResult[] {
    const now = Date.parse(d.now);
    const end = Date.parse(d.horizon_end);
    const out: TemplateResult[] = [html`<span style="left:0">${t(this.language, "label.now")}</span>`];
    if (Number.isNaN(now) || Number.isNaN(end) || end <= now) return out;
    const first = new Date(now);
    first.setMinutes(0, 0, 0);
    first.setHours(Math.ceil((first.getHours() + 1) / 6) * 6);
    for (let ms = first.getTime(); ms < end; ms += 6 * 3_600_000) {
      const x = (ms - now) / (end - now);
      if (x > 0.08 && x < 0.92) out.push(html`<span class="mid" style="left:${x * 100}%">${hhmm(ms, this.locale)}</span>`);
    }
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
        gap: 10px;
      }
      .title {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 4px 12px;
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
      .line {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .line.with-best {
        padding-top: 40px;
      }
      .label {
        width: 130px;
        flex: none;
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 14px;
        min-width: 0;
      }
      .name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .track {
        position: relative;
        flex: 1;
        height: 32px;
        border-radius: 8px;
        background: var(--z-bg);
        display: flex;
        align-items: center;
        padding: 0 4px 0 10px;
        box-sizing: border-box;
        min-width: 0;
      }
      .track.band {
        height: 48px;
        padding: 0;
        background: none;
      }
      .cells {
        position: absolute;
        inset: 0;
        border-radius: 8px;
        overflow: hidden;
        background: var(--z-bg);
      }
      .sun {
        position: absolute;
        left: 0;
        bottom: 0;
        width: 100%;
        height: 60%;
      }
      .sun path {
        fill: var(--z-solar);
        fill-opacity: 0.55;
      }
      .now {
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 2px;
        background: var(--z-text);
      }
      .best {
        position: absolute;
        top: 0;
        bottom: 0;
        border-radius: 8px;
        border: 2px solid var(--z-accent);
        box-sizing: border-box;
      }
      .best.sunny {
        border-color: var(--z-sun-line);
      }
      .best-label {
        position: absolute;
        top: -38px;
        display: grid;
        text-align: center;
        font-size: 12px;
        line-height: 1.35;
        white-space: nowrap;
      }
      .best-label.mid {
        transform: translateX(-50%);
      }
      .best-label.start {
        text-align: left;
      }
      .best-label.end {
        text-align: right;
      }
      .best-label span {
        color: var(--z-muted);
      }
      .span {
        position: absolute;
        top: 7px;
        bottom: 7px;
        border-radius: 6px;
        background: var(--z-accent);
      }
      .span.running {
        background: var(--z-ok);
      }
      .span.window {
        background: color-mix(in srgb, var(--z-accent) 35%, transparent);
      }
      .span.solar {
        background: var(--z-solar);
      }
      .goal {
        position: absolute;
        top: 3px;
        bottom: 3px;
        width: 2px;
        background: var(--z-goal);
      }
      .none {
        flex: 1;
        font-size: 13px;
      }
      .plan {
        position: relative;
        min-height: 26px;
        padding: 0 12px;
        border-radius: 8px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        font-size: 13px;
        cursor: pointer;
      }
      .ticks {
        position: relative;
        flex: 1;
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
        gap: 6px 16px;
        font-size: 12px;
      }
      .legend span {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .sw {
        width: 14px;
        height: 10px;
        border-radius: 3px;
      }
      .sw.price-lo {
        background: color-mix(in srgb, var(--z-price) 12%, var(--z-bg));
      }
      .sw.price-hi {
        background: var(--z-price);
      }
      .sw.sun-sw,
      .sw.solar {
        background: var(--z-solar);
      }
      .sw.running {
        background: var(--z-ok);
      }
      .sw.planned {
        background: var(--z-accent);
      }
      .sw.window {
        background: color-mix(in srgb, var(--z-accent) 35%, transparent);
      }
      .goal-sw {
        width: 2px;
        height: 12px;
        background: var(--z-goal);
      }
      @media (max-width: 600px) {
        .card {
          padding: 14px;
        }
        .line {
          flex-wrap: wrap;
          gap: 4px;
        }
        .label {
          width: 100%;
          font-size: 13px;
        }
        .line > .label:empty {
          display: none;
        }
        .track,
        .ticks {
          flex-basis: 100%;
        }
        .best-label {
          font-size: 11px;
        }
      }
    `,
  ];
}
