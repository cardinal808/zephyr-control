// *Laden* on the overview (mock 20-12): every charger and EVCC loadpoint as a row, like *Witgoed*.
// Replaces the tab *Laadpaal*; the plan's blocks are in the planner's lanes.
import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";

import type { Snapshot } from "./api";
import "./charger";
import { element } from "./define";
import "./evcc";
import { t, type Lang } from "./i18n";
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
    if (!d || (!d.chargers?.length && !d.evcc?.length)) return nothing;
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
      h2 {
        margin: 0 0 10px;
        font-size: 17px;
        font-weight: 600;
      }
    `,
  ];
}
