// Card "Prijzen en plan", taken over from the ZEPHYR panel (frontend/src/prices-plan.ts) for the
// Control overview (mock C8, approved 10-12). Changes: own element name and period key, the plan
// colours scoped to the card, and the planned appliances (pills and columns) instead of the price labels.
// 18-12 (mock approved): the price cells without their sub lines and the forecast lines, a cell *Planned*,
// one compact lane per device under the chart, and the legend folded.
import { element } from "../define";
import {
  LitElement,
  css,
  html,
  nothing,
  svg,
  type PropertyValues,
  type TemplateResult,
} from "lit";
import { property, state } from "lit/decorators.js";

import { clock, day, euro, kwh, numberFormat, percent } from "./format";
import { t, type Lang } from "./i18n";
import {
  bandColor,
  bands,
  priceBands,
  forecastPaths,
  bar,
  currentIndex,
  dayOf,
  forceChargeLine,
  pastSocLines,
  days,
  quartersOf,
  scale,
  socPoints,
  spreadPct,
  sunLane,
  stats,
  ticks,
  type Period,
  type PlanView,
  type PriceStats,
  type Quarter,
  negativeAhead,
  runBars,
  type RunInput,
} from "./plan";
import { actionFill, planDark, planLight } from "./theme";
import { kindBadge } from "../kinds";
import { devicePills, type PlannedDevice } from "./device-pills";
import type { DeviceLane, LaneBlockKind } from "./device-lanes";

const PERIOD_KEY = "zephyr_control.period";
/** Hours as a short number (1, 1,5). */
const numberText = (v: number, locale: string): string =>
  numberFormat(locale, { maximumFractionDigits: 2 }).format(v);

const PERIODS: [Period, string][] = [
  ["today", "plan.today"],
  ["tomorrow", "plan.tomorrow"],
  ["both", "plan.both"],
];

export function storedPeriod(): Period {
  try {
    const value = window.localStorage.getItem(PERIOD_KEY);
    // Control: 48 hours by default, so tonight's and tomorrow's plans are in view.
    return value === "today" || value === "tomorrow" ? value : "both";
  } catch {
    return "both";
  }
}

@element("zephyr-control-prices-plan")
export class ZephyrControlPricesPlan extends LitElement {
  @property({ attribute: false }) view?: PlanView;
  @property({ attribute: false }) uiLang: Lang = "en";
  @property() locale = "en";
  @property() timeZone = "UTC";
  @property({ type: Boolean }) narrow = false;
  /** Planned appliance runs, drawn as bars under the solar lane (B36). */
  @property({ attribute: false }) runs: RunInput[] = [];
  /** Control: the planned appliances and chargers, shown in place of the lowest/highest price labels. */
  @property({ attribute: false }) devices: PlannedDevice[] = [];
  @property({ type: Boolean, reflect: true }) dark = false;
  /** Control: one lane per device under the chart; with lanes there are no pills or columns. */
  @property({ attribute: false }) lanes: DeviceLane[] = [];
  /** Control: what the planned runs cost together and what planning saves (the cell *Planned*). */
  @property({ attribute: false }) planned: { cost: number; saving: number | null } | null = null;
  /** Control: there are appliances to plan for tonight (the button when nothing is planned yet). */
  @property({ type: Boolean }) tonight = false;

  /** Dashboard card (zephyr-prices-card): compact, without the panel's notes and day cells. */
  @property({ type: Boolean }) embedded = false;
  @property({ attribute: false }) opts: {
    title?: string;
    lane?: boolean;
    /** Buttons today / tomorrow / 48 h under the chart. */
    buttons?: boolean;
  } = {};
  /** Chosen period; the panel keeps it, so the cards below follow it too. */
  @property({ attribute: false }) period: Period = storedPeriod();
  @state() private sel: number | null = null;
  /** The (i) on the chart: what the bars, the dashed line and the band of the forecast mean. */
  @state() private fcInfo = false;
  @state() private legendOpen = false;

  private scrolledFor = "";

  private tr(
    key: string,
    params: Record<string, string | number> = {},
  ): string {
    return t(this.uiLang, key, params);
  }

  private pick(period: Period): void {
    this.period = period;
    this.dispatchEvent(
      new CustomEvent<Period>("zephyr-period", {
        detail: period,
        bubbles: true,
        composed: true,
      }),
    );
    this.sel = null;
    this.scrolledFor = "";
    try {
      window.localStorage.setItem(PERIOD_KEY, period);
    } catch {
      // Private mode or blocked storage: the choice just is not remembered.
    }
  }

  protected override updated(_changed: PropertyValues<this>): void {
    // On a narrow screen the chart scrolls; start 2 hours before now (SPEC-ui §2).
    const wrap = this.renderRoot.querySelector<HTMLElement>(".scroll");
    const quarters = this.visible();
    const key = `${this.period}|${this.view?.now ?? ""}`;
    if (
      !wrap ||
      wrap.scrollWidth <= wrap.clientWidth ||
      this.scrolledFor === key
    )
      return;
    this.scrolledFor = key;
    const now = currentIndex(quarters);
    if (now > 0)
      wrap.scrollLeft =
        (Math.max(0, now - 8) / quarters.length) * wrap.scrollWidth;
  }

  private visible(): Quarter[] {
    return this.view
      ? quartersOf(this.view.quarters, this.period, this.timeZone)
      : [];
  }

