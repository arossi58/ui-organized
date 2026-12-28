/**
 * Writing direction, through the CDK's `Directionality`.
 *
 * The CDK already answers "which way does this page read": `Directionality`
 * reads `dir` off `<body>` or `<html>` when it is first injected, and its `Dir`
 * directive (`<div dir="rtl">` with `Dir` imported) overrides it for a subtree.
 * The components read the same service, so a page set up for the CDK is set up
 * for them, and nothing here duplicates it.
 *
 * `provideDirection` is for an app that decides direction in code rather than
 * in its HTML, and `injectDirection` is what the components call.
 */
import { Directionality } from "@angular/cdk/bidi";
import { effect, inject, isSignal, untracked, type Provider, type Signal } from "@angular/core";
import type { Direction } from "@ui-organized/core";

/**
 * Sets the direction for everything under this injector, whatever the page's
 * `dir` says: `provideDirection("rtl")` in `bootstrapApplication`'s providers,
 * or in a component's `providers` for one subtree. Pass a signal to switch it
 * at runtime. Set `<html dir>` to match, so the stylesheets, which follow the
 * nearest `dir` attribute, agree with the keys.
 */
export function provideDirection(dir: Direction | Signal<Direction>): Provider {
  return {
    provide: Directionality,
    useFactory: (): Directionality => {
      const directionality = new Directionality();
      if (!isSignal(dir)) {
        directionality.valueSignal.set(dir);
        return directionality;
      }
      directionality.valueSignal.set(untracked(dir));
      // CDK overlays listen to `change`, so a switch is announced there too.
      effect(() => {
        const next = dir();
        if (untracked(directionality.valueSignal) === next) return;
        directionality.valueSignal.set(next);
        directionality.change.emit(next);
      });
      return directionality;
    },
  };
}

/** The direction the nearest `Directionality` reports: the page's `dir` unless something overrides it. */
export function injectDirection(): Signal<Direction> {
  return inject(Directionality).valueSignal.asReadonly();
}
