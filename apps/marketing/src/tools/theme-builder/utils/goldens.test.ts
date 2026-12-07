/**
 * Golden export bundles.
 *
 * Every file the Export tab zips, for four builder states, compared byte for
 * byte with the copies committed under `__goldens__/`. They pin what a
 * Light/Dark theme exports while the export pipeline is generalised to any
 * number of modes: a theme that uses only Light and Dark has to keep exporting
 * exactly this, or every consumer's diff (and the react-vite 3.0 and Figma
 * plugin readers already in the wild) sees a change they didn't ask for.
 *
 * A deliberate change to the output is an update to these files: run the suite
 * with `-u` and review the diff like any other.
 */

import { describe, it, expect, afterEach } from "vitest";
import { useBuilderStore } from "../state/themeState";
import { BUILDERS } from "../hooks/useExport";

const initial = useBuilderStore.getState();
const state = () => useBuilderStore.getState();

const SCENARIOS: Record<string, () => void> = {
  default: () => {},
  "dark-default": () => state().setExportDefaultMode("dark"),
  system: () => state().setExportDefaultMode("system"),
  custom: () => {
    state().setThemeName("Kitchen Sink Teal");
    state().setBrandColor("#0f8f87");
    state().setNeutralColor("#3355ff");
    state().setNeutralTint(0.041);
    state().setHeadingFont("Oswald", { default: 300, emphasis: 400, strong: 600, heavy: 700 });
    state().setTypeScale(18, 1.333);
    state().setBodyLineHeight(1.6);
    state().setRadiusBase(6);
    state().setSpacingBase(5);
    state().setExportDefaultMode("system");
  },
};

afterEach(() => {
  useBuilderStore.setState(initial, true);
});

describe("export bundle goldens", () => {
  for (const [scenario, apply] of Object.entries(SCENARIOS)) {
    describe(scenario, () => {
      for (const [file, build] of Object.entries(BUILDERS)) {
        it(file, async () => {
          useBuilderStore.setState(initial, true);
          apply();
          await expect(build(state())).toMatchFileSnapshot(
            `./__goldens__/${scenario}/${file}.golden`,
          );
        });
      }
    });
  }
});
