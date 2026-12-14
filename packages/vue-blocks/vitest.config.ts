import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";

/** jsdom, because a chart mounts into a real document (charts-core/testing fills the gaps). */
export default defineConfig({
  plugins: [vue()],
  test: { environment: "jsdom", include: ["src/**/*.test.ts"] },
});
