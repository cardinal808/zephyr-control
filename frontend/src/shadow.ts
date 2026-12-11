// Shadow mode for all devices (OPDRACHT-control-ui-schaduwmodus, mock approved 11-12): Control
// plans everything with ZEPHYR and shows it, but switches nothing. The banner on every tab, the
// dashed line "Zou nu: …" on the cards, and the command.
import { css, html, type TemplateResult } from "lit";

import type { Hass } from "./types";

export async function setShadow(hass: Hass, on: boolean): Promise<void> {
  await hass.callWS!({ type: "zephyr_control/shadow", shadow: on });
}

/** The dashed line on a card: what Control would do now. */
export function wouldLine(label: string, text: string): TemplateResult {
  return html`<div class="would"><b>${label}</b>${text}</div>`;
}

export const wouldStyles = css`
  .would {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 8px;
    align-items: baseline;
    padding: 8px 12px;
    border-radius: 10px;
    border: 1px dashed var(--z-warn-text);
    color: var(--z-warn-text);
    font-size: 14px;
  }
`;
