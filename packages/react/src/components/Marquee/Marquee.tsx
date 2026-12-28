import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  version,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Marquee as ArkMarquee, mergeProps, useMarqueeContext } from "@ark-ui/react";
import { clsx } from "clsx";
import { MARQUEE_PAUSE_LABEL, MARQUEE_PLAY_LABEL, marqueeStyles } from "@ui-organized/core";
import { UNMEASURED_MARQUEE_COPIES, createMarqueeFill } from "@ui-organized/core/marquee-fill";
import { Button } from "../Button/index.js";
import { glyph } from "../../icons/glyph.js";
import type { MarqueeProps } from "./Marquee.types.js";
import "@ui-organized/core/components/Marquee/Marquee.css";

/** Authored default gap. zag resolves it into `--marquee-spacing` at runtime,
 *  so the value it computes with is not a token — but the one we author is. */
const DEFAULT_SPACING = "var(--spacing-space-04)";

/**
 * The machine has no `orientation`; it has `side`, which is the direction of
 * travel and implies the axis. The library uses `orientation` everywhere else,
 * so the public prop keeps that name and the default side for each axis is
 * chosen here. `reverse` flips the direction within the axis.
 */
const SIDE_BY_ORIENTATION = {
  horizontal: "start",
  vertical: "top",
} as const;

/**
 * zag clips on the root, with `overflow: hidden` and paint containment. The
 * viewport clips the track instead (see Marquee.css), so the pause control can
 * overhang a short row without losing its focus ring. Layout and style
 * containment stay.
 */
const ROOT_STYLE: CSSProperties = { overflow: "visible", contain: "layout style" };

/**
 * zag puts half the spacing on each side of every item as an inline margin, on
 * top of the gap Marquee.css sets, which put items two spacings apart. The gap
 * is the spacing; this takes the margin back off, on the axis zag set it on.
 */
const ITEM_STYLE: Record<"horizontal" | "vertical", CSSProperties> = {
  horizontal: { marginInline: 0 },
  vertical: { marginBlock: 0 },
};

/**
 * `inert` on every copy but the first. React 19 knows the attribute as a
 * boolean; 18 does not, and passes it through as a string, where an empty one
 * is the attribute being present.
 */
const INERT = (Number.parseInt(version, 10) >= 19 ? { inert: true } : { inert: "" }) as object;

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Every copy of the content, rendered here rather than by Ark's `Content`.
 *
 * Ark's renders itself `contentCount` times with the same props on each, so it
 * has no way to mark the clones alone. They are `aria-hidden`, which keeps them
 * out of the accessibility tree but not out of the tab order: a link inside one
 * would still take focus, unnamed, once for every copy. `inert` takes them out
 * of both. The props are the machine's own, merged the way Ark merges them.
 *
 * `count` is core's, for a horizontal marquee that fills its track; without it
 * the machine's own count is drawn. See `Marquee` below.
 */
function MarqueeCopies({ count, children }: { count?: number; children: ReactNode }) {
  const marquee = useMarqueeContext();
  return Array.from({ length: count ?? marquee.contentCount }, (_, index) => (
    <div
      key={index}
      {...mergeProps(marquee.getContentProps({ index }), { className: "marquee__content" })}
      {...(index > 0 ? INERT : undefined)}
    >
      {children}
    </div>
  ));
}

export function Marquee({
  items,
  speed,
  delay,
  orientation = "horizontal",
  reverse,
  spacing = DEFAULT_SPACING,
  autoFill = true,
  pauseOnInteraction,
  defaultPaused = false,
  loopCount,
  showEdges = true,
  pauseLabel = MARQUEE_PAUSE_LABEL,
  playLabel = MARQUEE_PLAY_LABEL,
  className,
}: MarqueeProps) {
  /* Two reasons to be paused, kept apart. `held` is the control's: pressed, it
     stays paused until pressed again. `interacting` is the machine's
     `pauseOnInteraction`, which pauses on hover or focus and resumes when they
     end. The control lives inside the root, so reaching it is itself an
     interaction; with one flag, hovering the button would pause the marquee,
     and pressing "Pause" would then resume it. The machine is controlled with
     either, and reports its own pauses through `onPauseChange`. */
  const [held, setHeld] = useState(defaultPaused);
  const [interacting, setInteracting] = useState(false);

  const toggle = () => {
    if (held) {
      // Pressing play is a decision, and it beats the hover or focus that
      // pressing it took: the marquee moves again under the pointer.
      setHeld(false);
      setInteracting(false);
    } else {
      setHeld(true);
    }
  };

  /* How many copies fill a horizontal track: core's `createMarqueeFill`
     measures and recounts whenever the root or the content changes width, and
     this renders its count. The machine's own count comes from a measurement it
     keeps in a ref that never re-renders, so it was whatever the last render
     read, and a window that widened after mount left a gap. A vertical marquee
     is as tall as its copies, so a recount would grow it without end: it keeps
     the machine's single measurement, as does a marquee without `autoFill`. */
  const fills = orientation === "horizontal" && autoFill;
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(UNMEASURED_MARQUEE_COPIES);

  // Before paint, so a marquee is drawn full the first time.
  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    const track = viewportRef.current;
    if (!fills || !root || !track) return;
    const fill = createMarqueeFill({ root, track, onChange: setCopies });
    return () => fill.destroy();
  }, [fills]);

  return (
    <ArkMarquee.Root
      ref={rootRef}
      className={clsx(marqueeStyles({ orientation }), className)}
      style={ROOT_STYLE}
      speed={speed}
      delay={delay}
      side={SIDE_BY_ORIENTATION[orientation]}
      reverse={reverse}
      spacing={spacing}
      autoFill={autoFill}
      pauseOnInteraction={pauseOnInteraction}
      paused={held || interacting}
      onPauseChange={(details) => setInteracting(details.paused)}
      loopCount={loopCount}
    >
      {showEdges && (
        <>
          <ArkMarquee.Edge side="start" className="marquee__edge" />
          <ArkMarquee.Edge side="end" className="marquee__edge" />
        </>
      )}
      {/* Before the viewport, so a keyboard reaches it ahead of anything that
          moves. Marquee.css places it in the trailing corner. */}
      <Button
        type="button"
        intent="secondary"
        size="sm"
        icon={glyph(held ? "play" : "pause")}
        aria-label={held ? playLabel : pauseLabel}
        className="marquee__control"
        onClick={toggle}
      />
      <ArkMarquee.Viewport ref={viewportRef} className="marquee__viewport">
        <MarqueeCopies count={fills ? copies : undefined}>
          {items.map((item) => (
            <ArkMarquee.Item
              key={item.id}
              className="marquee__item"
              style={ITEM_STYLE[orientation]}
            >
              {item.content}
            </ArkMarquee.Item>
          ))}
        </MarqueeCopies>
      </ArkMarquee.Viewport>
    </ArkMarquee.Root>
  );
}
