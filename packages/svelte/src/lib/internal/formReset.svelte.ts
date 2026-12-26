import { untrack } from "svelte";
import { trackFormReset } from "@ui-organized/core/form-reset";

/**
 * Calls `onReset` after the form around the element `root` returns is reset
 * (see core's `trackFormReset`, which also keeps the browser's reset off the
 * component's own controls). Call it from a component's script; it subscribes
 * once the element exists, and again if it changes.
 *
 * `onReset` puts the starting value back through the component's own state,
 * which is what renders the controls: in this library a component's `kept`
 * value, which every machine change goes through, so writing it, and calling
 * `onValueChange` as an edit would, restores controlled and uncontrolled use
 * alike.
 */
export function formReset(root: () => Element | null | undefined, onReset: () => void): void {
  $effect(() => {
    const el = root();
    if (!el) return;
    return trackFormReset(el, () => untrack(onReset));
  });
}

/** Whether two values are the same, a list by its items: what a reset compares. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((item, i) => Object.is(item, b[i]));
  return Object.is(a, b);
}
