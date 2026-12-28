import { hydrateRoot } from "react-dom/client";
import { DirectionProvider } from "@ui-organized/react";
import "@ui-organized/tokens/variables.css";
import "../harness.css";
import "@ui-organized/react/styles";
import "@ui-organized/react-table/styles";
import "@ui-organized/react-charts/styles";
import "@ui-organized/react-blocks/styles";
import { mountPoint, signalReady } from "../harness.js";
import { specFor } from "../specs.js";
import { caseFromParams } from "./shared.js";

const { component, props, dir } = caseFromParams("react", new URLSearchParams(location.search));
const tree = specFor(component).react(props);
hydrateRoot(
  mountPoint(),
  dir === "rtl" ? <DirectionProvider dir="rtl">{tree}</DirectionProvider> : tree,
  {
    // React recovers from a mismatch by rendering the tree again on the client,
    // which is exactly the failure this page exists to see, so it is reported.
    onRecoverableError: (error) =>
      console.error(`[hydration] ${String((error as Error)?.message ?? error)}`),
  },
);
signalReady();
