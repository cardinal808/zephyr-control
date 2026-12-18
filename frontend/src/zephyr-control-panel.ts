// Zephyr Control panel (SPEC-zephyr-control C8), after the approved mock (Design canvas
// "Mock ZEPHYR Control paneel (C8)"). Everything comes from Control's websocket API
// (zephyr_control/subscribe and the actions; OPDRACHT-control-api-panel). Costs, the chosen start,
// the profile and ZEPHYR's proposal show as soon as ZEPHYR delivers them; until then the card
// shows the window ZEPHYR may use, and the dialog plans without a proposal.
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { actionsOf, minutesLeft, reasonKey, toneOf, type ButtonKey } from "./appliances";
import { errorCode, errorText, type ApplianceView, type ChargerView, type EvccView, type Snapshot } from "./api";
import { chargerTone, chipKey, kw, kwh, titleOf } from "./charger-rules";
import { kindBadge } from "./kinds";
import { setShadow, wouldLine, wouldStyles } from "./shadow";
import "./log";
import {
  isQuiet,
  minutesTo,
  nowAndNext,
  plannableTonight,
  runProgress,
  savedOf,
} from "./overview-rules";
import "./timeline";
import "./zephyr/prices-plan";
import { PLAN_VIEW_MIN_MS, fetchPlanView, pushedView, twoDays, type PlanViewState } from "./zephyr/plan-view";
import { deviceLanes, plannedTotals } from "./zephyr/device-lanes";
import { element } from "./define";
import "./dialog";
import { CHANGED_EVENT } from "./settings";
import "./charger";
import { readyByText } from "./ready-by";
import "./climate";
import "./evcc";
import { evccChip, evccWindows } from "./evcc-rules";
import { windowText } from "./evcc";
import { clock, euro } from "./format";
import { language, t, type Lang } from "./i18n";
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

function ring(soc: number): TemplateResult {
  const r = 26;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, soc)) / 100;
  return html`<svg class="ring" width="68" height="68" viewBox="0 0 68 68" role="img" aria-label="${Math.round(soc)}%">
    <circle cx="34" cy="34" r=${r} fill="none" stroke="var(--z-track)" stroke-width="8" />
    <circle cx="34" cy="34" r=${r} fill="none" stroke="var(--z-ok)" stroke-width="8" stroke-linecap="round"
      stroke-dasharray="${(circ * pct).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 34 34)" />
    <text x="34" y="39" text-anchor="middle" font-size="15" font-weight="600" fill="var(--z-text)">${Math.round(soc)}%</text>
  </svg>`;
}

function stat(label: string, value: string, muted = false, good = false): TemplateResult {
  return html`<div class="stat">
    <span class="muted small">${label}</span
    ><span class="value ${muted ? "muted" : ""} ${good ? "good" : ""}">${value}</span>
  </div>`;
}

