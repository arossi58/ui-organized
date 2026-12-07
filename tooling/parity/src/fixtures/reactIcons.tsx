/**
 * The React binding of the fake icon library, registered once for the whole
 * suite so `Icon` resolves without a provider as well as with one.
 *
 * The counterpart of `svelteIcons.ts` and `vue/vueIcons.ts`. See
 * `stubIconSet.ts` for what the set is standing in for and why a real icon
 * library cannot be used.
 */

import type { ComponentType } from "react";
import { registerIconSet, registerLibraryIcons } from "@ui-organized/react";
import { makeStubIconSet } from "./stubIconSet.js";

/**
 * The rest of the props land on the `<svg>`, as a real icon component's do:
 * `aria-hidden` is one, and every library's Icon passes it.
 */
type StubProps = { size?: number; strokeWidth?: number } & Record<string, unknown>;

export function ReactStubIcon({ size, strokeWidth, ...rest }: StubProps) {
  return <svg {...rest} data-cut="outline" data-size={size} data-stroke={strokeWidth} />;
}

export function ReactStubSolidIcon({ size, strokeWidth, ...rest }: StubProps) {
  return <svg {...rest} data-cut="solid" data-size={size} data-stroke={strokeWidth} />;
}

export const REACT_STUB_SET = makeStubIconSet<ComponentType<any>>(
  ReactStubIcon,
  ReactStubSolidIcon,
);

// Registered globally, as a consumer does by importing `@ui-organized/react/icons/lucide`,
// so the cases that pass no provider exercise the registry lookup rather than the
// explicit `icons` prop. The Svelte and Vue sets register themselves when their
// fixtures are imported.
registerIconSet(REACT_STUB_SET);

// The names a consumer would register. Native Lucide names, so `x`, not the
// glyph key `close` the stub set is indexed by.
registerLibraryIcons("lucide", { check: ReactStubIcon, x: ReactStubIcon, info: ReactStubIcon });
registerLibraryIcons("lucide", { check: ReactStubSolidIcon }, { style: "solid" });
