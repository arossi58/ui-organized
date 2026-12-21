import { staticScenarios, type BrowserScenario } from "./scenario.js";

/**
 * The standalone label, for Angular: the SSR gate compares the other three
 * (`src/cases/Label.tsx`), and before #208 Angular's threw without a field.
 */
const scenarios: BrowserScenario[] = staticScenarios("Label", [
  { name: "standalone" },
  { name: "for a control", props: { htmlFor: "email" } },
]);

export default scenarios;
