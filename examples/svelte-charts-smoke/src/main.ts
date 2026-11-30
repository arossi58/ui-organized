// The documented setup: tokens, the component library's styles, then the
// charts'. The third resolves through @ui-organized/svelte-charts' `exports`
// map to a copy of @ui-organized/charts-core's stylesheet.
import { mount } from "svelte";
import "@ui-organized/tokens/variables.css";
import "@ui-organized/svelte/styles.css";
import "@ui-organized/svelte-charts/styles.css";
import App from "./App.svelte";

mount(App, { target: document.getElementById("app")! });
