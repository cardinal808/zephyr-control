/** The marker of this bundle (set by vite), found on disk by the backend; "dev" in tests. */
declare const __ZEPHYR_CONTROL_BUILD_MARKER__: string;

export const BUILD_MARKER: string =
  typeof __ZEPHYR_CONTROL_BUILD_MARKER__ === "string" ? __ZEPHYR_CONTROL_BUILD_MARKER__ : "zephyr-control-build:dev";

export const PANEL_BUILD = BUILD_MARKER.slice("zephyr-control-build:".length);

/** True when the backend has another bundle on disk than the one this browser runs. */
export function panelStale(diskBuild: string | null | undefined, ownBuild: string = PANEL_BUILD): boolean {
  return !!diskBuild && ownBuild !== "dev" && diskBuild !== ownBuild;
}
