// Control's own addition to the ported card: the planned appliances instead of the price labels.
import type { Quarter } from "./plan";

export interface PlannedDevice {
  id: string;
  name: string;
  kind: string;
  /** Planned or running blocks, ISO times. */
  blocks: { start: string; end: string }[];
}

export interface DeviceColumn {
  kind: string;
  /** Position in quarters from the first quarter shown (may be fractional). */
  left: number;
  width: number;
}

export interface DevicePill {
  id: string;
  name: string;
  kind: string;
  start: string;
  /** Percent of the plot width where the pill starts; anchored right when `right` is set. */
  left: number;
  right: boolean;
  row: number;
}

const QUARTER_MS = 15 * 60_000;

/** Columns behind the bars and one pill per device at its first block, on rows so they do not overlap. */
export function devicePills(
  quarters: Quarter[],
  devices: PlannedDevice[],
  pillShare = 0.22,
): { columns: DeviceColumn[]; pills: DevicePill[]; rows: number } {
  const n = quarters.length;
  if (!n) return { columns: [], pills: [], rows: 0 };
  const t0 = Date.parse(quarters[0].start);
  const at = (iso: string) => (Date.parse(iso) - t0) / QUARTER_MS;
  const columns: DeviceColumn[] = [];
  const firsts: { d: PlannedDevice; start: string; left: number }[] = [];
  for (const d of devices) {
    let first: { start: string; left: number } | null = null;
    for (const b of d.blocks) {
      const a = at(b.start);
      const e = at(b.end);
      if (Number.isNaN(a) || Number.isNaN(e) || e <= 0 || a >= n || e <= a) continue;
      const from = Math.max(0, a);
      const to = Math.min(n, e);
      columns.push({ kind: d.kind, left: from, width: to - from });
      if (!first || from < first.left) first = { start: b.start, left: from };
    }
    if (first) firsts.push({ d, ...first });
  }
  firsts.sort((x, y) => x.left - y.left);
  const rowEnd: number[] = [];
  const pills: DevicePill[] = firsts.map(({ d, start, left }) => {
    const share = left / n;
    const right = share + pillShare > 1;
    const from = right ? 1 - pillShare : share;
    let row = rowEnd.findIndex((end) => end <= from);
    if (row < 0) row = rowEnd.length;
    rowEnd[row] = from + pillShare;
    return { id: d.id, name: d.name, kind: d.kind, start, left: share * 100, right, row };
  });
  return { columns, pills, rows: rowEnd.length };
}
