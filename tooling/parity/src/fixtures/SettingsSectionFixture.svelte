<script lang="ts">
  import { SettingsSection } from "@ui-organized/svelte-blocks";
  import type { BlockSettingsStatus } from "@ui-organized/blocks-core";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import type { SettingsSectionCaseProps } from "../../browser/fixtures/blockSettingsSection.js";
  // The busy Button's spinner is a glyph, resolved through the stub icon set.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots`, `respond` and `input` are the fixture's to read, never the
  // block's: see blockMarketing.ts and blockSettingsSection.ts.
  let {
    slots,
    respond,
    input,
    status,
    ...props
  }: {
    slots?: ParitySlots;
    respond?: SettingsSectionCaseProps["respond"];
    input?: string;
    status?: BlockSettingsStatus;
  } & Record<string, any> = $props();

  // A `respond` case is a caller that answers a save with that status, and a
  // reset with `idle`.
  let answered = $state<BlockSettingsStatus | undefined>();
  const onSettingsSave = () => {
    answered = respond;
  };
  const onSettingsReset = () => {
    answered = "idle";
  };
</script>

<!-- `input` is a plain text field as the block's controls, so a scenario has
     somewhere to press Enter. A case has it or `slots.children`, never both. -->
{#if input !== undefined}
  <SettingsSection
    {...props as any}
    {...slotProps(slots)}
    status={answered ?? status}
    onSettingsSave={respond ? onSettingsSave : undefined}
    onSettingsReset={respond ? onSettingsReset : undefined}
  >
    <input class="parity-input" aria-label={input} />
  </SettingsSection>
{:else}
  <SettingsSection
    {...props as any}
    {...slotProps(slots)}
    status={answered ?? status}
    onSettingsSave={respond ? onSettingsSave : undefined}
    onSettingsReset={respond ? onSettingsReset : undefined}
  />
{/if}
