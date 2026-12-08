// The tab *Instellingen* (mock C8): the appliances with Change / Remove, Add appliance, and the
// connection with ZEPHYR. Adding and changing run Control's own flow (flow-dialog.ts); only an
// administrator can do them, as in Home Assistant's own settings.
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

import { errorText, type ApplianceView, type Snapshot } from "./api";
import { element } from "./define";
import { entries, removeAppliance } from "./flow";
import "./flow-dialog";
import { t, type Lang } from "./i18n";
import { theme } from "./theme";
import type { Hass } from "./types";

const PLUS = html`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>`;


/** Sent after an appliance was added, changed or removed (Control then reloads). */
export const CHANGED_EVENT = "control-changed";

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
  @state() private dialog: { subentryId: string; name: string } | null = null;
  @state() private asking: string | null = null;
  @state() private error = "";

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
      if (this.adding) this.openAdd();
    } catch (err) {
      this.error = t(this.language, "failed", { error: errorText(err) });
    }
  }

  private openAdd(): void {
    if (this.entryId) this.dialog = { subentryId: "", name: "" };
  }

  /** An appliance was added, changed or removed: Control reloads, the panel subscribes again. */
  private changed(): void {
    this.dispatchEvent(new CustomEvent(CHANGED_EVENT, { bubbles: true, composed: true }));
  }

  private async removeOne(a: ApplianceView): Promise<void> {
    if (!this.hass || !this.entryId) return;
    this.error = "";
    try {
      await removeAppliance(this.hass, this.entryId, a.id);
      this.changed();
    } catch (err) {
      this.error = t(this.language, "failed", { error: errorText(err) });
    } finally {
      this.asking = null;
    }
  }

  override render(): TemplateResult {
    const lang = this.language;
    const admin = Boolean(this.hass?.user?.is_admin);
    const apps = this.data?.appliances ?? [];
    const link = this.data?.link;
    return html`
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
        ${apps.map((a) => this.row(lang, a, admin))}
        ${this.error ? html`<div class="note bad">${this.error}</div>` : nothing}
      </section>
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
      ${this.dialog && this.entryId
        ? html`<zephyr-control-flow-dialog
            .hass=${this.hass}
            .language=${lang}
            .entryId=${this.entryId}
            .subentryId=${this.dialog.subentryId}
            .applianceName=${this.dialog.name}
            .entryDomains=${this.domains}
            ?dark=${this.dark}
            @closed=${(e: CustomEvent<{ changed?: boolean }>) => {
              this.dialog = null;
              if (e.detail?.changed) this.changed();
              this.dispatchEvent(new CustomEvent("dialog-closed", { bubbles: true, composed: true }));
            }}
          ></zephyr-control-flow-dialog>`
        : nothing}
    `;
  }

  private row(lang: Lang, a: ApplianceView, admin: boolean): TemplateResult {
    const parts = [t(lang, `kind.${a.kind}`)];
    if (a.done_by) parts.push(t(lang, "settings.ready_by", { time: a.done_by }));
    const asking = this.asking === a.id;
    return html`<div class="row">
      <div class="what">
        <span class="name"
          >${a.name}
          ${a.mode === "shadow"
            ? html`<span class="chip warn">${t(lang, "settings.shadow")}</span>`
            : nothing}</span
        >
        <span class="muted small">${parts.join(" · ")}</span>
      </div>
      ${admin && !asking
        ? html`<button @click=${() => (this.dialog = { subentryId: a.id, name: a.name })}>
              ${t(lang, "settings.change")}
            </button>
            <button class="quiet" @click=${() => (this.asking = a.id)}>
              ${t(lang, "settings.remove")}
            </button>`
        : nothing}
      ${asking
        ? html`<div class="ask">
            <span>${t(lang, "settings.remove_ask", { name: a.name })}</span>
            <button @click=${() => (this.asking = null)}>${t(lang, "settings.remove_no")}</button>
            <button class="danger" @click=${() => this.removeOne(a)}>
              ${t(lang, "settings.remove_yes")}
            </button>
          </div>`
        : nothing}
    </div>`;
  }

  static override styles = [
    theme,
    css`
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
