/**
 * A Svelte fixture's props, which the page can replace after mounting.
 *
 * `mount` reads each prop from the object it is given whenever the component
 * reads it, so a getter over `$state.raw` makes every prop follow `set`. Raw,
 * so the fixture gets the objects it was handed, not proxies of them, as it
 * does from a plain object. A copy has the same keys as the props it copies,
 * so the getters are made once.
 */
export function liveProps(initial: Record<string, unknown>): {
  props: Record<string, unknown>;
  set(next: Record<string, unknown>): void;
} {
  let current = $state.raw(initial);
  const props: Record<string, unknown> = {};
  for (const key of Object.keys(initial)) {
    Object.defineProperty(props, key, { enumerable: true, get: () => current[key] });
  }
  return {
    props,
    set(next) {
      current = next;
    },
  };
}
