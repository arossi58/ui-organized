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
import { applyDirection, caseFromUrl, mountPoint, signalReady } from "./harness.js";
import { specFor } from "./specs.js";

const { component, props, dir } = caseFromUrl();
applyDirection(dir);
const tree = specFor(component).react(props);
createRoot(mountPoint()).render(
  dir === "rtl" ? <DirectionProvider dir="rtl">{tree}</DirectionProvider> : tree,
);
signalReady();
