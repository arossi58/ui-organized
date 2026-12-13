import type { ComponentType } from "react";
import { Changelog as RChangelog } from "@ui-organized/react-blocks";
import ChangelogFixture from "../fixtures/ChangelogFixture.svelte";
import VueChangelogFixture from "../fixtures/vue/ChangelogFixture.vue";
// A change's link is an icon, a glyph resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import {
  CHANGELOG_CASES,
  type ParityChangelogRelease,
} from "../../browser/fixtures/blockChangelog.js";
import { hostElement, paritySlot, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * A product's releases. `slots` (`footer`), and each release's `content` as
 * the `item-content` slot: see blockChangelog.ts.
 */
const spec: ParitySpec = {
  component: "Changelog",
  react: ({ slots, as, releases, ...p }) => (
    <RChangelog
      {...(p as any)}
      {...slotProps(slots)}
      render={hostElement(as)}
      releases={(releases as ParityChangelogRelease[]).map(({ content, ...release }) =>
        content === undefined
          ? release
          : { ...release, content: paritySlot("item-content", content) },
      )}
    />
  ),
  svelte: ChangelogFixture as unknown as ComponentType<any>,
  vue: VueChangelogFixture as unknown as ComponentType<any>,
  cases: CHANGELOG_CASES,
};

export default spec;
