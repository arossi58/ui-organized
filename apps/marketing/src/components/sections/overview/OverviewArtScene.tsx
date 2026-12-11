import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { loadCardArt, loadedCardArt } from "./cardArt";

interface OverviewArtSceneProps {
  /** Plays the scene each time this turns true (and on first view if it starts true). */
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

/** Jump everything animated in `host` to its first frame and wait there. */
function holdFirstFrame(host: Element) {
  for (const animation of host.getAnimations({ subtree: true })) {
    animation.currentTime = 0;
    animation.pause();
  }
  const svg = host.querySelector("svg");
  svg?.pauseAnimations();
  svg?.setCurrentTime(0);
}

/**
 * Visibility steps the observer reports at. Fine enough to catch the moment the
 * art is wholly on screen, and a near miss for art taller than the viewport.
 */
const THRESHOLDS = Array.from({ length: 21 }, (_, i) => i / 20).concat(0.99);

/**
 * Wholly on screen: every pixel of the art, or as much of the viewport as it can
 * fill when it is the taller of the two (else it would never play).
 */
function fullyInView(entry: IntersectionObserverEntry): boolean {
  if (entry.intersectionRatio >= 0.99) return true;
  const viewport = entry.rootBounds?.height;
  return viewport !== undefined && entry.intersectionRect.height >= viewport * 0.9;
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
 * Behaviour (per the design brief): the animation plays **once** each time
 * `selected` rises and then holds. It does not loop. The play waits until the
 * art is wholly in view, so a scene mounted already selected (every overview
 * card) plays where it can be watched rather than half off-screen. While it
 * waits it holds its opening frame, so the play builds from what is already on
 * screen instead of jumping back from the finished mockup. After playing, and
 * always under reduced motion, the art shows its finished last frame.
 */
export function OverviewArtScene({ selected, file }: OverviewArtSceneProps) {
  const reduced = useReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  // Already-loaded art (a remount, e.g. navigating back) renders at once.
  const [markup, setMarkup] = useState(() => loadedCardArt(file));
  const wasSelected = useRef(selected);
  const inView = useRef(false);
  // A queued play, consumed once the art has loaded and is wholly in view.
  // Seeded from the initial selection so a scene mounted selected plays when
  // it first comes fully into view.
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

  // Before the art is first painted, settle it on the frame it should show: the
  // opening frame while a play is waiting, the finished one otherwise. Switching
  // reduced motion on, even mid-play, settles on the finished frame.
  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!markup || !host) return;
    if (pendingPlay.current && !reduced) holdFirstFrame(host);
    else holdLastFrame(host);
  }, [markup, reduced]);

  const playIfReady = useCallback(() => {
    const host = hostRef.current;
    if (!host || !markup || reduced || !inView.current || !pendingPlay.current) return;
    pendingPlay.current = false;
    playFromStart(host);
  }, [markup, reduced]);

  // Track whether the art is wholly in view; getting there flushes any queued
  // play. Re-observing when the art loads re-reports the current intersection,
  // which flushes a play queued while it was still loading.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        inView.current = fullyInView(entry);
        if (inView.current) playIfReady();
      },
      { threshold: THRESHOLDS },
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
      // Not in view yet: wait on the opening frame, as on first load.
      const host = hostRef.current;
      if (pendingPlay.current && host && markup && !reduced) holdFirstFrame(host);
    }
    wasSelected.current = selected;
  }, [selected, playIfReady, markup, reduced]);

  return (
    <div
      ref={hostRef}
      className="ov-art"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: markup ?? "" }}
    />
  );
}
