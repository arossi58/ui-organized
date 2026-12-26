import { openViaTrigger, part, staticScenarios, type BrowserScenario } from "./scenario.js";

const scenarios: BrowserScenario[] = [
  // Closed is the state that matters most on a trigger: Ark's `aria-controls`
  // would name content that is not mounted, and `popupControls` drops it.
  ...staticScenarios("Popover", [{ name: "closed" }]),
  {
    component: "Popover",
    name: "open",
    steps: openViaTrigger("popover"),
    regions: [part("popover", "positioner"), "#mount"],
  },
  {
    component: "Popover",
    name: "open with side and offset",
    props: { contentProps: { side: "right", align: "start", sideOffset: 16 } },
    steps: openViaTrigger("popover"),
    // The positioning bridge carries side/align from Content up to Root, and
    // each library implements it differently — React with a layout effect,
    // Svelte with a context accessor, Vue with a watchEffect. Ark reflects the
    // resolved placement onto the content as `data-placement`, so the three
    // implementations are comparable rather than merely plausible.
    regions: [part("popover", "positioner")],
  },
  // The close control is named by its content (WCAG 2.5.3): its own text with
  // no `aria-label` over it, or `aria-label="Close"` when it has none. These pin
  // both branches across the four libraries; the fixture's usual "Close" is the
  // one text Ark's old lower-case label happened to contain.
  {
    component: "Popover",
    name: "open with a close that says Done",
    props: { closeText: "Done" },
    steps: openViaTrigger("popover"),
    regions: [part("popover", "positioner")],
  },
  {
    component: "Popover",
    name: "open with an empty close",
    props: { closeText: "" },
    steps: openViaTrigger("popover"),
    regions: [part("popover", "positioner")],
  },
  {
    component: "Popover",
    name: "dismissed with Escape",
    // Focus is waited on before the keypress. zag registers the Escape listener
    // one animation frame after `data-state` flips to open — the same frame that
    // moves focus inside — so an Escape sent on the state alone reaches a
    // document nothing is listening to yet whenever frames run late. That
    // reports as "React stayed open" on a loaded CI runner and passes locally.
    steps: [
      ...openViaTrigger("popover"),
      { do: "awaitFocus", target: part("popover", "content") },
      { do: "press", key: "Escape" },
    ],
    regions: ["#mount"],
    hidden: [part("popover", "content")],
  },
];

export default scenarios;
