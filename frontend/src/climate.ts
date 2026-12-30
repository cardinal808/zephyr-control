// A climate card in the overview (mock C6, approved 10-12): airco or heat pump (setpoint),
// water heater (water temperature), SG-ready (the four states in words) or a switch, with the
// four boost modes and the reason in plain words (OPDRACHT-control-ui-klimaat).
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { errorCode, errorText, type ClimateView } from "./api";
import { BOOST_MODES, climateChip, climateNote, hasAvoid, isAssumed, isOffByControl, nextBlock, sgKey } from "./climate-rules";
import { kwh } from "./charger-rules";
import { element } from "./define";
import { clock, euro, number } from "./format";
import { t, type Lang } from "./i18n";
import { kindBadge } from "./kinds";
import { theme } from "./theme";
import { wouldLine, wouldStyles } from "./shadow";
import type { Hass } from "./types";
import { localeOf } from "./prefs";

const DOMAIN = "zephyr_control";

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Control's entity of this device with this translation key (several climates can exist). */
export function deviceEntity(hass: Hass, deviceKey: string, key: string): string | null {
  const device = Object.values(hass.devices ?? {}).find((d) =>
    (d.identifiers ?? []).some(([domain, id]) => domain === DOMAIN && id === deviceKey),
  );
  if (!device) return null;
  for (const e of Object.values(hass.entities ?? {}))
    if (e.platform === DOMAIN && e.device_id === device.id && e.translation_key === key) return e.entity_id;
  return null;
}

/** The boost mode: Control's command, or its select *Boostmodus* while Control has no command. */
export async function setClimateMode(hass: Hass, climateId: string, mode: string): Promise<void> {
  try {
    await hass.callWS!({ type: `${DOMAIN}/climate_mode`, climate_id: climateId, mode });
  } catch (err) {
    if (errorCode(err) !== "unknown_command") throw err;
    const entity = deviceEntity(hass, climateId, "boost_mode");
    if (!entity) throw new Error("boost_mode");
    await hass.callService!("select", "select_option", { entity_id: entity, option: mode });
  }
}

/** Off at expensive moments on or off (C6d). */
export async function setAvoid(hass: Hass, climateId: string, avoid: boolean): Promise<void> {
  await hass.callWS!({ type: `${DOMAIN}/climate_avoid`, climate_id: climateId, avoid });
}

/** The user turns the airco back on as it was (C6d): Control does not do this by itself. */
export async function turnBackOn(hass: Hass, climateId: string): Promise<void> {
  await hass.callWS!({ type: `${DOMAIN}/climate_turn_on`, climate_id: climateId });
}

