/**
 * How to switch a theme's modes: the markup and the script, for the README,
 * the CLI's next steps and the Theme Builder's export panel.
 */

import { attributeFor, canonicalGroups, type ModeGroup } from "./model.js";

/**
 * The attributes on `<html>` for a page in its default modes, and one line of
 * script per group to switch it. Every group switches on its own.
 */
export function modeSwitchSnippet(groups: readonly ModeGroup[]): { html: string; js: string } {
  const ordered = canonicalGroups(groups);
  const attrs = ordered.map((g) => `${attributeFor(g.id)}="${g.default}"`).join(" ");
  const html =
    `<!-- Set a mode per group on <html>, or on any element for that part of the page. -->\n` +
    `<html ${attrs}>`;
  const js = ordered
    .map((g) => {
      const others = g.modes.filter((m) => m.id !== g.default).map((m) => m.id);
      const example = others[0] ?? g.default;
      const key = g.id.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
      const options = g.modes.map((m) => `"${m.id}"`).join(" | ");
      return `document.documentElement.dataset.${key} = "${example}"; // ${g.name}: ${options}`;
    })
    .join("\n");
  return { html, js };
}
