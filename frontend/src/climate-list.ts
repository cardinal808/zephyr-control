// Klimaat as compact rows (mock 19-12, voorstel C): per airco one line with the temperature, the
// state and the rules in short; *Regels…* opens a small window with the rules of winter and summer.
// The boost modes are in Settings now. Heat pumps, boilers and infrared aircos keep their card.
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { errorText, type ClimateView } from "./api";
import { climateChip, hasAvoid, isAssumed, isOffByControl } from "./climate-rules";
import { setAvoid, setClimateMode, turnBackOn } from "./climate";
import { element } from "./define";
import { clock, number } from "./format";
import { t, type Lang } from "./i18n";
import { kindBadge } from "./kinds";
import { theme } from "./theme";
import type { Hass } from "./types";
import { priceBands } from "./zephyr/plan";

const DOMAIN = "zephyr_control";

export interface Block {
  start: string;
  end: string;
}

/** Shown as a row here: an airco steered by its set point, not infrared. */
export function isRowAirco(c: ClimateView): boolean {
  return c.kind === "airco" && c.control === "climate" && !isAssumed(c);
}

/** Winter is October – March, unless Control says otherwise. */
export function seasonOf(c: ClimateView, nowIso: string): "winter" | "summer" {
  const s = (c as { season?: string }).season;
  if (s === "winter" || s === "summer") return s;
  const m = new Date(nowIso).getMonth() + 1;
  return m >= 10 || m <= 3 ? "winter" : "summer";
}

/** The red quarters of the chart as blocks, from now on (the same rule as the chart's colours). */
export function dearBlocks(quarters: { start: string; buy: number | null }[], timeZone: string, nowIso: string): Block[] {
  const bands = priceBands(quarters, timeZone);
  const now = Date.parse(nowIso);
  const out: Block[] = [];
  for (const q of quarters) {
    const start = Date.parse(q.start);
    const end = start + 15 * 60_000;
    if (end <= now || bands.get(q.start)?.band !== "dear") continue;
    const iso = new Date(end).toISOString();
    const last = out[out.length - 1];
    if (last && Date.parse(last.end) === start) last.end = iso;
    else out.push({ start: q.start, end: iso });
  }
  return out;
}

const offAt = (c: ClimateView): string | null | undefined => (c as { off_at?: string | null }).off_at;
const nextOff = (c: ClimateView): { at: string; why: string } | null | undefined =>
  (c as { next_off?: { at: string; why: string } | null }).next_off;

interface Draft {
  offAt: string | null;
  offAtOn: boolean;
  avoid: boolean;
  solar: boolean;
}

