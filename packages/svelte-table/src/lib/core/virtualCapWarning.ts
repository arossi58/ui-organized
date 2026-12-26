/**
 * In its own `.ts` module, as `@ui-organized/svelte`'s `warnNestedInteractive`
 * is, so that `process.env` is read where the package's declaration build
 * accepts it.
 */
import {
  virtualWithoutCap,
  virtualWithoutCapMessage,
  type VirtualConfig,
} from "@ui-organized/table-core";

/**
 * Keyed by the table's virtualizer, which lives exactly as long as the table
 * does, so a table warns once however many parts ask. Not by the TanStack
 * table: an adapter may hand out a fresh object for it on every render.
 */
const warned = new WeakSet<object>();

/**
 * Warn, once per table and in development only, that `virtual` was asked for
 * on a table with no `maxHeight` to virtualize within (#282). Called by the
 * parts that own the scroll container, which are the ones that know both caps.
 */
export function warnVirtualWithoutCap(
  key: object,
  requested: boolean | VirtualConfig | undefined,
  capped: boolean,
): void {
  if (process.env.NODE_ENV === "production" || warned.has(key)) return;
  if (!virtualWithoutCap(requested, capped)) return;
  warned.add(key);
  console.warn(virtualWithoutCapMessage("@ui-organized/svelte-table"));
}
