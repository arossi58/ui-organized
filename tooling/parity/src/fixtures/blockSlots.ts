import { createElement, type ReactElement, type ReactNode } from "react";
import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";

/**
 * React's half of the marketing blocks' slot convention (the doc comment at the
 * top of `browser/fixtures/blockMarketing.ts`). The Svelte, Vue and Angular
 * fixtures each have one helper that writes the same element.
 *
 * Here rather than in `cases/`, where `scripts/quality/affected.mjs` would read
 * the file name as a component's and narrow a change to it to no gates at all.
 */

/** One slot's content: `<div class="parity-slot" data-slot="<name>">text</div>`. */
export function paritySlot(name: string, text: string): ReactElement {
  return createElement("div", { className: "parity-slot", "data-slot": name }, text);
}

/**
 * A case's `slots` as React props of the same names (`children` included). An
 * absent slot is no prop at all, so the block sees `undefined`.
 */
export function slotProps(slots: ParitySlots | undefined): Record<string, ReactNode> {
  const props: Record<string, ReactNode> = {};
  for (const [name, text] of Object.entries(slots ?? {})) {
    if (text !== undefined) props[name] = paritySlot(name, text);
  }
  return props;
}

/** `as` is React's `render`, as in the layout cases. */
export function hostElement(as: unknown): ReactElement | undefined {
  return typeof as === "string" ? createElement(as) : undefined;
}
