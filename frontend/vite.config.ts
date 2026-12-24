import { defineConfig } from "vite";

// @ts-expect-error: a plain node script without types
import { buildStamp } from "./scripts/build-stamp.mjs";

// One ES module for Home Assistant's panel_custom; HACS only ships custom_components/.
export default defineConfig({
  // The marker of this bundle, found on disk by the backend (panel.py): another one in the browser
  // shows a bar to reload.
  define: {
    __ZEPHYR_CONTROL_BUILD_MARKER__: JSON.stringify(`zephyr-control-build:${buildStamp() as string}`),
  },
  build: {
    outDir: "../custom_components/zephyr_control/frontend",
    emptyOutDir: false,
    target: "es2022",
    minify: true,
    sourcemap: false,
    lib: {
      entry: "src/zephyr-control-panel.ts",
      formats: ["es"],
      fileName: () => "zephyr-control-panel.js",
    },
  },
});
