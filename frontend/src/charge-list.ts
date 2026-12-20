// *Laden* on the overview (mock 20-12): every charger and EVCC loadpoint as a row, like *Witgoed*.
// Replaces the tab *Laadpaal*; the plan's blocks are in the planner's lanes.
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";

import type { Snapshot } from "./api";
import "./charger";
import { element } from "./define";
import "./evcc";
import { t, unusableText, type Lang } from "./i18n";
import { theme } from "./theme";
import type { Hass } from "./types";

@element("zephyr-control-charge-list")
export class ChargeList extends LitElement {
  @property({ attribute: false }) hass?: Hass;
  @property({ attribute: false }) language: Lang = "en";
  @property({ attribute: false }) data: Snapshot | null = null;
  @property({ type: Boolean, reflect: true }) dark = false;

  override render(): TemplateResult | typeof nothing {
    const d = this.data;
    const broken = (d?.unusable ?? []).filter((u) => u.kind === "charger");
    if (!d || (!d.chargers?.length && !d.evcc?.length && !broken.length)) return nothing;
    return html`<section class="card">
      <h2>${t(this.language, "charging.title")}</h2>
      ${(d.chargers ?? []).map(
        (c) => html`<zephyr-control-charger
          compact
          .hass=${this.hass}
          .language=${this.language}
          .data=${d}
          .charger=${c}
          ?dark=${this.dark}
        ></zephyr-control-charger>`,
      )}
      ${(d.evcc ?? []).map(
        (e) => html`<zephyr-control-evcc
          compact
          .hass=${this.hass}
          .language=${this.language}
          .evcc=${e}
          .now=${d.now}
          ?dark=${this.dark}
        ></zephyr-control-evcc>`,
      )}
      ${broken.map(
        (u) => html`<div class="broken">
          <div class="what">
            <span class="name">${u.name} <span class="chip bad">${t(this.language, "unusable.chip")}</span></span>
            <span class="muted small">${unusableText(this.language, u.error)}</span>
          </div>
          <button @click=${() => this.dispatchEvent(new CustomEvent("open-settings", { bubbles: true, composed: true }))}>
            ${t(this.language, "unusable.fix")}
          </button>
        </div>`,
      )}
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
        padding: 16px 18px 8px;
        display: grid;
        color: var(--z-text);
        font-family: var(--z-font);
      }
      .broken {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 0;
        border-top: 1px solid var(--z-border);
      }
      .broken .what {
        display: grid;
        gap: 2px;
        flex: 1;
      }
      .broken .name {
        font-weight: 600;
      }
      .chip.bad {
        font-size: 12px;
        font-weight: 500;
        margin-left: 6px;
        padding: 2px 10px;
        border-radius: 999px;
        background: var(--z-bad-bg, rgba(220, 80, 80, 0.18));
        color: var(--z-bad, #e57373);
      }
      .muted {
        color: var(--z-muted);
      }
      .small {
        font-size: 13px;
      }
      button {
        font: inherit;
        color: var(--z-text);
        background: transparent;
        border: 1px solid var(--z-border);
        border-radius: 8px;
        padding: 6px 12px;
        cursor: pointer;
      }
      h2 {
        margin: 0 0 10px;
        font-size: 17px;
        font-weight: 600;
      }
    `,
  ];
}
