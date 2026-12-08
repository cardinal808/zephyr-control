import { defineConfig } from "vite";

// One ES module for Home Assistant's panel_custom; HACS only ships custom_components/.
export default defineConfig({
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
