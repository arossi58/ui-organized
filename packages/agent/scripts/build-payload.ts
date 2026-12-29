/**
 * Assembles `dist/payload`: the agent and skills as written, plus the two parts
 * that are built. Those are `design.mjs`, and an index of UI Organized's
 * components by purpose, generated from the usage guides the docs site publishes.
 *
 * The MCP server searches components by name. An agent that needs "somewhere to
 * drop files" doesn't have the name yet, and this is what it greps to get it.
 */
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { USAGE_GUIDES } from "@ui-organized/code-connect/usage";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const payload = join(root, "dist/payload");

rmSync(payload, { recursive: true, force: true });
cpSync(join(root, "agent"), join(payload, "agent"), { recursive: true });
cpSync(join(root, "skills"), join(payload, "skills"), { recursive: true });
for (const script of ["design.mjs", "theme.mjs"]) {
  cpSync(join(root, "dist", script), join(payload, "skills/ui-review/scripts", script));
  // The installer runs these commands too, and finds the theme part beside itself.
  if (script === "design.mjs") rmSync(join(root, "dist", script));
}

const manifest = JSON.parse(readFileSync(join(root, "../../manifest/components.json"), "utf8")) as {
  components: Record<string, { codeName: string; importStatement?: string }>;
};
const packageOf = new Map(
  Object.values(manifest.components).map((c) => [c.codeName, /@ui-organized\/react(-\w+)?/.exec(c.importStatement ?? "")?.[1] ?? ""]),
);

const guides = Object.values(USAGE_GUIDES);
if (guides.length < 100) throw new Error(`Only ${guides.length} usage guides: the index would be missing components.`);
const nameOf = new Map<string, string>(guides.map((g) => [g.slug, g.codeName]));
const plain = (text: string): string => text.replace(/\*+/g, "").replace(/\s+/g, " ").trim();

const lines = guides
  .slice()
  .sort((a, b) => a.codeName.localeCompare(b.codeName))
  .map((guide) => {
    const from = packageOf.get(guide.codeName);
    const where = from ? ` (\`${from}\` package)` : "";
    const instead = guide.avoid
      .filter((a) => a.instead?.length)
      .map((a) => `${plain(a.text).replace(/\.$/, "")} → ${a.instead!.map((slug) => nameOf.get(slug) ?? slug).join(" or ")}`);
    return `- **${guide.codeName}**${where}: ${plain(guide.summary)}${instead.length ? ` *Not this:* ${instead.join("; ")}.` : ""}`;
  });

writeFileSync(
  join(payload, "skills/ui-components/references/ui-organized-index.md"),
  `# UI Organized components by purpose

One line each, for searching. Then read the spec with \`get_component\`. Names are the
same in React, Svelte and Vue. Angular's start with \`Uio\`. Optional packages are noted.

${lines.join("\n")}
`,
);
process.stdout.write(`payload: ${lines.length} components indexed\n`);
