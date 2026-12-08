// ZEPHYR Control panel (SPEC-zephyr-control C8), after the approved mock (Design canvas
// "Mock ZEPHYR Control paneel (C8)"). Reads Control's own entities for now: per appliance the
// state, the planned start and finish, the why, and its buttons. Costs, the 24-hour bar and the
// plan dialog follow once Control has a websocket API (OPDRACHT-control-api-panel).
import { LitElement, css, html, nothing, svg, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import {
  actionsOf,
  appliancesOf,
  linkOf,
  minutesLeft,
  reasonKey,
  toneOf,
  type ApplianceRow,
  type ButtonKey,
} from "./appliances";
import { element } from "./define";
import { language, t, type Lang } from "./i18n";
import { theme } from "./theme";
import type { Hass } from "./types";

function clock(iso: string | null, locale: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const sameDay = d.toDateString() === new Date().toDateString();
  return new Intl.DateTimeFormat(locale, {
    ...(sameDay ? {} : { weekday: "short" }),
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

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

@element("zephyr-control-panel")
export class ZephyrControlPanel extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ type: Boolean }) narrow = false;
  @state() private busy = "";
  @state() private error: { entityId: string; text: string } | null = null;

  private get language(): Lang {
    return language(this.hass?.locale?.language ?? this.hass?.language);
  }

  override updated(): void {
    this.toggleAttribute("dark", Boolean(this.hass?.themes?.darkMode));
  }

  override render(): TemplateResult {
    const lang = this.language;
    const link = this.hass ? linkOf(this.hass) : null;
    return html`
      <header>
        <ha-menu-button
          .hass=${this.hass}
          .narrow=${this.narrow}
        ></ha-menu-button>
        <h1>${t(lang, "title")}</h1>
        <nav>
          <span class="tab on">${t(lang, "tabs.appliances")}</span>
          <span class="tab off"
            >${t(lang, "tabs.charger")}
            <small>${t(lang, "tabs.later")}</small></span
          >
        </nav>
        ${link?.state === "ok"
          ? html`<span class="link" title=${t(lang, "link.ok")}
              ><span class="dot"></span
              ><span class="link-text">${t(lang, "link.ok")}</span></span
            >`
          : nothing}
      </header>
      <main>
        ${this.hass ? this.body(this.hass, lang) : t(lang, "loading")}
      </main>
    `;
  }

  private body(hass: Hass, lang: Lang): TemplateResult {
    const link = linkOf(hass);
    const rows = appliancesOf(hass);
    return html`
      ${link && link.state !== "ok" && link.state !== "unavailable"
        ? html`<div class="note bad">${t(lang, `link.${link.state}`)}</div>`
        : nothing}
      ${rows.map((r) => this.card(hass, lang, r))}
      <div class="add">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
        <span
          >${rows.length ? nothing : html`${t(lang, "empty")} `}${t(lang, "add")}</span
        >
      </div>
    `;
  }

  private card(hass: Hass, lang: Lang, r: ApplianceRow): TemplateResult {
    const locale = hass.locale?.language ?? hass.language ?? lang;
    const entity = hass.states[r.entityId];
    const label =
      entity && hass.formatEntityState ? hass.formatEntityState(entity) : r.state;
    const start = clock(r.plannedStart, locale);
    const finish = clock(r.plannedFinish, locale);
    const started = clock(r.startedAt, locale);
    const reason = reasonKey(r.reason);
    const left =
      r.state === "waiting" ? minutesLeft(r.deadline, Date.now()) : null;
    const planned = ["planned", "waiting", "starting", "shadow"].includes(r.state);
    return html`
      <section class="card">
        <div class="head">
          ${icon(r.kind)}
          <h2>${r.name}</h2>
          <span class="chip ${toneOf(r.state)}">${label}</span>
        </div>
        ${reason && ["waiting", "failed", "running"].includes(r.state)
          ? html`<div class="note ${r.state === "failed" ? "bad" : "warn"}">
              ${t(lang, `reason.${reason}`)}${left !== null
                ? html` ${t(lang, "left", { minutes: left })}`
                : nothing}
            </div>`
          : nothing}
        ${r.shadow
          ? html`<div class="muted">${t(lang, "shadow")}</div>`
          : nothing}
        ${planned && start
          ? html`<div class="stats">
              ${this.stat(
                t(lang, r.state === "planned" ? "label.start" : "label.planned_start"),
                start,
              )}
              ${finish ? this.stat(t(lang, "label.finish"), finish) : nothing}
            </div>`
          : nothing}
        ${r.state === "running" && started
          ? html`<div class="stats">
              ${this.stat(t(lang, "label.started"), started)}
              ${finish ? this.stat(t(lang, "label.finish"), finish) : nothing}
            </div>`
          : nothing}
        ${this.buttons(hass, lang, r)}
        ${this.error?.entityId === r.entityId
          ? html`<div class="note bad">
              ${t(lang, "button.failed", { error: this.error.text })}
            </div>`
          : nothing}
      </section>
    `;
  }

  private stat(label: string, value: string): TemplateResult {
    return html`<div class="stat">
      <span class="muted small">${label}</span><span class="value">${value}</span>
    </div>`;
  }

  private buttons(hass: Hass, lang: Lang, r: ApplianceRow): TemplateResult {
    const keys = actionsOf(r.state).filter((k) => r.buttons[k]);
    if (!keys.length) return html``;
    return html`<div class="actions">
      ${keys.map((k) => {
        const text =
          k === "plan" && r.state === "planned"
            ? t(lang, "button.replan")
            : t(lang, `button.${k}`);
        const cls =
          k === "cancel" ? "quiet" : k === "plan" && r.state !== "planned" ? "main" : "";
        return html`<button
          class=${cls}
          ?disabled=${this.busy !== ""}
          @click=${() => this.press(hass, r, k)}
        >
          ${text}
        </button>`;
      })}
    </div>`;
  }

  private async press(hass: Hass, r: ApplianceRow, key: ButtonKey): Promise<void> {
    const entityId = r.buttons[key];
    if (!entityId || !hass.callService) return;
    this.busy = entityId;
    this.error = null;
    try {
      await hass.callService("button", "press", { entity_id: entityId });
    } catch (err) {
      const text =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : String(err);
      this.error = { entityId: r.entityId, text };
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
        padding: 8px 14px;
        border-radius: 999px;
      }
      .tab.on {
        background: var(--z-track);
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
      h2 {
        margin: 0;
        flex: 1;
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
        font-size: 12px;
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
      .add {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px 18px;
        border: 1px dashed var(--z-border);
        border-radius: 12px;
        color: var(--z-muted);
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