  protected override render(): TemplateResult {
    const view = this.view;
    if (!view) {
      return html`<section class="card">
        <div class="skeleton" aria-hidden="true"></div>
      </section>`;
    }
    const quarters = this.visible();
    const todayQs = dayOf(view.quarters, 0, this.timeZone);
    const tomorrowQs = dayOf(view.quarters, 1, this.timeZone);
    const today = stats(todayQs);
    const tomorrow = stats(tomorrowQs);
    const now = currentIndex(view.quarters);
    const nowQ = now >= 0 ? view.quarters[now] : undefined;
    const title =
      this.period === "today"
        ? "plan.title_today"
        : this.period === "tomorrow"
          ? "plan.title_tomorrow"
          : "plan.title_both";
    if (this.embedded) return this.renderEmbedded(view, quarters);
    return html`<section class="card" aria-label=${this.tr("plan.title")}>
      <div class="head">
        <h2>
          ${this.tr("plan.title")} · ${this.tr(title)}
          ${
            view.price_forecast?.slots.length
              ? html`<button
                  type="button"
                  class=${this.fcInfo ? "info on" : "info"}
                  aria-expanded=${this.fcInfo ? "true" : "false"}
                  aria-label=${this.tr("plan.fc_info_label")}
                  @click=${() => (this.fcInfo = !this.fcInfo)}
                >
                  i
                </button>`
              : nothing
          }
        </h2>
        <div class="tabs" role="group" aria-label=${this.tr("plan.period")}>
          ${PERIODS.map(
            ([period, key]) =>
              html`<button
                type="button"
                class=${this.period === period ? "on" : ""}
                aria-pressed=${this.period === period ? "true" : "false"}
                @click=${() => this.pick(period)}
              >
                ${this.tr(key)}
              </button>`,
          )}
        </div>
      </div>
      ${this.fcInfo ? this.forecastInfo(view) : nothing}
      <div class="prices">
        <div class="cell now">
          <span class="cap"
            >${this.tr("plan.now", { time: nowQ ? clock(nowQ.start, this.locale, this.timeZone) : "–" })}</span
          >
          <span class="value"
            >${nowQ?.buy != null ? euro(nowQ.buy, this.locale) : "–"}</span
          >
        </div>
        ${this.statCell(todayQs, today, "plan.today")}
        ${this.statCell(tomorrowQs, tomorrow, "plan.tomorrow", true)}
        ${this.planned
          ? html`<div class="cell">
              <span class="cap">${this.tr("plan.planned")}</span>
              <span class="value"
                >${euro(this.planned.cost, this.locale)}${this.planned.saving !== null
                  ? html`<span class="spread">${this.tr("plan.saves", { value: euro(this.planned.saving, this.locale) })}</span>`
                  : nothing}</span
              >
            </div>`
          : nothing}
      </div>
      ${this.notes(view, tomorrow)}
      ${quarters.length ? this.chart(quarters) : html`<p class="empty">${this.tr("plan.no_quarters")}</p>`}
      ${this.legend(quarters)}
      <slot></slot>
    </section>`;
  }

  /** The dashboard card (mock 04-12): a header with the price now (and optionally the buttons
   * today / tomorrow / 48 h on the right), a low chart without axes, a thin lane. */
  private renderEmbedded(view: PlanView, quarters: Quarter[]): TemplateResult {
    const now = currentIndex(view.quarters);
    const nowQ = now >= 0 ? view.quarters[now] : undefined;
    const today = stats(dayOf(view.quarters, 0, this.timeZone));
    const tomorrow = stats(dayOf(view.quarters, 1, this.timeZone));
    const range = (st: PriceStats | null) =>
      st
        ? `${euro(st.min.buy as number, this.locale)} – ${euro(st.max.buy as number, this.locale)}`
        : null;
    const title = this.opts.title ?? this.tr("card.prices_short");
    const buttons = this.opts.buttons
      ? html`<div
          class="cbuttons"
          role="group"
          aria-label=${this.tr("plan.period")}
        >
          ${PERIODS.map(
            ([period, key]) =>
              html`<button
                type="button"
                class=${this.period === period ? "on" : ""}
                aria-pressed=${this.period === period ? "true" : "false"}
                @click=${() => this.pick(period)}
              >
                ${this.tr(key)}
              </button>`,
          )}
        </div>`
      : nothing;
    return html`<section
      class="card embedded compact"
      aria-label=${title || this.tr("card.prices_short")}
    >
      <div class="chead">
        <div class="ctop">
          <span
            >${title ? html`<b class="ctitle">${title}</b>` : nothing}
            <span class="cmuted">${this.tr("card.now_short")}</span>
            <b class="cnow"
              >${nowQ?.buy != null ? euro(nowQ.buy, this.locale) : "–"}</b
            ></span
          >
          ${buttons}
        </div>
        <span class="cmuted cranges"
          >${today ? html`${this.tr("card.today_short")} <b>${range(today)}</b>` : nothing}
          ${today ? " · " : ""}${this.tr("card.tomorrow_short")}
          <b>${range(tomorrow) ?? this.tr("card.tomorrow_at")}</b></span
        >
      </div>
      ${quarters.length ? this.chart(quarters) : html`<p class="empty">${this.tr("plan.no_quarters")}</p>`}
    </section>`;
  }

  private spreadText(s: PriceStats): string {
    const high = s.max.buy as number;
    const pct = spreadPct(s.avg, high);
    // Around zero or below a percentage says nothing: then the difference in euro.
    return pct === null
      ? this.tr("plan.spread", { value: euro(high - s.avg, this.locale) })
      : this.tr("plan.spread", { value: `${pct} %` });
  }

  private statCell(
    quarters: Quarter[],
    s: PriceStats | null,
    label: string,
    tomorrow = false,
  ): TemplateResult {
    const dayLabel = quarters.length
      ? day(quarters[0].start, this.locale, this.timeZone)
      : "";
    if (!s) {
      return html`<div class="cell">
        <span class="cap">${this.tr(label)} · ${dayLabel}</span>
        <span class="value small">${this.tr("plan.unknown")}</span>
        <span class="sub">${tomorrow ? this.tr("plan.expected_at") : ""}</span>
      </div>`;
    }
    return html`<div class="cell">
      <span class="cap">${this.tr(label)} · ${dayLabel}</span>
      <span class="value"
        ><span class="range"
          >${euro(s.min.buy as number, this.locale)} – ${euro(s.max.buy as number, this.locale)}</span
        >
        <span
          class="spread"
          title=${this.tr("plan.spread_title")}
          >${this.spreadText(s)}</span
        ></span
      >
    </div>`;
  }

  private notes(
    view: PlanView,
    tomorrow: PriceStats | null,
  ): TemplateResult | typeof nothing {
    const notes: TemplateResult[] = [];
    const forced = forceChargeLine(view, Date.now(), this.timeZone);
    if (forced && view.force_charge)
      notes.push(
        html`<p
          class="note forced"
          title=${this.tr("plan.force_since", { time: clock(view.force_charge, this.locale, this.timeZone) })}
        >
          ${this.tr(`plan.${forced.key}`, {
            time: clock(
              forced.at ?? view.force_charge,
              this.locale,
              this.timeZone,
            ),
          })}
          <button
            type="button"
            class="link"
            @click=${() => this.dispatchEvent(new CustomEvent("zephyr-force-charge", { detail: false, bubbles: true, composed: true }))}
          >
            ${this.tr("plan.force_stop")}
          </button>
        </p>`,
      );
    if (view.state === "no_prices")
      notes.push(html`<p class="note warn">${this.tr("plan.no_prices")}</p>`);
    if (view.state === "price_reserve")
      notes.push(html`<p class="note">${this.tr("plan.reserve")}</p>`);
    if (!tomorrow && this.period !== "today") {
      // With the forecast in use, tomorrow's striped quarters are the forecast, not today's pattern.
      const fc = view.price_forecast;
      const key =
        fc?.mode === "use" && fc.slots.length
          ? "plan.indicative_forecast"
          : "plan.indicative";
      notes.push(
        html`<p class="note">
          ${this.tr(key, { name: fc?.source?.name ?? "jeroen.nl" })}
        </p>`,
      );
    }
    // Negative export prices ahead while nothing is curtailed (B45): one notice with a link to the setting.
    const neg =
      view.curtail_mode === "curtail_off"
        ? negativeAhead(view.quarters, this.timeZone)
        : null;
    if (neg && neg.cost >= 0.01)
      notes.push(
        html`<p class="note warn negnote">
          ${this.tr(`plan.neg_${neg.when}`, { hours: numberText(neg.hours, this.locale), euro: euro(neg.cost, this.locale) })}
          <button
            type="button"
            class="link"
            @click=${() => this.dispatchEvent(new CustomEvent("zephyr-open-settings", { detail: "planner:curtail", bubbles: true, composed: true }))}
          >
            ${this.tr("plan.neg_link")}
          </button>
        </p>`,
      );
    return notes.length ? html`${notes}` : nothing;
  }