@element("zephyr-control-climate")
export class ZephyrControlClimate extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) language: Lang = "en";
  @property({ attribute: false }) climate: ClimateView | null = null;
  @property({ attribute: false }) now = "";
  @property({ type: Boolean, reflect: true }) dark = false;

  @state() private busy = false;
  @state() private error = "";

  private get locale(): string {
    return localeOf(this.hass, this.language);
  }

  private deg(v: number | null): string | null {
    return v === null || v === undefined ? null : `${number(v, this.locale, v % 1 ? 1 : 0)} °C`;
  }

  private async act(fn: () => Promise<void>): Promise<void> {
    this.busy = true;
    this.error = "";
    try {
      await fn();
    } catch (err) {
      this.error = errorText(err);
    } finally {
      this.busy = false;
    }
  }

  private async mode(m: string): Promise<void> {
    if (!this.hass || !this.climate || m === this.climate.mode) return;
    const id = this.climate.id;
    await this.act(() => setClimateMode(this.hass!, id, m));
  }

  /** "verwarmen, 21 °C": how the airco was before Control switched it off. */
  private wasText(c: ClimateView): string {
    const b = c.before_off;
    if (!b) return "";
    const key = `climate.hvac.${b.hvac}`;
    const text = t(this.language, key);
    const hvac = text === key ? b.hvac : text;
    const sp = this.deg(b.setpoint);
    return sp ? `${hvac}, ${sp}` : hvac;
  }

  override render(): TemplateResult | typeof nothing {
    const c = this.climate;
    if (!c) return nothing;
    const lang = this.language;
    const chip = climateChip(c);
    const note = climateNote(c);
    const next = nextBlock(c, this.now || new Date().toISOString());
    const sub = [t(lang, `climate.kind.${c.kind}`)];
    if (c.control === "sg_ready") sub.push("SG-ready");
    else if (c.control === "switch") sub.push(t(lang, "climate.switch"));
    else if (c.hvac && c.hvac !== "off") {
      const key = `climate.hvac.${c.hvac}`;
      const text = t(lang, key);
      sub.push(text === key ? c.hvac : text);
    }
    if (c.ready_by && (c.state === "planned" || c.state === "boosting"))
      sub.push(t(lang, "climate.ready_by", { time: clock(c.ready_by, this.locale) ?? "" }));
    return html`<section class="card">
      <div class="head">
        ${kindBadge(c.kind)}
        <div class="title">
          <h3>${c.name}</h3>
          <span class="muted small">${sub.join(" · ")}</span>
        </div>
        <span class="chip ${chip.tone}">${t(lang, chip.key)}</span>
      </div>
      ${note
        ? html`<div class="note ${note.tone}">
            ${t(lang, note.key, {
              limit: this.deg(c.setpoint) ?? "",
              n: c.sg_state ?? "",
              state: c.sg_state ? t(lang, sgKey(c.sg_state)).toLowerCase() : "",
              until: clock(c.blocked_until ?? c.avoid_until ?? null, this.locale) ?? "",
              since: clock(c.left_off_since ?? null, this.locale) ?? "",
              min: c.avoid_limits?.min_temp != null ? this.deg(c.avoid_limits.min_temp) ?? "" : "",
              max: c.avoid_limits?.max_temp != null ? this.deg(c.avoid_limits.max_temp) ?? "" : "",
              to: this.deg(c.lowered?.written ?? null) ?? "",
              from: this.deg(c.lowered?.setpoint ?? null) ?? "",
              max_boosts: c.max_boosts ?? "",
              water_min: c.water_min != null ? this.deg(c.water_min) ?? "" : "",
            })}
          </div>`
        : nothing}
      ${isAssumed(c)
        ? html`<span class="muted small">${t(lang, "climate.assumed_hint")}</span>`
        : isOffByControl(c)
          ? this.offBody(c)
          : this.body(c, next)}
      ${c.shadow ? this.would(c, next) : nothing}
      ${hasAvoid(c) && !isAssumed(c) ? this.avoidRow(c) : nothing}
      <div class="modes" ?hidden=${isAssumed(c)} role="group" aria-label=${t(lang, "climate.modes")}>
        ${BOOST_MODES.map(
          (m) => html`<button
            class="mode ${m === c.mode ? "on" : ""}"
            aria-pressed=${m === c.mode ? "true" : "false"}
            ?disabled=${this.busy}
            @click=${() => this.mode(m)}
          >
            ${t(lang, `climate.mode.${m}`)}
          </button>`,
        )}
      </div>
      ${this.error ? html`<div class="note bad">${t(lang, "failed", { error: this.error })}</div>` : nothing}
      ${isAssumed(c) ? nothing : this.stats(c, next)}
    </section>`;
  }

  /** In shadow: what Control would do now (boost, or switch off at an expensive moment). */
  private would(c: ClimateView, next: ReturnType<typeof nextBlock>): TemplateResult | typeof nothing {
    const lang = this.language;
    const loc = this.locale;
    const nowMs = Date.parse(this.now || new Date().toISOString());
    const off = c.avoid ? (c.avoid_blocks ?? []).find((b) => Date.parse(b.end) > nowMs) : undefined;
    const label = t(lang, "shadow_mode.would");
    if (off && Date.parse(off.start) <= nowMs)
      return wouldLine(label, t(lang, "shadow_mode.would_off", { time: clock(off.end, loc) ?? "" }));
    if (next?.now) {
      const to = c.boost_setpoint != null ? this.deg(c.boost_setpoint) : null;
      return wouldLine(
        label,
        to
          ? t(lang, "shadow_mode.would_boost_to", { temp: to, time: clock(next.end, loc) ?? "" })
          : t(lang, "shadow_mode.would_boost", { time: clock(next.end, loc) ?? "" }),
      );
    }
    if (next) return wouldLine(t(lang, "shadow_mode.would_later"), t(lang, "shadow_mode.would_boost_at", { time: clock(next.start, loc) ?? "" }));
    if (off) return wouldLine(t(lang, "shadow_mode.would_later"), t(lang, "shadow_mode.would_off_at", { from: clock(off.start, loc) ?? "", to: clock(off.end, loc) ?? "" }));
    return nothing;
  }

  /** Switched off by Control: the room now and how it was; after the expensive moment, the button. */
  private offBody(c: ClimateView): TemplateResult {
    const lang = this.language;
    const before = this.wasText(c);
    const room = this.deg(c.current_temperature);
    return html`<div class="temps">
        ${room
          ? html`<div class="temp">
              <span class="muted small">${t(lang, "climate.room_now")}</span>
              <span class="big">${room}</span>
            </div>`
          : nothing}
        <div class="temp">
          <span class="muted small">${cap(t(lang, `climate.kind.${c.kind}`))}</span>
          <span class="big"
            >${t(lang, "climate.off")}${before
              ? html` <span class="muted small plain">${t(lang, "climate.was", { before })}</span>`
              : nothing}</span
          >
        </div>
      </div>
      ${c.reason === "left_off"
        ? html`<div class="again">
            <button class="main" ?disabled=${this.busy} @click=${() => this.act(() => turnBackOn(this.hass!, c.id))}>
              ${before ? t(lang, "climate.turn_on_as", { before }) : t(lang, "climate.turn_on")}
            </button>
            <span class="muted small">${t(lang, "climate.turn_on_you")}</span>
          </div>`
        : nothing}`;
  }

  /** The heating curve offset: base → now during a boost, with the limit; else the offset now. */
  private curve(o: NonNullable<ClimateView["curve_offset"]>): TemplateResult {
    const lang = this.language;
    const k = (v: number | null) => (v == null ? "" : `${v > 0 ? "+" : v < 0 ? "−" : ""}${number(Math.abs(v), this.locale, v % 1 ? 1 : 0)} K`);
    const boosting = o.base != null && o.now != null && o.now !== o.base;
    return html`<div class="temp">
      <span class="muted small">${t(lang, "climate.curve")}</span>
      <span class="row"
        >${boosting
          ? html`<span class="big">${k(o.base)}</span><span class="muted" aria-hidden="true">→</span
              ><span class="big good">${k(o.now)}</span
              ><span class="muted small"
                >${o.max != null ? t(lang, "climate.curve_boost_max", { max: k(o.max) }) : t(lang, "climate.boost")}</span
              >`
          : html`<span class="big">${k(o.now)}</span>`}</span
      >
    </div>`;
  }

  /** The setting *Op dure momenten uit*, with its limits. */
  private avoidRow(c: ClimateView): TemplateResult {
    const lang = this.language;
    const l = c.avoid_limits;
    const parts: string[] = [];
    if (l) {
      parts.push(t(lang, "climate.avoid_block", { min: l.block_min }));
      parts.push(t(lang, "climate.avoid_day", { hours: number(l.day_min / 60, this.locale, l.day_min % 60 ? 1 : 0) }));
      if (c.hvac === "cool" && l.max_temp != null) parts.push(t(lang, "climate.avoid_max", { temp: this.deg(l.max_temp) ?? "" }));
      else if (l.min_temp != null) parts.push(t(lang, "climate.avoid_min", { temp: this.deg(l.min_temp) ?? "" }));
    }
    return html`<label class="avoid">
      <input
        type="checkbox"
        role="switch"
        .checked=${Boolean(c.avoid)}
        ?disabled=${this.busy}
        @change=${(e: Event) => {
          const on = (e.target as HTMLInputElement).checked;
          void this.act(() => setAvoid(this.hass!, c.id, on));
        }}
      />
      <span class="avoid-text">
        <b
          >${c.avoid_action === "lower" && c.avoid_lower != null
            ? t(lang, c.hvac === "cool" ? "climate.avoid_raise" : "climate.avoid_lower", {
                deg: number(c.avoid_lower, this.locale, c.avoid_lower % 1 ? 1 : 0),
              })
            : t(lang, "climate.avoid_off")}</b
        >
        ${parts.length ? html`<span class="muted small">${parts.join(" · ")}</span>` : nothing}
      </span>
    </label>`;
  }

  private body(c: ClimateView, next: ReturnType<typeof nextBlock>): TemplateResult | typeof nothing {
    const lang = this.language;
    if (c.control === "sg_ready") {
      if (!c.sg_state) return nothing;
      return html`<div class="sg" role="list">
        ${[1, 2, 3, 4].map(
          (n) => html`<div role="listitem" class="sg-row ${n === c.sg_state ? "on" : ""}" aria-current=${n === c.sg_state ? "true" : "false"}>
            <span class="sg-n">${n}</span>${t(lang, sgKey(n))}
          </div>`,
        )}
      </div>`;
    }
    if (c.control === "switch") {
      if (c.switch_on === null) return nothing;
      const until = c.switch_on && c.state === "boosting" && next?.now ? clock(next.end, this.locale) : null;
      return html`<div class="temp">
        <span class="muted small">${t(lang, "climate.switch_label")}</span>
        <span class="big"
          >${t(lang, c.switch_on ? "climate.on" : "climate.off")}${until
            ? html` <span class="muted small plain">${t(lang, "climate.until_by_control", { time: until })}</span>`
            : nothing}</span
        >
      </div>`;
    }
    const water = c.control === "water_heater";
    const now = this.deg(c.current_temperature);
    const lowered = c.lowered && c.lowered.written != null;
    const base = lowered
      ? this.deg(c.lowered!.setpoint)
      : this.deg(c.state === "boosting" && c.base_setpoint !== null ? c.base_setpoint : c.setpoint);
    const boost = lowered ? this.deg(c.lowered!.written) : c.state === "boosting" ? this.deg(c.boost_setpoint) : null;
    const curve = c.curve_offset;
    if (!now && !base && !curve) return nothing;
    return html`<div class="temps">
      ${now
        ? html`<div class="temp">
            <span class="muted small">${t(lang, water ? "climate.water_now" : "climate.now")}</span>
            <span class="big">${now}</span>
          </div>`
        : nothing}
      ${base
        ? html`<div class="temp">
            <span class="muted small">${t(lang, water ? "climate.target" : "climate.setpoint")}</span>
            <span class="row"
              ><span class="big">${base}</span>${boost
                ? html`<span class="muted" aria-hidden="true">→</span><span class="big ${lowered ? "warn" : "good"}">${boost}</span
                    ><span class="muted small"
                      >${lowered
                        ? t(lang, "climate.until", { time: clock(c.avoid_until ?? null, this.locale) ?? "" })
                        : t(lang, "climate.boost")}</span
                    >`
                : nothing}</span
            >
          </div>`
        : nothing}
      ${curve && curve.now != null ? this.curve(curve) : nothing}
    </div>`;
  }

  private stats(c: ClimateView, next: ReturnType<typeof nextBlock>): TemplateResult | typeof nothing {
    const lang = this.language;
    const loc = this.locale;
    const items: [string, string][] = [];
    const energy = kwh(c.planned_kwh ?? c.boost_kwh, loc);
    if (energy && c.mode !== "off") items.push([t(lang, "climate.boost_today"), energy]);
    if (next && !next.now)
      items.push([t(lang, "climate.next"), `${clock(next.start, loc)} – ${clock(next.end, loc)}`]);
    if (c.cost_eur !== null && c.cost_eur !== undefined) items.push([t(lang, "label.cost"), euro(c.cost_eur, loc)]);
    if (c.max_boosts != null)
      items.push([t(lang, "climate.boosts"), t(lang, "climate.boosts_of", { n: c.boosts_today ?? 0, max: c.max_boosts })]);
    const offs = c.avoid ? (c.avoid_blocks ?? []) : [];
    if (offs.length)
      items.push([
        t(lang, "climate.off_blocks"),
        offs.map((b) => `${clock(b.start, loc)} – ${clock(b.end, loc)}`).join(", "),
      ]);
    if (c.avoid && c.avoid_saving_eur != null && c.avoid_saving_eur > 0)
      items.push([t(lang, "climate.saves"), euro(c.avoid_saving_eur, loc)]);
    if (!items.length) return nothing;
    return html`<div class="stats">
      ${items.map(([l, v]) => html`<div class="stat"><span class="muted small">${l}</span><span class="value">${v}</span></div>`)}
    </div>`;
  }

  static override styles = [
    wouldStyles,
    theme,
    css`
      :host {
        display: block;
        min-width: 0;
      }
      .card {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 16px 18px;
        display: grid;
        gap: 12px;
        color: var(--z-text);
        font-family: var(--z-font);
      }
      .head {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .title {
        flex: 1;
        display: grid;
        gap: 2px;
        min-width: 0;
      }
      h3 {
        margin: 0;
        font-size: 16px;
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
        color: var(--z-info-text);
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
      .temps {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 8px 28px;
      }
      .temp {
        display: grid;
        gap: 2px;
      }
      .row {
        display: flex;
        align-items: baseline;
        gap: 8px;
      }
      .big {
        font: 600 26px var(--z-font-head);
      }
      .big .plain {
        font: 400 14px var(--z-font);
      }
      .good {
        color: var(--z-good-text);
      }
      .warn {
        color: var(--z-warn-text);
      }
      .again {
        display: grid;
        gap: 6px;
        justify-items: start;
      }
      button.main {
        min-height: 44px;
        padding: 0 16px;
        border-radius: 10px;
        border: 0;
        background: var(--z-accent);
        color: var(--z-on-accent);
        font: inherit;
        font-weight: 600;
        cursor: pointer;
      }
      .avoid {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-bg);
        cursor: pointer;
      }
      .avoid input {
        appearance: none;
        flex: none;
        width: 40px;
        height: 24px;
        margin: 0;
        border-radius: 999px;
        background: var(--z-track);
        position: relative;
        cursor: pointer;
      }
      .avoid input::after {
        content: "";
        position: absolute;
        top: 3px;
        left: 3px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #fff;
        transition: left 0.15s;
      }
      .avoid input:checked {
        background: var(--z-accent);
      }
      .avoid input:checked::after {
        left: 19px;
      }
      .avoid input:focus-visible {
        outline: 2px solid var(--z-accent);
        outline-offset: 2px;
      }
      .avoid-text {
        display: grid;
        gap: 2px;
        font-size: 14px;
      }
      .sg {
        display: grid;
        gap: 6px;
      }
      .sg-row {
        display: flex;
        gap: 8px;
        align-items: center;
        font-size: 13px;
        color: var(--z-muted);
      }
      .sg-row.on {
        color: var(--z-text);
        font-weight: 600;
      }
      .sg-n {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        background: var(--z-track);
      }
      .sg-row.on .sg-n {
        background: var(--z-good-bg);
        color: var(--z-good-text);
      }
      [hidden] {
        display: none !important;
      }
      .modes {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
        gap: 6px;
      }
      .mode {
        min-height: 40px;
        padding: 0 6px;
        border-radius: 10px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
        font-size: 14px;
        cursor: pointer;
        white-space: nowrap;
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
      .stats {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 24px;
      }
      .stat {
        display: grid;
        gap: 2px;
      }
      .value {
        font-size: 17px;
        font-weight: 600;
      }
    `,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    "zephyr-control-climate": ZephyrControlClimate;
  }
}
