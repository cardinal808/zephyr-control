// The icon of an appliance kind in a coloured circle (mock C8: one colour per kind).
import { html, svg, type TemplateResult } from "lit";

const BODY: Record<string, ReturnType<typeof svg>> = {
  washer: svg`<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="13" r="5"/><circle cx="8" cy="5.5" r="0.6"/>`,
  dishwasher: svg`<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8h16"/><path d="M8 13h8M8 16h8"/>`,
  dryer: svg`<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="13" r="5"/><path d="M9.5 13a2.5 2.5 0 0 1 5 0"/>`,
  charger: svg`<rect x="4" y="3" width="11" height="18" rx="2"/><path d="M7 7h5"/><path d="M10.5 10 8 14h3l-2 4"/><path d="M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-2-2"/>`,
  airco: svg`<rect x="2.5" y="5" width="19" height="8" rx="2"/><path d="M5.5 10.5h13"/><path d="M8 16c0 1.5-1 2-1 3.5M12 16c0 1.5-1 2-1 3.5M16 16c0 1.5-1 2-1 3.5"/>`,
  heat_pump: svg`<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="10" cy="12" r="4"/><path d="M10 8v8M6 12h8"/><path d="M17 9v6"/>`,
  car: svg`<path d="M4 16v-3l2-5h12l2 5v3"/><rect x="3" y="13" width="18" height="5" rx="1.5"/><circle cx="7.5" cy="18.5" r="1.5"/><circle cx="16.5" cy="18.5" r="1.5"/>`,
  boiler: svg`<rect x="6" y="2.5" width="12" height="19" rx="5"/><path d="M12 8c-1.6 2-2.4 3.3-2.4 4.4a2.4 2.4 0 0 0 4.8 0C14.4 11.3 13.6 10 12 8z"/>`,
};

export function kindBadge(kind: string | null, size = 40): TemplateResult {
  const k = kind && kind in BODY ? kind : "washer";
  const inner = Math.round(size * 0.6);
  return html`<span
    style="flex:none;width:${size}px;height:${size}px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--z-k-${k});color:var(--z-k-${k}-fg)"
    ><svg width=${inner} height=${inner} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${BODY[k]}</svg></span
  >`;
}
