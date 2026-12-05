<!--
  One step in a Trace. With children, its title opens and closes them, and a
  running step opens on its own until the reader takes over. React's TraceStep
  renders the same markup.
-->
<script lang="ts">
  import { Collapsible as ArkCollapsible } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import {
    TRACE_ICON_SIZE,
    TRACE_STEP_STATUS_LABELS,
    TRACE_TEXT_CLASS,
    traceStepOpen,
    traceStepStyles,
  } from "@ui-organized/core";
  import CollapsibleContent from "../Collapsible/CollapsibleContent.svelte";
  import CollapsibleTrigger from "../Collapsible/CollapsibleTrigger.svelte";
  import Icon from "../Icon/Icon.svelte";
  import Spinner from "../Spinner/Spinner.svelte";
  import { glyph } from "../../icons/glyph.js";
  import type { TraceStepProps } from "./Trace.types.js";
  import "@ui-organized/core/components/Collapsible/Collapsible.css";
  import "@ui-organized/core/components/Trace/Trace.css";

  let {
    status = "done",
    title,
    description,
    icon,
    statusLabel,
    open = $bindable(),
    defaultOpen = false,
    onOpenChange,
    children,
    class: className,
    ...rest
  }: TraceStepProps = $props();

  const CHECK = glyph("check");
  const ERROR = glyph("alert-circle");
  const CHEVRON = glyph("chevron-down");

  // The reader's own choice, once they've made one. Until then a running step
  // opens and a finished one closes.
  let userOpen = $state<boolean | null>(null);
  const rootClass = $derived(clsx(traceStepStyles({ status }), className));
  const resolved = $derived(open ?? traceStepOpen(status, userOpen, defaultOpen));
  const said = $derived(`, ${statusLabel ?? TRACE_STEP_STATUS_LABELS[status]}`);
</script>

{#snippet marker()}
  <span class="trace-step__marker" aria-hidden="true"
    ><span class="trace-step__glyph"
      >{#if status === "running"}<Spinner size="sm" decorative />{:else if status === "error"}<Icon
          name={ERROR}
          size={TRACE_ICON_SIZE}
        />{:else if icon}<Icon name={icon} size={TRACE_ICON_SIZE} />{:else if status === "pending"}<span
          class="trace-step__dot"
        ></span>{:else}<Icon name={CHECK} size={TRACE_ICON_SIZE} />{/if}</span
    ></span
  >
{/snippet}

{#snippet heading()}
  <span class={clsx("trace-step__title", TRACE_TEXT_CLASS.title)}
    >{title}<span class="trace-step__sr">{said}</span></span
  >
{/snippet}

{#snippet about()}
  {#if description != null}
    <p class={clsx("trace-step__description", TRACE_TEXT_CLASS.description)}>{description}</p>
  {/if}
{/snippet}

{#if children}
  <ArkCollapsible.Root
    open={resolved}
    onOpenChange={(details) => {
      userOpen = details.open;
      if (open !== undefined) open = details.open;
      onOpenChange?.(details.open);
    }}
  >
    {#snippet asChild(rootProps)}
      <li {...rest} {...rootProps({ class: rootClass })}>
        {@render marker()}
        <div class="trace-step__body">
          <CollapsibleTrigger class="trace-step__header"
            >{@render heading()}<Icon
              name={CHEVRON}
              size={TRACE_ICON_SIZE}
              class="trace-step__chevron"
            /></CollapsibleTrigger
          >
          {@render about()}
          <CollapsibleContent class="trace-step__panel">{@render children()}</CollapsibleContent>
        </div>
      </li>
    {/snippet}
  </ArkCollapsible.Root>
{:else}
  <li class={rootClass} {...rest}>
    {@render marker()}
    <div class="trace-step__body">
      <div class="trace-step__header">{@render heading()}</div>
      {@render about()}
    </div>
  </li>
{/if}
