import { useEffect, useRef, useState } from "react";
import { Timer, type TimerProps } from "@ui-organized/react";
import {
  COUNTDOWN_PARTS,
  countdownRemaining,
  type BlockCountdownData,
} from "@ui-organized/blocks-core";

export interface CountdownProps {
  /** When it ends, and the units it shows. */
  countdown: BlockCountdownData;
  /** The block's own class for the wrapper, such as `block-banner__countdown`. */
  className: string;
  /** The block's own class for the invisible Timer that holds the place before mount. */
  placeholderClassName: string;
  /** How the block draws its Timer, the placeholder and the running one alike. */
  timer: Pick<TimerProps, "size" | "variant">;
  /** Runs when the countdown reaches zero, or after mount when it already has. */
  onComplete?: () => void;
}

/**
 * A block's countdown, which reads the clock only once mounted: the server's
 * markup and the first render hold its place with an invisible Timer at zero,
 * never started, so no time is printed that the reader's clock then changes,
 * and the running Timer arrives at the same size. Ended on arrival, it calls
 * `onComplete` once and renders nothing.
 */
export function Countdown({
  countdown,
  className,
  placeholderClassName,
  timer,
  onComplete,
}: CountdownProps) {
  const parts = [...(countdown.parts ?? COUNTDOWN_PARTS)];
  const [startMs, setStartMs] = useState<number | null>(null);
  // The latest callback, so a new one each render doesn't restart the clock.
  const complete = useRef(onComplete);
  complete.current = onComplete;

  useEffect(() => {
    const remaining = countdownRemaining(countdown.to, Date.now());
    setStartMs(remaining);
    if (remaining === 0) complete.current?.();
  }, [countdown.to]);

  if (startMs === 0) return null;
  return (
    <div className={className}>
      {startMs === null ? (
        <span key="placeholder" className={placeholderClassName} aria-hidden="true">
          <Timer parts={parts} {...timer} />
        </span>
      ) : (
        <Timer
          key="countdown"
          countdown
          startMs={startMs}
          targetMs={0}
          autoStart
          parts={parts}
          {...timer}
          onComplete={() => complete.current?.()}
        />
      )}
    </div>
  );
}
