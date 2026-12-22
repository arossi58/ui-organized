<script lang="ts">
  import { Wizard } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import type { ParityWizardStep, WizardCaseProps } from "../../browser/fixtures/blockWizard.js";
  // The indicator's tick is a system glyph, resolved through the stub icon set.
  import "./svelteIcons.js";
  import { itemSlot, slotProps } from "./svelteBlockSlots.js";
  // `slots` and `validate` are the fixture's to read, never the block's: see
  // blockWizard.ts. Each step keeps its `content`, which `stepContent` draws
  // as the `item-content` slot. With `asData` there is no `stepContent`, and
  // the block draws the string itself.
  let {
    slots,
    steps,
    validate,
    asData,
    ...props
  }: {
    slots?: ParitySlots;
    steps: ParityWizardStep[];
    validate?: WizardCaseProps["validate"];
    asData?: boolean;
  } & Record<string, any> = $props();

  /** A case's `validate` as the function it names. */
  const validateStep = $derived(
    validate === "pass"
      ? () => true
      : validate === "fail"
        ? () => false
        : validate === "pending"
          ? () => new Promise<boolean>(() => {})
          : undefined,
  );
</script>

<Wizard
  {...props as any}
  {...slotProps(slots)}
  {steps}
  {validateStep}
  stepContent={asData ? undefined : itemSlot<ParityWizardStep>("content")}
/>