  /** §2.6: what the forecast in the chart means, behind the (i) on the title. */
  private forecastInfo(view: PlanView): TemplateResult {
    const low = view.price_forecast?.value !== "mid";
    return html`<div class="fcinfo" role="note">
      <p>
        <span class="fsw fbar"></span
        >${this.tr(low ? "plan.fc_info_bar_low" : "plan.fc_info_bar_mid")}
      </p>
      <p><span class="fsw fdash"></span>${this.tr("plan.fc_info_line")}</p>
      <p><span class="fsw fband2"></span>${this.tr("plan.fc_info_band")}</p>
      ${low ? html`<p class="muted">${this.tr("plan.fc_info_careful")}</p>` : nothing}
    </div>`;
  }

  private chart(quarters: Quarter[]): TemplateResult {
    const n = quarters.length;
    // Colour per price, measured per day over all its quarters (also those not shown).
    const priceBand = priceBands(
      this.view?.quarters ?? quarters,
      this.timeZone,
    );
    const s = scale(quarters);
    // The forecast band must fit too (it can run above the pattern of today).
    const shownFrom = quarters.length
      ? new Date(quarters[0].start).getTime()
      : 0;
    const shownTo = quarters.length
      ? new Date(quarters[n - 1].start).getTime()
      : 0;
    for (const f of this.view?.price_forecast?.slots ?? []) {
      const t = new Date(f.start).getTime();
      if (t >= shownFrom && t <= shownTo)
        s.hi = Math.max(s.hi, Math.ceil(f.buy_high * 20) / 20);
    }
    const now = currentIndex(quarters);
    const pct = (i: number): string => `${((i / n) * 100).toFixed(3)}%`;
    const dayIdx = days(quarters, this.timeZone);
    // First quarter of the second day, worked out once (inside the search it made the 48-hour view slow).
    const secondDay =
      dayIdx.length > 1
        ? new Date(dayOf(quarters, 1, this.timeZone)[0].start).getTime()
        : null;
    const split =
      secondDay === null
        ? -1
        : quarters.findIndex((q) => new Date(q.start).getTime() >= secondDay);
    const dev = devicePills(quarters, this.lanes.length ? [] : this.devices, this.narrow ? 0.12 : 0.17);
    const pillsH = dev.rows * 26;
    const compact = this.embedded;
    const tickIdx = ticks(
      quarters,
      compact
        ? this.period === "both"
          ? 12
          : 6
        : this.period === "both"
          ? 6
          : 3,
      this.timeZone,
    );
    const focus = this.sel !== null && this.sel < n ? this.sel : null;
    const pts = socPoints(quarters, this.view?.soc_now ?? null);
    const pastLines = pastSocLines(quarters, this.view?.soc_now ?? null);
    const zero = s.lo < 0 ? ((0 - s.lo) / (s.hi - s.lo)) * 100 : null;
    return html`<div class="scroll">
      <div
        class="chart ${n > 100 ? "wide" : ""} ${compact ? "compact" : ""}"
        style="--pills-h:${pillsH ? pillsH + 30 : 0}px"
      >
        ${dev.pills.length
          ? html`<div class="pills" style="height:${pillsH}px">
              ${dev.pills.map(
                (p) => html`<span
                  class="pill"
                  style="${p.right ? "right:0" : `left:${p.left.toFixed(3)}%`};top:${p.row * 26}px"
                  >${kindBadge(p.kind, 18)}${p.name}${this.narrow
                    ? nothing
                    : html` · ${clock(p.start, this.locale, this.timeZone)}`}</span
                >`,
              )}
            </div>`
          : nothing}
        <div class="axis left" aria-hidden="true">
          <span>${euro(s.hi, this.locale)}</span
          ><span>${euro((s.hi + s.lo) / 2, this.locale)}</span
          ><span>${euro(s.lo, this.locale)}</span>
        </div>
        <div class="axis right" aria-hidden="true">
          <span>100 %</span><span>50 %</span><span>0 %</span>
        </div>
        <div
          class="plot"
          tabindex="0"
          role="img"
          aria-label=${this.summary(quarters)}
          @pointermove=${(e: PointerEvent) => this.hover(e, n)}
          @pointerleave=${() => (this.sel = null)}
          @keydown=${(e: KeyboardEvent) => this.key(e, n, now)}
          @blur=${() => (this.sel = null)}
        >
          ${dev.columns.map(
            (c) => html`<div
              class="col"
              style="left:${pct(c.left)};width:${pct(c.width)};background:var(--z-k-${c.kind}, var(--z-accent))"
            ></div>`,
          )}
          <div class="grid" style="top:0"></div>
          <div class="grid" style="top:50%"></div>
          ${zero !== null ? html`<div class="zero" style="bottom:${zero}%"></div>` : nothing}
          ${quarters.map((q, i) => {
            if (q.buy === null) return nothing;
            const b = bar(q.buy, s);
            const cls = `bar${q.past ? " past" : ""}${q.indicative ? " ind" : ""}${i === now ? " cur" : ""}${i === focus ? " focus" : ""}`;
            const tint =
              i === now || i === focus
                ? null
                : bandColor(priceBand.get(q.start));
            const neg = q.sell !== null && q.sell < 0 ? bar(q.sell, s) : null;
            return html`<div
                class=${cls}
                style="left:${pct(i)};width:${pct(1)};bottom:${b.bottom}%;height:${b.height}%${tint ? `;--bar:${tint}` : ""}"
              ></div>
              ${neg ? html`<div class=${`neg${q.past ? " past" : ""}`} style="left:${pct(i)};width:${pct(1)};bottom:${neg.bottom}%;height:${neg.height}%"></div>` : nothing}
              ${(q.curtail_kwh ?? 0) > 0 ? html`<span class="cut" style="left:${pct(i + 0.5)}" title=${this.tr("plan.curtail_mark")}></span>` : nothing}`;
          })}
          <svg
            viewBox="0 0 ${n} 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            ${forecastPaths(quarters, this.view?.price_forecast?.slots, s).map((f) => svg`<polygon class="fband" points=${f.band}></polygon><polyline class="fline" points=${f.line}></polyline>`)}
            ${pastLines.map((p) => svg`<polyline class="halo" points=${p}></polyline><polyline class="soc measured" points=${p}></polyline>`)}
            ${pts ? svg`<polyline class="halo" points=${pts}></polyline><polyline class="soc" points=${pts}></polyline>` : nothing}
          </svg>
          ${
            split > 0
              ? html`<div class="split" style="left:${pct(split)}"></div>
                  <span class="dayname" style="left:calc(${pct(split)} + 6px)"
                    >${day(quarters[split].start, this.locale, this.timeZone)}</span
                  >`
              : nothing
          }
          ${
            now >= 0
              ? html`<div class="nowline" style="left:${pct(now)}"></div>
                  <span class="nowpill" style="left:${pct(now)}"
                    >${this.tr("plan.now_short")}</span
                  >`
              : nothing
          }
          ${focus !== null ? this.tooltip(quarters[focus], focus, n) : nothing}
        </div>
        <div
          class="band"
          aria-hidden="true"
          ?hidden=${this.embedded && this.opts.lane === false}
        >
          ${bands(quarters).map(
            (b) =>
              html`<div
                class=${b.past ? "seg past" : "seg"}
                style="flex:${b.count} 1 0;background:${b.action ? actionFill(b.action) : "transparent"}"
              ></div>`,
          )}
        </div>
        ${this.embedded ? nothing : html`${this.sun(quarters)} ${this.runLane(quarters)}`}
        <div class="ticks" aria-hidden="true">
          ${tickIdx.map((i) => html`<span style="left:${pct(i)}">${clock(quarters[i].start, this.locale, this.timeZone)}</span>`)}
        </div>
        ${this.embedded ? nothing : this.deviceLanes(quarters, now)}
      </div>
    </div>`;
  }

