import { part, staticScenarios, type BrowserScenario } from "./scenario.js";

const value = "https://ui-organized.dev";
const trigger = part("clipboard", "trigger");

/**
 * The idle state, and both ends of a copy.
 *
 * Each copy scenario stubs the clipboard first (the `clipboard` step), because
 * a headless page's own may resolve or refuse depending on the machine. The
 * refused copy is #271: zag's machine said "Copied" whatever the write did, and
 * React, Svelte and Vue left the rejection unhandled, which this gate's "no
 * page errors" assertion now catches. All four keep "Copy", and the attribute
 * checks say so outright, since four libraries that all said "Copied" would
 * still agree with each other.
 */
const scenarios: BrowserScenario[] = [
  ...staticScenarios("Clipboard", [
    { name: "default", props: { value } },
    { name: "with label", props: { value, label: "Share link" } },
    { name: "helper text", props: { value, helperText: "Anyone with the link" } },
    // The button variant drops the value box; the trigger is the whole control.
    { name: "variant/button", props: { value, variant: "button" } },
    { name: "variant/input", props: { value, variant: "input" } },
    ...(["sm", "md", "lg"] as const).map((size) => ({
      name: `size/${size}`,
      props: { value, size },
    })),
    { name: "custom labels", props: { value, copyLabel: "Copy URL", copiedLabel: "Done" } },
  ]),
  {
    component: "Clipboard",
    name: "copied",
    // A timeout no runner outlasts, so the capture never meets the revert.
    props: { value, label: "Share link", timeout: 60_000 },
    steps: [
      { do: "clipboard", writes: "succeed" },
      { do: "click", target: trigger },
      { do: "wait", target: `${trigger}[data-copied]` },
    ],
    regions: ["#mount"],
    attributes: [{ selector: trigger, name: "aria-label", value: "Copied" }],
  },
  {
    component: "Clipboard",
    name: "copy refused",
    props: { value, label: "Share link" },
    steps: [
      { do: "clipboard", writes: "fail" },
      { do: "click", target: trigger },
    ],
    regions: ["#mount"],
    attributes: [
      { selector: trigger, name: "aria-label", value: "Copy" },
      { selector: part("clipboard", "root"), name: "data-copied", value: null },
    ],
    cleanConsole: true,
  },
];

export default scenarios;
