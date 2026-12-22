<!--
  A guided walkthrough: a spotlight over the page and a card beside whatever it
  is pointing at. Everything it renders is portalled, so the tour has no DOM in
  place until it opens.
-->
<script lang="ts">
  import { Tour as ArkTour, useTour, Portal } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import {
    defaultTourActions,
    observeDocumentHeight,
    scrollTourTargetIntoView,
    tourStyles,
  } from "@ui-organized/core";
  import Button from "../Button/Button.svelte";
  import Icon from "../Icon/Icon.svelte";
  import type { TourProps } from "./Tour.types.js";
  import "@ui-organized/core/components/Tour/Tour.css";
  import { glyph } from "../../icons/glyph.js";

  const CLOSE_ICON_SIZE = 16;

  let {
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
    class: className,
  }: TourProps = $props();

  /* Steps carry render data our card reads back; the machine only needs the
     shape it defines. Defaults are filled in here so a caller who writes only
     `{ id, title, description }` still gets a working row: Back and Next, or
     Back and Done on the last step, so the tour can be finished from its own
     buttons rather than only by closing it.

     The machine fills in neither of the documented defaults below. A step with
     no `target` and no `type` makes it throw ("Step <id> has no target or
     type") and the tour never opens; and an action with no `action` is a custom
     action with no function, so `{ label: "Start" }` drew a button that did
     nothing. */
  const machineSteps = $derived(
    steps.map((step) => ({
      ...step,
      type: step.type ?? (step.target ? "tooltip" : ("dialog" as const)),
      actions: (step.actions ?? defaultTourActions(steps, step.id, doneLabel)).map((a) => ({
        ...a,
        action: a.action ?? ("next" as const),
      })),
    })),
  );

  /* Tour is the one Ark component whose Root takes no props: it takes the
     return value of `useTour`. Every other component (`ColorPicker.Root`,
     `TreeView.Root`, …) extends its `Use*Props` directly.

     Closing is reported from the status, not the step. Since zag 1.43 the
     machine no longer clears the step when a tour is dismissed or skipped, so
     `onStepChange` never heard the `null` that TourProps promises, and a
     caller's state kept a step the tour was no longer showing. */
  const tour = useTour(() => ({
    steps: machineSteps,
    stepId,
    onStepChange: (details) => onStepChange?.(details.stepId),
    onStatusChange: (details) => {
      if (details.status === "dismissed" || details.status === "skipped") onStepChange?.(null);
    },
    spotlightRadius,
    preventInteraction,
    closeOnInteractOutside,
    closeOnEscape,
    scrollToTargetFn: ({ target }) => scrollTourTargetIntoView(target),
  }));

  /* The machine's `stepId` is a bindable seeded from the prop *once*, not a
     live controlled value — changing the prop after mount does not move the
     machine. Opening and navigating therefore have to be driven imperatively,
     which is what this effect does, so the public API can stay a declarative
     prop like every other component here.

     Closing is the asymmetry: the api exposes `start` and `setStep` but no
     programmatic close, so `stepId: null` cannot force one. The tour closes
     through its own dismiss and close affordances and reports it as
     `onStepChange(null)` — keep that wired to your state and the two stay in
     sync.

     It acts only when the prop changes, never on the machine's own changes,
     which is why the machine is read untracked. Tracked, every Next or close
     re-ran it against a prop that had not caught up yet (or that the caller
     never updates), and it put the tour back on the prop's step: React had the
     same race, and its fix is the same.

     It drives the machine a microtask later, once Svelte has finished running
     effects. zag commits the step at once with `flushSync`, and Svelte 6
     ignores a `flushSync` called while effects are running (5.61 already warns
     about it in dev, as `flush_sync_ignored`), so starting the tour from in
     here would leave the step to land whenever the next update did. Being
     outside any effect, the microtask reads the machine untracked anyway. A
     change of prop or an unmount before it runs cancels it. */
  $effect(() => {
    const id = stepId;
    if (id == null) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const api = tour();
      if (!api.isValidStep(id)) return;
      if (api.open) {
        if (api.step?.id !== id) api.setStep(id);
      } else {
        api.start(id);
      }
    });
    return () => {
      cancelled = true;
    };
  });

  /* A tooltip step's backdrop spans the document, the space zag measures its
     cutout in; see `.tour__backdrop[data-type="tooltip"]` in Tour.css. Kept
     current while the tour is open, since the page can grow under it.

     The effect reads `open` through a derived, which tells its readers only
     when the value changes. `tour()` is a new object on every change to the
     machine, so an effect that read it directly re-ran on each one: it made a
     new observer about eight times a step, and a ResizeObserver that starts
     while the browser is still delivering others raised "ResizeObserver loop
     completed with undelivered notifications" on window. One per opening, like
     React's and Vue's. */
  const isOpen = $derived(tour().open);
  let documentHeight = $state<number | null>(null);
  $effect(() => {
    if (!isOpen) return;
    return observeDocumentHeight((height) => (documentHeight = height));
  });

  /* The default Done takes Next's place, and its emphasis with it. A caller's
     own dismiss action keeps the secondary look it always had. */
  const defaulted = $derived(steps.find((step) => step.id === tour().step?.id)?.actions == null);
</script>

<ArkTour.Root {tour}>
  <Portal>
    <ArkTour.Backdrop
      class="tour__backdrop"
      style={documentHeight == null ? undefined : `--tour-document-height: ${documentHeight}px`}
    />
    <ArkTour.Spotlight class="tour__spotlight" />
    <!--
      The positioner class must stay a plain string literal — the
      overlay-stacking test scans for it.
    -->
    <ArkTour.Positioner class="tour__positioner">
      <ArkTour.Content class={clsx(tourStyles({ size, variant }), className)}>
        <ArkTour.Arrow class="tour__arrow">
          <ArkTour.ArrowTip class="tour__arrow-tip" />
        </ArkTour.Arrow>

        <div class="tour__header">
          <ArkTour.Title class="tour__title text-strong-body-large" />
          <ArkTour.CloseTrigger class="tour__close" aria-label="End tour">
            <Icon name={glyph("close")} size={CLOSE_ICON_SIZE} />
          </ArkTour.CloseTrigger>
        </div>

        <ArkTour.Description class="tour__description text-default-body-medium" />

        <div class="tour__footer">
          {#if showProgress}
            <ArkTour.ProgressText class="tour__progress" />
          {/if}
          <!--
            `Actions` is a snippet over the *current step's* action list, not an
            element — it takes no class, so the row it fills is a plain div here.
          -->
          <div class="tour__actions">
            <ArkTour.Actions>
              {#snippet children(actions)}
                {#each actions() as action (action.label)}
                  <ArkTour.ActionTrigger {action}>
                    <!--
                      The button *is* the library Button, projected through Ark's
                      asChild so it inherits every interactive token instead of
                      restating them.

                      zag names next, prev, dismiss and skip buttons "next step",
                      "previous step", "close tour" and "skip tour", which hid
                      the visible label from voice control (WCAG 2.5.3, label in
                      name). The aria-label after the spread repeats the label.
                    -->
                    {#snippet asChild(props)}
                      <Button
                        intent={action.action === "next" || (defaulted && action.action === "dismiss")
                          ? "primary"
                          : "secondary"}
                        {size}
                        type="button"
                        {...props()}
                        aria-label={action.label}
                      >
                        {action.label}
                      </Button>
                    {/snippet}
                  </ArkTour.ActionTrigger>
                {/each}
              {/snippet}
            </ArkTour.Actions>
          </div>
        </div>
      </ArkTour.Content>
    </ArkTour.Positioner>
  </Portal>
</ArkTour.Root>
