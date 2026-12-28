import { hydrate } from "svelte";
import "@ui-organized/tokens/variables.css";
import "../harness.css";
import "@ui-organized/svelte/styles.css";
import "@ui-organized/svelte-table/styles";
import "@ui-organized/svelte-charts/styles";
import "@ui-organized/svelte-blocks/styles";
import RtlFixture from "../fixtures/RtlFixture.svelte";
import { mountPoint, signalReady } from "../harness.js";
import { specFor } from "../specs.js";
import { caseFromParams } from "./shared.js";

const { component, props, dir } = caseFromParams("svelte", new URLSearchParams(location.search));
const fixture = specFor(component).svelte;
if (!fixture) throw new Error(`hydration harness: Svelte has no ${component}`);
if (dir === "rtl")
  hydrate(RtlFixture as never, { target: mountPoint(), props: { fixture, props } });
else hydrate(fixture as never, { target: mountPoint(), props });
signalReady();
