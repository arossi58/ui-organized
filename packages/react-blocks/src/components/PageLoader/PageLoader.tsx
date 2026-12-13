import { forwardRef, useEffect, useState, version } from "react";
import { Progress, Spinner } from "@ui-organized/react";
import {
  blockPageLoaderStyles,
  cx,
  pageLoaderShowsAtOnce,
  startPageLoaderDelay,
} from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import type { PageLoaderProps } from "./PageLoader.types.js";

/**
 * The `inert` attribute, written so that it reaches the element in React 18,
 * which passes an unknown attribute's string through and drops its `true`,
 * and in React 19, which knows it as a boolean and drops its empty string.
 */
const INERT: Record<string, unknown> = { inert: Number.parseInt(version, 10) >= 19 ? true : "" };

/**
 * What a route, or one region of it, shows while it loads: a spinner in the
 * middle of its area, or a bar along its top edge.
 *
 * The indicator is a status named by `label`, so a screen reader says it once
 * when it appears. With a `delay` it appears only if the load outlasts the
 * wait, and never in the server's markup. Wrapped round children, it lies
 * over them while it shows and marks them busy and inert; when the load ends
 * they stay mounted in the same place, so nothing they hold is lost.
 */
export const PageLoader = forwardRef<HTMLElement, PageLoaderProps>(function PageLoader(
  {
    variant = "spinner",
    loading = true,
    delay = 0,
    label = "Loading",
    showLabel = false,
    fill = false,
    children,
    render,
    className,
    ...props
  },
  ref,
) {
  // Whether this load's wait is over. It starts after mount only, so the
  // server's markup and the first render agree, and starts again whenever the
  // load or the delay changes.
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    if (!loading || !(delay > 0)) return;
    const stop = startPageLoaderDelay(delay, () => setWaited(true));
    return () => {
      stop();
      setWaited(false);
    };
  }, [loading, delay]);

  const wrapping = children != null;
  if (!loading && !wrapping) return null;
  const active = pageLoaderShowsAtOnce(loading, delay) || (loading && waited);

  return renderHost(
    "div",
    render,
    {
      ...props,
      className: cx(blockPageLoaderStyles({ variant, fill, wrapping, active }), className),
      ref: ref as never,
    },
    <>
      {wrapping && (
        <div
          className="block-page-loader__content"
          {...(active ? { "aria-busy": true, ...INERT } : {})}
        >
          {children}
        </div>
      )}
      {active && (
        <div
          className="block-page-loader__indicator"
          role="status"
          aria-label={variant === "spinner" && showLabel ? undefined : label}
        >
          {variant === "bar" ? (
            <div className="block-page-loader__bar" aria-hidden="true">
              <Progress size="sm" />
            </div>
          ) : (
            <>
              <Spinner size="xl" decorative />
              {showLabel && (
                <span className="block-page-loader__label text-default-body-medium">{label}</span>
              )}
            </>
          )}
        </div>
      )}
    </>,
  );
});
