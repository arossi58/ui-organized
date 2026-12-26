import { part, staticScenarios, type BrowserScenario } from "./scenario.js";

const code = 'const a = 1;\nconst b = "<b>";\n\nexport { a, b };';
const diffCode = " const a = 1;\n-const b = 2;\n+const b = 3;";

const trigger = part("clipboard", "trigger");

/**
 * Angular's markup is compared here only; the SSR gate covers the other three.
 * The refused copy is #271 for the block's copy button, a Clipboard: see
 * `Clipboard.ts`. Its copied state is compared there, where a long `timeout`
 * keeps it showing until the capture; CodeBlock has no such prop.
 */
const scenarios: BrowserScenario[] = [
  ...staticScenarios("CodeBlock", [
    { name: "language and title", props: { code, language: "ts", title: "values.ts" } },
    {
      name: "no header, wrapped, max height",
      props: { code, copyable: false, wrap: true, maxHeight: 120 },
    },
    {
      name: "terminal",
      props: { code: "pnpm add @ui-organized/react", language: "sh", variant: "terminal" },
    },
    {
      name: "highlighted, numbered, marked diff",
      props: {
        code: diffCode,
        language: "ts",
        highlighted: true,
        lineNumbers: true,
        highlightLines: "2",
        diff: true,
      },
    },
  ]),
  {
    component: "CodeBlock",
    name: "copy refused",
    props: { code, language: "ts", title: "values.ts" },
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
