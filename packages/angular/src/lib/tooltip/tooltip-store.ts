/**
 * Which tooltip is on screen, shared by every tooltip in the page.
 *
 * A port of zag's tooltip store (`@zag-js/tooltip`, 1.49.2), which the other
 * three libraries share through Ark. Two behaviours hang off it:
 *
 * - **Moving between triggers is instant.** With a tooltip already showing, the
 *   next trigger the pointer reaches opens at once rather than after the open
 *   delay, and the one before it closes at once rather than after the close
 *   delay. A toolbar can be read by sliding along it.
 * - **Only one tooltip shows at a time.** Claiming the store closes whichever
 *   tooltip held it.
 *
 * `instant` and `prevId` are what zag reflects as `data-instant` on both
 * contents involved in a switch, so a stylesheet can skip the transition.
 */
export interface VisibleTooltip {
  id: object | null;
  prevId: object | null;
  instant: boolean;
}

const store: VisibleTooltip = { id: null, prevId: null, instant: false };
const subscribers = new Set<() => void>();

export function visibleTooltip(): Readonly<VisibleTooltip> {
  return store;
}

/** zag's `setGlobalId`: `id` is on screen now. */
export function claimTooltip(id: object): void {
  const prevId = store.id;
  const instant = prevId !== null && prevId !== id;
  update({ id, prevId: instant ? prevId : null, instant });
}

/** zag's `clearGlobalId`: a no-op unless `id` is the one on screen. */
export function releaseTooltip(id: object): void {
  if (store.id === id) update({ id: null, prevId: null, instant: false });
}

/** Called after every change, by every tooltip, including the one that made it. */
export function subscribeTooltips(fn: () => void): () => void {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

function update(next: VisibleTooltip): void {
  Object.assign(store, next);
  for (const fn of [...subscribers]) fn();
}
