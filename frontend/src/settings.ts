// The tab *Instellingen* (mock C8; all kinds since the mock *Instellingen: alle soorten*, 11-12):
// everything Control has, by kind, with Change / Remove, *Apparaat toevoegen* that first asks what
// to add, and the connection with ZEPHYR. Adding and changing run Control's own flow (flow-dialog.ts); only an
// administrator can do them, as in Home Assistant's own settings.
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { errorText, type Snapshot } from "./api";
import { element } from "./define";
import { entries, listSubentries, removeAppliance, SUBENTRY_TYPES, type SubentryInfo } from "./flow";
import { kindBadge } from "./kinds";
import { setShadow } from "./shadow";
import { setClimateMode } from "./climate";
import { candidateKey, isStartable, loadCandidates, takeOver, type Candidate } from "./candidates";
import "./flow-dialog";
import { t, unusableText, type Lang } from "./i18n";
import { langChoice, setLangChoice, setThemeChoice, themeChoice, type LangChoice, type ThemeChoice } from "./prefs";
import { theme } from "./theme";
import type { Hass } from "./types";

const PLUS = html`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>`;


/** Sent after an appliance was added, changed or removed (Control then reloads). */
export const CHANGED_EVENT = "control-changed";

interface Row {
  type: string;
  id: string;
  name: string;
  about: string;
  kind: string;
  shadow: boolean;
  /** A climate: its boost mode (plan, solar, shadow, off), chosen here since 19-12. */
  mode?: string;
  /** A charger whose settings Control cannot use (snapshot `unusable`). */
  broken?: boolean;
}

/** The badge of a kind of subentry, until the snapshot says more (an airco or a washer). */
const KIND_OF: Record<string, string> = { appliance: "washer", charger: "charger", climate: "airco", car: "car" };

