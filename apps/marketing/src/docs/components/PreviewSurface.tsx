/**
 * The stage a live component renders into.
 *
 * Three responsibilities beyond framing:
 *
 * 1. **`IconProvider`.** Storybook wraps every story in
 *    `<IconProvider library="lucide" style="outline" strokeAdjustment>`
 *    (`.storybook/preview.tsx`), and the stories assume it — without the same
 *    wrapper here every `icon="…"` prop renders nothing.
 * 2. **An error boundary.** These pages render 68 components' worth of real
 *    story code. One story that throws would otherwise blank the entire route,
 *    so a failure is contained to its own preview and reported in place.
 * 3. **A scan target.** `stageRef` exposes just the rendered component — not the
 *    frame or toolbar — for the accessibility checker and the vision filters.
 * 4. **Overlay containment**, opt-in via `containOverlays`. A Dialog that
 *    portals to `<body>` and covers the window is right in an app and useless in
 *    a docs panel: it hides the inspector describing it, and it renders outside
 *    `stageRef`, so the element tree and the axe run never see it. Contained, it
 *    renders in place inside the stage and every one of those follows.
 * 5. **A width the reader sets**, opt-in via `resizable`, for blocks: a handle
 *    on the stage's end edge, presets and a readout (see `stageWidth.ts`).
 */
import { Component, useId, type ReactNode, type Ref } from "react";
import { Button, IconProvider, SegmentedControl } from "@ui-organized/react";
import { PreviewOverlayProvider } from "@ui-organized/react/preview";
import type { PreviewLayout } from "../registry";
import { formatRem, useStageWidth, type StageWidth } from "./stageWidth";
import styles from "./preview.module.css";

class PreviewBoundary extends Component<
  { children: ReactNode; label: string },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className={styles.error} role="alert">
          <p className={styles.errorTitle}>"{this.props.label}" failed to render.</p>
          <pre className={styles.errorDetail}>{this.state.error.message}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

interface PreviewSurfaceProps {
  children: ReactNode;
  /** From the story's `parameters.layout`. */
  layout?: PreviewLayout;
  /** Controls above the stage — vision filter picker, reset, a11y toggle. */
  toolbar?: ReactNode;
  /** The rendered component only, for axe scans and vision filters. */
  stageRef?: Ref<HTMLDivElement>;
  /** A CSS `filter` value, e.g. `url(#docs-vision-protanopia)`. */
  visionFilter?: string;
  /** Named in the error message when a story throws. */
  label?: string;
  /**
   * Rendered inside the frame, below the stage — for a code block that belongs
   * to this preview rather than sitting near it. Sharing one frame is what makes
   * the snippet read as "the code for *this*" instead of a separate section a
   * reader has to associate by proximity.
   */
  footer?: ReactNode;
  /**
   * Render overlays (Dialog, Menu, Select's listbox, Toast…) inside this frame
   * rather than over the window. The Inspect view sets it; the Docs tab doesn't,
   * so its examples keep behaving the way they would in an application, unless
   * the story file sets `parameters.containOverlays` because it renders open.
   */
  containOverlays?: boolean;
  /**
   * Trade the contained frame's generous headroom for a shorter stage.
   *
   * The Inspect view reserves 28rem under a contained overlay because a menu
   * opens downward and must not run out of frame. The Usage tab's do/don't cards
   * are half that wide and shown two to a row, where the same reserve is mostly
   * empty space — and the overlays it stages are chosen to fit.
   */
  compact?: boolean;
  /**
   * Render the stage at a phone's width rather than the frame's. Components
   * that measure their container (DataTable's `responsive` cards) respond to it
   * the way they would on the device, which a viewport-wide media query could
   * not show inside a desktop page.
   */
  viewport?: PreviewViewport;
  /**
   * Let the reader set the stage's width: a handle on its end edge, presets
   * and a readout in the toolbar. For blocks, which lay out by container
   * queries, so the width of the stage is the width they respond to. Replaces
   * `viewport`.
   */
  resizable?: boolean;
  /** The story's full-screen view, linked from the toolbar. */
  fullScreenHref?: string;
}

