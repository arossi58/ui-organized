<!--
  The steps to get started, in a card: a title, a progress bar, and the tasks
  in order, each ticked off by the page (or by the reader, for a `checkable`
  one).

  The header folds the steps away (`collapsible`), and a close button reports
  `onDismiss` so the page can stop rendering it. By default only the first
  unfinished task shows its description and action; the rest show their
  titles, which open one at a time.

  It holds no progress of its own: every task's `completed` is the page's.
  React's OnboardingChecklist renders the same markup.
-->
<script lang="ts">
  import {
    Button,
    Card,
    Checkbox,
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
    Icon,
    Progress,
    internalGlyph as glyph,
  } from "@ui-organized/svelte";
  import {
    ONBOARDING_CHECKLIST_LABELS,
    blockHeadingLevelBelow,
    blockOnboardingChecklistStyles,
    cx,
    firstIncompleteTask,
    formatOnboardingProgress,
    onboardingComplete,
    onboardingOpenTask,
    onboardingProgress,
    type OnboardingOpenChoice,
  } from "@ui-organized/blocks-core";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import { heldValue, keptValue } from "../../internal/held.svelte.js";
  import type { OnboardingChecklistProps, OnboardingChecklistTask } from "../../types.js";

  let {
    title,
    headingLevel = 3,
    description,
    tasks,
    progressLabel,
    onTaskAction,
    onTaskCheckedChange,
    completedLabel = ONBOARDING_CHECKLIST_LABELS.completed,
    incompleteLabel = ONBOARDING_CHECKLIST_LABELS.incomplete,
    collapsible = true,
    open = $bindable(),
    defaultOpen = true,
    onOpenChange,
    toggleLabel = ONBOARDING_CHECKLIST_LABELS.toggle,
    dismissLabel,
    onDismiss,
    complete,
    footer,
    expandFirstIncomplete = true,
    link,
    as = "section",
    class: className,
    ...rest
  }: OnboardingChecklistProps = $props();

  // Whether the checklist is open, kept past a change to a spread caller's props.
  const kept = keptValue(() => open, (next) => (open = next));

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);

  const progress = $derived(onboardingProgress(tasks));
  const done = $derived(onboardingComplete(tasks));
  let choice = $state<OnboardingOpenChoice | null>(null);
  const openTask = $derived(expandFirstIncomplete ? onboardingOpenTask(tasks, choice) : null);
  const anchor = $derived(firstIncompleteTask(tasks)?.id);
  const taskLevel = $derived(blockHeadingLevelBelow(headingLevel));

  function changeOpen(next: boolean) {
    kept.current = next;
    onOpenChange?.(next);
  }
</script>

