import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  COUNTDOWN_PARTS,
  countdownState,
  countdownTimerClass,
  startCountdown,
  type BlockCountdownData,
  type CountdownState,
  type CountdownTimerSize,
  type CountdownTimerVariant,
} from "@ui-organized/blocks-core";

export interface CountdownProps {
  /** When it ends, and the units it shows. */
  countdown: BlockCountdownData;
  /** The block's own class for the wrapper, such as `block-banner__countdown`. */
  className: string;
  /** The block's own class for the invisible timer that holds the place before mount. */
  placeholderClassName: string;
  /** How the block draws its timer, the placeholder and the running one alike. */
  timer: { size?: CountdownTimerSize; variant?: CountdownTimerVariant };
  /** Runs when the countdown reaches zero, or after mount when it already has. */
  onComplete?: () => void;
}

/** The library Timer's markup, drawn from what the countdown shows. */
function TimerView({ state, className }: { state: CountdownState; className: string }) {
  return (
    <div data-scope="timer" data-part="root" className={className}>
      <div
        role="timer"
        aria-label={state.label}
        aria-atomic="true"
        data-scope="timer"
        data-part="area"
        className="timer__area"
      >
        {state.units.map((unit, index) => (
          <Fragment key={unit.type}>
            {index > 0 && (
              <div
                aria-hidden="true"
                data-scope="timer"
                data-part="separator"
                className="timer__separator"
              >
                :
              </div>
            )}
            <div className="timer__segment">
              <div
                data-scope="timer"
                data-part="item"
                data-type={unit.type}
                style={{ "--value": unit.value } as CSSProperties}
                className="timer__value"
              >
                {unit.text}
              </div>
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

/**
 * A block's countdown, in the library Timer's markup and classes but on the
 * shared clock (`startCountdown`), which reads the date on every tick and
 * ends exactly at `to`.
 *
 * It reads the clock only once mounted: the server's markup and the first
 * render hold its place with an invisible timer at zero, so no time is
 * printed that the reader's clock then changes, and the running one arrives
 * at the same size. Once it ends, on arrival or by running out, it calls
 * `onComplete` once and renders nothing. A new `to` starts it again.
 */
export function Countdown({
  countdown,
  className,
  placeholderClassName,
  timer,
  onComplete,
}: CountdownProps) {
  const parts = countdown.parts ?? COUNTDOWN_PARTS;
  // The units by value, so a new array of the same units doesn't restart it.
  const units = parts.join(",");
  const [state, setState] = useState<CountdownState | null>(null);
  // The latest callback and units, so a new one each render doesn't restart the clock.
  const complete = useRef(onComplete);
  complete.current = onComplete;
  const latestParts = useRef(parts);
  latestParts.current = parts;

  useEffect(
    () =>
      startCountdown({
        to: countdown.to,
        parts: latestParts.current,
        onTick: setState,
        onComplete: () => complete.current?.(),
      }),
    [countdown.to, units],
  );

  if (state?.ended) return null;
  const timerClass = countdownTimerClass(timer.size, timer.variant);
  return (
    <div className={className}>
      {state === null ? (
        <span key="placeholder" className={placeholderClassName} aria-hidden="true">
          <TimerView state={countdownState(0, parts)} className={timerClass} />
        </span>
      ) : (
        <TimerView key="countdown" state={state} className={timerClass} />
      )}
    </div>
  );
}