  /** One compact lane per device on the chart's time axis (mock 18-12): name and plan on a label
   * that stays in view while the chart scrolls, the blocks in their own style, *ready by* as a stripe. */
  private deviceLanes(quarters: Quarter[], now: number): TemplateResult | typeof nothing {
    if (!this.lanes.length || !quarters.length) return nothing;
    const n = quarters.length;
    const t0 = Date.parse(quarters[0].start);
    const at = (iso: string): number => (Date.parse(iso) - t0) / (15 * 60_000);
    const pc = (v: number): string => `${((Math.max(0, Math.min(n, v)) / n) * 100).toFixed(3)}%`;
    const time = (iso: string): string => clock(iso, this.locale, this.timeZone);
    const lane = (l: DeviceLane): TemplateResult => {
      const blocks = l.blocks.filter((b) => at(b.end) > 0 && at(b.start) < n);
      const mark = l.readyBy !== null ? at(l.readyBy) : null;
      const parts: string[] = [];
      // On a phone only the name fits; the blocks tell the rest.
      if (this.narrow) {
        if (l.note === "nothing" && !l.plannable) parts.push(this.tr("plan.lane_nothing"));
      } else if (l.note === "nothing") parts.push(this.tr("plan.lane_nothing"));
      else {
        if (l.note !== "plan") parts.push(this.tr(`plan.lane_${l.note}`));
        if (l.start && l.end) parts.push(`${time(l.start)} – ${time(l.end)}`);
        if (l.cost !== null) parts.push(euro(l.cost, this.locale));
        if (l.saving !== null) parts.push(this.tr("plan.saves", { value: euro(l.saving, this.locale) }));
      }
      const label = html`<span class="lname">${kindBadge(l.kind, 18)}<b>${l.name}</b
        ><span class="linfo">${parts.join(" · ")}</span>${l.plannable && l.note === "nothing"
          ? html`<span class="lplan">${this.tr("plan.lane_plan")}</span>`
          : nothing}</span>`;
      const body = html`${blocks.map(
          (b) => html`<span
            class="lb ${b.kind}"
            style="left:${pc(at(b.start))};width:calc(${pc(at(b.end))} - ${pc(at(b.start))});--k:var(--z-k-${l.kind}-fg, var(--z-accent))"
          ></span>`,
        )}${mark !== null && mark > 0 && mark < n
          ? html`<span class="lmark" style="left:${pc(mark)}" title=${this.tr("plan.lane_ready_by")}></span>`
          : nothing}${now >= 0 ? html`<span class="lnow" style="left:${pc(now)}"></span>` : nothing}${label}`;
      return l.plannable
        ? html`<button
            type="button"
            class="lane"
            @click=${() =>
              this.dispatchEvent(new CustomEvent("plan-appliance", { detail: { id: l.id }, bubbles: true, composed: true }))}
          >
            ${body}
          </button>`
        : html`<div class="lane">${body}</div>`;
    };
    // Only what has something planned gets a lane; the rest are small chips (mock 18-12).
    const busy = this.lanes.filter((l) => l.note !== "nothing");
    const idle = this.lanes.filter((l) => l.note === "nothing");
    const plan = (id: string) =>
      this.dispatchEvent(new CustomEvent("plan-appliance", { detail: { id }, bubbles: true, composed: true }));
    const chip = (l: DeviceLane): TemplateResult => {
      const inner = html`${kindBadge(l.kind, 18)}<b>${l.name}</b>${l.plannable
          ? html`<span class="lplan">${this.tr("plan.lane_plan")}</span>`
          : nothing}`;
      return l.plannable
        ? html`<button type="button" class="ichip" @click=${() => plan(l.id)}>${inner}</button>`
        : html`<span class="ichip">${inner}</span>`;
    };
    return html`<div class="lanes" role="group" aria-label=${this.tr("plan.lanes_title")}>
      <div class="lhead">
        <b>${this.tr("plan.lanes_title")}</b
        >${this.narrow || !busy.length ? nothing : html`<span>${this.tr("plan.lanes_hint")}</span>`}
      </div>
      ${busy.map(lane)}
      ${idle.length
        ? html`<div class="idle">
            <div class="ihead">
              <span>${this.tr("plan.lane_nothing")}</span>
              ${!busy.length && this.tonight
                ? html`<button
                    type="button"
                    class="tonight"
                    @click=${() => this.dispatchEvent(new CustomEvent("plan-tonight", { bubbles: true, composed: true }))}
                  >
                    ${this.tr("plan.plan_tonight")}
                  </button>`
                : nothing}
            </div>
            <div class="ichips">${idle.map(chip)}</div>
          </div>`
        : nothing}
    </div>`;
  }

