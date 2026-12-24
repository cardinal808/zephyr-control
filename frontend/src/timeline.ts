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
  CHEAP_STEPS,
  DEAR_STEPS,
  MID_COLOUR,
  applianceSpans,
  barsOf,
  chargerSpans,
  goalAt,
  lanesOf,
  type Bar,
  type Span,
} from "./overview-rules";
import { theme } from "./theme";
import type { Hass } from "./types";
import { localeOf } from "./prefs";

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
    return localeOf(this.hass, this.language);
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
    const rows = this.rows(d);
    if (!rows.length) return html``;
    const chart = barsOf(d, this.hass?.config?.time_zone);
    return chart ? this.chart(d, chart, rows) : this.plain(d, rows);
  }

  /** With prices: ZEPHYR's price chart, the planned appliances as coloured columns and lanes. */
  private chart(d: Snapshot, chart: { bars: Bar[]; zero: number }, rows: Row[]): TemplateResult {
    const lang = this.language;
    const loc = this.locale;
    const lanes = lanesOf(d);
    const priced = chart.bars.filter((b) => b.price !== null);
    const now = priced[0]?.price ?? null;
    const lo = Math.min(...priced.map((b) => b.price as number));
    const hi = Math.max(...priced.map((b) => b.price as number));
    const goals = [...new Set(rows.map((r) => r.goal).filter((g): g is number => g !== null).map((g) => g.toFixed(4)))].map(Number);
    const W = 1000;
    const H = 100;
    const z = H * (1 - chart.zero);
    return html`<section class="card">
      <div class="title">
        <h2>${t(lang, "overview.next24")}</h2>
        ${now !== null
          ? html`<span class="muted small"
              >${t(lang, "label.now")} <b class="now-price">${euro(now, loc)}</b> ·
              ${t(lang, "overview.price_range", { lo: euro(lo, loc), hi: euro(hi, loc) })}</span
            >`
          : nothing}
      </div>
      ${lanes.length
        ? html`<div class="lanes">
            ${lanes.map(
              (l) => html`<div class="lane">
                <span class="lane-label ${l.alignEnd ? "end" : ""}" style=${l.alignEnd ? `right:${(1 - l.spans[l.spans.length - 1].to) * 100}%` : `left:${l.spans[0].from * 100}%`}
                  >${kindBadge(l.kind, 20)}<b>${l.name}</b
                  ><span class="lane-times muted"
                    >${l.times.map((x) => `${hhmm(Date.parse(x.start), loc)} – ${hhmm(Date.parse(x.end), loc)}`).join(", ")}</span
                  ></span
                >
                ${l.spans.map(
                  (s) => html`<span class="lane-line ${s.kind}" style="left:${s.from * 100}%;width:${(s.to - s.from) * 100}%;--c:var(--z-k-${l.kind}-fg)"></span>`,
                )}
              </div>`,
            )}
          </div>`
        : nothing}
      <svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label=${t(lang, "overview.chart_label")}>
        ${lanes.flatMap((l) =>
          l.spans.filter((s) => s.kind !== "avoid").map(
            (s) => svg`<rect class="col" x=${s.from * W} y="0" width=${(s.to - s.from) * W} height=${H} style="fill:var(--z-k-${l.kind}-fg)" />`,
          ),
        )}
        ${chart.bars.map((b) => {
          const h = Math.abs(b.value) * H;
          const y = b.value >= 0 ? z - h : z;
          return svg`<rect x=${b.from * W + 0.6} y=${y} width=${Math.max(0.8, b.width * W - 1.2)} height=${h} style="fill:${b.colour ?? "transparent"}"><title>${hhmm(Date.parse(b.start), loc)} · ${b.price === null ? "—" : euro(b.price, loc)}</title></rect>`;
        })}
        ${chart.zero > 0.001 ? svg`<rect x="0" y=${z - 0.3} width=${W} height="0.6" class="zero" />` : nothing}
        <rect x="0" y="0" width="3" height=${H} class="nowline" />
        ${goals.map((g) => svg`<rect x=${g * W - 1} y="0" width="3" height=${H} class="goalline" />`)}
      </svg>
      <div class="line">
        <div class="ticks">${this.ticks(d)}</div>
      </div>
      <div class="legend muted">
        <span><i class="sw" style="background:${CHEAP_STEPS[1]}"></i>${t(lang, "overview.legend.cheap")}</span>
        <span><i class="sw" style="background:${MID_COLOUR}"></i>${t(lang, "overview.legend.normal")}</span>
        <span><i class="sw" style="background:${DEAR_STEPS[1]}"></i>${t(lang, "overview.legend.dear")}</span>
        ${goals.length ? html`<span><i class="goal-sw"></i>${t(lang, "overview.legend.ready_by")}</span>` : nothing}
        ${lanes.some((l) => l.kind === "charger" && l.spans.some((s) => s.kind === "window"))
          ? html`<span><i class="sw own"></i>${t(lang, "overview.legend.own_plan")}</span>`
          : nothing}
        ${lanes.some((l) => l.spans.some((s) => s.kind === "avoid"))
          ? html`<span><i class="sw avoid"></i>${t(lang, "overview.legend.avoid")}</span>`
          : nothing}
      </div>
    </section>`;
  }

  /** Without prices (no ZEPHYR plan yet): a row per appliance on one time axis. */
  private plain(d: Snapshot, rows: Row[]): TemplateResult {
    const lang = this.language;
    const empty = rows.every((r) => !r.spans.length);
    const kinds = new Set(rows.flatMap((r) => r.spans.map((s) => s.kind)));
    const anyGoal = rows.some((r) => r.goal !== null);
    return html`<section class="card">
      <div class="title"><h2>${t(lang, "overview.next24")}</h2></div>
      ${rows.map((r) => this.row(r, empty))}
      <div class="line">
        <span class="label"></span>
        <div class="ticks">${this.ticks(d)}</div>
      </div>
      <div class="legend muted">
        ${kinds.has("running") ? html`<span><i class="sw running"></i>${t(lang, "overview.legend.running")}</span>` : nothing}
        ${kinds.has("planned") ? html`<span><i class="sw planned"></i>${t(lang, "overview.legend.planned")}</span>` : nothing}
        ${kinds.has("window") ? html`<span><i class="sw window"></i>${t(lang, "overview.legend.window")}</span>` : nothing}
        ${kinds.has("avoid") ? html`<span><i class="sw avoid"></i>${t(lang, "overview.legend.avoid")}</span>` : nothing}
        ${kinds.has("solar") ? html`<span><i class="sw solar"></i>${t(lang, "overview.legend.solar")}</span>` : nothing}
        ${anyGoal ? html`<span><i class="goal-sw"></i>${t(lang, "overview.legend.ready_by")}</span>` : nothing}
      </div>
    </section>`;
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
      .sw.own {
        background: none;
        border: 2px dashed var(--z-muted);
        box-sizing: border-box;
      }
      .span.avoid,
      .sw.avoid {
        background: repeating-linear-gradient(135deg, var(--z-warn-text) 0 3px, transparent 3px 6px);
        border: 1px solid var(--z-warn-text);
        box-sizing: border-box;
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
      .sw.solar {
        background: var(--z-solar);
      }
      .now-price {
        color: var(--z-text);
        font-size: 15px;
      }
      .lanes {
        display: grid;
        gap: 2px;
      }
      .lane {
        position: relative;
        height: 30px;
      }
      .lane-label {
        position: absolute;
        top: 0;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        white-space: nowrap;
      }
      .lane-label b {
        font-weight: 600;
      }
      .lane-line {
        position: absolute;
        bottom: 2px;
        height: 3px;
        border-radius: 2px;
        background: var(--c);
      }
      /* Off at an expensive moment (C6d): striped. */
      .lane-line.avoid {
        height: 4px;
        background: repeating-linear-gradient(135deg, var(--z-warn-text) 0 3px, transparent 3px 6px);
      }
      /* The app's window of a charger Control does not steer: dashed (C9). */
      .lane-line.window {
        height: 0;
        background: none;
        border-top: 3px dashed var(--c);
      }
      .chart {
        display: block;
        width: 100%;
        height: 180px;
      }
      .chart .col {
        fill-opacity: 0.16;
      }
      :host([dark]) .chart .col {
        fill-opacity: 0.24;
      }
      .chart .nowline {
        fill: var(--z-text);
      }
      .chart .goalline {
        fill: var(--z-goal);
      }
      .chart .zero {
        fill: var(--z-muted);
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
        .lane-times {
          display: none;
        }
        .chart {
          height: 140px;
        }
      `,
  ];
}