@element("zephyr-control-climate-list")
export class ClimateList extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) language: Lang = "en";
  @property({ attribute: false }) climates: ClimateView[] = [];
  @property({ attribute: false }) now = "";
  /** The red blocks of the chart, from the plan view (until Control sends its own). */
  @property({ attribute: false }) dear: Block[] = [];
  @property({ type: Boolean, reflect: true }) dark = false;

  @state() private open: string | null = null;
  @state() private draft: Draft | null = null;
  @state() private busy = false;
  @state() private error: { id: string; text: string } | null = null;

  private get locale(): string {
    return this.hass?.locale?.language ?? this.hass?.language ?? this.language;
  }

  private deg(v: number | null | undefined): string | null {
    return v === null || v === undefined ? null : `${number(v, this.locale, v % 1 ? 1 : 0)} °C`;
  }

  private on(c: ClimateView): boolean {
    return !!c.hvac && c.hvac !== "off";
  }

  private blocksOf(c: ClimateView): Block[] {
    return (c as { dear_blocks?: Block[] }).dear_blocks ?? this.dear;
  }

  private span(b: Block): string {
    return `${clock(b.start, this.locale) ?? ""} – ${clock(b.end, this.locale, Date.parse(b.start)) ?? ""}`;
  }

  /** The rules in short: "uit om 23:00 · uit bij duur (za 16:00 – 18:15)". */
  private rulesText(c: ClimateView): string {
    const lang = this.language;
    const parts: string[] = [];
    const winter = seasonOf(c, this.now || new Date().toISOString()) === "winter";
    const at = offAt(c);
    if (at) parts.push(t(lang, "climate_rows.off_at_short", { time: at }));
    if (winter && c.avoid) {
      const next = this.blocksOf(c)[0];
      parts.push(
        next
          ? t(lang, "climate_rows.dear_short_at", { span: this.span(next) })
          : t(lang, "climate_rows.dear_short"),
      );
    }
    if (c.mode === "solar") parts.push(t(lang, "climate_rows.solar_short"));
    else if (c.mode === "plan") parts.push(t(lang, "climate.mode.plan").toLowerCase());
    else if (c.mode === "shadow") parts.push(t(lang, "climate.mode.shadow").toLowerCase());
    return parts.length ? parts.join(" · ") : t(lang, "climate_rows.no_rules");
  }

  private chip(c: ClimateView): { text: string; tone: string } {
    const lang = this.language;
    const special = climateChip(c);
    if (["climate.chip.avoiding", "climate.chip.left_off", "climate.chip.lowering", "climate.chip.boosting", "climate.chip.blocked", "climate.chip.other_captain"].includes(special.key))
      return { text: t(lang, special.key), tone: special.tone };
    if (!this.on(c)) return { text: t(lang, "climate.chip.off"), tone: "neutral" };
    const n = nextOff(c);
    if (n?.at) return { text: t(lang, "climate_rows.on_until", { time: clock(n.at, this.locale) ?? "" }), tone: "good" };
    return { text: t(lang, "climate.chip.on"), tone: "good" };
  }

  private row(c: ClimateView): TemplateResult {
    const lang = this.language;
    const chip = this.chip(c);
    const now = this.deg(c.current_temperature);
    const sp = this.on(c) ? this.deg(c.setpoint) : null;
    return html`<div class="row">
      ${kindBadge(c.kind, 32)}
      <div class="what">
        <b>${c.name}</b>
        <span class="muted small">${this.rulesText(c)}</span>
      </div>
      <div class="temps">
        ${now ? html`<span class="big">${now}</span>` : nothing}
        ${sp ? html`<span class="muted">→ ${sp}</span>` : nothing}
      </div>
      <span class="chip ${chip.tone}">${chip.text}</span>
      ${isOffByControl(c)
        ? html`<button class="main" ?disabled=${this.busy} @click=${() => void this.run(c.id, () => turnBackOn(this.hass!, c.id))}>
            ${t(lang, "climate.turn_on")}
          </button>`
        : nothing}
      <button @click=${() => this.edit(c)}>${t(lang, "climate_rows.rules")}</button>
      ${this.error?.id === c.id ? html`<div class="note bad">${t(lang, "failed", { error: this.error.text })}</div>` : nothing}
    </div>`;
  }

  private edit(c: ClimateView): void {
    const at = offAt(c);
    this.draft = { offAt: at ?? "23:00", offAtOn: !!at, avoid: !!c.avoid, solar: c.mode === "solar" };
    this.open = c.id;
  }

  private async run(id: string, fn: () => Promise<unknown>): Promise<boolean> {
    this.busy = true;
    this.error = null;
    try {
      await fn();
      return true;
    } catch (err) {
      this.error = { id, text: errorText(err) };
      return false;
    } finally {
      this.busy = false;
    }
  }

  private async save(c: ClimateView): Promise<void> {
    const d = this.draft;
    if (!d || !this.hass) return;
    const hass = this.hass;
    const ok = await this.run(c.id, async () => {
      if (offAt(c) !== undefined) {
        // Control knows the rules: one command for all of them.
        await hass.callWS!({
          type: `${DOMAIN}/climate_rules`,
          climate_id: c.id,
          off_at: d.offAtOn ? d.offAt : null,
          ...(hasAvoid(c) ? { avoid: d.avoid } : {}),
          solar: d.solar,
        });
        return;
      }
      if (hasAvoid(c) && d.avoid !== !!c.avoid) await setAvoid(hass, c.id, d.avoid);
      if (d.solar !== (c.mode === "solar")) await setClimateMode(hass, c.id, d.solar ? "solar" : "off");
    });
    if (ok) this.close();
  }

  private close(): void {
    this.open = null;
    this.draft = null;
  }

  private toggle(on: boolean, set: (v: boolean) => void): TemplateResult {
    return html`<button
      class="toggle ${on ? "on" : ""}"
      role="switch"
      aria-checked=${on ? "true" : "false"}
      @click=${() => set(!on)}
    ><span></span></button>`;
  }

  private rule(on: boolean, set: (v: boolean) => void, title: TemplateResult | string, sub: string): TemplateResult {
    return html`<div class="rule">
      ${this.toggle(on, set)}
      <div class="rtext"><span class="rtitle">${title}</span><span class="muted small">${sub}</span></div>
    </div>`;
  }

  private dialog(c: ClimateView): TemplateResult {
    const lang = this.language;
    const d = this.draft!;
    const upd = (p: Partial<Draft>) => (this.draft = { ...d, ...p });
    const min = this.deg(c.avoid_limits?.min_temp ?? 19);
    const winter = seasonOf(c, this.now || new Date().toISOString()) === "winter";
    const winterRules = html`<span class="season">${t(lang, "climate_rows.winter")}</span>
      ${offAt(c) !== undefined
        ? this.rule(
            d.offAtOn,
            (v) => upd({ offAtOn: v }),
            html`${t(lang, "climate_rows.off_at")}
              <input
                type="time"
                .value=${d.offAt ?? "23:00"}
                @change=${(e: Event) => upd({ offAt: (e.target as HTMLInputElement).value || null, offAtOn: true })}
              />`,
            t(lang, "climate_rows.off_at_sub"),
          )
        : nothing}
      ${hasAvoid(c)
        ? this.rule(d.avoid, (v) => upd({ avoid: v }), t(lang, "climate_rows.dear"), t(lang, "climate_rows.dear_sub", { min: min ?? "" }))
        : nothing}`;
    const summerRules = html`<span class="season">${t(lang, "climate_rows.summer")}</span>
      ${this.rule(d.solar, (v) => upd({ solar: v }), `☀ ${t(lang, "climate_rows.solar")}`, t(lang, "climate_rows.solar_sub"))}`;
    return html`<div class="scrim" @click=${() => this.close()}></div>
      <div class="box" role="dialog" aria-modal="true" aria-labelledby="rules-title">
        <h2 id="rules-title">${t(lang, "climate_rows.title", { name: c.name })}</h2>
        ${winter ? html`${winterRules}${summerRules}` : html`${summerRules}${winterRules}`}
        <span class="season">${t(lang, "climate_rows.plan")}</span>
        <span class="muted small">${t(lang, "climate_rows.plan_sub")}</span>
        ${this.error?.id === c.id ? html`<div class="note bad">${t(lang, "failed", { error: this.error.text })}</div>` : nothing}
        <div class="actions">
          <button @click=${() => this.close()}>${t(lang, "climate_rows.close")}</button>
          <button class="main" ?disabled=${this.busy} @click=${() => void this.save(c)}>${t(lang, "climate_rows.save")}</button>
        </div>
      </div>`;
  }

  override render(): TemplateResult | typeof nothing {
    if (!this.climates.length) return nothing;
    const open = this.climates.find((c) => c.id === this.open);
    return html`<section class="card">
        <h2>${t(this.language, "climate.section")}</h2>
        ${this.climates.map((c) => this.row(c))}
      </section>
      ${open && this.draft ? this.dialog(open) : nothing}`;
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
        color: var(--z-text);
        font-family: var(--z-font);
      }
      h2 {
        margin: 0 0 6px;
        font-size: 17px;
        font-weight: 600;
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 12px;
        padding: 12px 0;
        border-top: 1px solid var(--z-border);
      }
      .what {
        display: grid;
        gap: 2px;
        flex: 1 1 220px;
        min-width: 0;
      }
      .what b {
        font-weight: 600;
      }
      .temps {
        display: flex;
        align-items: baseline;
        gap: 8px;
        white-space: nowrap;
      }
      .big {
        font: 600 20px var(--z-font-head);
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
        font-size: 13px;
        white-space: nowrap;
        background: var(--z-track);
      }
      .chip.good {
        background: var(--z-good-bg);
        color: var(--z-good-text);
      }
      .chip.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .chip.info {
        background: var(--z-info-bg);
        color: var(--z-info-text);
      }
      button {
        min-height: 40px;
        padding: 0 16px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        cursor: pointer;
        white-space: nowrap;
      }
      button.main {
        border: 0;
        background: var(--z-accent);
        color: var(--z-on-accent);
        font-weight: 600;
      }
      button:disabled {
        opacity: 0.6;
        cursor: default;
      }
      .note {
        flex-basis: 100%;
        padding: 10px 12px;
        border-radius: 10px;
        font-size: 14px;
      }
      .note.bad {
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
      }
      .scrim {
        position: fixed;
        inset: 0;
        z-index: 10;
        background: rgba(0, 0, 0, 0.5);
      }
      .box {
        position: fixed;
        z-index: 11;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: min(520px, calc(100vw - 32px));
        max-height: calc(100vh - 32px);
        overflow: auto;
        box-sizing: border-box;
        background: var(--z-card);
        color: var(--z-text);
        border: 1px solid var(--z-border);
        border-radius: 16px;
        padding: 20px 22px;
        display: grid;
        gap: 12px;
        font-family: var(--z-font);
      }
      .box h2 {
        font-size: 19px;
      }
      .season {
        margin-top: 4px;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--z-muted);
      }
      .rule {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-bg);
      }
      .rtext {
        display: grid;
        gap: 2px;
        flex: 1;
      }
      .rtitle {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 600;
      }
      .rtitle input {
        font: inherit;
        padding: 2px 6px;
        border-radius: 8px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
      }
      .toggle {
        flex: none;
        position: relative;
        width: 40px;
        min-height: 24px;
        height: 24px;
        padding: 0;
        border: 0;
        border-radius: 999px;
        background: var(--z-track);
      }
      .toggle span {
        position: absolute;
        top: 3px;
        left: 3px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #fff;
      }
      .toggle.on {
        background: var(--z-accent);
      }
      .toggle.on span {
        left: auto;
        right: 3px;
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
    `,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    "zephyr-control-climate-list": ClimateList;
  }
}
