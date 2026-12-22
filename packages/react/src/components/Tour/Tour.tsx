import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Tour as ArkTour, useTour, Portal } from "@ark-ui/react";
import { clsx } from "clsx";
import { Button } from "../Button/index.js";
import { Icon } from "../Icon/index.js";
import {
  defaultTourActions,
  observeDocumentHeight,
  scrollTourTargetIntoView,
  tourStyles,
} from "@ui-organized/core";
import type { TourProps } from "./Tour.types.js";
import "@ui-organized/core/components/Tour/Tour.css";
import { useContainedTourProps, useOverlayPortal } from "../../preview/useOverlayPortal.js";
import { glyph } from "../../icons/glyph.js";

const CLOSE_ICON_SIZE = 16;

export function Tour({
  steps,
  stepId,
  onStepChange,
  spotlightRadius,
  preventInteraction,
  closeOnInteractOutside,
  closeOnEscape,
  size,
  variant,
  showProgress = true,
  doneLabel = "Done",
  className,
}: TourProps) {
  const portal = useOverlayPortal();
  const contained = useContainedTourProps();

  /* Steps carry render data our card reads back; the machine only needs the
     shape it defines. Defaults are filled in here so a caller who writes only
     `{ id, title, description }` still gets a working row: Back and Next, or
     Back and Done on the last step, so the tour can be finished from its own
     buttons rather than only by closing it.

     `type` is defaulted for the same reason. TourStep documents it as "inferred
     from `target` when omitted", but the machine does no such inference — it
     rejects the step outright ("Step <id> has no target or type. At least one of
     those is required.") and the tour never opens. Chromium happened to swallow
     it; Firefox and WebKit surfaced it as a page error, which is how it was
     found. Doing the inference here is what makes the documented contract true,
     rather than pushing `type: "dialog"` onto every caller who wants the
     centred step the docs already promise them.

     An action's `action` is the same kind of promise: TourStepAction documents
     it as defaulting to "next", but zag treats a missing one as a custom action
     with no function, so `{ label: "Start" }` drew a button that did nothing. */
  const machineSteps = useMemo(
    () =>
      steps.map((step) => ({
        ...step,
        type: step.type ?? (step.target ? "tooltip" : ("dialog" as const)),
        actions: (step.actions ?? defaultTourActions(steps, step.id, doneLabel)).map((a) => ({
          ...a,
          action: a.action ?? "next",
        })),
      })),
    [steps, doneLabel],
  );

  /* Tour is the one Ark component whose Root takes no props: it takes the
     return value of `useTour`. Every other component (`ColorPicker.Root`,
     `TreeView.Root`, …) extends its `Use*Props` directly.

     Closing is reported from the status, not the step. Since zag 1.43 the
     machine no longer clears the step when a tour is dismissed or skipped, so
     `onStepChange` never heard the `null` that TourProps promises, and a
     caller's state kept a step the tour was no longer showing. Ark React
     reached that zag with 5.40; Svelte and Vue had it first. */
  const tour = useTour({
    steps: machineSteps,
    stepId,
    onStepChange: (details) => onStepChange?.(details.stepId),
    onStatusChange: (details) => {
      if (details.status === "dismissed" || details.status === "skipped") onStepChange?.(null);
    },
    spotlightRadius,
    preventInteraction,
    closeOnInteractOutside: closeOnInteractOutside ?? contained.closeOnInteractOutside,
    closeOnEscape,
    scrollToTargetFn: ({ target }) => scrollTourTargetIntoView(target),
  });

  /* The machine's `stepId` is a bindable seeded from the prop *once*, not a
     live controlled value — changing the prop after mount does not move the
     machine. Opening and navigating therefore have to be driven imperatively,
     which is what this effect does, so the public API can stay a declarative
     prop like every other component here.

     Closing is the asymmetry: the api exposes `start` and `setStep` but no
     programmatic close, so `stepId: null` cannot force one. The tour closes
     through its own dismiss and close affordances and reports it as
     `onStepChange(null)` — keep that wired to your state and the two stay in
     sync. See §7 of FIGMA-PARITY.md.

     It acts only when the prop changes, never on the machine's own changes.
     `tour` is a new object on every machine update, and closing updates the
     machine before the parent's `null` arrives: re-running then saw the old id
     on a closed tour and started it again, so no tour could ever be closed. */
  const appliedStepId = useRef<string | null>(null);
  /* …except across an unmount. StrictMode mounts every component twice in
     development, keeping its refs, and under React 19 the unmount between
     stops the machine: the second mount has to start it again, and with the
     step still recorded it never did (issue #211). Its own effect, with no
     dependencies, so it runs on unmount alone and never between the machine's
     updates, where it would reopen a tour that had just closed. */
  useEffect(
    () => () => {
      appliedStepId.current = null;
    },
    [],
  );
  useEffect(() => {
    if (stepId === appliedStepId.current) return;
    appliedStepId.current = stepId;
    if (stepId == null) return;
    if (!tour.isValidStep(stepId)) return;
    if (tour.open) {
      if (tour.step?.id !== stepId) tour.setStep(stepId);
    } else {
      tour.start(stepId);
    }
  }, [stepId, tour]);

  /* A tooltip step's backdrop spans the document, the space zag measures its
     cutout in; see `.tour__backdrop[data-type="tooltip"]` in Tour.css. Kept
     current while the tour is open, since the page can grow under it. */
  const [documentHeight, setDocumentHeight] = useState<number | null>(null);
  useEffect(() => {
    if (!tour.open) return;
    return observeDocumentHeight(setDocumentHeight);
  }, [tour.open]);
  const backdropStyle = useMemo(
    () =>
      documentHeight == null
        ? undefined
        : ({ "--tour-document-height": `${documentHeight}px` } as CSSProperties),
    [documentHeight],
  );

  /* The default Done takes Next's place, and its emphasis with it. A caller's
     own dismiss action keeps the secondary look it always had. */
  const defaulted = steps.find((step) => step.id === tour.step?.id)?.actions == null;

  return (
    <ArkTour.Root tour={tour}>
      <Portal {...portal}>
        <ArkTour.Backdrop className="tour__backdrop" style={backdropStyle} />
        <ArkTour.Spotlight className="tour__spotlight" />
        {/* The positioner className must stay a plain string literal — the
            overlay-stacking test scans for it. */}
        <ArkTour.Positioner className="tour__positioner">
          <ArkTour.Content className={clsx(tourStyles({ size, variant }), className)}>
            <ArkTour.Arrow className="tour__arrow">
              <ArkTour.ArrowTip className="tour__arrow-tip" />
            </ArkTour.Arrow>

            <div className="tour__header">
              <ArkTour.Title className="tour__title text-strong-body-large" />
              <ArkTour.CloseTrigger className="tour__close" aria-label="End tour">
                <Icon name={glyph("close")} size={CLOSE_ICON_SIZE} />
              </ArkTour.CloseTrigger>
            </div>

            <ArkTour.Description className="tour__description text-default-body-medium" />

            <div className="tour__footer">
              {showProgress && <ArkTour.ProgressText className="tour__progress" />}
              {/* `Actions` is a render-prop over the *current step's* action
                  list, not an element — it takes no className, so the row it
                  fills is a plain div here.

                  zag names next, prev and dismiss buttons "next step",
                  "previous step" and "close tour", and puts that after the
                  caller's attributes, so a Start or Done button was announced
                  as "next step" and voice control could not find it by what it
                  says (WCAG 2.5.3, label in name). The aria-label given here
                  wins the merge and repeats the visible label. */}
              <div className="tour__actions">
                <ArkTour.Actions>
                  {(actions) =>
                    actions.map((action) => (
                      <ArkTour.ActionTrigger
                        key={action.label}
                        action={action}
                        aria-label={action.label}
                        asChild
                      >
                        <Button
                          intent={
                            action.action === "next" || (defaulted && action.action === "dismiss")
                              ? "primary"
                              : "secondary"
                          }
                          size={size}
                          type="button"
                        >
                          {action.label}
                        </Button>
                      </ArkTour.ActionTrigger>
                    ))
                  }
                </ArkTour.Actions>
              </div>
            </div>
          </ArkTour.Content>
        </ArkTour.Positioner>
      </Portal>
    </ArkTour.Root>
  );
}
