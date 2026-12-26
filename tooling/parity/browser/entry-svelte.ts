import { flushSync, mount } from "svelte";
import "@ui-organized/tokens/variables.css";
import "./harness.css";
import "@ui-organized/svelte/styles.css";
// The table ships its stylesheet separately, the way a consumer imports it:
// tokens, then the component library, then the table. Without this the
// DataTable scenarios were compared *unstyled* — which the DOM gate could not
// notice, since it captures `data-` and `aria-` attributes and not `style`,
// and the virtualizer's spacer heights live in inline styles.
import "@ui-organized/svelte-table/styles";
// The charts, the same way: their own stylesheet, after the library's.
import "@ui-organized/svelte-charts/styles";
// The blocks, the same way.
import "@ui-organized/svelte-blocks/styles";
import {
  applyDirection,
  caseFromUrl,
  mountPoint,
  registerCopyProps,
  signalReady,
} from "./harness.js";
import RtlFixture from "./fixtures/RtlFixture.svelte";
import { liveProps } from "./live-props.svelte.js";
import { specFor } from "./specs.js";

const { component, props, dir } = caseFromUrl();
applyDirection(dir);
const fixture = specFor(component).svelte;
if (!fixture) throw new Error(`parity harness: Svelte has no ${component} — the scenario should skip it`);
const live = liveProps(props);
if (dir === "rtl")
  mount(RtlFixture, { target: mountPoint(), props: { fixture: fixture as never, props: live.props } });
else mount(fixture as never, { target: mountPoint(), props: live.props });
registerCopyProps(props, (next) => {
  live.set(next);
  flushSync();
});
signalReady();