export type PreviewViewport = "desktop" | "mobile";

/**
 * What a story renders inside: the error boundary, Storybook's `IconProvider`
 * and the overlay mode. Shared with the full-screen view, which renders the
 * same story with no frame around it.
 */
export function PreviewContent({
  children,
  label,
  containOverlays,
}: {
  children: ReactNode;
  label: string;
  containOverlays: boolean;
}) {
  return (
    <PreviewBoundary label={label}>
      <IconProvider library="lucide" style="outline" strokeAdjustment>
        <PreviewOverlayProvider contain={containOverlays}>{children}</PreviewOverlayProvider>
      </IconProvider>
    </PreviewBoundary>
  );
}

/**
 * The presets: a phone, a tablet held upright, a small laptop, and the whole
 * column. A block's breakpoints (30, 45 and 60rem) measure its content, inside
 * a 20px gutter that steps to 32px at 45rem, so 390 is below the first, 768
 * between the first and second, and 1024 exactly at the third. "Full" is the
 * column, which lands between the second and third at most window widths.
 */
const WIDTH_PRESETS = [
  { value: "390", label: "390", width: 390 },
  { value: "768", label: "768", width: 768 },
  { value: "1024", label: "1024", width: 1024 },
  { value: "full", label: "Full", width: null },
] as const;

export function PreviewSurface({
  children,
  layout = "padded",
  toolbar,
  stageRef,
  visionFilter,
  label = "This preview",
  footer,
  containOverlays = false,
  compact = false,
  viewport = "desktop",
  resizable = false,
  fullScreenHref,
}: PreviewSurfaceProps) {
  const stageWidth = useStageWidth();
  const frameId = useId();
  const sized = resizable ? stageWidth : undefined;

  const content = (
    // `data-preview-stage` is the boundary the page's prose typography stops
    // at (see content.module.css). An example renders inside `DocsProse`, so
    // without it `.prose li`, `.prose p` and friends style the component's own
    // markup — the Pagination row's `<li>`s picked up a bottom margin and
    // lifted the page buttons off the line they share with the row count
    // beside them.
    <div className={styles.stageInner} data-preview-stage ref={stageRef}>
      {/* Inside `stageRef`, so a contained overlay lands in the subtree the
          inspector and the axe run already scan. */}
      <PreviewContent label={label} containOverlays={containOverlays}>
        {children}
      </PreviewContent>
    </div>
  );

  const controls = sized ? (
    <>
      <WidthControls stage={sized} />
      {toolbar}
      {fullScreenHref && (
        <Button
          className={styles.toolbarSpacer}
          intent="ghost"
          size="sm"
          icon="external-link"
          href={fullScreenHref}
          target="_blank"
          rel="noopener"
          aria-label="Full screen (opens in a new tab)"
        >
          Full screen
        </Button>
      )}
    </>
  ) : (
    toolbar
  );

  return (
    <div
      className={styles.surface}
      data-contain-overlays={containOverlays || undefined}
      data-compact={compact || undefined}
    >
      {controls && <div className={styles.toolbar}>{controls}</div>}
      {/* The vision filter goes on the outer stage so it covers the padded
          area, but `stageRef` — the axe target and the inspection root — goes on
          the inner wrapper. Pointing them at the same element would put this
          layout `div` at the top of the element tree, so the inspector would
          open on docs-site scaffolding instead of the component. */}
      {sized ? (
        <div
          ref={sized.stageRef}
          className={styles.stage}
          data-layout={layout}
          data-viewport="resizable"
          data-dragging={sized.dragging || undefined}
          data-animating={sized.animating || undefined}
          style={visionFilter ? { filter: visionFilter } : undefined}
        >
          {/* The frame stands in for a browser window: the layout's padding
              goes inside it, as Storybook's does inside its canvas, so the
              width in the readout is the width the story lays out in. Its box
              is the frame as drawn: the same size, or scaled down to fit when
              the frame is wider than the column. */}
          <div
            className={styles.frameBox}
            data-measured={sized.available > 0 || undefined}
            style={frameBoxStyle(sized)}
          >
            <div
              id={frameId}
              ref={sized.frameRef}
              className={styles.frame}
              data-layout={layout}
              style={frameStyle(sized)}
            >
              {content}
            </div>
          </div>
          <div
            ref={sized.handleRef}
            className={styles.handle}
            role="separator"
            aria-orientation="vertical"
            aria-label="Preview width"
            aria-controls={frameId}
            aria-valuenow={sized.current}
            aria-valuemin={sized.min}
            aria-valuemax={sized.max}
            aria-valuetext={
              `${sized.current} pixels, ${formatRem(sized.current)}` +
              (sized.scale < 1 ? `, shown at ${Math.round(sized.scale * 100)}%` : "")
            }
            // A focusable separator with a value is a widget, the WAI-ARIA
            // window splitter; jsx-a11y's role table only knows the static one.
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            {...sized.handleProps}
          >
            <span className={styles.grip} aria-hidden="true" />
          </div>
        </div>
      ) : (
        <div
          className={styles.stage}
          data-layout={layout}
          data-viewport={viewport}
          style={visionFilter ? { filter: visionFilter } : undefined}
        >
          {content}
        </div>
      )}
      {footer && <div className={styles.footer}>{footer}</div>}
    </div>
  );
}

