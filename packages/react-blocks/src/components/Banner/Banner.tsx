import { createElement, forwardRef, useEffect, useRef, useState } from "react";
import { Button, FeaturedIcon, Icon, internalGlyph as glyph, Timer } from "@ui-organized/react";
import {
  BANNER_COUNTDOWN_PARTS,
  bannerRemaining,
  blockBannerStyles,
  blockContainerStyles,
  blockToneAttributes,
  cx,
} from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import { blockLink } from "../../internal/link.js";
import type { BannerCountdown, BannerProps } from "./Banner.types.js";

interface CountdownProps {
  countdown: BannerCountdown;
  size: "sm" | "md";
  onComplete?: () => void;
}

/**
 * The countdown, which reads the clock only once mounted: the server's markup
 * and the first render hold its place with an invisible Timer at zero, never
 * started, so no time is printed that the reader's clock then changes, and the
 * running Timer arrives at the same size. Ended on arrival, it calls
 * `onComplete` once and renders nothing.
 */
function Countdown({ countdown, size, onComplete }: CountdownProps) {
  const parts = [...(countdown.parts ?? BANNER_COUNTDOWN_PARTS)];
  const [startMs, setStartMs] = useState<number | null>(null);
  // The latest callback, so a new one each render doesn't restart the clock.
  const complete = useRef(onComplete);
  complete.current = onComplete;

  useEffect(() => {
    const remaining = bannerRemaining(countdown.to, Date.now());
    setStartMs(remaining);
    if (remaining === 0) complete.current?.();
  }, [countdown.to]);

  if (startMs === 0) return null;
  return (
    <div className="block-banner__countdown">
      {startMs === null ? (
        <span key="placeholder" className="block-banner__placeholder" aria-hidden="true">
          <Timer parts={parts} size={size} />
        </span>
      ) : (
        <Timer
          key="countdown"
          countdown
          startMs={startMs}
          targetMs={0}
          autoStart
          parts={parts}
          size={size}
          onComplete={() => complete.current?.()}
        />
      )}
    </div>
  );
}

/**
 * A short announcement: a strip across the top of the page, a raised strip
 * floating over it, or a card between sections. A message with an optional
 * title, icon, link and countdown, and a button that dismisses it.
 *
 * Not a section: a region named "Announcement" (`regionLabel`), so a screen
 * reader can find it and skip it. Dismissed, it hides itself; remembering
 * that is the caller's, in `onDismiss`. Its countdown starts once the page
 * has loaded, so the server never renders a time the reader's clock changes.
 */
export const Banner = forwardRef<HTMLElement, BannerProps>(function Banner(
  {
    variant = "bar",
    tone = "default",
    title,
    message,
    icon,
    action,
    renderLink,
    dismissible = false,
    onDismiss,
    dismissLabel = "Dismiss",
    countdown,
    onCountdownComplete,
    width = "lg",
    headingLevel = 2,
    regionLabel = "Announcement",
    render,
    className,
    ...props
  },
  ref,
) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  const card = variant === "card";
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;

  const text = card ? (
    <>
      {title != null &&
        createElement(
          `h${headingLevel}`,
          { className: "block-banner__title text-strong-heading-small" },
          title,
        )}
      <p className="block-banner__message text-default-body-medium">{message}</p>
    </>
  ) : (
    // The icon sits in the sentence's first line, so the two never part.
    <p className="block-banner__message text-default-body-medium">
      {icon != null && (
        <span className="block-banner__icon">
          <Icon name={icon} size={20} />
        </span>
      )}
      {title != null && (
        <>
          <strong className="block-banner__title">{title}</strong>{" "}
        </>
      )}
      {message}
    </p>
  );

  return renderHost(
    "div",
    render,
    {
      ...props,
      role: "region",
      "aria-label": named ? props["aria-label"] : regionLabel,
      ...blockToneAttributes(tone === "brand" ? "default" : tone),
      className: cx(
        blockBannerStyles({ variant, tone, dismissible }),
        card && blockContainerStyles({ width }),
        className,
      ),
      ref: ref as never,
    },
    <div className="block-banner__panel">
      <div className="block-banner__content">
        {card && icon != null && (
          <span className="block-banner__icon">
            <FeaturedIcon icon={icon} size="md" />
          </span>
        )}
        <div className="block-banner__text">{text}</div>
        {countdown != null && (
          <Countdown
            countdown={countdown}
            size={card ? "md" : "sm"}
            onComplete={onCountdownComplete}
          />
        )}
        {action != null && (
          <div className="block-banner__action">
            {blockLink(action, renderLink, { intent: "link", size: card ? "md" : "sm" })}
          </div>
        )}
      </div>
      {dismissible && (
        <Button
          intent="ghost"
          size="sm"
          icon={glyph("close")}
          aria-label={dismissLabel}
          className="block-banner__dismiss"
          onClick={() => {
            setDismissed(true);
            onDismiss?.();
          }}
        />
      )}
    </div>,
  );
});
