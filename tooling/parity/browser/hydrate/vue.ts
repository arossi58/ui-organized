import { createSSRApp } from "vue";
import "@ui-organized/tokens/variables.css";
import "../harness.css";
import "@ui-organized/vue/styles.css";
import "@ui-organized/vue-table/styles";
import "@ui-organized/vue-charts/styles";
import "@ui-organized/vue-blocks/styles";
import { mountPoint, signalReady } from "../harness.js";
import { specFor } from "../specs.js";
import { caseFromParams } from "./shared.js";
import { vueRoot } from "./vue-root.js";

const { component, props, dir } = caseFromParams("vue", new URLSearchParams(location.search));
const fixture = specFor(component).vue;
if (!fixture) throw new Error(`hydration harness: Vue has no ${component}`);
// createSSRApp, not createApp: mounting hydrates the server's markup in place
// and warns about every node or attribute that differs (in development).
createSSRApp(vueRoot(fixture, props, dir)).mount(mountPoint());
signalReady();
