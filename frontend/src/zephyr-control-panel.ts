// Zephyr Control panel (SPEC-zephyr-control C8), after the approved mock (Design canvas
// "Mock ZEPHYR Control paneel (C8)"). Everything comes from Control's websocket API
// (zephyr_control/subscribe and the actions; OPDRACHT-control-api-panel). Costs, the chosen start,
// the profile and ZEPHYR's proposal show as soon as ZEPHYR delivers them; until then the card
// shows the window ZEPHYR may use, and the dialog plans without a proposal.
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { errorCode, errorText, type Snapshot } from "./api";
import { kw } from "./charger-rules";
import { setShadow, wouldStyles } from "./shadow";
import "./log";
import { BUILD_MARKER, PANEL_BUILD, panelStale } from "./build";
import { currentOff, type Part } from "./off";
import { PREFS_EVENT, localeOf, panelDark, panelLanguage } from "./prefs";
import {
  minutesTo,
  nowAndNext,
  } from "./overview-rules";
import "./timeline";
import "./zephyr/prices-plan";
import { PLAN_VIEW_MIN_MS, fetchPlanView, pushedView, twoDays, type PlanViewState } from "./zephyr/plan-view";
import { deviceLanes, plannedTotals } from "./zephyr/device-lanes";
import { element } from "./define";
import "./dialog";
import "./ready-list";
import "./climate-list";
import { dearBlocks, isRowAirco } from "./climate-list";
import { CHANGED_EVENT } from "./settings";
import "./charge-list";
import "./climate";
import { clock, euro } from "./format";
import { t, type Lang } from "./i18n";
import { theme } from "./theme";
import type { Hass } from "./types";
import { LOGO } from "./logo";

/** Retry after "not_loaded": quickly during a reload, slowly after (like the ZEPHYR panel). */
const RELOAD_GRACE_MS = 60_000;
const RETRY_FAST_MS = 2_000;
const RETRY_SLOW_MS = 10_000;
/**
 * After an appliance is added, changed or removed Control reloads. Its update during the reload
 * can get lost (it is sent before the entry counts as loaded), so the panel subscribes again a
 * moment later, and once more for a slow reload.
 */
export const RESUBSCRIBE_AFTER_MS = [1_000, 4_000];

const GEAR = html`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></svg>`;
const PLUS = html`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>`;

function duration(minutes: number, lang: Lang): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? t(lang, "overview.hm", { h, m }) : t(lang, "overview.m", { m });
}

