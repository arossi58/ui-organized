import { Comment, Fragment, Text, getCurrentInstance, onBeforeUpdate, type VNode } from "vue";

/**
 * Whether a slot's render drew anything: a slot whose template is all `v-if`
 * branches not taken returns only comments, which React's equivalent (a
 * function returning nothing) never draws. A block that draws a wrapper or a
 * fallback only when a per-item slot has content asks this first.
 */
export function drawsSomething(nodes: VNode[] | undefined): nodes is VNode[] {
  return (nodes ?? []).some((node) => {
    if (node.type === Comment) return false;
    if (node.type === Fragment) return drawsSomething(node.children as VNode[]);
    if (node.type === Text) return String(node.children ?? "").trim() !== "";
    return true;
  });
}

/** React's spelling of a slot's name as the block's template spells it: `planActions` → `plan-actions`. */
const kebabCase = (name: string) => name.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);

type CamelCase<Name extends string> = Name extends `${infer Head}-${infer Tail}`
  ? `${Head}${Capitalize<CamelCase<Tail>>}`
  : Name;

/**
 * A block's slots under both spellings, for `defineSlots`: the kebab-case its
 * template renders, such as `plan-actions`, and the camelCase React, Svelte and
 * Angular use, `planActions` (#220).
 */
export type BlockSlots<Slots> = Slots & {
  [Name in keyof Slots as Name extends `${string}-${string}`
    ? CamelCase<Name>
    : never]: Slots[Name];
};

const warned = new Set<string>();

/**
 * Lets a caller name a block's slots as React names its props, `#planActions`,
 * as well as `#plan-actions`, which the block's template renders. Vue matches a
 * slot by its exact name, so without this a camelCase slot renders nothing,
 * silently (#220). Each camelCase slot is given its kebab-case name too, before
 * every render: an update from the parent replaces the block's slots. The
 * caller's own kebab-case slot wins over a camelCase one.
 *
 * `names` are the block's slots, as its template spells them. In a development
 * build a slot that isn't one of them is warned about, once, with the ones the
 * block has: Vue drops it without a word.
 */
export function useBlockSlots(names: readonly string[]): void {
  const instance = getCurrentInstance()!;
  const slots = instance.slots as Record<string, unknown>;
  const block = instance.type.name ?? instance.type.__name ?? "the block";
  // The kebab-case names this has filled in, with what it put there: a name
  // holding anything else is the caller's own.
  const ours = new Map<string, unknown>();
  const alias = () => {
    for (const [name, slot] of ours) {
      const stale = !Object.keys(slots).some((key) => key !== name && kebabCase(key) === name);
      if (slots[name] !== slot) ours.delete(name);
      else if (stale) {
        delete slots[name];
        ours.delete(name);
      }
    }
    for (const key of Object.keys(slots)) {
      if (!/[A-Z]/.test(key)) continue;
      const name = kebabCase(key);
      if (name in slots && !ours.has(name)) continue;
      slots[name] = slots[key];
      ours.set(name, slots[key]);
    }
    if (process.env.NODE_ENV === "production") return;
    for (const key of Object.keys(slots)) {
      const name = kebabCase(key);
      if (key.startsWith("_") || key.startsWith("$") || names.includes(name)) continue;
      if (warned.has(`${block}#${name}`)) continue;
      warned.add(`${block}#${name}`);
      console.warn(
        `[@ui-organized/vue-blocks] <${block}> has no #${key} slot, so Vue drops it without ` +
          `rendering it. ${names.length > 0 ? `Its slots: ${names.map((n) => `#${n}`).join(", ")}.` : "It takes no slots."}`,
      );
    }
  };
  alias();
  onBeforeUpdate(alias);
}
