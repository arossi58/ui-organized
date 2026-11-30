import { OverviewArtScene } from "./OverviewArtScene";

/**
 * Per-card scene arts: the animated SVG mockups on the overview cards, each
 * bound to its Figma export under public/card-animations/. They receive the
 * card's `selected` (detail-panel open) state and play once on selection; see
 * OverviewArtScene for the one-shot / replay-on-reselect behaviour and
 * cardArt.ts for how an export is made safe to inline and themeable.
 */
export function DesignScene({ selected }: { selected: boolean }) {
  return <OverviewArtScene selected={selected} file="design" />;
}

export function ToolsScene({ selected }: { selected: boolean }) {
  return <OverviewArtScene selected={selected} file="plugins-tools" />;
}

export function CodeScene({ selected }: { selected: boolean }) {
  return <OverviewArtScene selected={selected} file="code" />;
}
