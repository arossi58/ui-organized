import { createApp, h } from "vue";
import { DirectionProvider } from "@ui-organized/vue";
import "@ui-organized/tokens/variables.css";
import "./harness.css";
import "@ui-organized/vue/styles.css";
// The table ships its stylesheet separately, the way a consumer imports it:
// tokens, then the component library, then the table. Without this the
// DataTable scenarios were compared *unstyled* — which the DOM gate could not
// notice, since it captures `data-` and `aria-` attributes and not `style`,
// and the virtualizer's spacer heights live in inline styles.
import "@ui-organized/vue-table/styles";
// The charts, the same way: their own stylesheet, after the library's.
import "@ui-organized/vue-charts/styles";
// The blocks, the same way.
import "@ui-organized/vue-blocks/styles";
import { applyDirection, caseFromUrl, mountPoint, signalReady } from "./harness.js";
import { specFor } from "./specs.js";

const { component, props, dir } = caseFromUrl();
applyDirection(dir);
const mount = mountPoint();
const fixture = specFor(component).vue;
if (!fixture) throw new Error(`parity harness: Vue has no ${component} — the scenario should skip it`);
// A provider renders no element, so the wrapped tree is the same DOM.
const root =
  dir === "rtl"
    ? createApp({ render: () => h(DirectionProvider, { dir: "rtl" }, () => h(fixture as never, props)) })
    : createApp(fixture as never, props);
root.mount(mount);

/**
 * `mount()` stamps `data-v-app` on the element it took over. That marks the
 * harness's own mount node, not anything a component rendered, so leaving it
 * would report a difference on every single Vue scenario — the one attribute
 * guaranteed never to be the bug.
 */
mount.removeAttribute("data-v-app");

signalReady();
