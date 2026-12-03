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

const read = (path: string) => JSON.parse(readFileSync(path, "utf8")) as { tokens: string[] };

describe("token contract", () => {
  const blocks = read("token-contract.json").tokens;
  const core = new Set(read("../core/token-contract.json").tokens);

  it("reads tokens", () => {
    expect(blocks.length).toBeGreaterThan(0);
  });

  it("reads only tokens core's contract already asks every theme for", () => {
    expect(blocks.filter((token) => !core.has(token))).toEqual([]);
  });
});
