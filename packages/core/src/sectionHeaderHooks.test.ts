import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  SECTION_HEADER_HOOKS,
  SECTION_HEADER_TEXT_CLASS,
  type SectionHeaderSize,
} from "./components/PageHeader/PageHeader.styles.js";

/**
 * SectionHeader's type hooks restate each part's text class behind a custom
 * property, so with no hook set a header must render exactly as its text
 * classes say. These read both stylesheets and hold every fallback to the
 * class it stands in for: a change to typography.css, or to which class a
 * part wears, fails here rather than drifting by a pixel.
 */

const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const typography = strip(readFileSync("src/typography.css", "utf8"));
const pageHeader = strip(readFileSync("src/components/PageHeader/PageHeader.css", "utf8"));

/** The declarations of the one rule whose selector is exactly `selector`. */
function declarations(css: string, selector: string): Map<string, string> {
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(
    ([, s]) => s!.trim() === selector,
  );
  expect(rules, selector).toHaveLength(1);
  return new Map(
    rules[0]![2]!
      .split(";")
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const at = d.indexOf(":");
        return [
          d.slice(0, at).trim(),
          d
            .slice(at + 1)
            .replace(/\s+/g, " ")
            .trim(),
        ] as const;
      }),
  );
}

const TYPE = ["font-family", "font-size", "font-weight", "line-height"] as const;

describe("SectionHeader type hooks", () => {
  for (const size of Object.keys(SECTION_HEADER_TEXT_CLASS) as SectionHeaderSize[]) {
    for (const [part, textClass] of Object.entries(SECTION_HEADER_TEXT_CLASS[size])) {
      it(`gives a ${size} ${part} its text class's type when no hook is set`, () => {
        const expected = declarations(typography, `.${textClass}`);
        const rule = declarations(
          pageHeader,
          `:where(.section-header--${size}) .section-header__${part}`,
        );
        for (const property of TYPE) {
          expect(rule.get(property), property).toBe(
            `var(--section-header-${part}-${property}, ${expected.get(property)})`,
          );
        }
      });
    }
  }

  it("puts each part's colour behind its hook, falling back to today's colour", () => {
    expect(declarations(pageHeader, ".section-header__eyebrow").get("color")).toBe(
      "var(--section-header-eyebrow-color, var(--color-interactive-tertiary-default))",
    );
    expect(declarations(pageHeader, ".section-header__title").get("color")).toBe(
      "var(--section-header-title-color, var(--color-content-primary))",
    );
    expect(declarations(pageHeader, ".section-header__description").get("color")).toBe(
      "var(--section-header-description-color, var(--color-content-secondary))",
    );
  });

  it("names fifteen hooks, five for each part", () => {
    expect(SECTION_HEADER_HOOKS).toHaveLength(15);
    expect(new Set(SECTION_HEADER_HOOKS).size).toBe(15);
  });
});
