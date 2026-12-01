// The documented setup: tokens, the component library's styles, then the
// charts'. The third resolves through @ui-organized/vue-charts' `exports` map
// to a copy of @ui-organized/charts-core's stylesheet.
import { createApp } from "vue";
import "@ui-organized/tokens/variables.css";
import "@ui-organized/vue/styles.css";
import "@ui-organized/vue-charts/styles.css";
import App from "./App.vue";

createApp(App).mount("#app");
