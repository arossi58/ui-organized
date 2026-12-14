/**
 * The width of a resizable preview stage: the arithmetic, and the hook that
 * drives the drag handle with it.
 *
 * Blocks lay out by container queries at 30, 45 and 60rem (BLOCK_BREAKPOINTS in
 * blocks-core), measured on their content column inside a 20–32px gutter, so
 * the stage is what a reader resizes to watch them step, the way they would
 * resize a browser window.
 *
 * The docs column is often narrower than the widest layout (868px at a
 * 1280px window, where Hero's 60rem layout needs a 1024px frame). A width past
 * the column is still laid out at that width, then scaled down to fit: the
 * block responds to the width the readout names, and the reader sees all of
 * it. Scrolling it instead would hide half the layout being checked.
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

/** A 320px phone, the narrowest anything is designed for. */
export const MIN_STAGE_WIDTH = 320;

/** A laptop: room past the 1024 preset to see a block's widest layout settle. */
export const MAX_STAGE_WIDTH = 1440;

const REM = 16;

/** One arrow press moves the edge a rem; Shift or Page Up/Down, ten. */
const STEP_REM = 1;
const LARGE_STEP_REM = 10;

/** Keep `width` between `min` and `max`, in whole pixels. */
export function clampWidth(width: number, min: number, max: number): number {
  return Math.round(Math.min(Math.max(width, min), max));
}

/**
 * The narrowest the frame goes: a 320px phone, or the column when it is
 * narrower still (a phone's own docs column is about 317px), so "Full" is
 * never below the minimum and dragging can reach it.
 */
export function minWidth(available: number): number {
  return available > 0 ? Math.min(MIN_STAGE_WIDTH, available) : MIN_STAGE_WIDTH;
}

/**
 * How far a frame `width` wide is scaled down to fit `available`: 1 when it
 * fits, or before the column has been measured.
 */
export function fitScale(width: number, available: number): number {
  return available > 0 && width > available ? available / width : 1;
}

/**
 * The next width a key press lands on: the next whole rem in that direction,
 * then `rems - 1` more. Snapping is what lets a keyboard reach a breakpoint
 * exactly, since "Full" is whatever the column measures (often an odd number of
 * pixels) and plain 16px steps from there would never land on 45rem.
 */
export function stepWidth(current: number, direction: 1 | -1, rems: number): number {
  const step = rems * REM;
  return direction > 0
    ? Math.floor(current / REM) * REM + step
    : Math.ceil(current / REM) * REM - step;
}

/**
 * Which way a key moves the edge, in width. The arrows move the handle the way
 * they point (the WAI-ARIA window splitter), so on a right-to-left page, where
 * the handle is on the left edge, ArrowLeft widens the stage.
 */
export function keyDirection(key: string, rtl: boolean): 1 | -1 | 0 {
  if (key === "PageUp") return 1;
  if (key === "PageDown") return -1;
  if (key === "ArrowRight") return rtl ? -1 : 1;
  if (key === "ArrowLeft") return rtl ? 1 : -1;
  return 0;
}

/** `720` → `"45rem"`, `990` → `"61.88rem"`. */
export function formatRem(px: number): string {
  return `${Number((px / REM).toFixed(2))}rem`;
}

function isRtl(element: Element): boolean {
  return getComputedStyle(element).direction === "rtl";
}

