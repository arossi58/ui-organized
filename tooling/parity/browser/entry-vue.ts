import { createApp, h, nextTick, shallowRef } from "vue";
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
import {
  applyDirection,
  caseFromUrl,
  mountPoint,
  registerCopyProps,
  signalReady,
} from "./harness.js";
import { specFor } from "./specs.js";

const { component, props, dir } = caseFromUrl();
applyDirection(dir);
const mount = mountPoint();
const fixture = specFor(component).vue;
if (!fixture) throw new Error(`parity harness: Vue has no ${component} — the scenario should skip it`);
// Rendered by a root of the harness's own rather than mounted as the root, so
// its props can be replaced: a root's props are read once. Neither the root
// nor the provider renders an element, so the tree is the same DOM.
const current = shallowRef(props);
const tree = () => h(fixture as never, current.value);
const root = createApp({
  render: dir === "rtl" ? () => h(DirectionProvider, { dir: "rtl" }, tree) : tree,
});
root.mount(mount);
registerCopyProps(props, async (next) => {
  current.value = next;
  await nextTick();
});

/**
 * `mount()` stamps `data-v-app` on the element it took over. That marks the
 * harness's own mount node, not anything a component rendered, so leaving it
 * would report a difference on every single Vue scenario — the one attribute
 * guaranteed never to be the bug.
 */
mount.removeAttribute("data-v-app");

signalReady();
