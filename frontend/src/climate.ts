// A climate card in the overview (mock C6, approved 10-12): airco or heat pump (setpoint),
// water heater (water temperature), SG-ready (the four states in words) or a switch, with the
// four boost modes and the reason in plain words (OPDRACHT-control-ui-klimaat).
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { errorCode, errorText, type ClimateView } from "./api";
import { BOOST_MODES, climateChip, climateNote, nextBlock, sgKey } from "./climate-rules";
import { kwh } from "./charger-rules";
import { element } from "./define";
import { clock, euro, number } from "./format";
import { t, type Lang } from "./i18n";
import { kindBadge } from "./kinds";
import { theme } from "./theme";
import type { Hass } from "./types";

const DOMAIN = "zephyr_control";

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
    return this.hass?.locale?.language ?? this.hass?.language ?? "en";
  }

  private deg(v: number | null): string | null {
    return v === null || v === undefined ? null : `${number(v, this.locale, v % 1 ? 1 : 0)} °C`;
  }

  private async mode(m: string): Promise<void> {
    if (!this.hass || !this.climate || m === this.climate.mode) return;
    this.busy = true;
    this.error = "";
    try {
      await setClimateMode(this.hass, this.climate.id, m);
    } catch (err) {
      this.error = errorText(err);
    } finally {
      this.busy = false;
    }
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
              until: clock(c.blocked_until, this.locale) ?? "",
            })}
          </div>`
        : nothing}
      ${this.body(c, next)}
      <div class="modes" role="group" aria-label=${t(lang, "climate.modes")}>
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
      ${this.stats(c, next)}
    </section>`;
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
    const base = this.deg(c.state === "boosting" && c.base_setpoint !== null ? c.base_setpoint : c.setpoint);
    const boost = c.state === "boosting" ? this.deg(c.boost_setpoint) : null;
    if (!now && !base) return nothing;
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
                ? html`<span class="muted" aria-hidden="true">→</span><span class="big good">${boost}</span
                    ><span class="muted small">${t(lang, "climate.boost")}</span>`
                : nothing}</span
            >
          </div>`
        : nothing}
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
    if (!items.length) return nothing;
    return html`<div class="stats">
      ${items.map(([l, v]) => html`<div class="stat"><span class="muted small">${l}</span><span class="value">${v}</span></div>`)}
    </div>`;
  }

  static override styles = [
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
