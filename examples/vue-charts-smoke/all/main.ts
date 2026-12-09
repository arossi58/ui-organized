// Every chart, built the way the core app is. The charts smoke checks each
// one drew (scripts/smoke-charts.expect.mjs); a new chart is added here and in
// the other three libraries' `all/` apps.
import { createApp } from "vue";
import "@ui-organized/tokens/variables.css";
import "@ui-organized/vue/styles.css";
import "@ui-organized/vue-charts/styles.css";
import App from "./App.vue";

createApp(App).mount("#app");