  /** Planned appliance runs as bars on the time axis (SPEC-ui-planner §1.2); a fixed start has a lock. */
  private runLane(quarters: Quarter[]): TemplateResult | typeof nothing {
    const bars = runBars(quarters, this.runs);
    if (!bars.length) return nothing;
    const n = quarters.length;
    const rows = Math.max(...bars.map((b) => b.row)) + 1;
    return html`<div
      class="runlane"
      style="height:${rows * 20}px"
      aria-label=${this.tr("plan.runs_label")}
    >
      ${bars.map(
        (b) =>
          html`<div
            class="run"
            style="left:${((b.left / n) * 100).toFixed(3)}%;width:${((b.width / n) * 100).toFixed(3)}%;top:${b.row * 20}px"
            title=${b.name}
          >
            ${b.fixed ? "🔒 " : ""}${b.name}
          </div>`,
      )}
    </div>`;
  }

  /** Lane under the action band: solar per quarter as a small bar (design A, 26-11); a green top = solar to spare. */
  private sun(quarters: Quarter[]): TemplateResult | typeof nothing {
    const lane = sunLane(quarters);
    if (!lane) return nothing;
    return html`<div class="sunlane" aria-hidden="true">
      ${lane.map(
        (q) =>
          html`<div class="sq">
            ${q.height > 0 ? html`<i class=${`${q.past ? "" : "fut"}${q.over ? " over" : ""}`} style="height:${q.height}%"></i>` : nothing}
          </div>`,
      )}
    </div>`;
  }

  private hover(e: PointerEvent, n: number): void {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const i = Math.floor(((e.clientX - rect.left) / rect.width) * n);
    this.sel = Math.max(0, Math.min(n - 1, i));
  }

  private key(e: KeyboardEvent, n: number, now: number): void {
    const step = e.shiftKey ? 4 : 1;
    if (e.key === "ArrowRight")
      this.sel = Math.min(n - 1, (this.sel ?? Math.max(now, 0)) + step);
    else if (e.key === "ArrowLeft")
      this.sel = Math.max(0, (this.sel ?? Math.max(now, 0)) - step);
    else if (e.key === "Escape") this.sel = null;
    else return;
    e.preventDefault();
  }

  private tooltip(q: Quarter, i: number, n: number): TemplateResult {
    const left = ((i + 0.5) / n) * 100;
    const side = left > 60 ? "right" : "left";
    const pos =
      side === "left"
        ? `left:calc(${left}% + 10px)`
        : `right:calc(${100 - left}% + 10px)`;
    const action = q.action
      ? (q.empty && !q.past
          ? this.tr("plan.tip_empty")
          : this.tr(`action.${q.action}`)) +
        (q.past
          ? ` (${this.tr("plan.actual")})`
          : q.indicative
            ? ` (${this.tr("plan.indicative_short")})`
            : "")
      : q.past
        ? this.tr("plan.no_record")
        : null;
    return html`<div class="tip" role="status" style=${pos}>
      <strong
        >${day(q.start, this.locale, this.timeZone)}
        ${clock(q.start, this.locale, this.timeZone)}</strong
      >
      ${
        q.buy !== null
          ? html`<span
                >${this.tr("plan.tip_buy", { price: euro(q.buy, this.locale) })}</span
              >
              <span class=${q.sell !== null && q.sell < 0 ? "negtext" : ""}
                >${this.tr("plan.tip_sell", { price: euro(q.sell as number, this.locale) })}</span
              >
              ${
                (q.curtail_kwh ?? 0) > 0
                  ? html`<span
                      >${this.tr("plan.tip_curtail", { price: euro(q.sell as number, this.locale), kwh: kwh(q.curtail_kwh ?? 0, this.locale, 1) })}</span
                    >`
                  : (q.export_cost ?? 0) > 0
                    ? html`<span
                        >${this.tr("plan.tip_export_cost", { euro: euro(q.export_cost ?? 0, this.locale) })}</span
                      >`
                    : nothing
              }`
          : html`<span>${this.tr("plan.unknown")}</span>`
      }
      ${action ? html`<span>${action}</span>` : nothing}
      ${q.soc !== null ? html`<span>${this.tr(q.past ? "plan.tip_soc_past" : "plan.tip_soc", { soc: percent(q.soc, this.locale) })}</span>` : nothing}
      ${
        q.solar !== null && q.load !== null
          ? html`<span
              >${this.tr(q.past ? "plan.tip_energy_past" : "plan.tip_energy", { solar: kwh(q.solar, this.locale, 2), load: kwh(q.load, this.locale, 2) })}</span
            >`
          : nothing
      }
      ${q.excluded ? html`<span>${this.tr("plan.tip_airco", { kwh: kwh(q.excluded, this.locale, 2) })}</span>` : nothing}
      ${q.appliances ? html`<span>${this.tr("plan.tip_appliances", { kwh: kwh(q.appliances, this.locale, 2) })}</span>` : nothing}
    </div>`;
  }

  private summary(quarters: Quarter[]): string {
    const s = stats(quarters);
    if (!s) return this.tr("plan.title");
    return this.tr("plan.aria", {
      low: euro(s.min.buy as number, this.locale),
      low_time: clock(s.min.start, this.locale, this.timeZone),
      high: euro(s.max.buy as number, this.locale),
      high_time: clock(s.max.start, this.locale, this.timeZone),
    });
  }

