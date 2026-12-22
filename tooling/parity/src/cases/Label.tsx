import type { ComponentType } from "react";
import { Label as RLabel } from "@ui-organized/react";
import LabelFixture from "../fixtures/LabelFixture.svelte";
import VueLabelFixture from "../fixtures/vue/LabelFixture.vue";
import type { ParitySpec } from "./spec.js";

/**
 * React's `FieldLabel`, also exported as `Label`, with no `Field` around it: a
 * plain `<label class="field__label">` with no Ark attributes. Vue's threw and
 * Angular's had no field to inject (#208); inside a field it is the Field
 * cases' label. `htmlFor` is React's spelling of `for`, which each fixture
 * translates.
 */
const spec: ParitySpec = {
  component: "Label",
  react: ({ htmlFor, ...p }) => (
    <RLabel htmlFor={htmlFor as string | undefined} {...p}>
      Email address
    </RLabel>
  ),
  svelte: LabelFixture as unknown as ComponentType<any>,
  vue: VueLabelFixture as unknown as ComponentType<any>,
  cases: [{ name: "standalone" }, { name: "for a control", props: { htmlFor: "email" } }],
};

export default spec;
