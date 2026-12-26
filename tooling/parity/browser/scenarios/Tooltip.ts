import { part, type BrowserScenario } from "./scenario.js";

const trigger = part("tooltip", "trigger");
const content = part("tooltip", "content");
const regions = [part("tooltip", "positioner"), "#mount"];

const scenarios: BrowserScenario[] = [
  {
    component: "Tooltip",
    name: "shown on hover",
    props: { content: "Copy" },
    steps: [
      { do: "hover", target: trigger },
      { do: "wait", target: `${content}[data-state="open"]` },
    ],
    regions,
  },
  {
    // zag closes a tooltip on press and keeps it closed while the pointer
    // stays. The press also focuses the button, and a tooltip that opened on
    // any focus came straight back over the result of the click (#294).
    component: "Tooltip",
    name: "stays closed after its trigger is pressed",
    props: { content: "Copy" },
    steps: [
      { do: "hover", target: trigger },
      { do: "wait", target: `${content}[data-state="open"]` },
      { do: "click", target: trigger },
      { do: "awaitHidden", target: content },
    ],
    regions,
  },
];

export default scenarios;
