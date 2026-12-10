// From the ZEPHYR panel (frontend/src/theme.ts): the plan colours and actionFill.
// Scoped to the card, so they do not change Control's own tokens (its --z-empty differs).
import { css } from "lit";

export const planLight = css`
  :host {
    --z-charge: #1f5fc4;
    --z-deliver: #f0a04b;
    --z-hold: #a7b0b8;
    --z-empty: #c9ced2;
    --z-export: #16917a;
    --z-import: #c62828;
    --z-solar: #f2c230;
    --z-solar-over: #b5ac5a;
    --z-bar: #8c9792;
  }
`;

export const planDark = css`
  :host([dark]) {
    --z-charge: #668eb8;
    --z-deliver: #c18d60;
    --z-hold: #78838c;
    --z-empty: #41494f;
    --z-export: #65a69a;
    --z-import: #ff7a7a;
    --z-solar: #c5ab59;
    --z-solar-over: #a9a16b;
    --z-bar: #858b89;
  }
`;

/** Fill of an action swatch: solid colours, no stripes. */
export function actionFill(action: string | null | undefined): string {
  switch (action) {
    case "charge":
      return "var(--z-charge)";
    case "deliver":
      return "var(--z-deliver)";
    case "export":
      return "var(--z-export)";
    case "hold":
      return "var(--z-hold)";
    case "hold_export":
      return "linear-gradient(var(--z-export) 0 30%, var(--z-hold) 30% 100%)";
    case "empty":
      return "var(--z-empty)";
    default:
      return "var(--z-muted)";
  }
}
