// Zephyr Control panel (SPEC-zephyr-control C8), after the approved mock (Design canvas
// "Mock ZEPHYR Control paneel (C8)"). Everything comes from Control's websocket API
// (zephyr_control/subscribe and the actions; OPDRACHT-control-api-panel). Costs, the chosen start,
// the profile and ZEPHYR's proposal show as soon as ZEPHYR delivers them; until then the card
// shows the window ZEPHYR may use, and the dialog plans without a proposal.
import { LitElement, css, html, nothing, svg, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { actionsOf, minutesLeft, reasonKey, toneOf, type ButtonKey } from "./appliances";
import { errorCode, errorText, type ApplianceView, type Snapshot } from "./api";
import { barOf } from "./bar";
import { element } from "./define";
import "./dialog";
import { CHANGED_EVENT } from "./settings";
import "./charger";
import { clock, euro, hhmm } from "./format";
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

function icon(kind: string | null): TemplateResult {
  const body =
    kind === "dishwasher"
      ? svg`<path d="M4 8h16"/><circle cx="8" cy="5.5" r="0.6"/><path d="M8 13h8M8 16h8"/>`
      : kind === "dryer"
        ? svg`<circle cx="12" cy="13" r="5"/><path d="M9.5 13a2.5 2.5 0 0 1 5 0"/>`
        : svg`<circle cx="12" cy="13" r="5"/><circle cx="8" cy="5.5" r="0.6"/>`;
  return html`<svg
    class="icon"
    width="28"
    height="28"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    aria-hidden="true"
  >
    <rect x="4" y="3" width="16" height="18" rx="2" />
    ${body}
  </svg>`;
}

const GEAR = html`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></svg>`;
const PLUS = html`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>`;

function stat(label: string, value: string, muted = false): TemplateResult {
  return html`<div class="stat">
    <span class="muted small">${label}</span
    ><span class="value ${muted ? "muted" : ""}">${value}</span>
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
            ${t(lang, "tabs.appliances")}
          </button>
          ${this.data?.chargers?.length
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
          : this.tab === "charger" && this.data?.chargers?.length
            ? html`${this.data.chargers.map(
                (c) => html`<zephyr-control-charger
                  .hass=${this.hass}
                  .language=${lang}
                  .data=${this.data}
                  .charger=${c}
                  ?dark=${Boolean(this.hass?.themes?.darkMode)}
                ></zephyr-control-charger>`,
              )}`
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
    return html`
      ${this.status === "reloading"
        ? html`<div class="note">${t(lang, "reloading")}</div>`
        : nothing}
      ${d.link.state !== "ok"
        ? html`<div class="note bad">${t(lang, `link.${d.link.state}`)}</div>`
        : nothing}
      ${d.appliances.map((a) => this.card(lang, d, a))}
      ${d.appliances.length ? nothing : this.empty(lang)}
    `;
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

  private card(lang: Lang, d: Snapshot, a: ApplianceView): TemplateResult {
    const loc = this.locale;
    const reason = reasonKey(a.reason);
    const left =
      a.state === "waiting" ? minutesLeft(a.start_deadline, Date.now()) : null;
    const upcoming = ["planned", "waiting", "starting", "shadow"].includes(a.state);
    const sub =
      a.done_by && (upcoming || a.state === "idle")
        ? t(lang, "sub.done_by", { time: a.done_by })
        : a.last_finished
          ? t(lang, "sub.last_finished", { time: clock(a.last_finished, loc) ?? "" })
          : a.done_by
            ? t(lang, "sub.done_by", { time: a.done_by })
            : null;
    const bar = upcoming
      ? barOf(
          d.now,
          d.horizon_end,
          a.planned_start,
          a.planned_finish,
          a.window_start,
          a.window_end,
          a.done_by,
        )
      : null;
    return html`
      <section class="card">
        <div class="head">
          ${icon(a.kind)}
          <div class="title">
            <h2>${a.name}</h2>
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
        ${a.mode === "shadow"
          ? html`<div class="muted">${t(lang, "shadow")}</div>`
          : nothing}
        ${this.stats(lang, a, upcoming)}
        ${bar
          ? html`<div class="bar-wrap" aria-hidden="true">
              <div class="bar">
                <div
                  class="span ${bar.window ? "window" : ""}"
                  style="left:${bar.span!.from * 100}%;width:${Math.max(
                    0.8,
                    (bar.span!.to - bar.span!.from) * 100,
                  )}%"
                ></div>
                <div class="mark now"></div>
                ${bar.goal !== null
                  ? html`<div class="mark goal" style="left:${bar.goal * 100}%"></div>`
                  : nothing}
              </div>
              <div class="ticks">
                <span style="left:0">${t(lang, "label.now")}</span>
                ${bar.ticks.map(
                  (k) =>
                    html`<span style="left:${k.at * 100}%" class="mid"
                      >${hhmm(k.ms, loc)}</span
                    >`,
                )}
                <span style="right:0">${hhmm(Date.parse(d.horizon_end), loc)}</span>
              </div>
            </div>`
          : nothing}
        ${this.buttons(lang, a)}
        ${this.error?.id === a.id
          ? html`<div class="note bad">
              ${t(lang, "failed", { error: this.error.text })}
            </div>`
          : nothing}
      </section>
    `;
  }

  private stats(lang: Lang, a: ApplianceView, upcoming: boolean): TemplateResult | typeof nothing {
    const loc = this.locale;
    const parts: TemplateResult[] = [];
    if (a.state === "running" || a.state === "done") {
      const started = clock(a.started_at, loc);
      if (started) parts.push(stat(t(lang, "label.started"), started));
    } else if (upcoming) {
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
    }
    if (upcoming || a.state === "running") {
      const finish = clock(a.planned_finish, loc);
      if (finish) parts.push(stat(t(lang, "label.finish"), finish));
      if (a.cost_eur !== null) parts.push(stat(t(lang, "label.cost"), euro(a.cost_eur, loc)));
      if (a.cost_now_eur !== null && a.state === "planned")
        parts.push(stat(t(lang, "label.cost_now"), euro(a.cost_now_eur, loc), true));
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
      main {
        max-width: 960px;
        margin: 0 auto;
        padding: 24px 16px;
        display: grid;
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
      @media (max-width: 600px) {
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
