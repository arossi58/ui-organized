import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { SECTION_HEADER_HOOKS } from "./components/PageHeader/PageHeader.styles.js";
import {
  BASE_DEFAULTED,
  CONTRACT_PATH,
  CORE_HOOKS,
  SRC_DIR,
  VARIABLES_CSS,
  deriveContract,
  tokenValues,
  usages,
} from "./contract.js";

/**
 * Guards the token contract — the set of CSS custom properties this library
 * consumes but does not define — against silent drift. See the header of
 * `contract.ts` for why this exists (a theme export that dropped
 * seven tokens, broke the sidebar and every overlay, and threw nothing).
 *
 * Companion to `typography.test.ts`: same approach of asserting against the real
 * CSS rather than a hand-maintained list.
 */

const { used, required, hooks, optional } = deriveContract(SRC_DIR, { hooks: CORE_HOOKS });
const shipped = tokenValues(readFileSync(VARIABLES_CSS, "utf8"));

describe("token contract", () => {
  it("derives a contract from the real component stylesheets", () => {
    expect(required.length).toBeGreaterThan(100);
    // Sanity: the families a theme is expected to supply are all represented.
    for (const prefix of ["--color-", "--type-", "--spacing-", "--border-radius-"]) {
      expect(required.some((name) => name.startsWith(prefix)), prefix).toBe(true);
    }
  });

  it("only references tokens the design system actually ships", () => {
    const missing = required.filter((name) => !shipped.has(name));
    expect(missing, `not defined in ${VARIABLES_CSS}`).toEqual([]);
  });

  it("keeps every var() fallback in step with the token's real value", () => {
    const drifted: string[] = [];
    for (const [name, { fallbacks }] of used) {
      for (const fallback of fallbacks) {
        if (!fallback) continue;
        const real = shipped.get(name);
        // Tokens whose shipped value is itself a var() reference (the color
        // aliases) can't be compared literally. Fallbacks are only used on the
        // layout constants, which resolve to plain values.
        if (!real || real.startsWith("var(")) continue;
        if (real !== fallback) drifted.push(`${name}: fallback ${fallback} ≠ shipped ${real}`);
      }
    }
    expect(drifted).toEqual([]);
  });

  it("carries a fallback on every single use of a non-themeable layout constant", () => {
    // These are the ones a theme generator forgets, and the failure is invisible —
    // so the library degrades gracefully rather than trusting the theme. Checked
    // per occurrence: one file dropping its fallback must fail even while nine
    // others keep theirs.
    const constants = required.filter(
      (name) => name.startsWith("--dimension-") || name.startsWith("--z-index-"),
    );
    expect(constants.length).toBeGreaterThan(0);
    const bare = constants
      .filter((name) => (used.get(name)?.bare ?? 0) > 0)
      .map((name) => `${name} (${used.get(name)!.bare} bare use(s))`);
    expect(bare, "layout constants must be written var(--token, fallback)").toEqual([]);
  });

  it("matches the checked-in token-contract.json", () => {
    // Regenerate with `pnpm --filter @ui-organized/core gen:contract`.
    const onDisk = JSON.parse(readFileSync(CONTRACT_PATH, "utf8")) as {
      tokens: string[];
      hooks: string[];
      optional: Record<string, string>;
    };
    expect(onDisk.tokens).toEqual(required);
    expect(onDisk.hooks).toEqual(hooks);
    expect(onDisk.optional).toEqual(optional);
  });

  it("asks no theme for the solid status fills", () => {
    // A required token is one every older theme lacks, and react-vite and the
    // CLI, at any version, refuse a theme that lacks one. Tag.css falls back to
    // each status colour, so a theme from before keeps the fills it had.
    const statuses = ["caution", "error", "info-secondary", "info", "success"];
    expect(optional).toMatchObject(
      Object.fromEntries(
        statuses.map((s) => [`--color-status-${s}-solid`, `--color-status-${s}`]),
      ),
    );
    for (const s of statuses) {
      expect(required).toContain(`--color-status-${s}`);
      expect(required).not.toContain(`--color-status-${s}-solid`);
    }
  });

  it("asks no theme for the shape tokens, and defaults them to what ships", () => {
    const base = tokenValues(readFileSync(join(SRC_DIR, "base.css"), "utf8"));
    for (const name of BASE_DEFAULTED) {
      expect(used.has(name), `${name} is read`).toBe(true);
      expect(required).not.toContain(name);
      expect(base.get(name), name).toBe(shipped.get(name));
    }
    expect(optional["--radius-popup"]).toBe("--radius-interactive");
  });

  it("reads exactly the hooks SECTION_HEADER_HOOKS documents, each with a fallback", () => {
    // A hook read bare would land in `required` instead, and every theme would
    // be asked to define it.
    expect(hooks).toEqual([...SECTION_HEADER_HOOKS].sort());
    expect(required.filter((name) => CORE_HOOKS.test(name))).toEqual([]);
  });
});

describe("usages", () => {
  it("reads a fallback to its own closing paren, and the var()s inside it", () => {
    const found = usages(
      "a { padding: var(--hook, clamp(var(--space-05), (100% - 45rem) * 10, var(--space-08))); b: var(--bare); }",
    );
    expect(found.get("--hook")).toEqual({
      fallbacks: new Set(["clamp(var(--space-05), (100% - 45rem) * 10, var(--space-08))"]),
      bare: 0,
    });
    expect(found.get("--space-05")?.bare).toBe(1);
    expect(found.get("--space-08")?.bare).toBe(1);
    expect(found.get("--bare")?.bare).toBe(1);
  });
});

describe("optional", () => {
  it("lets a theme leave out a token only while every use falls back to a required one", () => {
    const dir = mkdtempSync(join(tmpdir(), "contract-"));
    try {
      writeFileSync(
        join(dir, "a.css"),
        [
          ".a { color: var(--solid, var(--fill)); background: var(--fill); }",
          // Read bare once: required after all.
          ".b { color: var(--strong, var(--fill)); } .c { color: var(--strong); }",
          // Two different fallbacks: no one token to draw in its place.
          ".d { color: var(--mixed, var(--fill)); } .e { color: var(--mixed, red); }",
          // Onto a name the library declares itself: not a token at all.
          ".f { --own: red; color: var(--onto-own, var(--own)); }",
        ].join("\n"),
      );
      const { required, optional } = deriveContract(dir);
      expect(optional).toEqual({ "--solid": "--fill" });
      expect(required).toEqual(["--fill", "--mixed", "--onto-own", "--strong"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("hooks", () => {
  it("keeps a package's own hooks out of the contract only while every use has a fallback", () => {
    const dir = mkdtempSync(join(tmpdir(), "contract-"));
    try {
      writeFileSync(
        join(dir, "a.css"),
        ".a { inline-size: var(--lib-width, var(--space-10)); gap: var(--lib-gap, 1rem); }",
      );
      writeFileSync(join(dir, "b.css"), ".b { gap: var(--lib-gap); }");
      const { required, hooks } = deriveContract(dir, { hooks: /^--lib-/ });
      // `--lib-gap` is read bare once, so a theme has to supply it after all.
      expect(hooks).toEqual(["--lib-width"]);
      expect(required).toEqual(["--lib-gap", "--space-10"]);
      expect(deriveContract(dir).hooks).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
