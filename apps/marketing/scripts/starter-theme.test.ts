/**
 * The theme every starter ships in `src/theme/`: the Theme Builder's default
 * ("My Theme"), exported by the Export tab's own builders.
 *
 * `templates/<framework>/src/theme/` is what `uiorg create` copies into a new
 * project, so it should be exactly what someone would download from the
 * builder without touching a control. This compares each file with a fresh
 * export and fails when they drift: a token, font or README change in the
 * export pipeline reaches the starters as a visible diff, not never.
 *
 * With `REGENERATE_STARTER_THEME=1` (`pnpm generate:starter-theme` at the
 * root) it rewrites them instead. Run `uiorg theme sync` in each starter
 * afterwards if the fonts or default mode changed; the starter smoke gate
 * checks that too.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { BUILDERS } from "../src/tools/theme-builder/hooks/useExport";
import { baseState, useBuilderStore } from "../src/tools/theme-builder/state/themeState";
import { BUNDLE_FILES } from "../src/tools/theme-builder/utils/bundle";

const FRAMEWORKS = ["react", "svelte", "vue", "angular"] as const;
const REGENERATE = process.env.REGENERATE_STARTER_THEME === "1";

const fileIn = (framework: string, name: string) =>
  fileURLToPath(new URL(`../../../templates/${framework}/src/theme/${name}`, import.meta.url));

describe("each starter's src/theme/ is the builder's default export", () => {
  const state = baseState(useBuilderStore.getState());

  for (const framework of FRAMEWORKS) {
    describe(framework, () => {
      for (const { name } of BUNDLE_FILES) {
        it(name, () => {
          const expected = BUILDERS[name](state);
          const path = fileIn(framework, name);
          if (REGENERATE) writeFileSync(path, expected);
          expect(
            readFileSync(path, "utf8") === expected,
            `templates/${framework}/src/theme/${name} differs from the default export. Run \`pnpm generate:starter-theme\`.`,
          ).toBe(true);
        });
      }
    });
  }
});