@element("zephyr-control-panel")
export class ZephyrControlPanel extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ type: Boolean }) narrow = false;
  @property({ attribute: false }) panel?: { config?: { version?: string } };

  @state() private data: Snapshot | null = null;
  @state() private status: "loading" | "ok" | "reloading" | "not_loaded" = "loading";
  @state() private busy = "";
  @state() private error: { id: string; text: string } | null = null;
  @state() private planning: string | null = null;
  @state() private tab: "appliances" | "charger" | "settings" = "appliances";
  @state() private adding = false;
  @state() private shadowBusy = false;
  @state() private planView: PlanViewState = { kind: "unknown" };
  private planViewAsked = 0;
  private planViewTimer?: number;

  private unsub?: () => Promise<void> | void;
  private subscribing = false;
  private retry?: number;
  private since: number | null = null;

  private get language(): Lang {
    return language(this.hass?.locale?.language ?? this.hass?.language);
  }

  private get locale(): string {
    return this.hass?.locale?.language ?? this.hass?.language ?? "en";
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener(CHANGED_EVENT, this.onChanged);
    if (this.hass) void this.subscribe();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener(CHANGED_EVENT, this.onChanged);
    window.clearTimeout(this.retry);
    window.clearTimeout(this.planViewTimer);
    void this.unsub?.();
    this.unsub = undefined;
  }

  override updated(changed: Map<string, unknown>): void {
    this.toggleAttribute("dark", Boolean(this.hass?.themes?.darkMode));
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
    if (!this.hass || this.planView.kind === "unsupported" || pushedView(this.data)) return;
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

  /** ZEPHYR's "Prijzen en plan" card with the appliances; the 24-hour chart while there is no plan view. */
  private pricesPlan(lang: Lang, d: Snapshot): TemplateResult {
    const view = pushedView(d) ?? (this.planView.kind === "ok" ? this.planView.view : null);
    const lanes = deviceLanes(d);
    if (view)
      return html`<zephyr-control-prices-plan
        ?dark=${Boolean(this.hass?.themes?.darkMode)}
        .view=${twoDays(view, this.hass?.config?.time_zone ?? "UTC")}
        .uiLang=${lang}
        .locale=${this.locale}
        .timeZone=${this.hass?.config?.time_zone ?? "UTC"}
        .narrow=${this.narrow}
        .lanes=${lanes}
        .planned=${plannedTotals(lanes)}
        .tonight=${plannableTonight(d).length > 0}
        @plan-tonight=${() => void this.planTonight(plannableTonight(d))}
        @plan-appliance=${(e: CustomEvent<{ id: string }>) => (this.planning = e.detail.id)}
      ></zephyr-control-prices-plan>`;
    return html`<zephyr-control-timeline
      ?dark=${Boolean(this.hass?.themes?.darkMode)}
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
          ${this.data?.chargers?.length || this.data?.evcc?.length
            ? html`<button
                class="tab ${this.tab === "charger" ? "on" : ""}"
                aria-pressed=${this.tab === "charger" ? "true" : "false"}
                @click=${() => (this.tab = "charger")}
              >
                ${t(lang, "tabs.charger")}
              </button>`
            : nothing}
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
        ${this.data?.shadow ? this.shadowBanner(lang) : nothing}
        ${this.tab === "settings"
          ? html`<zephyr-control-settings
              .hass=${this.hass}
              .language=${lang}
              .data=${this.data}
              .controlVersion=${this.panel?.config?.version ?? null}
              .adding=${this.adding}
              ?dark=${Boolean(this.hass?.themes?.darkMode)}
              @dialog-closed=${() => {
                if (this.adding) {
                  this.adding = false;
                  this.tab = "appliances";
                }
              }}
            ></zephyr-control-settings>`
          : this.tab === "charger" && (this.data?.chargers?.length || this.data?.evcc?.length)
            ? html`<div class="chargers ${(this.data.chargers?.length ?? 0) + (this.data.evcc?.length ?? 0) > 1 ? "two" : ""}">${(this.data.chargers ?? []).map(
                (c) => html`<zephyr-control-charger
                  .hass=${this.hass}
                  .language=${lang}
                  .data=${this.data}
                  .charger=${c}
                  ?dark=${Boolean(this.hass?.themes?.darkMode)}
                ></zephyr-control-charger>`,
              )}${(this.data.evcc ?? []).map(
                (e) => html`<zephyr-control-evcc
                  .hass=${this.hass}
                  .language=${lang}
                  .evcc=${e}
                  .now=${this.data!.now}
                  ?dark=${Boolean(this.hass?.themes?.darkMode)}
                ></zephyr-control-evcc>`,
              )}</div>`
            : this.body(lang)}
      </main>
      ${planning
        ? html`<zephyr-control-plan-dialog
            .hass=${this.hass}
            .appliance=${planning}
            .language=${lang}
            ?dark=${Boolean(this.hass?.themes?.darkMode)}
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
    const active = d.appliances.filter((a) => !isQuiet(a));
    const quiet = d.appliances.filter((a) => isQuiet(a));
    const tonight = plannableTonight(d);
    return html`
      ${this.status === "reloading"
        ? html`<div class="note">${t(lang, "reloading")}</div>`
        : nothing}
      ${d.link.state !== "ok"
        ? html`<div class="note bad">${t(lang, `link.${d.link.state}`)}</div>`
        : nothing}
      ${this.summary(lang, d)}
      ${this.pricesPlan(lang, d)}
      ${d.appliances.length
        ? html`<div class="section-head">
            <h2 class="section">${t(lang, "overview.appliances")}</h2>
            ${tonight.length
              ? html`<button class="main" ?disabled=${this.busy !== ""} @click=${() => this.planTonight(tonight)}>
                  ${t(lang, "overview.plan_tonight")}
                </button>`
              : nothing}
          </div>
          ${this.error?.id === "tonight"
            ? html`<div class="note bad">${t(lang, "failed", { error: this.error.text })}</div>`
            : nothing}`
        : nothing}
      <div class="grid">
        ${active.map((a) => this.card(lang, a))}
        ${(d.chargers ?? []).map((c) => this.chargerCard(lang, c))}
        ${(d.evcc ?? []).map((e) => this.evccCard(lang, e, d.now))}
        ${quiet.map((a) => this.quietRow(lang, a))}
      </div>
      ${d.climates?.length
        ? html`<h2 class="section">${t(lang, "climate.section")}</h2>
            <div class="grid">
              ${d.climates.map(
                (c) => html`<zephyr-control-climate
                  .hass=${this.hass}
                  .language=${lang}
                  .climate=${c}
                  .now=${d.now}
                  ?dark=${Boolean(this.hass?.themes?.darkMode)}
                ></zephyr-control-climate>`,
              )}
            </div>`
        : nothing}
      <zephyr-control-log ?dark=${Boolean(this.hass?.themes?.darkMode)} .hass=${this.hass} .language=${lang} .data=${d}></zephyr-control-log>
    `;
  }

  /** *Alles voor vannacht plannen*: plan each appliance without a plan, ready by its own time or 07:00. */
  private async planTonight(list: ApplianceView[]): Promise<void> {
    if (!this.hass?.callWS) return;
    this.busy = "tonight";
    this.error = null;
    const failed: string[] = [];
    for (const a of list) {
      try {
        await this.hass.callWS({ type: "zephyr_control/plan", appliance_id: a.id, done_by: a.done_by ?? "07:00" });
      } catch (err) {
        failed.push(`${a.name}: ${errorText(err)}`);
      }
    }
    if (failed.length) this.error = { id: "tonight", text: failed.join("; ") };
    this.busy = "";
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
    if (charger) {
      const value =
        charger.soc != null
          ? `${Math.round(charger.soc)}%`
          : charger.shadow && charger.state === "charging"
            ? t(lang, "shadow_mode.would_charge_window")
            : t(lang, `charger.state.${charger.state}`);
      const ready = readyByText(charger, this.locale);
      tiles.push(tile(t(lang, "tabs.charger"), value, ready ? t(lang, ready.key, ready.params) : null));
    }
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

  private sub(lang: Lang, a: ApplianceView): string | null {
    const loc = this.locale;
    if (a.state === "running" || a.state === "starting") {
      const started = clock(a.started_at, loc);
      const parts = [];
      if (started) parts.push(t(lang, "overview.started_at", { time: started }));
      if (a.done_by) parts.push(t(lang, "sub.done_by", { time: a.done_by }).toLowerCase());
      return parts.length ? parts.join(" · ") : null;
    }
    if (a.done_by && a.state !== "done") return t(lang, "sub.done_by", { time: a.done_by });
    if (a.last_finished) return t(lang, "sub.last_finished", { time: clock(a.last_finished, loc) ?? "" });
    return a.done_by ? t(lang, "sub.done_by", { time: a.done_by }) : null;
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
      this.error = { id: "", text: errorText(err) };
    } finally {
      this.shadowBusy = false;
    }
  }

  /** In shadow: what the appliance would do. */
  private wouldAppliance(lang: Lang, a: ApplianceView): TemplateResult | typeof nothing {
    const shadow = a.mode === "shadow" || a.state === "shadow" || (this.data?.shadow && a.mode !== "off");
    if (!shadow) return nothing;
    const at = clock(a.planned_start, this.locale);
    if (!at) return a.mode === "shadow" ? html`<div class="muted">${t(lang, "shadow")}</div>` : nothing;
    const parts = [t(lang, "shadow_mode.would_start", { time: at })];
    if (a.profile?.energy_kwh != null) parts.push(kwh(a.profile.energy_kwh, this.locale) ?? "");
    if (a.cost_eur != null) parts.push(euro(a.cost_eur, this.locale));
    return wouldLine(t(lang, "shadow_mode.would"), parts.filter(Boolean).join(" · "));
  }

  private card(lang: Lang, a: ApplianceView): TemplateResult {
    const loc = this.locale;
    const nowMs = Date.now();
    const reason = reasonKey(a.reason);
    const left = a.state === "waiting" ? minutesLeft(a.start_deadline, nowMs) : null;
    const upcoming = ["planned", "waiting", "starting", "shadow"].includes(a.state);
    const sub = this.sub(lang, a);
    const progress = runProgress(a, nowMs);
    const remaining = a.state === "running" ? minutesTo(a.planned_finish, nowMs) : null;
    const power = a.power_w != null && a.state === "running" ? kw(a.power_w, loc) : null;
    return html`
      <section class="card">
        <div class="head">
          ${kindBadge(a.kind)}
          <div class="title">
            <h3>${a.name}</h3>
            ${sub ? html`<span class="muted small">${sub}</span>` : nothing}
          </div>
          <span class="chip ${toneOf(a.state)}">${t(lang, `state.${a.state}`)}</span>
        </div>
        ${reason && ["waiting", "failed", "running"].includes(a.state)
          ? html`<div class="note ${a.state === "failed" ? "bad" : "warn"}">
              ${t(lang, `reason.${reason}`)}${left !== null
                ? html` ${t(lang, "left", { minutes: left })}`
                : nothing}
            </div>`
          : nothing}
        ${this.wouldAppliance(lang, a)}
        ${power
          ? html`<div class="power"><span class="big">${power}</span><span class="muted">${t(lang, "charger.now")}</span></div>`
          : nothing}
        ${progress !== null
          ? html`<div class="progress">
              <div class="progress-text">
                <span>${t(lang, "overview.ready_at", { time: clock(a.planned_finish, loc) ?? "" })}</span>
                ${remaining !== null ? html`<span class="muted">${t(lang, "overview.left", { time: duration(remaining, lang) })}</span>` : nothing}
              </div>
              <div class="track"><div class="fill" style="width:${progress}%"></div></div>
            </div>`
          : this.stats(lang, a, upcoming)}
        ${this.buttons(lang, a)}
        ${this.error?.id === a.id
          ? html`<div class="note bad">
              ${t(lang, "failed", { error: this.error.text })}
            </div>`
          : nothing}
      </section>
    `;
  }

  private quietRow(lang: Lang, a: ApplianceView): TemplateResult {
    const sub = [t(lang, `state.${a.state}`).toLowerCase()];
    if (a.last_finished) sub.push(t(lang, "sub.last_finished", { time: clock(a.last_finished, this.locale) ?? "" }).toLowerCase());
    return html`<div class="quiet">
      ${kindBadge(a.kind, 32)}
      <span class="name">${a.name}</span>
      <span class="muted small grow">${sub.join(" · ")}</span>
      ${a.mode === "control"
        ? html`<button @click=${() => this.act(a, "plan")}>${t(lang, "button.plan")}</button>`
        : nothing}
    </div>`;
  }

  /** EVCC in the overview: as compact as the charger card, without controls (EVCC steers). */
  private evccCard(lang: Lang, e: EvccView, now: string): TemplateResult {
    const loc = this.locale;
    const chip = evccChip(e);
    const nowMs = Date.parse(now);
    const plan = evccWindows(e)
      .filter((w) => Date.parse(w.end) > nowMs)
      .map((w) => windowText(w, nowMs, t(lang, "evcc.now_word")))
      .join(` ${t(lang, "charger.and")} `);
    const sub = plan ? t(lang, "evcc.charges_short", { plan }) : t(lang, "evcc.steers_itself");
    const power = e.charging ? kw(e.power_w ?? 0, loc) : null;
    return html`<section class="card">
      <div class="head">
        ${kindBadge("charger")}
        <div class="title">
          <h3>${e.name}</h3>
          <span class="muted small">${sub}</span>
        </div>
        <span class="chip ${chip.tone}">${t(lang, chip.key)}</span>
      </div>
      ${power ? html`<div class="ev"><div class="ev-text"><span class="big">${power}</span></div></div>` : nothing}
      <button class="link" @click=${() => (this.tab = "charger")}>${t(lang, "overview.to_charger")} →</button>
    </section>`;
  }

  private chargerCard(lang: Lang, c: ChargerView): TemplateResult {
    const loc = this.locale;
    const ready = readyByText(c, loc);
    const sub = [c.control === "external" ? t(lang, "charger.app_steers", { car: c.car?.name ?? t(lang, "charger.the_car") }) : t(lang, `charger.mode.${c.mode}`).toLowerCase()];
    if (c.car) sub.unshift(c.name);
    if (ready && c.state !== "idle") sub.push(t(lang, ready.key, ready.params).toLowerCase());
    const power = c.state !== "idle" ? kw(c.power_w, loc) : null;
    const detail: string[] = [];
    if (c.soc != null && c.soc_target != null) detail.push(t(lang, "overview.soc_to", { from: Math.round(c.soc), to: Math.round(c.soc_target) }));
    if (c.remaining_kwh != null && c.state !== "idle") detail.push(t(lang, "overview.still", { energy: kwh(c.remaining_kwh, loc) ?? "" }));
    return html`<section class="card">
      <div class="head">
        ${kindBadge("charger")}
        <div class="title">
          <h3>${titleOf(c)}</h3>
          <span class="muted small">${sub.join(" · ")}</span>
        </div>
        <span class="chip ${chargerTone(c)}">${t(lang, chipKey(c))}</span>
      </div>
      ${power || c.soc != null
        ? html`<div class="ev">
            ${c.soc != null ? ring(c.soc) : nothing}
            <div class="ev-text">
              ${power ? html`<span class="big">${power}</span>` : nothing}
              ${detail.length ? html`<span class="muted small">${detail.join(" · ")}</span>` : nothing}
            </div>
          </div>`
        : nothing}
      <button class="link" @click=${() => (this.tab = "charger")}>${t(lang, "overview.to_charger")} →</button>
    </section>`;
  }

  private stats(lang: Lang, a: ApplianceView, upcoming: boolean): TemplateResult | typeof nothing {
    const loc = this.locale;
    const parts: TemplateResult[] = [];
    if (upcoming) {
      const start = clock(a.planned_start, loc);
      if (start)
        parts.push(
          stat(t(lang, a.state === "planned" ? "label.start" : "label.planned_start"), start),
        );
      else {
        const from = clock(a.window_start, loc);
        const to = clock(a.window_end, loc);
        if (from && to)
          parts.push(stat(t(lang, "label.window"), t(lang, "label.window_value", { from, to })));
      }
      const finish = clock(a.planned_finish, loc);
      if (finish) parts.push(stat(t(lang, "label.finish"), finish));
      if (a.cost_eur !== null) parts.push(stat(t(lang, "label.cost"), euro(a.cost_eur, loc)));
      const saved = savedOf(a);
      if (saved !== null && a.state === "planned") parts.push(stat(t(lang, "overview.saved"), euro(saved, loc), false, true));
    }
    return parts.length ? html`<div class="stats">${parts}</div>` : nothing;
  }

  private buttons(lang: Lang, a: ApplianceView): TemplateResult | typeof nothing {
    const keys = actionsOf(a.state);
    if (!keys.length) return nothing;
    return html`<div class="actions">
      ${keys.map((k) => {
        const text =
          k === "plan" && a.state === "planned"
            ? t(lang, "button.change")
            : t(lang, `button.${k}`);
        const cls =
          k === "cancel" ? "quiet" : k === "plan" && a.state !== "planned" ? "main" : "";
        return html`<button
          class=${cls}
          ?disabled=${this.busy !== ""}
          @click=${() => this.act(a, k)}
        >
          ${text}
        </button>`;
      })}
    </div>`;
  }

  private async act(a: ApplianceView, key: ButtonKey): Promise<void> {
    this.error = null;
    if (key === "plan") {
      this.planning = a.id;
      return;
    }
    if (!this.hass?.callWS) return;
    this.busy = a.id;
    try {
      await this.hass.callWS({ type: `zephyr_control/${key}`, appliance_id: a.id });
    } catch (err) {
      this.error = { id: a.id, text: errorText(err) };
    } finally {
      this.busy = "";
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
