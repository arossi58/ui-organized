/**
 * A value bound into one of the library's Tabs or Select, which the block
 * still decides. Both report a choice and then keep it in a copy of their own
 * (Ark's Root writes its `value` after `onValueChange`), which they hold until
 * they are given a different one. So when the block's answer is not what was
 * chosen, because the caller holds the value, the block first agrees with the
 * copy and then, once it is written, answers again: a change the control
 * follows. FeatureTabs does the like for its Accordion.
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
      refused = { choice: next };
      queueMicrotask(() => (refused = null));
    },
  };
}
