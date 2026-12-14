import { effect, signal, untracked, type Signal } from "@angular/core";

/**
 * The words a block's polite live region holds: empty on the first render, so
 * a server render and the first client render agree and nothing is said on
 * load, then `message` each time `key` changes after it. `key` stands for what
 * changed (the filter chosen, the range shown, a caller's status line);
 * `message` is read when it does. React's `useAnnouncement`. Call it in the
 * block's constructor (an injection context). Internal: not exported.
 */
export function blockAnnouncement(key: () => unknown, message: () => string): Signal<string> {
  const announcement = signal("");
  let started = false;
  let last: unknown;
  effect(() => {
    const next = key();
    const words = message();
    untracked(() => {
      const previous = last;
      const first = !started;
      started = true;
      last = next;
      if (first || Object.is(previous, next)) return;
      announcement.set(words);
    });
  });
  return announcement.asReadonly();
}
