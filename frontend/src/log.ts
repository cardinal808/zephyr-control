// The logbook (mock C8, Overzicht): what happened in the last 24 hours, with costs, and today's
// totals. Shown once Control sends `log` (OPDRACHT-control-api-overview §4).
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";

import type { LogEntry, Snapshot } from "./api";
import { kwh } from "./charger-rules";
import { element } from "./define";
import { euro, hhmm } from "./format";
import { t, type Lang } from "./i18n";
import { kindBadge } from "./kinds";
import { theme } from "./theme";
import type { Hass } from "./types";
import { localeOf } from "./prefs";

@element("zephyr-control-log")
export class Log extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) language: Lang = "en";
  @property({ attribute: false }) data: Snapshot | null = null;
  @property({ type: Boolean, reflect: true }) dark = false;

  private get locale(): string {
    return localeOf(this.hass, this.language);
  }

  private who(id: string): { name: string; kind: string } {
    const a = this.data?.appliances.find((x) => x.id === id);
    if (a) return { name: a.name, kind: a.kind ?? "washer" };
    const c = this.data?.chargers?.find((x) => x.id === id);
    if (c) return { name: c.name, kind: "charger" };
    return { name: "—", kind: "washer" };
  }

  private text(e: LogEntry, name: string): string {
    const lang = this.language;
    const key = `log.${e.event}`;
    let text = t(lang, key, { name, energy: kwh(e.energy_kwh, this.locale) ?? "" });
    if (text === key) text = `${name}: ${e.event}`;
    if (e.event === "started" && e.by) {
      const by = t(lang, `log.by.${e.by}`);
      if (by !== `log.by.${e.by}`) text += `, ${by}`;
    }
    return text;
  }

  override render(): TemplateResult {
    const log = this.data?.log ?? [];
    if (!log.length) return html``;
    const lang = this.language;
    const today = this.data?.today;
    const parts: string[] = [];
    if (today?.cost_eur != null) parts.push(t(lang, "log.today_cost", { amount: euro(today.cost_eur, this.locale) }));
    if (today?.saved_eur != null) parts.push(t(lang, "log.today_saved", { amount: euro(today.saved_eur, this.locale) }));
    return html`<section class="card">
      <div class="head">
        <h2>${t(lang, "log.title")}</h2>
        ${parts.length ? html`<span class="muted small">${parts.join(" · ")}</span>` : nothing}
      </div>
      ${log.map((e) => {
        const w = this.who(e.id);
        return html`<div class="row">
          <span class="time muted">${hhmm(Date.parse(e.at), this.locale)}</span>
          ${kindBadge(w.kind, 24)}
          <span class="what ${e.event === "failed" ? "bad" : ""}">${this.text(e, w.name)}</span>
          <span class="cost muted">${e.cost_eur != null ? euro(e.cost_eur, this.locale) : "—"}</span>
        </div>`;
      })}
    </section>`;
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
        gap: 4px;
      }
      .head {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 4px 12px;
        padding-bottom: 6px;
      }
      h2 {
        margin: 0;
        flex: 1;
        font-size: 17px;
        font-weight: 600;
      }
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
      }
      .row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 0;
        border-top: 1px solid var(--z-border);
        font-size: 14px;
      }
      .time {
        width: 44px;
        flex: none;
        font-size: 13px;
        font-variant-numeric: tabular-nums;
      }
      .what {
        flex: 1;
        min-width: 0;
      }
      .what.bad {
        color: var(--z-bad-text);
      }
      .cost {
        white-space: nowrap;
      }
    `,
  ];
}
