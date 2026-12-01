import { createContext, useContext } from "react";

/**
 * The example app's frame: the box every overlay in the app portals into.
 *
 * It never scrolls and carries `contain: paint`, so a Dialog's backdrop, a
 * Sheet, the Tour's spotlight and the toasts all resolve their fixed position
 * against the preview rather than the browser window. `PreviewOverlayProvider`
 * already sends every overlay here; this is for the rare part that measures the
 * frame itself.
 */
export const ExampleFrameContext = createContext<HTMLElement | null>(null);

export function useExampleFrame(): HTMLElement | null {
  return useContext(ExampleFrameContext);
}