@element("zephyr-control-settings")
export class Settings extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) language: Lang = "en";
  @property({ attribute: false }) data: Snapshot | null = null;
  @property({ attribute: false }) controlVersion: string | null = null;
  @property({ type: Boolean, reflect: true }) dark = false;
  /** Open the dialog *Apparaat toevoegen* right away. */
  @property({ type: Boolean }) adding = false;

  @state() private entryId: string | null = null;
  @state() private domains: Record<string, string> = {};
  @state() private dialog: { type: string; subentryId: string; name: string } | null = null;
  /** The chooser *Wat voeg je toe?* is open, with this kind selected. */
  @state() private choosing: string | null = null;
  @state() private subentries: SubentryInfo[] | null = null;
  @state() private shadowBusy = false;
  /** ZEPHYR's appliances not in Control yet; null = this Control cannot list them (no card). */
  @state() private candidates: Candidate[] | null = null;
  @state() private taking: string | null = null;
  @state() private asking: string | null = null;
  @state() private error = "";
  @state() private langPick: LangChoice = langChoice();
  @state() private themePick: ThemeChoice = themeChoice();
  @state() private diagBusy = false;
  @state() private diagDone = "";
  @state() private diagError = "";

  override connectedCallback(): void {
    super.connectedCallback();
    void this.load();
  }

  override updated(changed: Map<string, unknown>): void {
    if (changed.has("adding") && this.adding) this.openAdd();
  }

  private async load(): Promise<void> {
    if (!this.hass?.callWS || !this.hass.user?.is_admin) return;
    try {
      const found = await entries(this.hass);
      this.entryId = found.controlEntryId;
      this.domains = found.domains;
      await this.loadList();
      if (this.adding) this.openAdd();
    } catch (err) {
      this.error = t(this.language, "failed", { error: errorText(err) });
    }
  }

  /** Take over one, or all that Control can (in shadow), then read the lists again. */
  private async take(ids: string[]): Promise<void> {
    if (!this.hass || !ids.length) return;
    this.error = "";
    try {
      for (const id of ids) {
        this.taking = id;
        await takeOver(this.hass, id);
      }
      this.changed();
    } catch (err) {
      this.error = errorText(err);
    } finally {
      this.taking = null;
      await this.loadList();
    }
  }

  /** *Gevonden in ZEPHYR*: only while there is something to take over. */
  private found(lang: Lang): TemplateResult | typeof nothing {
    const all = this.candidates ?? [];
    const list = all.filter(isStartable);
    const other = all.filter((c) => !isStartable(c));
    if (!all.length) return nothing;
    const can = list.filter((c) => c.adapter);
    const busy = this.taking !== null;
    const row = (c: Candidate, own: boolean) => html`<div class="row">
      ${own ? kindBadge(c.kind.startsWith("dryer") ? "dryer" : c.kind, 32) : nothing}
      <div class="what">
        <span class="name">${c.name}</span>
        ${own
          ? html`<span class="muted small"
              >${t(lang, candidateKey(c), { brand: t(lang, `flow.option.adapter.${c.adapter ?? ""}`) })}</span
            >`
          : nothing}
      </div>
      ${c.adapter
        ? html`<button class="main" ?disabled=${busy} @click=${() => this.take([c.appliance_id])}>
            ${this.taking === c.appliance_id ? t(lang, "found.taking") : t(lang, "found.take")}
          </button>`
        : html`<button ?disabled=${busy} @click=${() => (this.dialog = { type: "appliance", subentryId: "", name: "" })}>
            ${t(lang, "found.add_self")}
          </button>`}
    </div>`;
    return html`<section class="card">
      <div class="found-head">
        <h2>${t(lang, "found.title")}</h2>
        ${list.length ? html`<span class="muted small">${t(lang, "found.count", { n: list.length })}</span>` : nothing}
      </div>
      ${list.length ? html`<span class="muted small">${t(lang, "found.explain")}</span>` : nothing}
      ${list.map((c) => row(c, true))}
      ${can.length > 1
        ? html`<div class="actions">
            <button class="main" ?disabled=${busy} @click=${() => this.take(can.map((c) => c.appliance_id))}>
              ${t(lang, "found.take_all", { n: can.length })}
            </button>
          </div>`
        : nothing}
      ${other.length
        ? html`<details class="other">
            <summary>${t(lang, "found.other", { n: other.length })}</summary>
            <span class="muted small">${t(lang, "found.other_hint")}</span>
            ${other.map((c) => row(c, false))}
          </details>`
        : nothing}
    </section>`;
  }

  private async shadow(on: boolean): Promise<void> {
    if (!this.hass) return;
    this.shadowBusy = true;
    this.error = "";
    try {
      await setShadow(this.hass, on);
    } catch (err) {
      this.error = errorText(err);
    } finally {
      this.shadowBusy = false;
    }
  }

  /** Everything Control has, from Home Assistant (also what the snapshot does not show yet). */
  private async loadList(): Promise<void> {
    if (!this.hass || !this.entryId) return;
    try {
      this.subentries = await listSubentries(this.hass, this.entryId);
    } catch {
      this.subentries = null; // fall back to the snapshot
    }
    try {
      this.candidates = this.hass.user?.is_admin ? await loadCandidates(this.hass) : null;
    } catch {
      this.candidates = null;
    }
  }

  override willUpdate(changed: Map<string, unknown>): void {
    // A new snapshot after a change: read the list again.
    if (changed.has("data") && changed.get("data") !== undefined) void this.loadList();
  }

  private openAdd(): void {
    if (this.entryId) this.choosing = "appliance";
  }

  /** An appliance was added, changed or removed: Control reloads, the panel subscribes again. */
  private changed(): void {
    this.dispatchEvent(new CustomEvent(CHANGED_EVENT, { bubbles: true, composed: true }));
  }

  private async removeOne(a: { id: string }): Promise<void> {
    if (!this.hass || !this.entryId) return;
    this.error = "";
    try {
      await removeAppliance(this.hass, this.entryId, a.id);
      await this.loadList();
      this.changed();
    } catch (err) {
      this.error = t(this.language, "failed", { error: errorText(err) });
    } finally {
      this.asking = null;
    }
  }

  /** *Weergave*: language and theme, per browser (mock approved 24-12). */
  private display(lang: Lang): TemplateResult {
    const seg = <T extends string>(label: string, options: readonly T[], on: T, text: (o: T) => string, pick: (o: T) => void) =>
      html`<div class="seg" role="group" aria-label=${label}>
        ${options.map(
          (o) =>
            html`<button class="mode ${o === on ? "on" : ""}" aria-pressed=${o === on ? "true" : "false"} @click=${() => pick(o)}>
              ${text(o)}
            </button>`,
        )}
      </div>`;
    return html`<section class="card">
      <h2>${t(lang, "display.title")}</h2>
      <div class="display">
        <b>${t(lang, "display.language")}</b>
        ${seg(
          t(lang, "display.language"),
          ["auto", "nl", "en"] as const,
          this.langPick,
          (o) => t(lang, `display.lang_${o}`),
          (o) => {
            setLangChoice(o);
            this.langPick = o;
          },
        )}
        <span></span><span class="muted small">${t(lang, "display.language_help")}</span>
        <b>${t(lang, "display.theme")}</b>
        ${seg(
          t(lang, "display.theme"),
          ["auto", "light", "dark"] as const,
          this.themePick,
          (o) => t(lang, `display.theme_${o}`),
          (o) => {
            setThemeChoice(o);
            this.themePick = o;
          },
        )}
        <span></span><span class="muted small">${t(lang, "display.theme_help")}</span>
      </div>
    </section>`;
  }

  override render(): TemplateResult {
    const lang = this.language;
    const admin = Boolean(this.hass?.user?.is_admin);
    const link = this.data?.link;
    const rows = this.rows(lang);
    const found = this.found(lang);
    return html`
      ${found}
      <section class="card">
        <div class="head">
          <h2>${t(lang, "settings.appliances")}</h2>
          ${admin
            ? html`<button class="main" ?disabled=${!this.entryId} @click=${this.openAdd}>
                ${PLUS}${t(lang, "settings.add")}
              </button>`
            : nothing}
        </div>
        ${admin ? nothing : html`<div class="muted">${t(lang, "settings.admin_only")}</div>`}
        ${SUBENTRY_TYPES.map((type) => {
          const list = rows.filter((r) => r.type === type);
          return list.length
            ? html`<div class="group">
                <h3>${t(lang, `settings.group.${type}`)}</h3>
                ${list.map((r) => this.row(lang, r, admin))}
              </div>`
            : nothing;
        })}
        ${this.error ? html`<div class="note bad">${this.error}</div>` : nothing}
      </section>
      ${this.data && typeof this.data.shadow === "boolean"
        ? html`<section class="card">
            <h2>${t(lang, "shadow_mode.title")}</h2>
            <label class="switch-row">
              <input
                type="checkbox"
                role="switch"
                .checked=${Boolean(this.data.shadow)}
                ?disabled=${this.shadowBusy}
                @change=${(e: Event) => this.shadow((e.target as HTMLInputElement).checked)}
              />
              <span class="switch-text">
                <b>${t(lang, "shadow_mode.switch")}</b>
                <span class="muted small">${t(lang, "shadow_mode.switch_hint")}</span>
              </span>
            </label>
          </section>`
        : nothing}
      ${this.display(lang)}
      <section class="card">
        <h2>${t(lang, "settings.link")}</h2>
        <div class="facts">
          <div class="fact">
            <span class="muted small">${t(lang, "settings.link_state")}</span>
            <span
              >${link?.state === "ok"
                ? t(lang, "settings.link_ok")
                : link
                  ? t(lang, `link.${link.state}`)
                  : "—"}</span
            >
          </div>
          <div class="fact">
            <span class="muted small">${t(lang, "settings.zephyr")}</span>
            <span>${link?.zephyr_version ?? "—"}</span>
          </div>
          <div class="fact">
            <span class="muted small">${t(lang, "settings.control")}</span>
            <span>${this.controlVersion ?? "—"}</span>
          </div>
        </div>
      </section>
      ${admin ? this.diagnostics(lang) : nothing}
      ${this.choosing !== null ? this.chooser(lang) : nothing}
      ${this.dialog && this.entryId
        ? html`<zephyr-control-flow-dialog
            .hass=${this.hass}
            .language=${lang}
            .entryId=${this.entryId}
            .subentryType=${this.dialog.type}
            .subentryId=${this.dialog.subentryId}
            .applianceName=${this.dialog.name}
            .entryDomains=${this.domains}
            ?dark=${this.dark}
            @closed=${(e: CustomEvent<{ changed?: boolean }>) => {
              this.dialog = null;
              if (e.detail?.changed) {
                this.changed();
                void this.loadList();
              }
              this.dispatchEvent(new CustomEvent("dialog-closed", { bubbles: true, composed: true }));
            }}
          ></zephyr-control-flow-dialog>`
        : nothing}
    `;
  }

  /** One row per thing Control has: from Home Assistant's list, with details from the snapshot. */
  private rows(lang: Lang): Row[] {
    const d = this.data;
    const sub = (type: string, id: string, title: string): Row => {
      const row: Row = { type, id, name: title, about: "", kind: KIND_OF[type] ?? "washer", shadow: false };
      if (type === "appliance") {
        const a = d?.appliances.find((x) => x.id === id);
        if (a) {
          row.kind = a.kind ?? "washer";
          const parts = [t(lang, `kind.${a.kind}`)];
          if (a.done_by) parts.push(t(lang, "settings.ready_by", { time: a.done_by }));
          row.about = parts.join(" · ");
          row.shadow = a.mode === "shadow";
        }
      } else if (type === "charger") {
        const c = d?.chargers?.find((x) => x.id === id);
        const broken = d?.unusable?.find((x) => x.id === id);
        if (broken) {
          row.broken = true;
          row.about = t(lang, "unusable.settings", { why: unusableText(lang, broken.error) });
        } else if (d?.evcc?.some((x) => x.id === id)) {
          row.about = t(lang, "settings.steered_by_evcc");
        }
        if (c) {
          const parts: string[] = [];
          if (c.control === "evcc") parts.push(t(lang, "settings.steered_by_control"));
          if (c.control === "external") parts.push(t(lang, "charger.app_steers", { car: t(lang, "charger.the_car") }));
          else if (c.control === "switch") parts.push(t(lang, "charger.by_switch"));
          if (c.phase_line) parts.push(t(lang, "charger.one_phase", { line: c.phase_line }));
          row.about = parts.join(" · ");
        }
      } else if (type === "climate") {
        const c = d?.climates?.find((x) => x.id === id);
        if (c) {
          row.kind = c.kind;
          row.about = t(lang, `climate.kind.${c.kind}`);
          row.shadow = c.mode === "shadow";
          row.mode = c.mode;
        }
      } else if (type === "car") {
        const car = d?.cars?.find((x) => x.id === id);
        if (car) {
          const parts: string[] = [];
          if (car.battery_kwh) parts.push(`${car.battery_kwh} kWh`);
          if (car.charge_power_w) parts.push(t(lang, "settings.charges_with", { power: `${(car.charge_power_w / 1000).toLocaleString(lang, { maximumFractionDigits: 1 })} kW` }));
          row.about = parts.join(" · ");
        }
      }
      return row;
    };
    if (this.subentries)
      return this.subentries
        .filter((s) => (SUBENTRY_TYPES as readonly string[]).includes(s.subentry_type))
        .map((s) => sub(s.subentry_type, s.subentry_id, s.title))
        .sort((x, y) => x.name.localeCompare(y.name));
    // Not an administrator, or no list: what the snapshot shows.
    return [
      ...(d?.appliances ?? []).map((a) => sub("appliance", a.id, a.name)),
      ...(d?.chargers ?? []).map((c) => sub("charger", c.id, c.name)),
      ...(d?.climates ?? []).map((c) => sub("climate", c.id, c.name)),
      ...(d?.cars ?? []).map((c) => sub("car", c.id, c.name)),
    ];
  }

  /** *Wat voeg je toe?*: the kind first, then Control's own steps for it. */
  private chooser(lang: Lang): TemplateResult {
    const go = () => {
      const type = this.choosing ?? "appliance";
      this.choosing = null;
      this.dialog = { type, subentryId: "", name: "" };
    };
    return html`<div class="overlay" @keydown=${(e: KeyboardEvent) => e.key === "Escape" && (this.choosing = null)}>
      <div class="scrim" @click=${() => (this.choosing = null)}></div>
      <div class="box" role="dialog" aria-modal="true" aria-labelledby="choose-title">
        <div class="titles">
          <span class="muted small">${t(lang, "settings.add")}</span>
          <h2 id="choose-title">${t(lang, "settings.what")}</h2>
        </div>
        <div class="kinds" role="radiogroup" aria-labelledby="choose-title">
          ${SUBENTRY_TYPES.map(
            (type) => html`<button
              class="kind ${this.choosing === type ? "on" : ""}"
              role="radio"
              aria-checked=${this.choosing === type ? "true" : "false"}
              @click=${() => (this.choosing = type)}
              @dblclick=${go}
            >
              ${kindBadge(KIND_OF[type], 36)}
              <span class="kind-text">
                <b>${t(lang, `settings.kind.${type}`)}</b>
                <span class="muted small">${t(lang, `settings.kind_hint.${type}`)}</span>
              </span>
            </button>`,
          )}
        </div>
        <div class="actions">
          <button class="quiet plain" @click=${() => (this.choosing = null)}>${t(lang, "flow.cancel")}</button>
          <button class="main" @click=${go}>${t(lang, "flow.next")}</button>
        </div>
      </div>
    </div>`;
  }

  /** *Hulp bij een probleem* (mock Diag, 19-12): the diagnostics as a file, for a report.
   * HA's own download when it can be fetched, else Control's content as JSON. Admins only. */
  private diagnostics(lang: Lang): TemplateResult {
    return html`<section class="card">
      <h2>${t(lang, "diag.title")}</h2>
      <div class="diag">
        <span class="muted small">${t(lang, "diag.text")}</span>
        <button ?disabled=${this.diagBusy} @click=${() => void this.download()}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>
          ${t(lang, "diag.button")}
        </button>
      </div>
      ${this.diagDone ? html`<span class="muted small">✓ ${t(lang, "diag.done", { file: this.diagDone })}</span>` : nothing}
      ${this.diagError ? html`<div class="note bad">${t(lang, "failed", { error: this.diagError })}</div>` : nothing}
    </section>`;
  }

  private async download(): Promise<void> {
    if (!this.hass?.callWS) return;
    this.diagBusy = true;
    this.diagError = "";
    try {
      const r = await this.hass.callWS<{ filename: string; download_url: string | null; data: unknown }>({
        type: "zephyr_control/diagnostics",
      });
      let blob: Blob | null = null;
      if (r.download_url && this.hass.fetchWithAuth) {
        try {
          const res = await this.hass.fetchWithAuth(r.download_url);
          if (res.ok) blob = await res.blob();
        } catch {
          blob = null;
        }
      }
      blob ??= new Blob([JSON.stringify(r.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = r.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      this.diagDone = r.filename;
    } catch (err) {
      this.diagError = errorText(err);
    } finally {
      this.diagBusy = false;
    }
  }

  private async setMode(id: string, mode: string): Promise<void> {
    if (!this.hass) return;
    try {
      await setClimateMode(this.hass, id, mode);
    } catch (err) {
      this.error = errorText(err);
    }
  }

  private row(lang: Lang, r: Row, admin: boolean): TemplateResult {
    const asking = this.asking === r.id;
    return html`<div class="row">
      ${kindBadge(r.kind, 32)}
      <div class="what">
        <span class="name"
          >${r.name}
          ${r.shadow ? html`<span class="chip warn">${t(lang, "settings.shadow")}</span>` : nothing}
          ${r.broken ? html`<span class="chip bad">${t(lang, "unusable.chip")}</span>` : nothing}</span
        >
        ${r.about ? html`<span class="muted small">${r.about}</span>` : nothing}
      </div>
      ${r.mode !== undefined
        ? html`<label class="muted small planmode"
            >${t(lang, "climate_rows.plan_label")}
            <select
              @change=${(e: Event) => void this.setMode(r.id, (e.target as HTMLSelectElement).value)}
            >
              ${["off", "plan", "shadow", "solar"].map(
                (m) => html`<option value=${m} ?selected=${m === r.mode}>
                  ${m === "off" ? t(lang, "climate_rows.plan_none") : t(lang, `climate.mode.${m}`)}
                </option>`,
              )}
            </select></label
          >`
        : nothing}
      ${admin && !asking
        ? html`<button @click=${() => (this.dialog = { type: r.type, subentryId: r.id, name: r.name })}>
              ${t(lang, "settings.change")}
            </button>
            <button class="quiet" @click=${() => (this.asking = r.id)}>
              ${t(lang, "settings.remove")}
            </button>`
        : nothing}
      ${asking
        ? html`<div class="ask">
            <span>${t(lang, "settings.remove_ask", { name: r.name })}</span>
            <button @click=${() => (this.asking = null)}>${t(lang, "settings.remove_no")}</button>
            <button class="danger" @click=${() => this.removeOne(r)}>
              ${t(lang, "settings.remove_yes")}
            </button>
          </div>`
        : nothing}
    </div>`;
  }

  static override styles = [
    theme,
    css`
      .display {
        display: grid;
        grid-template-columns: minmax(90px, 140px) 1fr;
        gap: 6px 16px;
        align-items: center;
        margin-top: 8px;
      }
      .display .seg {
        justify-self: start;
      }
      .seg {
        display: inline-flex;
        flex-wrap: wrap;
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
        background: none;
        color: inherit;
        font: inherit;
        cursor: pointer;
      }
      .seg .mode.on {
        background: var(--z-accent);
        color: var(--z-on-accent);
        font-weight: 600;
      }
      @media (max-width: 560px) {
        .display {
          grid-template-columns: 1fr;
        }
        .display > span:empty {
          display: none;
        }
      }
      :host {
        display: grid;
        gap: 16px;
      }
      .card {
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 12px;
        padding: 16px 18px;
        display: grid;
        gap: 8px;
      }
      .head {
        display: flex;
        align-items: center;
        gap: 12px;
        padding-bottom: 6px;
      }
      h2 {
        margin: 0;
        flex: 1;
        font-size: 17px;
        font-weight: 600;
      }
      .switch-row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-bg);
        cursor: pointer;
      }
      .switch-row input {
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
      .switch-row input::after {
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
      .switch-row input:checked {
        background: var(--z-accent);
      }
      .switch-row input:checked::after {
        left: 19px;
      }
      .switch-row input:focus-visible {
        outline: 2px solid var(--z-accent);
        outline-offset: 2px;
      }
      .switch-text {
        display: grid;
        gap: 2px;
        font-size: 14px;
      }
      details.other summary {
        cursor: pointer;
        padding: 8px 0;
        color: var(--z-muted);
        font-size: 14px;
      }
      details.other .row {
        padding: 8px 0;
      }
      .found-head {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 4px 12px;
      }
      .found-head h2 {
        flex: 1;
      }
      .group h3 {
        margin: 12px 0 4px;
        font-size: 13px;
        font-weight: 600;
        color: var(--z-muted);
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }
      .overlay {
        position: fixed;
        inset: 0;
        z-index: 10;
        display: grid;
        place-items: center;
      }
      .scrim {
        position: absolute;
        inset: 0;
        background: rgba(0, 0, 0, 0.5);
      }
      .box {
        position: relative;
        width: min(560px, calc(100vw - 24px));
        max-height: calc(100vh - 24px);
        overflow: auto;
        box-sizing: border-box;
        background: var(--z-card);
        border: 1px solid var(--z-border);
        border-radius: 16px;
        padding: 22px 24px;
        display: grid;
        gap: 16px;
      }
      .titles {
        display: grid;
        gap: 4px;
      }
      .box h2 {
        font-size: 20px;
      }
      .kinds {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
        gap: 10px;
      }
      button.kind {
        min-height: 64px;
        padding: 12px 14px;
        justify-content: flex-start;
        text-align: left;
        gap: 12px;
        border-radius: 12px;
      }
      button.kind.on {
        border: 2px solid var(--z-accent);
        background: var(--z-info-bg);
      }
      .kind-text {
        display: grid;
        gap: 2px;
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      button.quiet.plain {
        color: var(--z-text);
      }
      .diag {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px 16px;
      }
      .diag .muted {
        flex: 1 1 280px;
      }
      .diag button {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .planmode {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .planmode select {
        min-height: 36px;
        border-radius: 8px;
        border: 1px solid var(--z-border);
        background: var(--z-card);
        color: var(--z-text);
        font: inherit;
      }
      .row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px 12px;
        padding: 12px 0;
        border-top: 1px solid var(--z-border);
      }
      .what {
        flex: 1;
        min-width: 200px;
        display: grid;
        gap: 2px;
      }
      .name {
        font-weight: 600;
      }
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
      }
      .chip {
        margin-left: 6px;
        padding: 2px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 500;
      }
      .chip.warn {
        background: var(--z-warn-bg);
        color: var(--z-warn-text);
      }
      .chip.bad {
        background: var(--z-bad-bg, rgba(220, 80, 80, 0.18));
        color: var(--z-bad, #e57373);
      }
      .ask {
        flex-basis: 100%;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
        font-size: 14px;
      }
      .ask span {
        flex: 1;
        min-width: 200px;
      }
      .facts {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 32px;
        font-size: 14px;
      }
      .fact {
        display: grid;
        gap: 2px;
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
        display: inline-flex;
        align-items: center;
        gap: 8px;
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
      button.danger {
        border: 0;
        background: var(--z-bad-text);
        color: var(--z-card);
        font-weight: 600;
      }
      button:disabled {
        opacity: 0.6;
        cursor: default;
      }
      .note.bad {
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--z-bad-bg);
        color: var(--z-bad-text);
        font-size: 14px;
      }
    `,
  ];
}
