// ZEPHYR Control panel (SPEC-zephyr-control C8). First step: registers in the sidebar and shows
// the link with ZEPHYR and per appliance its state, read from Control's own entities. The plan,
// the costs and the buttons follow once Control has a websocket API (OPDRACHT-control-api-panel).
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";

import {
  appliancesOf,
  linkOf,
  toneOf,
  type ApplianceRow,
} from "./appliances";
import { element } from "./define";
import { language, t, type Lang } from "./i18n";
import { theme } from "./theme";
import type { Hass } from "./types";

function clock(iso: string | null, locale: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  return new Intl.DateTimeFormat(locale, {
    ...(sameDay ? {} : { weekday: "short" }),
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

@element("zephyr-control-panel")
export class ZephyrControlPanel extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ type: Boolean }) narrow = false;

  private get language(): Lang {
    return language(this.hass?.locale?.language ?? this.hass?.language);
  }

  override updated(): void {
    this.toggleAttribute("dark", Boolean(this.hass?.themes?.darkMode));
  }

  override render(): TemplateResult {
    const lang = this.language;
    return html`
      <header>
        <ha-menu-button
          .hass=${this.hass}
          .narrow=${this.narrow}
        ></ha-menu-button>
        <h1>${t(lang, "title")}</h1>
      </header>
      <main>${this.hass ? this.body(this.hass, lang) : t(lang, "loading")}</main>
    `;
  }

  private body(hass: Hass, lang: Lang): TemplateResult {
    const link = linkOf(hass);
    const rows = appliancesOf(hass);
    return html`
      ${link && link.state !== "ok" && link.state !== "unavailable"
        ? html`<div class="note bad">
            ${t(lang, `link.${link.state}`)}
          </div>`
        : nothing}
      ${rows.length
        ? html`<div class="list">${rows.map((r) => this.row(hass, lang, r))}</div>`
        : html`<div class="note">${t(lang, "empty")}</div>`}
    `;
  }

  private row(hass: Hass, lang: Lang, r: ApplianceRow): TemplateResult {
    const locale = hass.locale?.language ?? hass.language ?? lang;
    const state = hass.states[r.entityId];
    const label =
      state && hass.formatEntityState ? hass.formatEntityState(state) : r.state;
    const start = clock(r.plannedStart, locale);
    const finish = clock(r.plannedFinish, locale);
    return html`
      <section class="card">
        <div class="head">
          <span class="name">${r.name}</span>
          <span class="chip ${toneOf(r.state)}">${label}</span>
        </div>
        ${start
          ? html`<div class="line">
              ${t(lang, "start", { time: start })}${finish
                ? html` · ${t(lang, "finish", { time: finish })}`
                : nothing}
            </div>`
          : nothing}
        ${r.shadow
          ? html`<div class="line muted">${t(lang, "shadow")}</div>`
          : nothing}
      </section>
    `;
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
      }
      header {
        display: flex;
        align-items: center;
        gap: 4px;
        height: 56px;
        padding: 0 12px;
        border-bottom: 1px solid var(--z-border);
        background: var(--z-card);
      }
      h1 {
        margin: 0;
        font: 600 20px var(--z-font-head);
      }
      main {
        max-width: 720px;
        margin: 0 auto;
        padding: 16px;
        display: grid;
        gap: 12px;
      }
      .list {
        display: grid;
        gap: 8px;
      }
      .card {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 12px 14px;
      }
      .head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .name {
        font-weight: 600;
      }
      .line {
        margin-top: 4px;
        font-size: 14px;
      }
      .muted {
        color: var(--z-muted);
      }
      .chip {
        font-size: 13px;
        padding: 2px 10px;
        border-radius: 999px;
        background: var(--z-track);
        white-space: nowrap;
      }
      .chip.good {
        background: var(--z-good-bg);
        color: var(--z-good-text);
      }
      .chip.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .chip.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
      .note {
        padding: 12px 14px;
        border-radius: 12px;
        background: var(--z-info-bg);
      }
      .note.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
    `,
  ];
}
