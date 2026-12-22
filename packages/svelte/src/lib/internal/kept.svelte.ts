import { untrack } from "svelte";

/**
 * A `$bindable()` prop the component also keeps for itself: an Input's text,
 * a Tabs' chosen tab, a Dialog's open state.
 *
 * The component writes the prop when the user changes it, so a caller who
 * binds hears of it. When the caller neither binds nor gives a value, Svelte
 * keeps that write only until the caller's props next change. Props passed as
 * a spread (`<Input {...props} />`) are all read through one object, so a
 * change to any of them makes Svelte read this one again, find nothing, and
 * drop the write. A native `bind:value` then empties the field, and an Ark
 * control falls back to its own copy, which it stops updating once it is
 * given a value, so it shows the first choice made instead of the last.
 *
 * So the value is kept here as well. `current` is the caller's value whenever
 * it gives one, bound or not, and otherwise the value the component started
 * with or last wrote. Setting `current` writes both, so `bind:` still reaches
 * the caller. Whether the caller gives a value is asked on every read, not
 * once at mount, so a caller can take the value over later or hand it back.
 *
 * Only `undefined` counts as not given, as it does for Svelte's own prop
 * defaults, for Ark, and for React's components (`value === undefined`). A
 * `null` is a value the caller holds. A caller that sets the value back to
 * `undefined` hands it back to the component, which then shows the value it
 * last wrote, as React's uncontrolled components do. To clear one, give an
 * empty value instead.
 *
 * `read` and `write` are the prop's getter and setter:
 * `keptValue(() => value, (next) => (value = next))`. `get` and `set` are the
 * same as `current`, for `bind:value={kept.get, kept.set}`.
 *
 * `@ui-organized/svelte-blocks` keeps its own copy of this helper beside
 * `heldValue`, since it can't import this package's internals.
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
