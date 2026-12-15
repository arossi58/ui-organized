import { useState, type ComponentType } from "react";
import { SettingsSection as RSettingsSection } from "@ui-organized/react-blocks";
import SettingsSectionFixture from "../fixtures/SettingsSectionFixture.svelte";
import VueSettingsSectionFixture from "../fixtures/vue/SettingsSectionFixture.vue";
import type { BlockSettingsStatus } from "@ui-organized/blocks-core";
import {
  SETTINGS_SECTION_CASES,
  type SettingsSectionCaseProps,
} from "../../browser/fixtures/blockSettingsSection.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * React's fixture. `respond` plays the caller, and `input` is a plain text
 * field as the block's children: see blockSettingsSection.ts.
 */
function SettingsSectionCase({ slots, respond, input, status, ...p }: SettingsSectionCaseProps) {
  const [answered, setAnswered] = useState<BlockSettingsStatus>();
  const { children, ...rest } = slotProps(slots);
  return (
    <RSettingsSection
      {...(p as any)}
      {...rest}
      status={answered ?? status}
      onSettingsSave={respond ? () => setAnswered(respond) : undefined}
      onSettingsReset={respond ? () => setAnswered("idle") : undefined}
    >
      {input === undefined ? children : <input className="parity-input" aria-label={input} />}
    </RSettingsSection>
  );
}

/** SettingsSection. `slots`, `respond` and `input`: see blockSettingsSection.ts. */
const spec: ParitySpec = {
  component: "SettingsSection",
  react: (props) => <SettingsSectionCase {...(props as SettingsSectionCaseProps)} />,
  svelte: SettingsSectionFixture as unknown as ComponentType<any>,
  vue: VueSettingsSectionFixture as unknown as ComponentType<any>,
  cases: SETTINGS_SECTION_CASES,
};

export default spec;
