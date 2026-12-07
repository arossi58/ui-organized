/**
 * Blocks ask no theme for anything new.
 *
 * `token-contract.json` is every custom property the block stylesheets read but
 * do not define (regenerated and diffed by the lint gate). Each one has to be
 * in `@ui-organized/core`'s contract already, because that is the list every
 * theme is checked against: the Theme Builder's export test, the CLI's apply
 * check and the docs' "What a theme has to define". A block reading a token
 * outside it, such as `--spacing-space-12`, would render on the shipped tokens
 * and silently lose its spacing under a hand-written theme. Multiply a step
 * that is in the contract instead.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BLOCK_HOOKS } from "./layout.js";

const read = (path: string) =>
  JSON.parse(readFileSync(path, "utf8")) as { tokens: string[]; hooks?: string[] };

describe("token contract", () => {
  const blocks = read("token-contract.json").tokens;
  const core = new Set(read("../core/token-contract.json").tokens);

  it("reads tokens", () => {
    expect(blocks.length).toBeGreaterThan(0);
  });

  it("reads only tokens core's contract already asks every theme for", () => {
    expect(blocks.filter((token) => !core.has(token))).toEqual([]);
  });

  it("reads exactly the hooks BLOCK_HOOKS documents, and always with a fallback", () => {
    // A `--block-` property read bare would land in `tokens` instead, and fail
    // the check above: a hook no theme supplies must never be required.
    const hooks = read("token-contract.json").hooks ?? [];
    expect(hooks.filter((hook) => hook.startsWith("--block-"))).toEqual(
      Object.keys(BLOCK_HOOKS).sort(),
    );
  });

  it("reads no other hook core's contract doesn't list", () => {
    // The heading rules read SectionHeader's title hooks, so a page's title
    // size holds inside a block too.
    const coreHooks = new Set(read("../core/token-contract.json").hooks);
    const borrowed = (read("token-contract.json").hooks ?? []).filter(
      (hook) => !hook.startsWith("--block-"),
    );
    expect(borrowed.length).toBeGreaterThan(0);
    expect(borrowed.filter((hook) => !coreHooks.has(hook))).toEqual([]);
  });
});
