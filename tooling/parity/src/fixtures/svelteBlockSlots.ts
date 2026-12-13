/**
 * Svelte's half of the marketing blocks' slot convention (the doc comment at
 * the top of `browser/fixtures/blockMarketing.ts`): each slot is a snippet that
 * renders exactly `<div class="parity-slot" data-slot="<name>">text</div>`, as
 * React's `blockSlots.ts` writes it. `createRawSnippet` has a server build as
 * well as a client one, so the same snippets render in the SSR suite and in
 * the browser harness.
 */
import { createRawSnippet, type Snippet } from "svelte";
import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const markup = (name: string, text: string) =>
  `<div class="parity-slot" data-slot="${escape(name)}">${escape(text)}</div>`;

/** One slot's content, as a snippet. */
export function paritySlot(name: string, text: string): Snippet {
  return createRawSnippet(() => ({ render: () => markup(name, text) }));
}

/**
 * A case's `slots` as snippet props of the same names (`children` included).
 * An absent slot is no prop at all, so the block sees `undefined`.
 */
export function slotProps(slots: ParitySlots | undefined): Record<string, Snippet> {
  const props: Record<string, Snippet> = {};
  for (const [name, text] of Object.entries(slots ?? {})) {
    if (text !== undefined) props[name] = paritySlot(name, text);
  }
  return props;
}

/**
 * A per-item rich field's snippet, such as FeatureGrid's `itemMedia`: the
 * item's `field`, as the `item-<field>` slot. The block calls it only for the
 * items that have the field.
 */
export function itemSlot<Item extends object>(field: keyof Item & string): Snippet<[Item, number]> {
  return createRawSnippet<[Item, number]>((item) => ({
    render: () => markup(`item-${field}`, String(item()[field])),
  }));
}
