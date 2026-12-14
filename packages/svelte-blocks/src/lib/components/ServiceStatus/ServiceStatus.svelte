<!--
  The body of a public status page: an overall banner, each service with its
  state and its history as a row of ticks, then incidents and planned
  maintenance.

  A state is never shown by colour alone. Each service says its state in the
  page's own words (`stateLabels`) in a Tag with an icon, each tick is named
  by its label and says it again in a tooltip, and the legend puts a word
  beside every tick colour. A row of ticks is one stop in the tab order, with
  the arrow keys between its ticks. The block fetches nothing and works
  nothing out: every state, figure and date arrives as data. React's
  ServiceStatus renders the same markup.
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { Icon, internalGlyph as glyph, Tag } from "@ui-organized/svelte";
  import {
    SERVICE_STATE_ICONS,
    SERVICE_STATE_TONES,
    blockServiceOverallStyles,
    blockServiceStatusStyles,
    blockServiceSwatchStyles,
    cx,
    serviceHeadingLevels,
    serviceLegendShown,
    serviceLegendStates,
    type BlockServiceState,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import Section from "../Section/Section.svelte";
  import ServiceTicks from "./ServiceTicks.svelte";
  import type { ServiceStatusIncident, ServiceStatusProps } from "../../types.js";

  let {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    overall,
    services,
    servicesTitle,
    stateLabels,
    noDataLabel,
    incidents,
    incidentsTitle,
    noIncidents,
    maintenance,
    maintenanceTitle,
    legend,
    footer,
    class: className,
    ...rest
  }: ServiceStatusProps = $props();

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  const levels = $derived(serviceHeadingLevels(headingLevel, hasTitle));
</script>

<!-- A state in words, in its colour, beside its icon: never the colour alone. -->
{#snippet stateTag(state: BlockServiceState)}
  <Tag
    variant={SERVICE_STATE_TONES[state]}
    appearance="subtle"
    size="sm"
    icon={glyph(SERVICE_STATE_ICONS[state])}
  >
    {stateLabels[state]}
  </Tag>
{/snippet}

<!-- Incidents, or maintenance windows: a titled list, or the words for none. -->
{#snippet group(
  kind: "incidents" | "maintenance",
  groupTitle: string | undefined,
  items: ServiceStatusIncident[] | undefined,
  none: Snippet | undefined,
)}
  {@const any = items != null && items.length > 0}
  {@const itemLevel = levels.incident(groupTitle != null)}
  {#if any || none}
    <div class={`block-service-status__group block-service-status__group--${kind}`}>
      {#if groupTitle != null}
        <svelte:element
          this={`h${levels.group}`}
          class="block-service-status__group-title text-strong-heading-small"
        >
          {groupTitle}
        </svelte:element>
      {/if}
      {#if any}
        <ul class="block-service-status__incidents">
          {#each items ?? [] as incident (incident.id)}
            <li>
              <article class="block-service-status__incident">
                <div class="block-service-status__incident-head">
                  <svelte:element
                    this={`h${itemLevel}`}
                    class="block-service-status__incident-title text-strong-body-large"
                  >
                    {incident.title}
                  </svelte:element>
                  <div class="block-service-status__incident-tags">
                    {@render stateTag(incident.state)}
                    {#if incident.status != null}
                      <Tag variant="neutral" appearance="outline" size="sm">{incident.status}</Tag>
                    {/if}
                  </div>
                </div>
                {#if incident.services != null && incident.services.length > 0}
                  <p class="block-service-status__incident-services text-default-body-small">
                    {incident.services.join(", ")}
                  </p>
                {/if}
                {#if incident.updates.length > 0}
                  <!-- Timeline's entries: its list, marker and body. -->
                  <ol class="block-timeline__list">
                    {#each incident.updates as update, index (index)}
                      <li class="block-timeline__entry">
                        <div class="block-timeline__marker">
                          <span class="block-timeline__dot"></span>
                        </div>
                        <div class="block-timeline__body">
                          <time
                            class="block-timeline__date text-emphasis-body-small"
                            datetime={update.dateTime}
                          >
                            {update.date}
                          </time>
                          <p class="block-timeline__title text-strong-body-medium">
                            {update.status}
                          </p>
                          <p class="block-timeline__description text-default-body-medium">
                            {update.text}
                          </p>
                        </div>
                      </li>
                    {/each}
                  </ol>
                {/if}
              </article>
            </li>
          {/each}
        </ul>
      {:else}
        <div class="block-service-status__empty text-default-body-medium">{@render none?.()}</div>
      {/if}
    </div>
  {/if}
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockServiceStatusStyles(), className)}
>
  <div class="block-service-status__layout">
    {#if title != null}
      <BlockHeader {titleId} {eyebrow} {title} {description} {actions} {headingLevel} />
    {/if}
    {#if overall != null}
      <div class={blockServiceOverallStyles({ tone: SERVICE_STATE_TONES[overall.state] })}>
        <span class="block-service-status__overall-icon">
          <Icon name={glyph(SERVICE_STATE_ICONS[overall.state])} size={24} />
        </span>
        <div class="block-service-status__overall-text">
          <p class="block-service-status__overall-title text-strong-heading-small">
            {overall.title}
          </p>
          {#if overall.description != null}
            <p class="block-service-status__overall-description text-default-body-medium">
              {overall.description}
            </p>
          {/if}
        </div>
        {#if overall.updated != null}
          <p class="block-service-status__updated text-default-body-small">
            <time datetime={overall.updatedDateTime}>{overall.updated}</time>
          </p>
        {/if}
      </div>
    {/if}
    <div class="block-service-status__group block-service-status__group--services">
      {#if servicesTitle != null}
        <svelte:element
          this={`h${levels.group}`}
          class="block-service-status__group-title text-strong-heading-small"
        >
          {servicesTitle}
        </svelte:element>
      {/if}
      <ul class="block-service-status__services">
        {#each services as service (service.id)}
          <li class="block-service-status__service">
            <div class="block-service-status__service-head">
              <div class="block-service-status__service-text">
                <p class="block-service-status__service-name text-strong-body-large">
                  {service.name}
                </p>
                {#if service.description != null}
                  <p class="block-service-status__service-description text-default-body-small">
                    {service.description}
                  </p>
                {/if}
              </div>
              {@render stateTag(service.state)}
            </div>
            {#if service.ticks != null && service.ticks.length > 0}
              <ServiceTicks name={service.name} ticks={service.ticks} />
            {/if}
            {#if service.uptime != null}
              <p class="block-service-status__uptime text-default-body-small">{service.uptime}</p>
            {/if}
          </li>
        {/each}
      </ul>
      {#if serviceLegendShown(legend, services)}
        <ul class="block-service-status__legend text-default-body-small">
          {#each serviceLegendStates(services, noDataLabel != null) as state (state)}
            <li class="block-service-status__legend-item">
              <span class={blockServiceSwatchStyles({ state })} aria-hidden="true"></span>
              {state === "no-data" ? noDataLabel : stateLabels[state]}
            </li>
          {/each}
        </ul>
      {/if}
    </div>
    {@render group("incidents", incidentsTitle, incidents, noIncidents)}
    {@render group("maintenance", maintenanceTitle, maintenance, undefined)}
    {#if footer}
      <div class="block-service-status__footer">{@render footer()}</div>
    {/if}
  </div>
</Section>
