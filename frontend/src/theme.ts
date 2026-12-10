// Colour tokens, light and dark. The general tokens of the ZEPHYR panel (frontend/src/theme.ts),
// so both panels look the same (accent = ZEPHYR's charge colour, ok = its export colour, goal = its import colour); ZEPHYR's plan and house colours are left out until needed here.
import { css } from "lit";

export const theme = css`
  :host {
    --z-bg: #f4f5f2;
    --z-card: #ffffff;
    --z-border: #e1e4de;
    --z-text: #1a1e1c;
    --z-muted: #565d59;
    --z-track: #e8ebe6;
    --z-on-text: #ffffff;
    --z-warn-bg: #fdebd5;
    --z-warn-text: #5c3300;
    --z-info-bg: #eef3fb;
    --z-info-text: #1a3a6e;
    --z-ok: #16917a;
    --z-accent: #1f5fc4;
    --z-on-accent: #ffffff;
    --z-goal: #c62828;
    --z-empty: #a7b0b8;
    --z-solar: #f2c230;
    --z-sun-line: #9a5a00;
    --z-price: rgba(31, 95, 196, 0.3);
    --z-k-washer: #dbe8fb;
    --z-k-washer-fg: #1f5fc4;
    --z-k-dishwasher: #ddf2ec;
    --z-k-dishwasher-fg: #0b7a64;
    --z-k-dryer: #fdebd5;
    --z-k-dryer-fg: #9a5a00;
    --z-k-charger: #ece6fb;
    --z-k-charger-fg: #5b3fc4;
    --z-k-airco: #e3f1f7;
    --z-k-airco-fg: #0b6e8a;
    --z-k-heat_pump: #e3f1f7;
    --z-k-heat_pump-fg: #0b6e8a;
    --z-k-boiler: #e3f1f7;
    --z-k-boiler-fg: #0b6e8a;
    --z-good-bg: #ddf2ec;
    --z-good-text: #0b5a4b;
    --z-bad-bg: #fbdcdc;
    --z-bad-text: #7a1414;
    --z-font: Inter, system-ui, -apple-system, "Segoe UI", sans-serif;
    --z-font-head: "Space Grotesk", Inter, system-ui, sans-serif;
  }
  :host([dark]) {
    --z-bg: #0f1211;
    --z-card: #191d1b;
    --z-border: #2b312e;
    --z-text: #ecefec;
    --z-muted: #a4aca7;
    --z-track: #2b312e;
    --z-on-text: #0f1211;
    --z-warn-bg: #3a2a14;
    --z-warn-text: #f7d4a8;
    --z-info-bg: #1b2433;
    --z-info-text: #b6cff2;
    --z-ok: #65a69a;
    --z-accent: #668eb8;
    --z-on-accent: #0f1211;
    --z-goal: #ff7a7a;
    --z-empty: #56607a;
    --z-solar: #c5ab59;
    --z-sun-line: #f0c48a;
    --z-price: rgba(140, 170, 220, 0.32);
    --z-k-washer: #1b2433;
    --z-k-washer-fg: #8fb3e8;
    --z-k-dishwasher: #163b33;
    --z-k-dishwasher-fg: #7fd3bd;
    --z-k-dryer: #3a2a14;
    --z-k-dryer-fg: #f0c48a;
    --z-k-charger: #2a2440;
    --z-k-charger-fg: #b7a6f0;
    --z-k-airco: #13303a;
    --z-k-airco-fg: #8fd0e6;
    --z-k-heat_pump: #13303a;
    --z-k-heat_pump-fg: #8fd0e6;
    --z-k-boiler: #13303a;
    --z-k-boiler-fg: #8fd0e6;
    --z-good-bg: #163b33;
    --z-good-text: #9fe3cf;
    --z-bad-bg: #3d1a1a;
    --z-bad-text: #f5b4b4;
  }
`;
