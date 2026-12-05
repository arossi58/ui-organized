import { staticScenarios, type BrowserScenario } from "./scenario.js";

/**
 * Compared after mount, so each library's auto-grow has set the textarea's
 * height and Angular's send button has its `aria-disabled`. Then what typing
 * does, which no static render reaches: text makes Send available, Shift+Enter
 * adds a line (and the textarea grows by one), and Enter sends and clears it.
 */
const TEXTAREA = ".prompt-input__textarea";
const SUBMIT = ".prompt-input__submit";

const scenarios: BrowserScenario[] = [
  ...staticScenarios("PromptInput", [
    { name: "empty", props: {} },
    { name: "with text", props: { value: "Where's my order?", placeholder: "Ask anything" } },
    { name: "streaming", props: { status: "streaming" } },
    { name: "disabled", props: { disabled: true } },
    { name: "tools and attachments", props: { tools: true, attachments: true, maxRows: 4 } },
  ]),
  {
    component: "PromptInput",
    name: "typed into",
    props: {},
    steps: [
      { do: "click", target: TEXTAREA },
      { do: "awaitFocus", target: TEXTAREA },
      { do: "press", key: "H" },
      { do: "press", key: "i" },
      { do: "wait", target: `${SUBMIT}:not([aria-disabled])` },
    ],
    regions: ["#mount"],
  },
  {
    component: "PromptInput",
    name: "Shift+Enter adds a line",
    props: { value: "Hi" },
    steps: [
      { do: "click", target: TEXTAREA },
      { do: "awaitFocus", target: TEXTAREA },
      { do: "press", key: "End" },
      { do: "press", key: "Shift+Enter" },
      { do: "press", key: "x" },
    ],
    regions: ["#mount"],
  },
  {
    component: "PromptInput",
    name: "Enter sends and clears",
    props: { value: "Hi" },
    steps: [
      { do: "click", target: TEXTAREA },
      { do: "awaitFocus", target: TEXTAREA },
      { do: "press", key: "Enter" },
      { do: "wait", target: `${SUBMIT}[aria-disabled="true"]` },
    ],
    regions: ["#mount"],
  },
  ...staticScenarios("PromptInput", [
    {
      name: "rtl: tools and attachments",
      props: { tools: true, attachments: true, value: "مرحبا" },
    },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
