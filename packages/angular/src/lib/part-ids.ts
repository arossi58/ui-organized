/**
 * The two things every hand-written part needs that the shared stylesheet does
 * not provide.
 */
import { APP_ID, InjectionToken, inject } from "@angular/core";

/**
 * A per-instance machine id, in the shape Ark's ids are built from.
 *
 * Ark composes every id as `<scope>:<machine>:<part>`, and the root as
 * `<scope>:<machine>`. The literal value is not the contract and never could be
 * — React 18 produces `:r0:`, Svelte `c1`, Vue `v-0` — but the *shape* is, both
 * because the parity gate normalises ids by recovering the machine from it, and
 * because a consumer debugging a form should see the same structure whichever
 * library rendered it.
 *
 * A counter rather than a random value, so a page renders the same ids twice
 * running; that matters for snapshot tests and for anyone diffing DOM.
 *
 * One counter per application, not one per module. A server keeps its modules
 * loaded from request to request, so a module counter went on climbing there
 * while every browser started again at `a0`: the ids in the server's markup
 * were not the ids hydration bound, and a section's `aria-labelledby` lost the
 * heading that named it (#247). Each request is an application of its own, so
 * it starts at `a0` as the browser does, and both count the same components in
 * the same order. An app that sets its own `APP_ID`, as two apps sharing a page
 * have to, gets it in front, so their ids never meet.
 *
 * Outside an injection context there is no application to ask, so the count
 * is a module one there, `m0` onwards, kept apart from every application's.
 * Nothing rendered should take its id that way: use `injectMachineIds` from a
 * field, and call what it returns later.
 */
const MACHINE_COUNT = new InjectionToken<{ next: number }>("ui-organized machine ids", {
  providedIn: "root",
  factory: () => ({ next: 0 }),
});

/**
 * The application's machine ids, for a part that takes one after it is
 * constructed: when a computed first needs it, or a method runs. Call it from
 * a field initializer or constructor, and the function it returns at any time.
 */
export function injectMachineIds(): () => string {
  const count = inject(MACHINE_COUNT);
  const appId = inject(APP_ID);
  const prefix = appId === "ng" ? "a" : `${appId}-a`;
  return () => `${prefix}${count.next++}`;
}

let outside = 0;
export function nextMachineId(): string {
  let take: () => string;
  try {
    take = injectMachineIds();
  } catch {
    // NG0203: no injection context. See above.
    return `m${outside++}`;
  }
  return take();
}

/**
 * The inline style Ark puts on the hidden input behind a switch, checkbox or
 * radio — reproduced rather than replaced with a class, because the shared
 * stylesheet does not hide it and a new class would be a rule the other three
 * libraries do not have.
 *
 * The input is what takes focus and what a form submits; the visible track is
 * `aria-hidden` decoration.
 */
export const VISUALLY_HIDDEN_INPUT =
  "border: 0px; clip: rect(0px, 0px, 0px, 0px); height: 1px; margin: -1px; " +
  "overflow: hidden; padding: 0px; position: absolute; width: 1px; " +
  "white-space: nowrap; overflow-wrap: normal;";
