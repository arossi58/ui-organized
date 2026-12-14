import { part, staticScenarios, type BrowserScenario } from "./scenario.js";
import { FAQ_CASES } from "../fixtures/blockInteractive.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * The questions are the library's Accordion, with each question's `id` as its
 * value, so a trigger and its panel are found as Accordion.ts finds them: by
 * the value at the end of the id they name. Every wait follows Accordion.ts's:
 * on the trigger, which keeps its `data-state`, and then on the panel being
 * shown, because an open panel drops its `data-state` once it has opened. The
 * spec waits for every collapsible to finish opening before it captures.
 *
 * FAQ's own `multiple` defaults to true, as Accordion's does, so a second
 * question opens beside the first. `layout/split` sets it false, where the
 * second closes the first.
 */
const trigger = (id: string) => `${part("accordion", "item-trigger")}[data-controls$=":${id}"]`;
const panel = (id: string) => `${part("accordion", "item-content")}[id$=":${id}"]`;

const scenarios: BrowserScenario[] = [
  ...staticScenarios("FAQ", FAQ_CASES),
  {
    component: "FAQ",
    name: "a question opened",
    props: propsOf(FAQ_CASES, "all closed"),
    steps: [
      { do: "click", target: trigger("cancel") },
      { do: "wait", target: `${trigger("cancel")}[data-state="open"]` },
      { do: "wait", target: `${panel("cancel")}:not([hidden])` },
    ],
    regions: ["#mount"],
  },
  {
    component: "FAQ",
    name: "a second question opened beside the first",
    props: propsOf(FAQ_CASES, "all closed"),
    steps: [
      { do: "click", target: trigger("free") },
      { do: "wait", target: `${trigger("free")}[data-state="open"]` },
      { do: "wait", target: `${panel("free")}:not([hidden])` },
      { do: "click", target: trigger("cancel") },
      { do: "wait", target: `${trigger("cancel")}[data-state="open"]` },
      { do: "wait", target: `${panel("cancel")}:not([hidden])` },
      { do: "wait", target: `${trigger("free")}[data-state="open"]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "FAQ",
    /**
     * Accordion's "single mode closes the other item", through the block: a
     * port that drops `multiple={false}` on the way, or sends the Accordion
     * `undefined` where React sends `false`, opens both. The closed panel is
     * waited on too, so no library is caught mid-close.
     */
    name: "single: a second question closes the first",
    props: propsOf(FAQ_CASES, "layout/split"),
    steps: [
      { do: "click", target: trigger("cancel") },
      { do: "wait", target: `${trigger("cancel")}[data-state="open"]` },
      { do: "wait", target: `${trigger("change")}[data-state="closed"]` },
      { do: "wait", target: `${panel("change")}[hidden]` },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
