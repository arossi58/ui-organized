/**
 * Fail a Svelte package's build when a component shipped without its types.
 *
 * `svelte-package` emits `Foo.svelte.d.ts` beside each `Foo.svelte`, but when it
 * cannot name a component's props type it skips that file, prints "d.ts type
 * declaration files ... were likely not generated", and exits 0. The usual cause
 * is a props alias of an unexported interface (`export type XProps = Base`):
 * declaration emit refers to `Base`, which it cannot import. Seven
 * `@ui-organized/svelte` parts went to npm that way, through 6.2.0, untyped for
 * every TypeScript consumer.
 *
 * Run from the package directory, after `svelte-package`.
 */
import { existsSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

const dist = join(process.cwd(), "dist");

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );

const missing = walk(dist)
  .filter((file) => file.endsWith(".svelte") && !existsSync(`${file}.d.ts`))
  .map((file) => relative(process.cwd(), file));

if (missing.length) {
  console.error(`x ${missing.length} component(s) have no .svelte.d.ts:`);
  for (const file of missing) console.error(`  ${file}`);
  console.error(
    "\n  svelte-package's warning above names the type it could not reference.\n" +
      "  Declare the props as an exported interface rather than an alias of an unexported one.",
  );
  process.exit(1);
}
