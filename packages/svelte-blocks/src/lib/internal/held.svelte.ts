import { tick, untrack } from "svelte";

/**
 * A value bound into one of the library's Tabs or Select, which the block
 * still decides. Both report a choice and then keep it in a copy of their own
 * (Ark's Root writes its `value` after `onValueChange`), which they hold until
 * they are given a different one. So when the block's answer is not what was
 * chosen, because the caller holds the value, the block first agrees with the
 * copy and then, once it is written, answers again: a change the control
 * follows. FeatureTabs does the like for its Accordion.
 *
 * The block answers again only once Svelte has applied what the caller did
 * with the choice, not as soon as it is made. A caller that takes the choice a
 * moment later, as TodoList's does when it reports a tick in a microtask, has
 * by then updated its value, so the control is never told the old one in
 * between. A Checkbox told the old one for an instant kept its native box
 * there while it showed the new one, so the next click went the wrong way
 * (#373).
 *
 * `read` is the control's value as the block has it; `write` takes a choice.
 * Pass the pair to `bind:value={held.get, held.set}`.
 */
export function heldValue<Value>(read: () => Value, write: (next: Value | undefined) => void) {
  let refused = $state.raw<{ choice: Value } | null>(null);
  return {
    get: (): Value => (refused ? refused.choice : read()),
    set: (next: Value | undefined) => {
      write(next);
      if (next === undefined || read() === next) return;
      const choice = { choice: next };
      refused = choice;
      // `tick` resolves after the microtasks queued so far, the caller's
      // included, and after Svelte has flushed the state they changed.
      void tick().then(() => {
        if (refused === choice) refused = null;
      });
    },
  };
}

/**
 * A `$bindable()` prop the block also keeps for itself: its uncontrolled
 * state, such as AuthForm's `values` or TodoList's `filter`.
 *
 * The block writes the prop when the reader changes it, so a caller who binds
 * hears of it. When the caller neither binds nor gives a value, Svelte keeps
 * that write only until the caller's props next change. Props passed as a
 * spread (`<AuthForm {...props} />`) are all read through one object, so a
 * change to any of them makes Svelte read this one again, find nothing, and
 * drop the write: typed values emptied and a chosen filter went back to All.
 *
 * So the value is kept here as well. `current` is the caller's value whenever
 * it gives one, bound or not, and otherwise the value the block started with
 * or last wrote. Setting `current` writes both, so `bind:` still reaches the
 * caller. Whether the caller gives a value is asked on every read, not once at
 * mount, so a caller can take the value over later or hand it back.
 *
 * Only `undefined` counts as not given, as it does for Svelte's own prop
 * defaults and for React's blocks (`value === undefined`). A `null` is a value
 * the caller holds; the block's own fallback (`?? x`) decides what it shows. A
 * caller that sets the value back to `undefined` hands it back to the block,
 * which then shows the value it last wrote, as React's blocks do. To clear
 * one, give an empty value instead.
 *
 * `read` and `write` are the prop's getter and setter:
 * `keptValue(() => values, (next) => (values = next))`. `get` and `set` are
 * the same as `current`, for `bind:value={kept.get, kept.set}`.
 *
 * `@ui-organized/svelte` keeps the same helper for its own components, in
 * its `internal/kept.svelte.ts`: this package can't import that one.
 */
export function keptValue<Value>(read: () => Value, write: (next: Value) => void) {
  // Replaced whole, never changed in place, so it needs no deep proxy.
  let own = $state.raw(untrack(read));
  const get = (): Value => {
    const given = read();
    return given !== undefined ? given : own;
  };
  const set = (next: Value) => {
    own = next;
    write(next);
  };
  return {
    get,
    set,
    get current() {
      return get();
    },
    set current(next: Value) {
      set(next);
    },
  };
}