@element("zephyr-control-panel")
export class ZephyrControlPanel extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ type: Boolean }) narrow = false;
  @property({ attribute: false }) panel?: { config?: { version?: string; build?: string | null } };

  @state() private data: Snapshot | null = null;
  @state() private status: "loading" | "ok" | "reloading" | "not_loaded" = "loading";
  @state() private planning: string | null = null;
  @state() private tab: "appliances" | "settings" = "appliances";
  @state() private adding = false;
  @state() private shadowBusy = false;
  @state() private planView: PlanViewState = { kind: "unknown" };
  private planViewAsked = 0;
  /** The test switch `?zephyr_control_off=` (read once, when the panel opens). */
  private readonly off: ReadonlySet<Part> = new Set(currentOff());
  private planViewTimer?: number;

  private unsub?: () => Promise<void> | void;
  private subscribing = false;
  private retry?: number;
  private since: number | null = null;

  private get language(): Lang {
    return panelLanguage(this.hass);
  }

  private get locale(): string {
    return localeOf(this.hass, this.language);
  }

  private get dark(): boolean {
    return panelDark(this.hass);
  }

  /** A choice under *Weergave* changed (here or in another tab): draw again. */
  private onPrefs = (): void => this.requestUpdate();

  override connectedCallback(): void {
    super.connectedCallback();
    // The whole marker in the bundle (the backend finds it on disk) and on the page (for a report).
    this.setAttribute("data-build", BUILD_MARKER);
    this.addEventListener(CHANGED_EVENT, this.onChanged);
    window.addEventListener(PREFS_EVENT, this.onPrefs);
    window.addEventListener("storage", this.onPrefs);
    if (this.hass) void this.subscribe();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener(CHANGED_EVENT, this.onChanged);
    window.removeEventListener(PREFS_EVENT, this.onPrefs);
    window.removeEventListener("storage", this.onPrefs);
    window.clearTimeout(this.retry);
    window.clearTimeout(this.planViewTimer);
    void this.unsub?.();
    this.unsub = undefined;
  }

  override shouldUpdate(changed: Map<string, unknown>): boolean {
    // Test switch *hass*: a new hass alone (states changing) does not draw again.
    if (this.off.has("hass") && this.data && changed.size === 1 && changed.has("hass")) return false;
    return true;
  }

  override updated(changed: Map<string, unknown>): void {
    this.toggleAttribute("dark", this.dark);
    if (changed.has("hass") && !this.unsub && !this.subscribing && !this.retry)
      void this.subscribe();
  }

  private onChanged = (): void => {
    for (const ms of RESUBSCRIBE_AFTER_MS) window.setTimeout(() => void this.resubscribe(), ms);
  };

  /** Drop the subscription and take a new one; the data stays on screen meanwhile. */
  private async resubscribe(): Promise<void> {
    if (this.subscribing || !this.isConnected) return;
    window.clearTimeout(this.retry);
    this.retry = undefined;
    const unsub = this.unsub;
    this.unsub = undefined;
    try {
      await unsub?.();
    } catch {
      // the old subscription may be gone already
    }
    this.since = null;
    await this.subscribe();
  }

  /** ZEPHYR's plan view via Control, at most every 30 s and at least every 5 minutes. */
  private async loadPlanView(force = false): Promise<void> {
    if (!this.hass || this.off.has("planview") || this.planView.kind === "unsupported" || pushedView(this.data)) return;
    const now = Date.now();
    if (!force && now - this.planViewAsked < PLAN_VIEW_MIN_MS) return;
    this.planViewAsked = now;
    const next = await fetchPlanView(this.hass);
    // A failed request keeps the view on screen; the next snapshot or the timer tries again.
    if (next.kind !== "unknown" || this.planView.kind !== "ok") this.planView = next;
    window.clearTimeout(this.planViewTimer);
    if (next.kind !== "unsupported")
      this.planViewTimer = window.setTimeout(() => void this.loadPlanView(true), 5 * 60_000);
  }

  private async subscribe(): Promise<void> {
    const conn = this.hass?.connection;
    if (!conn || this.unsub || this.subscribing) return;
    this.subscribing = true;
    try {
      this.unsub = await conn.subscribeMessage<Snapshot>(
        (data) => {
          if (this.off.has("live") && this.data) return; // test switch: the first snapshot only
          this.data = data;
          this.status = "ok";
          this.since = null;
          void this.loadPlanView();
        },
        { type: "zephyr_control/subscribe" },
      );
    } catch (err) {
      const now = Date.now();
      this.since ??= now;
      const fast = now - this.since < RELOAD_GRACE_MS;
      this.status =
        errorCode(err) === "not_loaded" && !fast ? "not_loaded" : "reloading";
      this.retry = window.setTimeout(
        () => {
          this.retry = undefined;
          void this.subscribe();
        },
        fast ? RETRY_FAST_MS : RETRY_SLOW_MS,
      );
    } finally {
      this.subscribing = false;
    }
  }

  /** The red blocks of the chart from now on, for the aircos' rule *off when expensive*. */
  private dear(d: Snapshot) {
    const view = pushedView(d) ?? (this.planView.kind === "ok" ? this.planView.view : null);
    return view ? dearBlocks(view.quarters, this.hass?.config?.time_zone ?? "UTC", d.now) : [];
  }

  /** ZEPHYR's "Prijzen en plan" card with the appliances; the 24-hour chart while there is no plan view. */
  private pricesPlan(lang: Lang, d: Snapshot): TemplateResult {
    const view = pushedView(d) ?? (this.planView.kind === "ok" ? this.planView.view : null);
    const lanes = deviceLanes(d);
    if (view)
      return html`<zephyr-control-prices-plan
        ?dark=${this.dark}
        .view=${twoDays(view, this.hass?.config?.time_zone ?? "UTC")}
        .uiLang=${lang}
        .locale=${this.locale}
        .timeZone=${this.hass?.config?.time_zone ?? "UTC"}
        .narrow=${this.narrow}
        .lanes=${lanes}
        .planned=${plannedTotals(lanes)}
        @plan-appliance=${(e: CustomEvent<{ id: string }>) => (this.planning = e.detail.id)}
      ></zephyr-control-prices-plan>`;
    return html`<zephyr-control-timeline
      ?dark=${this.dark}
      .hass=${this.hass}
      .language=${lang}
      .data=${d}
      @plan-appliance=${(e: CustomEvent<{ id: string }>) => (this.planning = e.detail.id)}
    ></zephyr-control-timeline>`;
  }

  override render(): TemplateResult {
    const lang = this.language;
    const link = this.data?.link.state;
    const planning = this.data?.appliances.find((a) => a.id === this.planning);
    return html`
      <header>
        <ha-menu-button
          .hass=${this.hass}
          .narrow=${this.narrow}
        ></ha-menu-button>
        <h1>${t(lang, "title")}</h1>
        <nav>
          <button
            class="tab ${this.tab === "appliances" ? "on" : ""}"
            aria-pressed=${this.tab === "appliances" ? "true" : "false"}
            @click=${() => (this.tab = "appliances")}
          >
            ${t(lang, "tabs.overview")}
          </button>
          <button
            class="tab ${this.tab === "settings" ? "on" : ""}"
            aria-pressed=${this.tab === "settings" ? "true" : "false"}
            @click=${() => (this.tab = "settings")}
          >
            ${GEAR}${t(lang, "tabs.settings")}
          </button>
        </nav>
        ${link === "ok"
          ? html`<span class="link" title=${t(lang, "link.ok")}
              ><span class="dot"></span
              ><span class="link-text">${t(lang, "link.ok")}</span></span
            >`
          : nothing}
      </header>
      <main>
        ${panelStale(this.panel?.config?.build) ? this.staleBanner(lang) : nothing}
        ${this.data?.shadow ? this.shadowBanner(lang) : nothing}
        ${this.tab === "settings"
          ? html`<zephyr-control-settings
              .hass=${this.hass}
              .language=${lang}
              .data=${this.data}
              .controlVersion=${this.panel?.config?.version ?? null}
              .adding=${this.adding}
              ?dark=${this.dark}
              @dialog-closed=${() => {
                if (this.adding) {
                  this.adding = false;
                  this.tab = "appliances";
                }
              }}
            ></zephyr-control-settings>`
          : this.body(lang)}
      </main>
      ${planning
        ? html`<zephyr-control-plan-dialog
            .hass=${this.hass}
            .appliance=${planning}
            .language=${lang}
            ?dark=${this.dark}
            @closed=${() => (this.planning = null)}
          ></zephyr-control-plan-dialog>`
        : nothing}
    `;
  }

  private body(lang: Lang): TemplateResult {
    const d = this.data;
    if (!d) {
      const text =
        this.status === "not_loaded"
          ? t(lang, "not_loaded")
          : this.status === "reloading"
            ? t(lang, "reloading")
            : t(lang, "loading");
      return html`<div class="note ${this.status === "not_loaded" ? "bad" : ""}">
        ${text}
      </div>`;
    }
    if (!d.appliances.length && !d.chargers?.length && !d.climates?.length && !d.evcc?.length) return this.empty(lang);
    // *Witgoed* (mock 19-12): every appliance in one list, planned or not, with what you can do.
    // Aircos as compact rows (mock 19-12, C); heat pumps, boilers and infrared keep their card.
    const others = (d.climates ?? []).filter((c) => !isRowAirco(c));
    return html`
      ${this.status === "reloading"
        ? html`<div class="note">${t(lang, "reloading")}</div>`
        : nothing}
      ${d.link.state !== "ok"
        ? html`<div class="note bad">${t(lang, `link.${d.link.state}`)}</div>`
        : nothing}
      ${this.off.size
        ? html`<div class="note">${t(lang, "test_off")}: ${[...this.off].join(", ")}</div>`
        : nothing}
      ${this.off.has("summary") ? nothing : this.summary(lang, d)}
      ${this.off.has("chart") ? nothing : this.pricesPlan(lang, d)}
      ${this.off.has("charge") ? nothing : html`<zephyr-control-charge-list
        .hass=${this.hass}
        .language=${lang}
        .data=${d}
        ?dark=${this.dark}
        @open-settings=${() => (this.tab = "settings")}
      ></zephyr-control-charge-list>`}
      ${this.off.has("ready") ? nothing : html`<zephyr-control-ready
        .hass=${this.hass}
        .language=${lang}
        .appliances=${d.appliances}
        ?dark=${this.dark}
        @plan-appliance=${(e: CustomEvent<{ id: string }>) => (this.planning = e.detail.id)}
      ></zephyr-control-ready>`}

      ${this.off.has("climate") ? nothing : html`<zephyr-control-climate-list
        .hass=${this.hass}
        .language=${lang}
        .climates=${(d.climates ?? []).filter(isRowAirco)}
        .now=${d.now}
        .dear=${this.dear(d)}
        ?dark=${this.dark}
      ></zephyr-control-climate-list>`}
      ${!this.off.has("climate") && others.length
        ? html`<div class="grid">
              ${others.map(
                (c) => html`<zephyr-control-climate
                  .hass=${this.hass}
                  .language=${lang}
                  .climate=${c}
                  .now=${d.now}
                  ?dark=${this.dark}
                ></zephyr-control-climate>`,
              )}
            </div>`
        : nothing}
      ${this.off.has("log") ? nothing : html`<zephyr-control-log ?dark=${this.dark} .hass=${this.hass} .language=${lang} .data=${d}></zephyr-control-log>`}
    `;
  }

  private summary(lang: Lang, d: Snapshot): TemplateResult {
    const loc = this.locale;
    const nowMs = Date.now();
    const { now, next } = nowAndNext(d);
    const charger = d.chargers?.[0];
    const tiles: TemplateResult[] = [];
    const tile = (label: string, value: string, sub: string | null, good = false) =>
      html`<div class="tile">
        <span class="muted small">${label}</span>
        <span class="tile-value ${good ? "good" : ""}">${value}</span>
        ${sub ? html`<span class="muted small">${sub}</span>` : nothing}
      </div>`;
    if (now) {
      const left = minutesTo(now.planned_finish, nowMs);
      tiles.push(tile(t(lang, "overview.now"), now.name, left !== null ? t(lang, "overview.running_left", { time: duration(left, lang) }) : t(lang, "state.running")));
    } else if (charger?.state === "charging") {
      tiles.push(tile(t(lang, "overview.now"), charger.name, `${t(lang, charger.shadow ? "shadow_mode.would_charge_window" : "charger.state.charging")}${charger.power_w ? ", " + kw(charger.power_w, loc) : ""}`));
    }
    // Nothing running: no tile *Now: nothing* (18-12); the card below shows what is planned.
    if (next) {
      const at = clock(next.planned_start ?? null, loc);
      const from = clock(next.window_start, loc);
      tiles.push(
        tile(
          t(lang, "overview.next"),
          at ? `${next.name} ${at}` : next.name,
          at
            ? next.planned_finish ? t(lang, "overview.ready_at", { time: clock(next.planned_finish, loc) ?? "" }) : null
            : from ? t(lang, "overview.from", { time: from }) : null,
        ),
      );
    }
    // The charger has its row in *Laden* (mock 20-12): no tile of its own.
    const saved = d.today?.saved_eur;
    if (saved != null) tiles.push(tile(t(lang, "overview.saved_today"), euro(saved, loc), t(lang, "overview.vs_now"), true));
    else if (d.today?.cost_eur != null) tiles.push(tile(t(lang, "overview.today"), euro(d.today.cost_eur, loc), null));
    if (!tiles.length) return html``;
    return html`<div class="tiles" style="--n:${tiles.length}">${tiles}</div>`;
  }

  private empty(lang: Lang): TemplateResult {
    const admin = Boolean(this.hass?.user?.is_admin);
    return html`<div class="empty">
      <svg width="72" height="72" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" fill-rule="evenodd" d=${LOGO} />
      </svg>
      <h2>${t(lang, "empty_title")}</h2>
      <p>${t(lang, "empty_text")}</p>
      ${admin
        ? html`<button
            class="main"
            @click=${() => {
              this.adding = true;
              this.tab = "settings";
            }}
          >
            ${PLUS}${t(lang, "settings.add")}
          </button>`
        : html`<p class="muted">${t(lang, "empty_ask_admin")}</p>`}
    </div>`;
  }

  /** This browser runs another panel than the one on disk (its cache, or HA not restarted after an
   * update): what it shows may be wrong. As in ZEPHYR. */
  private staleBanner(lang: Lang): TemplateResult {
    return html`<div class="note bad stale" role="alert">
      <span
        >${t(lang, "panel_stale", {
          version: this.panel?.config?.version ?? "",
          panel: PANEL_BUILD,
          disk: this.panel?.config?.build ?? "",
        })}</span
      >
      <button @click=${() => location.reload()}>${t(lang, "reload_page")}</button>
    </div>`;
  }

  /** The banner on every tab while shadow mode is on, with the way out. */
  private shadowBanner(lang: Lang): TemplateResult {
    return html`<div class="shadow-bar" role="status">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" />
      </svg>
      <span class="shadow-text"><b>${t(lang, "shadow_mode.on")}</b><span>${t(lang, "shadow_mode.explain")}</span></span>
      <button ?disabled=${this.shadowBusy} @click=${() => this.shadowOff()}>${t(lang, "shadow_mode.turn_off")}</button>
    </div>`;
  }

  private async shadowOff(): Promise<void> {
    if (!this.hass) return;
    this.shadowBusy = true;
    try {
      await setShadow(this.hass, false);
    } catch (err) {
      console.error("zephyr_control: shadow off failed", errorText(err));
    } finally {
      this.shadowBusy = false;
    }
  }

  static override styles = [
    wouldStyles,
    theme,
    css`
      :host {
        display: block;
        min-height: 100vh;
        background: var(--z-bg);
        color: var(--z-text);
        font-family: var(--z-font);
        font-size: 15px;
      }
      header {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 56px;
        padding: 0 12px;
        background: var(--z-card);
        border-bottom: 1px solid var(--z-border);
        flex-wrap: wrap;
      }
      h1 {
        margin: 0;
        font: 600 20px var(--z-font-head);
      }
      nav {
        display: flex;
        gap: 4px;
        margin-left: 16px;
      }
      .tab {
        padding: 0 14px;
        border-radius: 999px;
        border: 0;
        background: none;
        color: var(--z-muted);
        font: inherit;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 36px;
      }
      button.tab {
        cursor: pointer;
      }
      .tab.on {
        background: var(--z-track);
        color: var(--z-text);
        font-weight: 600;
      }
      .tab.off {
        color: var(--z-muted);
      }
      .tab small {
        font-size: 12px;
      }
      .link {
        margin-left: auto;
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--z-muted);
        font-size: 13px;
      }
      .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--z-ok);
      }
      .chargers {
        display: grid;
        gap: 16px;
        align-items: start;
      }
      .chargers.two {
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr));
      }
      main {
        max-width: 1040px;
        margin: 0 auto;
        padding: 24px 16px;
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 16px;
      }
      .card {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 16px 18px;
        display: grid;
        gap: 12px;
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
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
      }
      .shadow-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px 16px;
        padding: 12px 16px;
        border-radius: 12px;
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
        border: 1px solid color-mix(in srgb, var(--z-warn-text) 25%, transparent);
      }
      .shadow-text {
        flex: 1;
        min-width: 200px;
        display: grid;
        gap: 2px;
        font-size: 13px;
      }
      .shadow-text b {
        font-size: 15px;
      }
      .shadow-bar button {
        min-height: 40px;
        padding: 0 14px;
        border-radius: 10px;
        border: 1px solid var(--z-warn-text);
        background: transparent;
        color: var(--z-warn-text);
        font: inherit;
        font-weight: 600;
        cursor: pointer;
      }
      .note {
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-info-bg);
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
      .note.stale {
        display: flex;
        align-items: center;
        gap: 12px;
        margin: 12px 16px 0;
      }
      .note.stale button {
        flex: none;
        min-height: 36px;
        padding: 0 14px;
        border-radius: 9px;
        border: 1px solid currentColor;
        background: none;
        color: inherit;
        font: inherit;
        font-weight: 600;
        cursor: pointer;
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
      .span.window {
        background: color-mix(in srgb, var(--z-accent) 35%, transparent);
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
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      button {
        min-height: 44px;
        padding: 0 18px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        cursor: pointer;
      }
      button.main {
        border: 0;
        background: var(--z-accent);
        color: var(--z-on-accent);
        font-weight: 600;
      }
      button.quiet {
        border: 0;
        background: none;
        color: var(--z-bad-text);
      }
      button:disabled {
        opacity: 0.6;
        cursor: default;
      }
      .empty {
        display: grid;
        justify-items: center;
        gap: 16px;
        padding: 32px 16px;
        text-align: center;
        color: var(--z-empty);
      }
      .empty h2 {
        flex: none;
        margin: 0;
        color: var(--z-text);
        font: 600 22px var(--z-font-head);
      }
      .empty p {
        margin: 0;
        max-width: 460px;
        color: var(--z-muted);
      }
      .empty button.main {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .tiles {
        display: grid;
        grid-template-columns: repeat(var(--n, 4), minmax(0, 1fr));
        gap: 12px;
      }
      .tile {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 12px 14px;
        display: grid;
        gap: 2px;
        min-width: 0;
      }
      .tile-value {
        font: 600 19px var(--z-font-head);
        overflow-wrap: anywhere;
      }
      .tile-value.good,
      .value.good {
        color: var(--z-good-text);
      }
      .section-head {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px 12px;
      }
      h2.section {
        flex: 1;
        margin: 0;
        font-size: 17px;
        font-weight: 600;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        align-items: start;
      }
      .card h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
      }
      .quiet {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 10px 16px;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px 12px;
      }
      .quiet .name {
        font-weight: 600;
      }
      .grow {
        flex: 1;
        min-width: 120px;
      }
      .power {
        display: flex;
        align-items: baseline;
        gap: 8px;
      }
      .big {
        font: 600 26px var(--z-font-head);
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
      .progress .track {
        height: 8px;
        border-radius: 4px;
        background: var(--z-track);
      }
      .progress .fill {
        height: 8px;
        border-radius: 4px;
        background: var(--z-ok);
      }
      .ev {
        display: flex;
        align-items: center;
        gap: 16px;
      }
      .ev-text {
        display: grid;
        gap: 2px;
      }
      .ev .big {
        font-size: 22px;
      }
      button.link {
        justify-self: start;
        min-height: 32px;
        padding: 0;
        border: 0;
        background: none;
        color: var(--z-accent);
        font-size: 14px;
      }
      @media (max-width: 600px) {
        .tiles {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .grid {
          grid-template-columns: minmax(0, 1fr);
        }
        nav {
          margin-left: 0;
          order: 3;
          width: 100%;
          padding-bottom: 8px;
        }
        .link-text {
          display: none;
        }
        main {
          padding: 12px;
          gap: 12px;
        }
        .card {
          padding: 14px;
        }
      }
    `,
  ];
}