/**
 * Sized in pixels once the column is measured, "Full" included, so a preset
 * eases between any two widths. Before that the box fills the column.
 */
function frameBoxStyle({ available, current, scale, frameHeight }: StageWidth) {
  if (!available) return undefined;
  return {
    inlineSize: `${Math.min(current, available)}px`,
    // A transform leaves the layout box at full height; the box takes the
    // drawn one, so the stage isn't left with the unscaled height's gap.
    blockSize: scale < 1 && frameHeight ? `${frameHeight * scale}px` : undefined,
  };
}

function frameStyle({ available, current, scale }: StageWidth) {
  if (!available) return undefined;
  return {
    inlineSize: `${current}px`,
    transform: scale < 1 ? `scale(${scale})` : undefined,
  };
}

/** The presets and the readout, in the toolbar above a resizable stage. */
function WidthControls({ stage }: { stage: StageWidth }) {
  const { width, current, scale, setWidth } = stage;
  const selected =
    width === null ? "full" : (WIDTH_PRESETS.find((p) => p.width === width)?.value ?? "");

  return (
    <>
      <SegmentedControl
        aria-label="Preview width presets"
        size="sm"
        items={WIDTH_PRESETS.map(({ value, label }) => ({ value, label }))}
        value={selected}
        onValueChange={(value) =>
          setWidth(WIDTH_PRESETS.find((p) => p.value === value)?.width ?? null, {
            animate: true,
          })
        }
      />
      <span className={styles.readout}>
        {/* Spaces between the parts: the flex gap separates them on screen,
            but a screen reader reading the text would run them together. */}
        <span>{current ? `${current}px` : "–"}</span>{" "}
        {current > 0 && <span className={styles.readoutMuted}>{formatRem(current)}</span>}{" "}
        {/* Wider than the column, so drawn smaller. Said, or a reader would
            take the smaller type for the block's own. */}
        {scale < 1 && (
          <span className={styles.readoutMuted}>
            {Math.round(scale * 100)}
            {"% zoom"}
          </span>
        )}
      </span>
    </>
  );
}

/**
 * A story rendered as a still: no frame, no toolbar, overlays kept in place.
 *
 * For thumbnails (the section pages' cards), where the component is a picture
 * of itself. It keeps the three things a story needs to render at all, the
 * icon provider, the error boundary and overlay containment, and leaves the
 * caller to size it and to make it inert.
 */
export function PreviewThumbnail({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div data-preview-stage>
      <PreviewBoundary label={label}>
        <IconProvider library="lucide" style="outline" strokeAdjustment>
          <PreviewOverlayProvider contain>{children}</PreviewOverlayProvider>
        </IconProvider>
      </PreviewBoundary>
    </div>
  );
}
