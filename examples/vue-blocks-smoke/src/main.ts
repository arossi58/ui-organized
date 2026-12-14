// The documented setup: tokens, the component library's styles, then the
// blocks'. The third resolves through @ui-organized/vue-blocks' `exports` map
// to a copy of @ui-organized/blocks-core's stylesheet.
import { createApp } from "vue";
import "@ui-organized/tokens/variables.css";
import "@ui-organized/vue/styles.css";
import "@ui-organized/vue-blocks/styles.css";
// An icon set, as every app registers one: Pricing draws its checks with it,
// Testimonials its stars, HeaderNav its menu button.
import "@ui-organized/vue/icons/lucide";
import App from "./App.vue";

createApp(App).mount("#app");
