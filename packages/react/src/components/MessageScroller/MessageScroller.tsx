import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { MESSAGE_SCROLLER_DEFAULTS, messageScrollerStyles } from "@ui-organized/core";
import { createStickToBottom, type StickToBottom } from "@ui-organized/core/chat";
import { Button } from "../Button/Button.js";
import { glyph } from "../../icons/glyph.js";
import type { MessageScrollerProps } from "./MessageScroller.types.js";
import "@ui-organized/core/components/MessageScroller/MessageScroller.css";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * A chat log that keeps to the newest message while the reader is there, and
 * shows a button back to it once they've scrolled away.
 */
export function MessageScroller({
  label = MESSAGE_SCROLLER_DEFAULTS.label,
  streaming = false,
  autoScroll = true,
  defaultPosition = "end",
  jumpLabel = MESSAGE_SCROLLER_DEFAULTS.jumpLabel,
  onAtEndChange,
  className,
  children,
  ...props
}: MessageScrollerProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<StickToBottom | null>(null);
  const onAtEndChangeRef = useRef(onAtEndChange);
  const [away, setAway] = useState(false);

  useEffect(() => {
    onAtEndChangeRef.current = onAtEndChange;
  });

  // Created once: `defaultPosition` is where the log opens, not a live setting.
  useIsomorphicLayoutEffect(() => {
    let atEnd = true;
    const engine = createStickToBottom({
      viewport: viewportRef.current!,
      content: contentRef.current,
      follow: autoScroll,
      initial: defaultPosition,
      onChange: (state) => {
        setAway(state.scrollable && !state.atEnd);
        if (state.atEnd !== atEnd) {
          atEnd = state.atEnd;
          onAtEndChangeRef.current?.(atEnd);
        }
      },
    });
    atEnd = engine.state.atEnd;
    setAway(engine.state.scrollable && !engine.state.atEnd);
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
  }, []);

  useEffect(() => {
    engineRef.current?.setFollow(autoScroll);
  }, [autoScroll]);

  // New children are laid out by now: keep to the end before they're painted,
  // rather than a frame later when the ResizeObserver reports them.
  useIsomorphicLayoutEffect(() => {
    engineRef.current?.update();
  });

  const jump = () => {
    engineRef.current?.scrollToEnd({ smooth: true });
    // The button hides once the log is back at its end; keep focus in the log.
    viewportRef.current?.focus({ preventScroll: true });
  };

  return (
    <div className={clsx(messageScrollerStyles(), className)} {...props}>
      <div
        ref={viewportRef}
        className="message-scroller__viewport"
        role="region"
        aria-label={label}
        tabIndex={0}
      >
        <div
          ref={contentRef}
          className="message-scroller__content"
          role="log"
          aria-relevant="additions"
          aria-busy={streaming || undefined}
        >
          {children}
        </div>
      </div>
      <div className="message-scroller__jump" data-active={away ? "true" : "false"}>
        <Button intent="secondary" size="sm" icon={glyph("chevron-down")} onClick={jump}>
          {jumpLabel}
        </Button>
      </div>
    </div>
  );
}
