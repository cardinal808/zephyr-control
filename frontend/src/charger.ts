// The tab *Laadpaal* (mock C8): power now, the four modes, the session (ready by + goal, Adjust),
// the messages in plain language, progress and costs, and the plan's blocks on the 24-hour bar.
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { errorText, type ChargerView, type Snapshot } from "./api";
import { acceptPower, setCar, setMode } from "./charger-control";
import { wouldLine, wouldStyles } from "./shadow";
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
  requestParts,
  titleOf,
  windowsOf,
  windowsText,
} from "./charger-rules";
import { element } from "./define";
import { readyByText } from "./ready-by";
import { clock, euro, hhmm } from "./format";
import { t, type Lang } from "./i18n";
import { kindBadge } from "./kinds";
import { theme } from "./theme";
import type { Hass } from "./types";
import { localeOf } from "./prefs";

const CLOUD = html`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.1 9.1 4.5 4.5 0 0 0 7 18z" /></svg>`;

const PLUG = html`<svg class="icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4" y="3" width="11" height="18" rx="2" /><path d="M7 7h5" /><path d="M10.5 10 8 14h3l-2 4" /><path d="M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-2-2" /></svg>`;

@element("zephyr-control-charger")
export class ChargerCard extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) language: Lang = "en";
  @property({ attribute: false }) data: Snapshot | null = null;
  @property({ attribute: false }) charger: ChargerView | null = null;
  @property({ type: Boolean, reflect: true }) dark = false;
  /** A row in *Laden* on the overview (mock 20-12): the details open by tapping it. */
  @property({ type: Boolean, reflect: true }) compact = false;

  @state() private busy = false;
  @state() private open = false;
  @state() private error = "";
  @state() private adjusting = false;
  /** The mode just chosen, shown at once until Control confirms it. */
  @state() private chosen: string | null = null;

  private get locale(): string {
    return localeOf(this.hass, this.language);
  }

  override willUpdate(changed: Map<string, unknown>): void {
    if (changed.has("charger") && this.chosen && this.charger?.mode === this.chosen)
      this.chosen = null;
  }

  private async act(fn: () => Promise<void>): Promise<void> {
    this.busy = true;
    this.error = "";
    try {
      await fn();
    } catch (err) {
      this.error = t(this.language, "failed", { error: errorText(err) });
    } finally {
      this.busy = false;
    }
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
    if (this.compact) return this.row(c, d);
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
    const power = c.state === "done" || c.reason === "full_or_absent" ? null : kw(c.power_w, loc);
    const pct = progressOf(c);
    const spans = spansOf(d.now, d.horizon_end, c.blocks);
    const ext = (w: { start: string; end: string } | null | undefined) =>
      w ? spansOf(d.now, d.horizon_end, [{ start: w.start, end: w.end, power_w: 0 }]) : [];
    const appSpans = c.control === "external" ? ext(c.external_window) : [];
    const adviceSpans =
      c.control === "external" && c.advice && (c.advice.saving_eur ?? 0) > 0 ? ext(c.advice) : [];
    const goalMark = markOf(d.now, d.horizon_end, c.ready_by);
    const readyText = readyByText(c, loc);
    const ready = readyText ? t(lang, readyText.key, readyText.params) : null;
    const external = c.control === "external";
    const about = [c.car ? c.name : null];
    if (c.control === "switch") about.push(t(lang, "charger.by_switch"));
    if (c.control === "automation") about.push(t(lang, "charger.by_automation"));
    if (c.control === "evcc") about.push(t(lang, "charger.via_evcc"));
    if (c.phase_line) about.push(t(lang, "charger.one_phase", { line: c.phase_line }));
    if (external) about.push(t(lang, "charger.app_steers", { car: c.car?.name ?? t(lang, "charger.the_car") }));
    const head = about.filter(Boolean).join(" · ");
    const windows = external ? [] : windowsOf(c.blocks);
    const windowLine = windowsText(windows, t(lang, "charger.and"));
    const others = d.chargers ?? [];
    return html`
      <section class="card">
        <div class="head">
          ${PLUG}
          <div class="title">
            <h2>${titleOf(c)}</h2>
            ${head ? html`<span class="muted small">${head}</span>` : nothing}
            ${sub ? html`<span class="muted small">${sub}</span>` : nothing}
          </div>
          <span class="chip ${chargerTone(c)}">${t(lang, chipKey(c))}</span>
        </div>
        ${this.cars(c)}
        ${this.request(c)}
        ${c.shadow && !external && c.target_w && c.state !== "done" && c.state !== "idle"
          ? wouldLine(t(lang, "shadow_mode.would"), t(lang, "shadow_mode.would_charge", { power: kw(c.target_w, loc) ?? "" }))
          : nothing}
        ${external ? this.external(c) : nothing}
        ${!external && windowLine && session && c.state !== "done"
          ? html`<div class="window">
              <span class="muted small">${t(lang, c.shadow ? "shadow_mode.would_charge_window" : "charger.charges")}</span>
              <span class="big">${windowLine}${c.planned_kwh != null ? ` · ${kwh(c.planned_kwh, loc)}` : ""}</span>
            </div>`
          : nothing}
        ${notesOf(c, others)
          .filter((n) => n.key === "charger.reason.other_captain")
          .map((n) => this.note(n.key, n.tone, c, ready))}
        ${session && power && !external && c.mode === "solar"
          ? html`<div class="power">
              <div class="pv"><span class="muted small">${t(lang, "charger.charging")}</span><span class="big">${power}</span></div>
              ${c.follows_solar
                ? html`<div class="pv"><span class="muted small">${t(lang, "charger.sun")}</span><span class="own-sun good">${t(lang, "charger.follows_solar")}</span></div>`
                : c.solar_surplus_w != null
                  ? html`<div class="pv"><span class="muted small">${t(lang, "charger.solar_over")}</span><span class="big good">${kw(c.solar_surplus_w, loc)}</span></div>`
                  : nothing}
            </div>`
          : session && power && !external
            ? html`<div class="power">
                <span class="big">${power}</span>
                <span class="muted"
                  >${c.target_w && c.state !== "blocked"
                    ? t(lang, "charger.of_planned", { power: kw(c.target_w, loc) ?? "" })
                    : t(lang, "charger.now")}</span
                >
              </div>`
            : nothing}
        ${session || external ? nothing : html`<span class="muted small">${t(lang, "charger.on_connect")}</span>`}
        <div class="modes" ?hidden=${external} role="group" aria-label=${t(lang, "charger.modes")}>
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
        ${!session && c.control !== "external" && (c.mode === "plan" || c.mode === "solar")
          ? html`<div class="session">
              <span>${c.next ? nextText(c, lang, loc) : t(lang, "charger.dialog.title_next")}</span>
              <button class="small-btn" @click=${() => (this.adjusting = true)}>${t(lang, "charger.adjust")}</button>
            </div>`
          : nothing}
        ${session && (c.mode === "plan" || c.mode === "solar")
          ? html`<div class="session">
              <span
                >${ready
                  ? html`<b>${ready}</b>`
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
        ${!session && !external
          ? html`<span class="muted small"
              >${c.assumed_connected
                ? t(lang, "charger.assumed_hint", { time: ready ?? "" })
                : ready
                  ? t(lang, "charger.connect_hint", { time: ready })
                  : t(lang, "charger.connect_hint_plain")}</span
            >`
          : nothing}
        ${notesOf(c, others)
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
        ${spans.length || appSpans.length || (session && goalMark !== null)
          ? html`<div class="bar-wrap" aria-hidden="true">
              <div class="bar">
                ${spans.map(
                  (s) =>
                    html`<div
                      class="span ${c.mode === "solar" ? "solar" : ""}"
                      style="left:${s.from * 100}%;width:${Math.max(0.8, (s.to - s.from) * 100)}%"
                    ></div>`,
                )}
                ${appSpans.map(
                  (s) => html`<div class="span app" style="left:${s.from * 100}%;width:${Math.max(0.8, (s.to - s.from) * 100)}%"></div>`,
                )}
                ${adviceSpans.map(
                  (s) => html`<div class="span advice-span" style="left:${s.from * 100}%;width:${Math.max(0.8, (s.to - s.from) * 100)}%"></div>`,
                )}
                <div class="mark now"></div>
                ${goalMark !== null
                  ? html`<div class="mark goal" style="left:${goalMark * 100}%"></div>`
                  : nothing}
              </div>
              <div class="ticks">${this.ticks(d)}</div>
              <div class="legend muted">
                ${appSpans.length
                  ? html`<span><i class="swatch app"></i>${t(lang, "charger.legend_app")}</span>
                      ${adviceSpans.length ? html`<span><i class="swatch advice-span"></i>${t(lang, "charger.legend_advice")}</span>` : nothing}`
                  : html`<span><i class="swatch ${c.mode === "solar" ? "solar" : ""}"></i>${t(
                      lang,
                      c.mode === "solar" ? "charger.legend_solar" : "charger.legend_plan",
                    )}</span>`}
                ${goalMark !== null
                  ? html`<span><i class="goal-line"></i>${t(lang, "charger.legend_ready")}</span>`
                  : nothing}
              </div>
            </div>`
          : nothing}
        ${c.cloud ? html`<div class="cloud muted small">${CLOUD}${t(lang, "charger.cloud")}</div>` : nothing}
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

  /** *Laden* (mock 20-12): one row with what it does, the modes and *Adjust*; the rest on tapping it.
   * The plan's blocks are in the planner's lane above, so the row has no bar of its own. */
  private row(c: ChargerView, d: Snapshot): TemplateResult {
    const lang = this.language;
    const loc = this.locale;
    const session = c.state !== "idle";
    const external = c.control === "external";
    const active = c.state === "blocked" ? this.chosen : (this.chosen ?? c.mode);
    const readyText = readyByText(c, loc);
    const ready = readyText ? t(lang, readyText.key, readyText.params) : null;
    const power = c.state === "done" || c.reason === "full_or_absent" ? null : kw(c.power_w, loc);
    const pct = progressOf(c);
    const windowLine = external ? null : windowsText(windowsOf(c.blocks), t(lang, "charger.and"));
    const parts: string[] = [];
    if (c.control === "evcc") parts.push(t(lang, "charger.via_evcc"));
    if (c.car) parts.push(c.car.name);
    if (session) {
      if (ready) parts.push(ready);
      // The week's departure lies further than ZEPHYR plans now: *ready by* moves along to it.
      if (c.wanted_by) parts.push(t(lang, "charger.row.week_later", { time: clock(c.wanted_by, loc) ?? "" }));
      if (c.state === "done" && c.keep_on_full) parts.push(t(lang, "charger.row.kept_on"));
      const from = c.not_before && Date.parse(c.not_before) > Date.now() ? clock(c.not_before, loc) : null;
      if (from && c.state !== "done") parts.push(t(lang, "charger.row.from", { time: from }));
      if (c.goal !== null && (c.mode === "plan" || c.mode === "solar"))
        parts.push(c.goal_unit === "%" ? t(lang, "charger.goal_soc", { n: c.goal }) : t(lang, "charger.goal_kwh", { n: c.goal }));
      if (c.state === "charging" && power) parts.push(t(lang, "charger.row.charging_now", { power }));
      else if (windowLine && c.state !== "done") parts.push(t(lang, "charger.row.charges", { time: windowLine }));
      if (c.mode === "plan" && c.cost_eur !== null) parts.push(euro(c.cost_eur, loc));
      if (c.fixed_current != null) parts.push(t(lang, "charger.row.amps", { a: c.fixed_current }));
    } else if (c.next) {
      parts.push(nextText(c, lang, loc));
    } else if (c.last_session?.energy_kwh != null) {
      parts.push(
        t(lang, "charger.last_session", {
          energy: kwh(c.last_session.energy_kwh, loc) ?? "",
          time: clock(c.last_session.finished_at ?? null, loc) ?? "",
        }),
      );
    }
    if (external && c.external_window)
      parts.push(t(lang, "charger.row.app_charges", { time: `${hhmmOf(c.external_window.start)} – ${hhmmOf(c.external_window.end)}` }));
    const notes = notesOf(c, d.chargers ?? []);
    // A problem stays in sight; the rest is in the details.
    const shown = this.open ? notes : notes.filter((n) => n.tone === "bad");
    return html`
      <div class="row">
        <button
          type="button"
          class="what"
          aria-expanded=${this.open ? "true" : "false"}
          @click=${() => (this.open = !this.open)}
        >
          ${kindBadge("charger", 32)}
          <span class="lines">
            <span class="name"><b>${titleOf(c)}</b><span class="chip ${chargerTone(c)}">${t(lang, chipKey(c))}</span></span>
            ${parts.length ? html`<span class="muted small">${parts.join(" · ")}</span>` : nothing}
            ${session && pct !== null
              ? html`<span class="track thin" aria-hidden="true"><span class="fill" style="width:${pct}%"></span></span>`
              : nothing}
          </span>
        </button>
        <span class="acts">
          ${external
            ? nothing
            : html`<span class="seg" role="group" aria-label=${t(lang, "charger.modes")}>
                ${MODES.map(
                  (m) => html`<button
                    class="mode ${m === active ? "on" : ""}"
                    aria-pressed=${m === active ? "true" : "false"}
                    title=${t(lang, `charger.mode.${m}`)}
                    ?disabled=${this.busy}
                    @click=${() => this.mode(m)}
                  >
                    ${t(lang, `charger.row.mode.${m}`)}
                  </button>`,
                )}
              </span>`}
          ${!external && (c.mode === "plan" || c.mode === "solar")
            ? html`<button class="small-btn" @click=${() => (this.adjusting = true)}>${t(lang, "charger.adjust")}…</button>`
            : nothing}
        </span>
      </div>
      ${shown.map((n) => this.note(n.key, n.tone, c, ready))}
      ${this.open
        ? html`<div class="details">
            ${this.cars(c)}
            ${this.request(c)}
            ${c.shadow && !external && c.target_w && c.state !== "done" && session
              ? wouldLine(t(lang, "shadow_mode.would"), t(lang, "shadow_mode.would_charge", { power: kw(c.target_w, loc) ?? "" }))
              : nothing}
            ${external ? this.external(c) : nothing}
            ${session && pct !== null
              ? html`<span class="small">${t(lang, "charger.charged_of", {
                  charged: kwh(c.charged_kwh, loc) ?? "",
                  total: kwh((c.charged_kwh ?? 0) + (c.remaining_kwh ?? 0), loc) ?? "",
                })}</span>`
              : nothing}
            ${session ? this.stats(c) : nothing}
            ${!session && !external
              ? html`<span class="muted small"
                  >${c.assumed_connected
                    ? t(lang, "charger.assumed_hint", { time: ready ?? "" })
                    : ready
                      ? t(lang, "charger.connect_hint", { time: ready })
                      : t(lang, "charger.connect_hint_plain")}</span
                >`
              : nothing}
            ${c.cloud ? html`<div class="cloud muted small">${CLOUD}${t(lang, "charger.cloud")}</div>` : nothing}
          </div>`
        : nothing}
      ${this.error ? html`<div class="note bad">${this.error}</div>` : nothing}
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

  /** A charger the user's own automation switches: what Control asks, and that it writes nothing. */
  private request(c: ChargerView): TemplateResult | typeof nothing {
    const r = requestParts(c);
    if (!r) return nothing;
    const lang = this.language;
    const parts = [t(lang, r.key)];
    if (r.current != null) parts.push(`${r.current} A`);
    if (r.phases != null) parts.push(t(lang, r.phases === 1 ? "charger.request.one_phase" : "charger.request.phases", { n: r.phases }));
    return html`<div class="window">
        <span class="muted small">${t(lang, "charger.request.label")}</span>
        <span class="big">${parts.join(" · ")}</span>
      </div>
      <span class="muted small">${t(lang, "charger.request.note")}</span>`;
  }

  /** The car of this session (C9): only when Control knows cars and there is (or always is) a session. */
  private cars(c: ChargerView): TemplateResult | typeof nothing {
    const cars = this.data?.cars ?? [];
    if (!cars.length || (c.state === "idle" && !c.assumed_connected)) return nothing;
    const lang = this.language;
    const on = c.car?.id ?? null;
    return html`<div class="cars" role="group" aria-label=${t(lang, "charger.car")}>
      <span class="muted small">${t(lang, "charger.car")}</span>
      ${cars.map(
        (car) => html`<button
          class="pill ${car.id === on ? "on" : ""}"
          aria-pressed=${car.id === on ? "true" : "false"}
          ?disabled=${this.busy}
          @click=${() => car.id !== on && this.act(() => setCar(this.hass!, c.id, car.id))}
        >
          ${car.name}
        </button>`,
      )}
      <button
        class="pill ${on === null ? "on" : ""}"
        aria-pressed=${on === null ? "true" : "false"}
        ?disabled=${this.busy}
        @click=${() => on !== null && this.act(() => setCar(this.hass!, c.id, null))}
      >
        ${t(lang, "charger.other_car")}
      </button>
    </div>`;
  }

  /** A charger the car's app steers (C9): the app's window, ZEPHYR's advice and the power. */
  private external(c: ChargerView): TemplateResult {
    const lang = this.language;
    const loc = this.locale;
    const w = c.external_window;
    const a = c.advice;
    const app = c.car?.name ?? t(lang, "charger.the_car");
    const good = a && (a.saving_eur === null || a.saving_eur <= 0);
    const assumed = kw(c.target_w || null, loc);
    return html`
      ${w
        ? html`<div class="window">
            <span class="muted small">${t(lang, "charger.app_charges")}</span>
            <span class="big">${hhmmOf(w.start)} – ${hhmmOf(w.end)}</span>
          </div>`
        : html`<span class="muted small">${t(lang, "charger.no_app_window")}</span>`}
      ${a
        ? html`<div class="advice ${good ? "good" : ""}">
            <span class="advice-label">${t(lang, "charger.advice")}</span>
            <span class="advice-main"
              >${good
                ? t(lang, "charger.advice_good")
                : t(lang, "charger.advice_set", { app, from: hhmmOf(a.start) ?? "", to: hhmmOf(a.end) ?? "" })}</span
            >
            <span class="small"
              >${good
                ? t(lang, "charger.advice_good_sub", { time: hhmmOf(c.ready_by) ?? "" })
                : t(lang, "charger.advice_sub", {
                    saving: euro(a.saving_eur ?? 0, loc),
                    energy: kwh(a.kwh, loc) ?? "",
                    cost: euro(a.cost_eur, loc),
                  })}</span
            >
          </div>`
        : nothing}
      ${assumed || c.power_estimate_w != null
        ? html`<div class="pv">
            <span class="muted small">${t(lang, "charger.power")}</span>
            <span class="power-row"
              >${assumed
                ? html`<b>${assumed}</b> <span class="muted small">${t(lang, "charger.assumed")}</span>`
                : nothing}
              ${c.power_estimate_w != null
                ? html`<span class="muted small"
                      >${t(lang, "charger.measured", { power: kw(c.power_estimate_w, loc) ?? "" })}</span
                    ><button class="small-btn" ?disabled=${this.busy} @click=${() => this.act(() => acceptPower(this.hass!, c.id))}>
                      ${t(lang, "charger.accept")}
                    </button>`
                : nothing}</span
            >
          </div>`
        : nothing}
      <span class="muted small">${t(lang, "charger.external_note")}</span>
      ${this.data?.shadow ? html`<span class="muted small">${t(lang, "shadow_mode.external")}</span>` : nothing}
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
    wouldStyles,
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
      .window .big {
        font-size: 26px;
      }
      .window,
      .pv {
        display: grid;
        gap: 2px;
      }
      .power .pv .big {
        font-size: 28px;
      }
      .good {
        color: var(--z-good-text);
      }
      .own-sun {
        font-size: 18px;
        font-weight: 600;
      }
      .power-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px 14px;
        font-size: 17px;
      }
      .cars {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .cars .muted {
        margin-right: 4px;
      }
      .pill {
        min-height: 32px;
        padding: 0 12px;
        border-radius: 999px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        font-size: 13px;
        cursor: pointer;
      }
      .pill.on {
        border: 2px solid var(--z-accent);
        background: var(--z-info-bg);
        color: var(--z-info-text);
        font-weight: 600;
      }
      .advice {
        display: grid;
        gap: 4px;
        padding: 12px 14px;
        border-radius: 12px;
        background: var(--z-info-bg);
        color: var(--z-info-text);
      }
      .advice.good {
        background: var(--z-good-bg);
        color: var(--z-good-text);
      }
      .advice-label {
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.02em;
        text-transform: uppercase;
      }
      .advice-main {
        font: 600 20px var(--z-font-head);
      }
      .cloud {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      [hidden] {
        display: none !important;
      }
      .span.app,
      .swatch.app {
        background: transparent;
        border: 2px dashed var(--z-muted);
        box-sizing: border-box;
      }
      .span.advice-span,
      .swatch.advice-span {
        background: transparent;
        border: 2px solid var(--z-good-text);
        box-sizing: border-box;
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
          :host([compact]) {
        display: grid;
        gap: 8px;
        padding: 10px 0;
        border-top: 1px solid var(--z-border);
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px 12px;
      }
      button.what {
        flex: 1 1 260px;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 12px;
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
      .track.thin {
        display: block;
        height: 6px;
        max-width: 360px;
        margin-top: 4px;
      }
      .track.thin .fill {
        display: block;
        background: var(--z-k-charger-fg);
      }
      .acts {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        margin-left: auto;
      }
      .seg {
        display: inline-flex;
        gap: 2px;
        padding: 3px;
        border-radius: 12px;
        border: 1px solid var(--z-border);
        background: var(--z-bg);
      }
      .seg .mode {
        min-height: 36px;
        padding: 0 12px;
        border: 0;
        border-radius: 9px;
      }
      .seg .mode.on {
        background: var(--z-accent);
        color: var(--z-on-accent);
        font-weight: 600;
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
        .acts {
          margin-left: 0;
        }
      }
`,
  ];
}

/** What is set for the next session, in one line: *Volgende keer: vanaf 20:00 · klaar om 07:00 · +10 kWh erbij · 10 A*. */
export function nextText(c: ChargerView, lang: Lang, loc: string): string {
  const n = c.next;
  if (!n) return "";
  const parts: string[] = [];
  if (n.not_before) parts.push(t(lang, "charger.row.from", { time: clock(n.not_before, loc) ?? "" }));
  if (n.ready_by) parts.push(t(lang, "charger.row.ready_short", { time: clock(n.ready_by, loc) ?? "" }));
  if (n.goal != null)
    parts.push(c.goal_unit === "%" ? t(lang, "charger.goal_soc", { n: n.goal }) : t(lang, "charger.goal_kwh", { n: n.goal }));
  if (n.fixed_current != null) parts.push(t(lang, "charger.row.amps", { a: n.fixed_current }));
  return t(lang, "charger.row.next", { parts: parts.join(" · ") });
}
