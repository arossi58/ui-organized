/**
 * The words a block's polite live region holds: empty on the first render, so
 * a server render and the first client render agree and nothing is said on
 * load, then `message()` each time `key()` changes after it. `key` stands for
 * what changed (the range shown, a caller's status line); `message` is read
 * when it does. React's `useAnnouncement` (react-blocks' internal/announce.ts)
 * answers the same way.
 *
 * Call it while a component initialises; read `.current` in the markup. An
 * effect never runs on the server, so the server's region is always empty.
 */
export function announcement(
  key: () => unknown,
  message: () => string,
): { readonly current: string } {
  let said = $state("");
  // The key the page mounted with: never said.
  let last = key();
  $effect(() => {
    const now = key();
    const words = message();
    if (Object.is(last, now)) return;
    last = now;
    said = words;
  });
  return {
    get current() {
      return said;
    },
  };
}
