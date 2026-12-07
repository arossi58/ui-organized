/**
 * The `TourAnchored` fixtures' steps, shared so the four cannot drift apart.
 *
 * A tour over a page taller than the window: the first target near the top,
 * the second a long way below the fold, so stepping to it scrolls the page.
 * The scenario's props never change, and a tour opens on a *change* to its
 * `stepId`, so each fixture starts closed and opens from `#start`.
 *
 * The targets are looked up by id when the step shows, which is what a
 * caller's `target` does, and the page around them is plain markup sized by
 * `harness.css` (a class, not a style, because each library spells a style
 * prop its own way).
 */
const byId = (id: string) => () => document.getElementById(id);

export const TOUR_ANCHORED_STEPS = [
  {
    id: "first",
    title: "First",
    description: "Near the top of the page",
    target: byId("tour-first"),
    placement: "bottom",
  },
  {
    id: "second",
    title: "Second",
    description: "Far below the fold",
    target: byId("tour-second"),
    placement: "top",
  },
];