  private legend(quarters: Quarter[] = []): TemplateResult {
    // Control: folded behind a button (mock 18-12); open, in groups.
    const toggle = html`<button
      type="button"
      class="ltoggle"
      aria-expanded=${this.legendOpen ? "true" : "false"}
      @click=${() => (this.legendOpen = !this.legendOpen)}
    >
      ${this.legendOpen ? "▾" : "▸"} ${this.tr("plan.legend")}
    </button>`;
    if (!this.legendOpen) return toggle;
    const negative = quarters.some((q) => q.sell !== null && q.sell < 0);
    const item = (fill: string, key: string, cls = "sw"): TemplateResult =>
      html`<span class="li"
        ><span class=${cls} style="background:${fill}"></span
        >${this.tr(key)}</span
      >`;
    const lane = (kind: LaneBlockKind, key: string): TemplateResult =>
      html`<span class="li"><span class="lsw lb ${kind}" style="--k:var(--z-accent)"></span>${this.tr(key)}</span>`;
    const group = (key: string, items: unknown): TemplateResult =>
      html`<div class="lgroup"><b>${this.tr(key)}</b><div class="legend">${items}</div></div>`;
    return html`<div class="lbox">
      ${toggle}
      ${group(
        "plan.legend_group_price",
        html`${item(bandColor({ band: "cheap", k: 0.6 }) ?? "var(--z-bar)", "plan.legend_cheap")}${item("var(--z-bar)", "plan.legend_normal")}${item(
          bandColor({ band: "dear", k: 0.6 }) ?? "var(--z-bar)",
          "plan.legend_dear",
        )}${negative ? item("var(--z-red, #d64545)", "plan.legend_negative") : nothing}`,
      )}
      ${group(
        "plan.legend_group_battery",
        html`${item(actionFill("charge"), "action.charge")}
        ${item(actionFill("deliver"), "action.deliver")}
        ${item(actionFill("hold"), "action.hold")}
        ${item(actionFill("export"), "action.export")}
        ${quarters.some((q) => q.action === "hold_export") ? item(actionFill("hold_export"), "action.hold_export") : nothing}
        ${quarters.some((q) => q.empty && !q.past) ? item(actionFill("empty"), "plan.legend_empty") : nothing}
        <span class="li"><span class="line solid"></span>${this.tr("plan.legend_soc_past")}</span>
        <span class="li"><span class="line"></span>${this.tr("plan.legend_soc")}</span>`,
      )}
      ${group(
        "plan.legend_group_solar",
        html`${item("var(--z-solar)", "plan.legend_solar")}${item("var(--z-solar-over)", "plan.legend_solar_over")}`,
      )}
      ${this.lanes.length
        ? group(
            "plan.lanes_title",
            html`${lane("planned", "plan.legend_lane_planned")}${lane("window", "plan.legend_lane_window")}${lane(
              "shadow",
              "plan.legend_lane_shadow",
            )}${lane("external", "plan.legend_lane_external")}${lane("avoid", "plan.legend_lane_avoid")}<span class="li"
                ><span class="lsw mk"></span>${this.tr("plan.lane_ready_by")}</span
              >`,
          )
        : nothing}
      <span class="lpast">${this.tr("plan.legend_past")}</span>
    </div>`;
  }

