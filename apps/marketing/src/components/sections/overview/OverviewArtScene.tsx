import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { loadCardArt, loadedCardArt } from "./cardArt";

interface OverviewArtSceneProps {
  /** Whether the owning card is currently selected (its detail panel is open). */
  selected: boolean;
  /** Asset basename under `public/card-animations/` (e.g. "design"). */
  file: string;
}

/**
 * Seconds past the end of every clip. Seeking an SVG's SMIL timeline here
 * leaves each `<animate>` (run once, `fill="freeze"`) on its final value.
 */
const PAST_THE_END_S = 3600;

/** Jump everything animated in `host` to its last frame and stop there. */
function holdLastFrame(host: Element) {
  for (const animation of host.getAnimations({ subtree: true })) {
    try {
      animation.finish();
    } catch {
      // Only an endless animation can't finish, and prepareCardArt leaves none.
    }
  }
  const svg = host.querySelector("svg");
  svg?.pauseAnimations();
  svg?.setCurrentTime(PAST_THE_END_S);
}

/** Play everything animated in `host` from its first frame. */
function playFromStart(host: Element) {
  for (const animation of host.getAnimations({ subtree: true })) {
    animation.currentTime = 0;
    animation.play();
  }
  const svg = host.querySelector("svg");
  svg?.setCurrentTime(0);
  svg?.unpauseAnimations();
}

/**
 * Overview scene: an animated SVG that *assembles* the card's UI mockup. It
 * opens on a blank frame, builds up to the finished mockup and holds there.
 *
 * The SVG is inlined (see cardArt.ts) so overview-section.css can point its
 * colors at the design system's tokens, and it follows light/dark and the
 * brand picker live. Its clip runs on two timelines, the export's CSS
 * animations and a few SMIL `<animate>`s, and both are driven together.
 *
 * Behaviour (per the design brief): the animation plays **once** each time the
 * card becomes selected and then holds. It does not loop or replay until the
 * card is selected again. The play is deferred until the card is actually in
 * view, so the card that starts open (Design) plays when the overview first
 * scrolls into view rather than silently off-screen on load; user (re)selections
 * happen in view and play immediately. At rest, and always under reduced
 * motion, the art shows its finished last frame.
 */
export function OverviewArtScene({ selected, file }: OverviewArtSceneProps) {
  const reduced = useReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  // Already-loaded art (a remount, e.g. navigating back) renders at once.
  const [markup, setMarkup] = useState(() => loadedCardArt(file));
  const wasSelected = useRef(selected);
  const inView = useRef(false);
  // A queued play, consumed once the card is in view and its art has loaded.
  // Seeded from the initial selection so a card that starts open plays on
  // first scroll-into-view.
  const pendingPlay = useRef(selected);

  useEffect(() => {
    let live = true;
    loadCardArt(file).then(
      (svg) => live && setMarkup(svg),
      () => {
        // Decorative: on a failed load the stage simply stays empty.
      },
    );
    return () => {
      live = false;
    };
  }, [file]);

  // Art lands on its last frame before it is first painted: the at-rest state.
  useLayoutEffect(() => {
    if (markup && hostRef.current) holdLastFrame(hostRef.current);
  }, [markup]);

  // Switching reduced motion on mid-play settles on the finished frame.
  useEffect(() => {
    if (reduced && hostRef.current) holdLastFrame(hostRef.current);
  }, [reduced]);

  const playIfReady = useCallback(() => {
    const host = hostRef.current;
    if (!host || !markup || reduced || !inView.current || !pendingPlay.current) return;
    pendingPlay.current = false;
    playFromStart(host);
  }, [markup, reduced]);

  // Track viewport entry; entering view flushes any queued play. Re-observing
  // when the art loads re-reports the current intersection, which flushes a
  // play queued while it was still loading.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView.current = entry.isIntersecting;
        if (entry.isIntersecting) playIfReady();
      },
      { threshold: 0.35 },
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, [playIfReady]);

  // Rising edge of selection (unselected → selected) → queue a play, flushed
  // immediately when the card is already in view (the usual case for a click).
  useEffect(() => {
    if (selected && !wasSelected.current) {
      pendingPlay.current = true;
      playIfReady();
    }
    wasSelected.current = selected;
  }, [selected, playIfReady]);

  return (
    <div
      ref={hostRef}
      className="ov-art"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: markup ?? "" }}
    />
  );
}
