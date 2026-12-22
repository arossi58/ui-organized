<!--
  A form split into steps: an indicator of where the reader is, the current
  step's fields under its title, and buttons to go back and forwards.

  The content is a real form, so Enter in a field is the forward button. Only
  the current step is rendered. After each change focus moves to the new
  step's title, and a polite live region says which step it is. React's Wizard
  renders the same markup.
-->
<script lang="ts" generics="Step extends WizardStep">
  import { Button, Steps } from "@ui-organized/svelte";
  import {
    blockWizardStyles,
    cx,
    wizardCanGoTo,
    wizardIndex,
    wizardNext,
    wizardPrevious,
    wizardStepLabel,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import Section from "../Section/Section.svelte";
  import type { WizardProps, WizardStep } from "../../types.js";
  import { keptValue } from "../../internal/held.svelte.js";

  let {
    title,
    description,
    actions,
    headingLevel = 2,
    steps,
    stepContent,
    layout = "stacked",
    align = "start",
    step = $bindable(),
    defaultStep,
    onStepChange,
    validateStep,
    onWizardComplete,
    completing = false,
    backLabel,
    nextLabel,
    completeLabel,
    linear = true,
    stepLabel = "Step {current} of {total}",
    optionalLabel = "Optional",
    footer,
    class: className,
    ...rest
  }: WizardProps<Step> = $props();

  // The step reached, kept past a change to a spread caller's props.
  const kept = keptValue(() => step, (next) => (step = next));

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  // One level under the section's title, or the section's own level without one.
  const stepLevel = $derived(hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel);

  // The step shown before any is given or reached: read once, as React's
  // `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initial = defaultStep;
  const index = $derived(wizardIndex(steps, kept.current ?? initial));
  const current = $derived(steps[index]);
  const currentId = $derived(current?.id);
  const previous = $derived(wizardPrevious(steps, currentId));
  const next = $derived(wizardNext(steps, currentId));

  // A `validateStep` promise that hasn't answered yet.
  let pending = $state(false);
  const busy = $derived(pending || completing);

  // What a late answer is checked against: the wizard still being there (and,
  // through `currentId`, the step it was asked about still being the current
  // one).
  let mounted = true;
  $effect(() => () => {
    mounted = false;
  });

  function goTo(id: string) {
    if (id === currentId) return;
    kept.current = id;
    onStepChange?.(id);
  }

  /** Ask `validateStep` whether the current step may be left, then run `then`. */
  function leave(direction: "next" | "complete", then: () => void) {
    if (busy || currentId === undefined) return;
    const answer = validateStep ? validateStep(currentId, direction) : true;
    if (typeof answer === "boolean") {
      if (answer) then();
      return;
    }
    const asked = currentId;
    pending = true;
    answer
      .catch(() => false)
      .then((ok) => {
        if (!mounted) return;
        pending = false;
        if (ok && currentId === asked) then();
      });
  }

  function forward() {
    const to = next;
    if (to != null) leave("next", () => goTo(to));
    else leave("complete", () => onWizardComplete?.());
  }

  function back() {
    if (!busy && previous != null) goTo(previous);
  }

  /** A click on the indicator: back at once, forwards only past `validateStep`. */
  function jump(to: number) {
    const target = steps[to]?.id;
    if (busy || target === undefined || !wizardCanGoTo(steps, currentId, target, linear)) return;
    if (to < index) goTo(target);
    else leave("next", () => goTo(target));
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    forward();
  }

  // Said, and focused, after a change, never on the first render: the region
  // starts empty, so a server render and the first client render agree.
  let announcement = $state("");
  let heading: HTMLElement | undefined = $state();
  // svelte-ignore state_referenced_locally
  let lastStep = currentId;
  const total = $derived(steps.length);
  $effect(() => {
    const id = currentId;
    const currentTitle = current?.title;
    const said = `${wizardStepLabel(stepLabel, index + 1, total)}: ${currentTitle}`;
    if (lastStep === id) return;
    lastStep = id;
    if (currentTitle === undefined) return;
    announcement = said;
    heading?.focus();
  });

  // Steps has no way to say a step can't be reached, so the indicator's steps
  // that go nowhere are marked here: the current one never is (it is the
  // selected tab), and in a linear wizard nor is any step ahead.
  let indicator: HTMLDivElement | undefined = $state();
  $effect(() => {
    const at = index;
    const ahead = linear;
    void total;
    indicator?.querySelectorAll(".steps__trigger").forEach((trigger, position) => {
      if (ahead && position > at) trigger.setAttribute("aria-disabled", "true");
      else trigger.removeAttribute("aria-disabled");
    });
  });
</script>

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockWizardStyles({ layout, align, linear }), className)}
>
  <div class="block-wizard__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {title} {description} {actions} {headingLevel} />
    {/if}
    {#if current != null}
      <div class="block-wizard__body">
        <div bind:this={indicator} class="block-wizard__steps">
          <!--
            Controlled: the position is always the wizard's own, so a press the
            wizard refuses moves nothing. The setter is empty because Steps
            writes the pressed position back through its binding.
          -->
          <Steps
            steps={steps.map((entry) => ({
              title: entry.title,
              description: entry.optional ? optionalLabel : undefined,
            }))}
            bind:step={() => index, () => {}}
            onStepChange={jump}
            showContent={false}
          />
        </div>
        <form class="block-wizard__form" novalidate onsubmit={submit}>
          <div class="block-wizard__step">
            <svelte:element
              this={`h${stepLevel}`}
              bind:this={heading}
              tabindex="-1"
              class="block-wizard__step-title text-strong-heading-small"
            >
              {current.title}
            </svelte:element>
            {#if current.description != null}
              <p class="block-wizard__step-description text-default-body-medium">
                {current.description}
              </p>
            {/if}
          </div>
          {#key current.id}
            <div class="block-wizard__content">
              {#if stepContent}
                {@render stepContent(current, index)}
              {:else if typeof current.content === "function"}
                {@render current.content()}
              {:else}
                {current.content}
              {/if}
            </div>
          {/key}
          <div class="block-wizard__footer">
            {#if footer}
              <div class="block-wizard__extra">{@render footer()}</div>
            {/if}
            <div class="block-wizard__buttons">
              {#if previous != null}
                <Button type="button" intent="secondary" disabled={busy} onclick={back}>
                  {backLabel}
                </Button>
              {/if}
              <Button type="submit" intent="primary" loading={busy}>
                {next != null ? nextLabel : completeLabel}
              </Button>
            </div>
          </div>
        </form>
        <p class="block-wizard__status" role="status">{announcement}</p>
      </div>
    {/if}
  </div>
</Section>