export interface StageWidth {
  /** On the stage: its width, less the handle's, is the room the frame has. */
  stageRef: (element: HTMLDivElement | null) => void;
  /** On the handle, so its width can be taken out of the room. */
  handleRef: (element: HTMLDivElement | null) => void;
  /** On the frame, whose height a scaled frame's box has to shrink to. */
  frameRef: (element: HTMLDivElement | null) => void;
  /** The width the reader chose, or `null` for "fill the column". */
  width: number | null;
  /** What the frame is laid out at, in pixels. */
  current: number;
  /** The room the column has, in pixels; 0 until measured. */
  available: number;
  /** The narrowest the frame goes; see `minWidth`. */
  min: number;
  /** The widest the frame goes: the column, or a laptop if that's wider. */
  max: number;
  /** Below 1 when `current` is wider than the column and drawn smaller. */
  scale: number;
  /** The frame's laid-out height, for the box a scaled frame sits in. */
  frameHeight: number;
  dragging: boolean;
  /**
   * True for a moment after a preset is picked, so the frame eases to it. A
   * drag, a key press or the window resizing moves it instantly: the edge
   * should stay under the pointer, and a step should land when pressed.
   */
  animating: boolean;
  /** Set a width, or `null` (or exactly the column's) for "Full". */
  setWidth: (next: number | null, options?: { animate?: boolean }) => void;
  handleProps: {
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (event: PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (event: PointerEvent<HTMLDivElement>) => void;
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  };
}

export function useStageWidth(): StageWidth {
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [handle, setHandle] = useState<HTMLDivElement | null>(null);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [available, setAvailable] = useState(0);
  const [frameHeight, setFrameHeight] = useState(0);
  const [width, setWidthState] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [animating, setAnimating] = useState(false);
  const drag = useRef<{ pointerId: number; x: number; width: number; rtl: boolean } | null>(null);

  // A layout effect, so the first paint after mount already has a number for
  // the readout rather than flashing "0px".
  useLayoutEffect(() => {
    if (!stage) return;
    const measure = () => {
      const room = stage.clientWidth - (handle?.offsetWidth ?? 0);
      setAvailable(Math.max(0, Math.floor(room)));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [stage, handle]);

  // The layout height, which a transform leaves alone: a scaled frame's box is
  // this times the scale, or the stage would keep the unscaled height.
  useLayoutEffect(() => {
    if (!frame) return;
    const measure = () => setFrameHeight(frame.offsetHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [frame]);

  // Longer than the transition (preview.module.css), so it is never cut short.
  useEffect(() => {
    if (!animating) return;
    const timer = setTimeout(() => setAnimating(false), 400);
    return () => clearTimeout(timer);
  }, [animating]);

  const min = minWidth(available);
  const max = Math.max(available, MAX_STAGE_WIDTH);
  const current = width ?? available;
  const scale = fitScale(current, available);

  const setWidth = useCallback(
    (next: number | null, options?: { animate?: boolean }) => {
      setAnimating(options?.animate ?? false);
      const clamped = next === null ? null : clampWidth(next, min, max);
      setWidthState(clamped === available ? null : clamped);
    },
    [available, min, max],
  );

  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      // Keeps the drag from selecting the text it passes over.
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.focus({ preventScroll: true });
      drag.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        width: current,
        rtl: isRtl(event.currentTarget),
      };
      setDragging(true);
    },
    [current],
  );

  // One to one, past the column too: there the handle stays at the column's
  // edge and the frame scales instead, and dragging back re-meets the handle
  // where it left it.
  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const start = drag.current;
      if (!start || start.pointerId !== event.pointerId) return;
      const dx = event.clientX - start.x;
      setWidth(start.width + (start.rtl ? -dx : dx));
    },
    [setWidth],
  );

  const endDrag = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
  }, []);

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Home") {
        setWidth(min);
      } else if (event.key === "End") {
        setWidth(max);
      } else {
        const direction = keyDirection(event.key, isRtl(event.currentTarget));
        if (!direction) return;
        const large = event.shiftKey || event.key === "PageUp" || event.key === "PageDown";
        setWidth(stepWidth(current, direction, large ? LARGE_STEP_REM : STEP_REM));
      }
      event.preventDefault();
    },
    [current, min, max, setWidth],
  );

  return {
    stageRef: setStage,
    handleRef: setHandle,
    frameRef: setFrame,
    width,
    current,
    available,
    min,
    max,
    scale,
    frameHeight,
    dragging,
    animating,
    setWidth,
    handleProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onKeyDown,
    },
  };
}
