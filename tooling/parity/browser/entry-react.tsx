import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { DirectionProvider } from "@ui-organized/react";
import "@ui-organized/tokens/variables.css";
import "./harness.css";
// Each page loads its *own* package's stylesheet rather than a shared one, so a
// package that fails to emit one is a failing gate rather than a silent
// fallback onto another framework's copy.
import "@ui-organized/react/styles";
// The table ships its stylesheet separately, the way a consumer imports it:
// tokens, then the component library, then the table. Without this the
// DataTable scenarios were compared *unstyled* — which the DOM gate could not
// notice, since it captures `data-` and `aria-` attributes and not `style`,
// and the virtualizer's spacer heights live in inline styles.
import "@ui-organized/react-table/styles";
// The charts, the same way: their own stylesheet, after the library's.
import "@ui-organized/react-charts/styles";
// The blocks, the same way.
import "@ui-organized/react-blocks/styles";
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
const root = createRoot(mountPoint());
const render = (next: Record<string, unknown>) => {
  const tree = specFor(component).react(next);
  root.render(dir === "rtl" ? <DirectionProvider dir="rtl">{tree}</DirectionProvider> : tree);
};
render(props);
// The same tree with new props: React keeps what it rendered and updates it.
registerCopyProps(props, (next) => flushSync(() => render(next)));
signalReady();
