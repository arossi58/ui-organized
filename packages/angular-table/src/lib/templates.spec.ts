import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * Every icon the table draws goes through `glyph()`.
 *
 * Icon names are the active library's own, so a name written into a template
 * holds for one library at best. The filter chip's "Remove filter" item was
 * `icon="trash"`: Lucide's trash is `trash-2`, so the item drew no icon at all
 * in any library (issue #214). `glyph("trash")` names a glyph the components own
 * and maps it to whichever library is registered, as React, Vue and Svelte do.
 *
 * Read from the templates rather than rendered: the parts' inputs are signal
 * inputs, which JIT never registers (see `selection-bar.spec.ts`), so a TestBed
 * render could not tell a bound icon from a missing one.
 */
const lib = dirname(fileURLToPath(import.meta.url));

/** Each `@Component({ template })` in the package, with the class it belongs to. */
function templates(): { name: string; template: string }[] {
  const files = readdirSync(lib, { recursive: true, encoding: "utf8" }).filter(
    (file) => file.endsWith(".ts") && !file.endsWith(".spec.ts"),
  );
  const found: { name: string; template: string }[] = [];
  for (const file of files) {
    const path = join(lib, file);
    const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest);
    for (const statement of source.statements) {
      if (!ts.isClassDeclaration(statement)) continue;
      for (const decorator of ts.getDecorators(statement) ?? []) {
        const call = decorator.expression;
        if (!ts.isCallExpression(call) || call.expression.getText(source) !== "Component") continue;
        const [options] = call.arguments;
        if (!options || !ts.isObjectLiteralExpression(options)) continue;
        for (const property of options.properties) {
          if (
            ts.isPropertyAssignment(property) &&
            property.name.getText(source) === "template" &&
            ts.isNoSubstitutionTemplateLiteral(property.initializer)
          ) {
            found.push({
              name: statement.name?.text ?? file,
              template: property.initializer.text.replace(/<!--[\s\S]*?-->/g, ""),
            });
          }
        }
      }
    }
  }
  return found;
}

describe("the table's templates", () => {
  const all = templates();

  it("are found", () => {
    // Guards the scan: finding none would pass the checks below.
    expect(all.map((entry) => entry.name)).toEqual(
      expect.arrayContaining(["UioTableFilterChip", "UioTableFilters"]),
    );
  });

  it("never write an icon name as a plain attribute", () => {
    // `icon="…"` on any part, and `name="…"` on an icon. `[icon]="glyph(…)"` is
    // a binding, so the bracket keeps it out of the first pattern.
    const raw = all.flatMap(({ name, template }) =>
      [
        ...template.matchAll(/(?<![[\w-])icon="([^"]*)"/g),
        ...template.matchAll(/\buioIcon\b[^>]*?(?<![[\w-])name="([^"]*)"/g),
      ].map((match) => `${name}: ${match[0]}`),
    );
    expect(raw).toEqual([]);
  });
});