{#snippet titleText()}
  <span id={titleId} class="block-onboarding-checklist__title-text">{title}</span>
{/snippet}

{#snippet header()}
  <div class="block-onboarding-checklist__header">
    <div class="block-onboarding-checklist__heading">
      <svelte:element
        this={`h${headingLevel}`}
        class="block-onboarding-checklist__title text-strong-body-large"
      >
        {#if collapsible}
          <CollapsibleTrigger>
            {#snippet asChild(props)}
              <button type="button" class="block-onboarding-checklist__toggle" {...props()}>
                {@render titleText()}
                <span class="block-onboarding-checklist__toggle-label">{toggleLabel}</span>
                <Icon
                  name={glyph("chevron-down")}
                  size={20}
                  class="block-onboarding-checklist__chevron"
                />
              </button>
            {/snippet}
          </CollapsibleTrigger>
        {:else}
          {@render titleText()}
        {/if}
      </svelte:element>
      {#if description != null}
        <div class="block-onboarding-checklist__description text-default-body-small">
          {description}
        </div>
      {/if}
    </div>
    {#if dismissLabel != null}
      <Button
        class="block-onboarding-checklist__dismiss"
        intent="ghost"
        size="sm"
        icon={glyph("close")}
        aria-label={dismissLabel}
        onclick={() => onDismiss?.()}
      />
    {/if}
  </div>
{/snippet}

{#snippet progressBar()}
  <div class="block-onboarding-checklist__progress">
    <Progress
      size="sm"
      variant={done ? "success" : "default"}
      value={progress.percent}
      label={formatOnboardingProgress(progressLabel, progress)}
    />
  </div>
{/snippet}

<!-- One task: its state, its title, and (when shown) its description and action. -->
{#snippet task(item: OnboardingChecklistTask)}
  {@const completed = item.completed === true}
  {@const hasDetail = item.description != null || item.actionLabel != null}
  {#snippet marker()}
    <div class="block-onboarding-checklist__marker">
      {#if item.checkable}
        <!-- The page decides whether a task is done (`heldValue`): the
             Checkbox keeps a copy of its own once pressed, which would
             otherwise stay ticked when the page doesn't tick the task. -->
        {@const ticked = heldValue<boolean>(
          () => completed,
          (next) => onTaskCheckedChange?.(item.id, next === true),
        )}
        <Checkbox
          class="block-onboarding-checklist__checkbox"
          aria-label={item.title}
          bind:checked={ticked.get, ticked.set}
        />
      {:else}
        {#if completed}
          <span class="block-onboarding-checklist__check" aria-hidden="true">
            <Icon name={glyph("check")} size={14} />
          </span>
        {:else}
          <span class="block-onboarding-checklist__dot" aria-hidden="true"></span>
        {/if}
        <span class="block-onboarding-checklist__state">
          {completed ? completedLabel : incompleteLabel}
        </span>
      {/if}
    </div>
  {/snippet}
  {#snippet detail()}
    {#if item.description != null}
      <div class="block-onboarding-checklist__task-description text-default-body-small">
        {item.description}
      </div>
    {/if}
    {#if item.actionLabel != null}
      <div class="block-onboarding-checklist__task-action">
        {#if item.href != null}
          <BlockLinkButton
            link={{ label: item.actionLabel, href: item.href }}
            render={link}
            intent={completed ? "secondary" : "primary"}
            size="sm"
          />
        {:else}
          <Button
            intent={completed ? "secondary" : "primary"}
            size="sm"
            onclick={() => onTaskAction?.(item.id)}
          >
            {item.actionLabel}
          </Button>
        {/if}
      </div>
    {/if}
  {/snippet}
  <li class="block-onboarding-checklist__task" data-completed={completed ? "" : undefined}>
    {#if expandFirstIncomplete && hasDetail}
      <Collapsible
        class="block-onboarding-checklist__task-inner"
        open={openTask === item.id}
        onOpenChange={(next) => (choice = { id: next ? item.id : null, anchor })}
      >
        {@render marker()}
        <div class="block-onboarding-checklist__task-main">
          <svelte:element
            this={`h${taskLevel}`}
            class="block-onboarding-checklist__task-title text-emphasis-body-medium"
          >
            <CollapsibleTrigger>
              {#snippet asChild(props)}
                <button type="button" class="block-onboarding-checklist__task-toggle" {...props()}>
                  {item.title}
                </button>
              {/snippet}
            </CollapsibleTrigger>
          </svelte:element>
          <CollapsibleContent class="block-onboarding-checklist__task-panel">
            <div class="block-onboarding-checklist__task-body">{@render detail()}</div>
          </CollapsibleContent>
        </div>
      </Collapsible>
    {:else}
      <div class="block-onboarding-checklist__task-inner">
        {@render marker()}
        <div class="block-onboarding-checklist__task-main">
          <svelte:element
            this={`h${taskLevel}`}
            class="block-onboarding-checklist__task-title text-emphasis-body-medium"
          >
            {item.title}
          </svelte:element>
          {#if hasDetail}
            <div class="block-onboarding-checklist__task-body">{@render detail()}</div>
          {/if}
        </div>
      </div>
    {/if}
  </li>
{/snippet}

{#snippet body()}
  <div class="block-onboarding-checklist__body">
    {#if done && complete}
      <div class="block-onboarding-checklist__complete">{@render complete()}</div>
    {:else if tasks.length > 0}
      <ol class="block-onboarding-checklist__tasks">
        {#each tasks as item (item.id)}
          {@render task(item)}
        {/each}
      </ol>
    {/if}
    {#if footer}
      <div class="block-onboarding-checklist__footer">{@render footer()}</div>
    {/if}
  </div>
{/snippet}

<svelte:element
  this={as}
  aria-labelledby={named ? undefined : titleId}
  {...rest}
  class={cx(blockOnboardingChecklistStyles({ complete: done, collapsible }), className)}
>
  <Card padding="none" class="block-onboarding-checklist__card">
    {#if collapsible}
      <!-- Not `defaultOpen` beside `open`: zag's first render reads
           `defaultOpen` when both are given, so a closed controlled checklist
           would render open. -->
      <Collapsible
        class="block-onboarding-checklist__collapsible"
        open={kept.current}
        defaultOpen={kept.current === undefined ? defaultOpen : undefined}
        onOpenChange={changeOpen}
      >
        {@render header()}
        {@render progressBar()}
        <CollapsibleContent class="block-onboarding-checklist__panel">
          {@render body()}
        </CollapsibleContent>
      </Collapsible>
    {:else}
      {@render header()}
      {@render progressBar()}
      {@render body()}
    {/if}
  </Card>
</svelte:element>
