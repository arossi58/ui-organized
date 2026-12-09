// Every chart, built the way the core app is. The charts smoke checks each
// one drew (scripts/smoke-charts.expect.mjs); a new chart is added here and in
// the other three libraries' `all/` apps.
import { mount } from "svelte";
import "@ui-organized/tokens/variables.css";
import "@ui-organized/svelte/styles.css";
import "@ui-organized/svelte-charts/styles.css";
import App from "./App.svelte";

mount(App, { target: document.getElementById("app")! });