  // Colours come from the panel (CSS custom properties inherit into this shadow root).
  static override styles = [
    planLight,
    planDark,
    css`
      .ltoggle {
        align-self: flex-start;
        min-height: 32px;
        padding: 0 12px;
        border-radius: 999px;
        border: 1px solid var(--z-border);
        background: none;
        color: var(--z-muted);
        font: inherit;
        font-size: 13px;
        cursor: pointer;
      }
      .lbox {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px;
        border: 1px solid var(--z-border);
        border-radius: 12px;
      }
      .lbox .ltoggle {
        border: 0;
        padding: 0;
        min-height: 0;
        color: var(--z-text);
      }
      .lgroup {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 13px;
      }
      .lgroup .legend {
        font-size: 12px;
      }
      .lpast {
        font-size: 12px;
        color: var(--z-muted);
      }
      .lsw,
      .lsw.lb {
        position: static;
        display: inline-block;
        width: 14px;
        height: 12px;
      }
      .lsw.mk {
        width: 2px;
        background: var(--z-muted);
      }
      .lanes {
        display: flex;
        flex-direction: column;
        gap: 5px;
        margin-top: 10px;
      }
      .lhead {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        justify-content: space-between;
        gap: 4px 12px;
        font-size: 14px;
      }
      .lhead b {
        position: sticky;
        left: 0;
      }
      .lhead span {
        font-size: 12px;
        color: var(--z-muted);
      }
      .lane {
        position: relative;
        display: flex;
        align-items: center;
        height: 26px;
        width: 100%;
        padding: 0;
        border: 0;
        border-radius: 6px;
        background: var(--z-track);
        color: var(--z-text);
        font: inherit;
        text-align: left;
      }
      button.lane {
        cursor: pointer;
      }
      button.lane:hover {
        outline: 1px solid var(--z-border);
      }
      button.lane:focus-visible {
        outline: 2px solid var(--z-charge);
      }
      .lname {
        position: sticky;
        left: 4px;
        z-index: 1;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        max-width: min(60%, 420px);
        margin-left: 4px;
        padding: 1px 8px 1px 2px;
        border-radius: 999px;
        background: color-mix(in srgb, var(--z-card) 82%, transparent);
        font-size: 12px;
        white-space: nowrap;
        overflow: hidden;
      }
      .lname svg {
        position: static;
        width: auto;
        height: auto;
      }
      .range {
        white-space: nowrap;
      }
      .lname b {
        font-weight: 600;
      }
      .linfo {
        color: var(--z-muted);
        overflow: hidden;
        text-overflow: ellipsis;
        font-variant-numeric: tabular-nums;
      }
      .lplan {
        color: var(--z-accent, #7fa7dc);
        font-weight: 600;
      }
      .idle {
        position: sticky;
        left: 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-top: 4px;
        max-width: min(100%, 100vw - 64px);
      }
      .ihead {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 12px;
      }
      .ihead span {
        font-size: 12px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--z-muted);
      }
      .ichips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .ichip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 2px 10px 2px 2px;
        border-radius: 999px;
        border: 1px solid var(--z-border);
        background: none;
        color: var(--z-text);
        font: inherit;
        font-size: 12px;
        white-space: nowrap;
      }
      button.ichip {
        cursor: pointer;
      }
      button.ichip:focus-visible,
      .tonight:focus-visible {
        outline: 2px solid var(--z-charge);
      }
      .ichip svg {
        position: static;
        width: auto;
        height: auto;
      }
      .ichip b {
        font-weight: 600;
      }
      .tonight {
        margin-left: auto;
        min-height: 36px;
        padding: 0 16px;
        border: 0;
        border-radius: 10px;
        background: var(--z-accent, #7fa7dc);
        color: var(--z-on-accent, #0b1a2a);
        font: inherit;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
      }
      .lb {
        position: absolute;
        top: 3px;
        bottom: 3px;
        box-sizing: border-box;
        border-radius: 5px;
      }
      .lb.planned,
      .lb.running {
        background: var(--k);
      }
      .lb.window {
        background: var(--k);
        opacity: 0.25;
      }
      .lb.shadow {
        border: 1.5px solid var(--k);
      }
      .lb.external {
        border: 1.5px dashed var(--k);
      }
      .lb.avoid {
        border: 1px solid var(--k);
        background: repeating-linear-gradient(135deg, var(--k) 0 4px, transparent 4px 8px);
      }
      .lmark {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 2px;
        background: var(--z-muted);
      }
      .lnow {
        position: absolute;
        top: -2px;
        bottom: -2px;
        width: 2px;
        background: var(--z-text);
      }
      .pills {
        position: relative;
        margin-bottom: 30px;
      }
      .pill {
        position: absolute;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 2px 8px 2px 3px;
        border-radius: 999px;
        background: var(--z-card);
        border: 1px solid var(--z-border);
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
        transform: translateX(-12px);
      }
      .pill[style^="right"] {
        transform: none;
      }
      .pill svg {
        position: static;
        width: auto;
        height: auto;
      }
      .col {
        position: absolute;
        top: 0;
        bottom: 0;
        opacity: 0.28;
        pointer-events: none;
      }
      :host {
        display: block;
        min-width: 0;
      }
      h2 .info {
        margin-left: 6px;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        border: 1px solid var(--z-accent, #7fa7dc);
        background: transparent;
        color: var(--z-accent, #7fa7dc);
        font: italic 600 12px/1 serif;
        cursor: pointer;
        vertical-align: 2px;
      }
      h2 .info.on {
        background: var(--z-accent-soft, rgba(127, 167, 220, 0.2));
      }
      .fcinfo {
        background: var(--z-accent-soft, rgba(127, 167, 220, 0.12));
        border-radius: 8px;
        padding: 8px 12px;
        margin: 0 0 10px;
        font-size: 12.5px;
      }
      .fcinfo p {
        margin: 3px 0;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .fcinfo .muted {
        color: var(--z-muted);
      }
      .fcinfo .fsw {
        flex: none;
        width: 18px;
        height: 10px;
        border-radius: 2px;
      }
      .fcinfo .fsw.fbar {
        background: var(--z-bar);
        opacity: 0.55;
      }
      .fcinfo .fsw.fdash {
        height: 0;
        border-top: 2px dashed var(--z-text);
        border-radius: 0;
      }
      .fcinfo .fsw.fband2 {
        background: var(--z-accent, #7fa7dc);
        opacity: 0.3;
      }
      .card {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 16px;
        padding: 20px 24px 18px;
        display: flex;
        flex-direction: column;
        gap: 16px;
        color: var(--z-text);
        font-family: var(--z-font);
      }
      .sun .dot {
        display: inline-block;
        width: 8px;
        height: 8px;
        border-radius: 2px;
        background: var(--z-sun, #f2c94c);
        margin-right: 6px;
        vertical-align: 0;
      }
      .spread {
        margin-left: 10px;
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--z-info-bg);
        font-family: var(--z-font);
        font-size: 12px;
        font-weight: 600;
        vertical-align: middle;
        white-space: nowrap;
      }
      .chart.compact {
        padding: 20px 0 0 0;
      }
      .chart.compact .axis,
      .chart.compact .nowpill {
        display: none;
      }
      .chart.compact .band {
        height: 5px;
        margin-top: 4px;
      }
      .chart.compact .ticks span {
        font-size: 10px;
      }
      /* Period buttons in the header, right of the price now (mock A, 04-12). */
      .ctop {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 6px 8px;
        flex-wrap: wrap;
      }
      .cbuttons {
        display: inline-flex;
        padding: 2px;
        border-radius: 999px;
        background: var(--z-track);
      }
      .cbuttons button {
        min-height: 26px;
        padding: 0 10px;
        border: 0;
        border-radius: 999px;
        background: none;
        color: var(--z-muted);
        font: inherit;
        font-size: 12px;
        cursor: pointer;
      }
      .cbuttons button.on {
        background: var(--z-text);
        color: var(--z-on-text, #111);
        font-weight: 600;
      }
      .chead {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .ctitle {
        font-size: 14px;
        margin-right: 6px;
      }
      .cmuted {
        color: var(--z-muted);
        font-size: 12px;
      }
      .cmuted b {
        color: var(--z-text);
      }
      .cnow {
        font-family: var(--z-font-head);
        font-size: 20px;
        font-variant-numeric: tabular-nums;
      }
      .card.embedded {
        background: none;
        border: 0;
        border-radius: 0;
        padding: 0;
        gap: 10px;
      }
      .band[hidden] {
        display: none;
      }
      .skeleton {
        height: 320px;
        border-radius: 12px;
        background: var(--z-track);
      }
      .head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      h2 {
        margin: 0;
        font-family: var(--z-font-head);
        font-size: 20px;
      }
      .tabs {
        display: flex;
        gap: 4px;
        padding: 4px;
        border-radius: 999px;
        background: var(--z-bg);
        border: 1px solid var(--z-border);
      }
      .tabs button {
        min-height: 36px;
        padding: 0 16px;
        border: 0;
        border-radius: 999px;
        background: transparent;
        color: var(--z-text);
        font: inherit;
        font-size: 14px;
        cursor: pointer;
      }
      .tabs button.on {
        background: var(--z-text);
        color: var(--z-on-text);
        font-weight: 600;
      }
      .tabs button:focus-visible,
      .plot:focus-visible {
        outline: 2px solid var(--z-charge);
        outline-offset: 2px;
      }
      .prices {
        display: flex;
        flex-wrap: wrap;
        border: 1px solid var(--z-border);
        border-radius: 12px;
        overflow: hidden;
      }
      .cell {
        flex: 1 1 180px;
        padding: 12px 16px;
        display: flex;
        flex-direction: column;
        gap: 2px;
        border-left: 1px solid var(--z-border);
        margin-left: -1px;
      }
      .cell.now {
        flex: 1 1 150px;
        background: var(--z-bg);
      }
      .cap {
        font-size: 12px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: var(--z-muted);
      }
      .value {
        font-family: var(--z-font-head);
        font-size: 22px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
      .value.small {
        font-size: 18px;
      }
      .sub {
        font-size: 13px;
        color: var(--z-muted);
        font-variant-numeric: tabular-nums;
      }
      .note {
        margin: 0;
        padding: 10px 14px;
        border-radius: 10px;
        background: var(--z-info-bg);
        font-size: 14px;
        line-height: 1.5;
      }
      .note.forced {
        border-color: color-mix(in srgb, var(--z-charge) 50%, transparent);
      }
      .note.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .empty {
        margin: 0;
        color: var(--z-muted);
      }
      .scroll {
        overflow-x: auto;
        overflow-y: visible;
      }
      .chart {
        position: relative;
        padding: 26px 44px 0 52px;
      }
      .axis {
        position: absolute;
        top: calc(26px + var(--pills-h, 0px));
        height: var(--z-plot-h, 220px);
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        font-size: 12px;
        color: var(--z-muted);
        font-variant-numeric: tabular-nums;
      }
      .axis.left {
        left: 0;
        width: 46px;
        text-align: right;
      }
      .axis.right {
        right: 0;
        width: 40px;
        white-space: nowrap;
      }
      .plot {
        position: relative;
        height: var(--z-plot-h, 220px);
        border-bottom: 1px solid var(--z-border);
        touch-action: pan-x;
      }
      .grid {
        position: absolute;
        left: 0;
        right: 0;
        border-top: 1px dashed var(--z-border);
      }
      .zero {
        position: absolute;
        left: 0;
        right: 0;
        border-top: 1px solid var(--z-muted);
      }
      .bar {
        position: absolute;
        box-sizing: border-box;
        border-left: 0.5px solid var(--z-card);
        background: var(--bar, var(--z-bar));
      }
      .bar.past {
        opacity: 0.4;
      }
      .fline {
        fill: none;
        stroke: var(--z-text);
        stroke-width: 1.5px;
        stroke-dasharray: 4 3;
        vector-effect: non-scaling-stroke;
      }
      .fband {
        fill: var(--z-text);
        opacity: 0.08;
        stroke: none;
      }
      .fcline {
        margin: -4px 2px 0;
        font-size: 12px;
        line-height: 1.5;
        color: var(--z-muted);
        font-variant-numeric: tabular-nums;
      }
      .fcline b {
        color: var(--z-text);
        font-weight: 600;
      }
      .fcline .src {
        font-size: 9px;
        opacity: 0.8;
      }
      .bar.ind {
        /* Forecast quarters: the same colour, fainter (no stripes; the dashed line shows the forecast). */
        opacity: 0.45;
      }
      .bar.cur {
        background: var(--z-text);
        opacity: 1;
      }
      .bar.focus {
        background: var(--z-charge);
        opacity: 1;
      }
      svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
        pointer-events: none;
      }
      .halo,
      .soc {
        fill: none;
        stroke-linejoin: round;
        vector-effect: non-scaling-stroke;
      }
      .halo {
        stroke: var(--z-card);
        stroke-width: 7;
      }
      .soc {
        stroke: var(--z-text);
        stroke-width: 3;
        stroke-dasharray: 6 5;
      }
      .soc.measured {
        stroke-dasharray: none;
        opacity: 0.7;
      }
      .split {
        position: absolute;
        top: -20px;
        bottom: 0;
        border-left: 1px solid var(--z-border);
      }
      .dayname {
        position: absolute;
        top: -22px;
        font-size: 12px;
        font-weight: 600;
        color: var(--z-muted);
        white-space: nowrap;
      }
      .nowline {
        position: absolute;
        top: -8px;
        bottom: 0;
        border-left: 2px solid var(--z-text);
        pointer-events: none;
      }
      .nowpill {
        position: absolute;
        top: -26px;
        transform: translateX(-50%);
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--z-text);
        color: var(--z-on-text);
        font-size: 11px;
        font-weight: 600;
        pointer-events: none;
      }
      .tip {
        position: absolute;
        top: 8px;
        z-index: 2;
        min-width: 170px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-card);
        border: 1px solid var(--z-border);
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
        display: flex;
        flex-direction: column;
        gap: 2px;
        font-size: 13px;
        font-variant-numeric: tabular-nums;
        pointer-events: none;
      }
      .band {
        display: flex;
        height: 14px;
        margin-top: 6px;
        border-radius: 4px;
        overflow: hidden;
        background: var(--z-track);
      }
      .seg + .seg {
        /* A subtle edge between the blocks instead of patterns. */
        box-shadow: inset 1px 0 0 var(--z-card);
      }
      .seg.past {
        opacity: 0.4;
      }
      .neg {
        position: absolute;
        background: var(--z-red, #d64545);
        opacity: 0.8;
        border-radius: 0 0 2px 2px;
      }
      .neg.past {
        opacity: 0.35;
      }
      .cut {
        position: absolute;
        bottom: 2px;
        width: 10px;
        height: 10px;
        margin-left: -5px;
        border-radius: 2px;
        background:
          linear-gradient(
            135deg,
            transparent 42%,
            var(--z-red, #d64545) 42% 58%,
            transparent 58%
          ),
          var(--z-solar);
        opacity: 0.9;
      }
      .negtext {
        color: var(--z-red, #d64545);
        font-weight: 600;
      }
      .negnote {
        display: flex;
        flex-wrap: wrap;
        gap: 6px 12px;
        align-items: center;
      }
      button.link {
        border: 0;
        background: none;
        padding: 0;
        font: inherit;
        font-weight: 700;
        color: inherit;
        text-decoration: underline;
        cursor: pointer;
      }
      .runlane {
        position: relative;
        margin-top: 4px;
      }
      .run {
        position: absolute;
        height: 16px;
        border-radius: 5px;
        background: color-mix(in srgb, var(--z-charge) 22%, transparent);
        border: 1px solid color-mix(in srgb, var(--z-charge) 60%, transparent);
        color: var(--z-text);
        font-size: 10.5px;
        line-height: 14px;
        padding: 0 4px;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        box-sizing: border-box;
      }
      .sunlane {
        display: flex;
        align-items: flex-end;
        height: 18px;
        margin-top: 2px;
        border-radius: 3px;
        overflow: hidden;
        background: var(--z-track);
      }
      .sq {
        flex: 1 1 0;
        height: 100%;
        display: flex;
        align-items: flex-end;
      }
      .sq i {
        display: block;
        width: 100%;
        background: var(--z-solar);
      }
      .sq i.fut {
        opacity: 0.55;
      }
      .sq i.over {
        background: var(--z-solar-over);
      }
      .ticks {
        position: relative;
        height: 22px;
      }
      .ticks span {
        position: absolute;
        top: 5px;
        transform: translateX(-50%);
        font-size: 11px;
        color: var(--z-muted);
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .ticks span:first-child {
        transform: none;
      }
      .legend {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 16px;
        font-size: 13px;
        color: var(--z-muted);
      }
      .li {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .sw {
        width: 14px;
        height: 14px;
        border-radius: 3px;
        display: inline-block;
      }
      .line {
        width: 18px;
        border-top: 3px dashed var(--z-text);
        display: inline-block;
      }
      .line.solid {
        border-top-style: solid;
        opacity: 0.7;
      }
      @media (max-width: 700px) {
        .card {
          padding: 16px;
        }
        /* Scroll sideways; the chart starts 2 hours before now (see updated()). */
        .chart {
          min-width: 680px;
        }
        .chart.wide {
          min-width: 1300px;
        }
        /* A dashboard card fits its column: no scrolling. */
        .card.embedded .chart,
        .card.embedded .chart.wide {
          min-width: 0;
        }
      }
    `,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    "zephyr-control-prices-plan": ZephyrControlPricesPlan;
  }
}
