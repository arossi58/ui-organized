import type { ComponentType } from "react";
import { Editable as REditable } from "@ui-organized/react";
import EditableFixture from "../fixtures/EditableFixture.svelte";
import VueEditableFixture from "../fixtures/vue/EditableFixture.vue";
import { SIZES, type ParitySpec } from "./spec.js";

const spec: ParitySpec = {
  component: "Editable",
  react: (p) => <REditable {...p} />,
  svelte: EditableFixture as unknown as ComponentType<any>,
  vue: VueEditableFixture as unknown as ComponentType<any>,
  cases: [
    { name: "default" },
    { name: "with label", props: { label: "Name" } },
    { name: "required", props: { label: "Name", required: true } },
    { name: "helper text", props: { label: "Name", helperText: "Click to edit" } },
    { name: "error message", props: { label: "Name", error: "Too short" } },
    { name: "invalid without message", props: { label: "Name", error: true } },
    { name: "helper hidden by error", props: { label: "N", helperText: "H", error: "Bad" } },
    ...SIZES.map((size) => ({ name: `size/${size}`, props: { size, label: "Name" } })),
    // The preview carries the value as its own text and swaps with the input on
    // edit; both are mounted, and `hidden` is what picks between them.
    { name: "default value", props: { defaultValue: "Vinny" } },
    { name: "controlled value", props: { value: "Vinny" } },
    // Text, never markup: Ark Vue's Preview part set the value as innerHTML,
    // so this rendered a <b> element there and the escaped text everywhere else.
    { name: "markup in the value", props: { defaultValue: "<b>Vinny</b>" } },
    // Empty is a state of its own: [data-placeholder-shown] is what colors the
    // preview like a placeholder rather than like a value.
    { name: "placeholder", props: { placeholder: "Add a name" } },
    { name: "placeholder with value", props: { placeholder: "Add a name", defaultValue: "Vinny" } },
    { name: "activation/dblclick", props: { activationMode: "dblclick" } },
    { name: "activation/click", props: { activationMode: "click" } },
    { name: "activation/none", props: { activationMode: "none" } },
    { name: "submit/enter", props: { submitMode: "enter" } },
    { name: "submit/both", props: { submitMode: "both" } },
    { name: "auto resize", props: { autoResize: true, defaultValue: "Vinny" } },
    { name: "max length", props: { maxLength: 10 } },
    // The three triggers are mounted together and separated by `hidden`, so
    // this is the case that pins the whole control row.
    { name: "show controls", props: { showControls: true, defaultValue: "Vinny" } },
    ...SIZES.map((size) => ({
      name: `show controls/${size}`,
      props: { showControls: true, size },
    })),
    { name: "disabled", props: { label: "Name", disabled: true, defaultValue: "Vinny" } },
    { name: "read only", props: { label: "Name", readOnly: true, defaultValue: "Vinny" } },
    { name: "named", props: { name: "display-name", defaultValue: "Vinny" } },
  ],
};

export default spec;
