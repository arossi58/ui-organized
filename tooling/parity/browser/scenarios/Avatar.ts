import { staticScenarios, type BrowserScenario } from "./scenario.js";

/**
 * Nothing here is portalled and nothing is interactive, so these duplicate what
 * the SSR gate already covers for the other three — which is the point: Angular
 * is compared in the browser only, and without them the fourth library would go
 * unchecked.
 *
 * The image case is not a race. The harness serves nothing at `/a.png`, so the
 * request fails — and a failed image renders exactly what an unfinished one
 * does: `<img hidden data-state="hidden">` beside a visible fallback. The state
 * before the error and the state after it are the same markup, in all four
 * libraries, so there is no moment at which this can be captured half-done.
 */
const scenarios: BrowserScenario[] = staticScenarios("Avatar", [
  { name: "initials from name", props: { name: "Vinny Rossi" } },
  { name: "single name", props: { name: "Vinny" } },
  ...(["xs", "sm", "md", "lg", "xl"] as const).map((size) => ({
    name: `size/${size}`,
    props: { size, name: "Vinny Rossi" },
  })),
  ...(["circle", "rounded", "square"] as const).map((shape) => ({
    name: `shape/${shape}`,
    props: { shape, name: "Vinny Rossi" },
  })),
  { name: "with image", props: { src: "/a.png", name: "Vinny Rossi" } },
  // Indicators let the root's overflow show; the image and fallback clip themselves.
  { name: "status/online", props: { name: "Vinny Rossi", status: "online" } },
  { name: "status/busy labelled", props: { name: "Vinny Rossi", status: "busy", statusLabel: "In a meeting" } },
  { name: "verified/xl", props: { name: "Vinny Rossi", size: "xl", verified: true } },
  { name: "status + verified", props: { name: "Vinny Rossi", size: "lg", status: "online", verified: true } },
]);

export default scenarios;
