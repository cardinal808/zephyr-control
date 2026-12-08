// The icon of an appliance kind in a coloured circle (mock C8: one colour per kind).
import { html, svg, type TemplateResult } from "lit";

const BODY: Record<string, ReturnType<typeof svg>> = {
  washer: svg`<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="13" r="5"/><circle cx="8" cy="5.5" r="0.6"/>`,
  dishwasher: svg`<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8h16"/><path d="M8 13h8M8 16h8"/>`,
  dryer: svg`<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="13" r="5"/><path d="M9.5 13a2.5 2.5 0 0 1 5 0"/>`,
  charger: svg`<rect x="4" y="3" width="11" height="18" rx="2"/><path d="M7 7h5"/><path d="M10.5 10 8 14h3l-2 4"/><path d="M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-2-2"/>`,
};

export function kindBadge(kind: string | null, size = 40): TemplateResult {
  const k = kind && kind in BODY ? kind : "washer";
  const inner = Math.round(size * 0.6);
  return html`<span
    style="flex:none;width:${size}px;height:${size}px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--z-k-${k});color:var(--z-k-${k}-fg)"
    ><svg width=${inner} height=${inner} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${BODY[k]}</svg></span
  >`;
}
