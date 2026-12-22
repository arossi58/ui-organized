<!--
  A company's open roles, grouped by department, with a filter to narrow them
  to one.

  Each department with an opening is a group: its name is a heading one level
  below the section's, with the number of openings beside it, over a list of
  jobs. A job's title is a heading one level below that; with a link, the
  title is the link, stretched over the whole row. After the filter changes, a
  polite live region says how many openings are left. React's Careers renders
  the same markup.
-->
<script lang="ts">
  import { Select, Tabs, Tag } from "@ui-organized/svelte";
  import {
    FILTER_ALL,
    blockCareersStyles,
    careersCount,
    careersFilter,
    cx,
    filterCountLabel,
    filterTabId,
    filterTabValue,
    groupCareers,
    resolveFilterId,
    type CareersGroup,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import { heldValue, keptValue } from "../../internal/held.svelte.js";
  import Section from "../Section/Section.svelte";
  import type { CareersJob, CareersProps } from "../../types.js";

  let {
    title,
    description,
    actions,
    headingLevel = 2,
    jobs,
    departments,
    otherLabel,
    align = "start",
    filter: filterProp = "tabs",
    allLabel,
    department = $bindable(),
    defaultDepartment = null,
    onDepartmentChange,
    filterLabel = "Department",
    resultsLabel = "Results: {count}",
    openingsLabel = "Openings: {count}",
    noJobs,
    footer,
    link,
    class: className,
    ...rest
  }: CareersProps = $props();

  // The department chosen, kept past a change to a spread caller's props.
  const kept = keptValue(() => department, (next) => (department = next));

  const below = (level: number) => Math.min(level + 1, 6);

  const titleId = $props.id();
  const hasTitle = $derived(title != null);
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  // One level under the section's title, or the section's own level without one.
  const groupLevel = $derived(hasTitle ? below(headingLevel) : headingLevel);

  // Drawn only while there is something to narrow, and narrowing only while drawn.
  const filter = $derived(careersFilter(filterProp, departments, jobs.length));
  // What is chosen before any is given or picked: read once, as React's
  // `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initialDepartment = defaultDepartment;
  const chosen = $derived(
    filter === "none"
      ? null
      : resolveFilterId(departments, kept.current !== undefined ? kept.current : initialDepartment),
  );
  const groups = $derived(groupCareers(jobs, departments, chosen));
  const count = $derived(careersCount(groups));

  function choose(value: string | number) {
    const next = filterTabId(departments, value);
    if (next === chosen) return;
    kept.current = next;
    onDepartmentChange?.(next);
  }

  // Said after a change, never on the first render: the region starts empty,
  // so a server render and the first client render agree.
  let announcement = $state("");
  // svelte-ignore state_referenced_locally
  let lastChosen = chosen;
  $effect(() => {
    const said = filterCountLabel(resultsLabel, count);
    if (lastChosen === chosen) return;
    lastChosen = chosen;
    announcement = said;
  });

  // The filter's first option shows every department. Departments go by position.
  const value = $derived(filterTabValue(departments, chosen));
  // The Tabs' or the Select's value: still the block's to decide, so a
  // department the caller holds stays chosen whatever is picked.
  const control = heldValue<string | number>(
    () => value,
    (next) => choose(next ?? FILTER_ALL),
  );
  const options = $derived([
    { value: FILTER_ALL, label: allLabel ?? "" },
    ...departments.map((entry, index) => ({ value: String(index), label: entry.label })),
  ]);
</script>

<!-- A job's row: the title, tags and description, then where and how. -->
{#snippet jobRow(job: CareersJob, level: number)}
  {@const linked = job.href != null}
  <li class={cx("block-careers__job", linked && "block-careers__job--linked")}>
    <div class="block-careers__main">
      <div class="block-careers__heading">
        <svelte:element this={`h${level}`} class="block-careers__title text-strong-body-large">
          {#if linked}
            <BlockLinkButton
              link={{ id: job.id, label: job.title, href: job.href, onClick: job.onClick }}
              render={link}
              class="block-careers__link"
            />
          {:else}
            {job.title}
          {/if}
        </svelte:element>
        {#if job.tags != null && job.tags.length > 0}
          <div class="block-careers__tags">
            {#each job.tags as tag, index (index)}
              <Tag variant="brand" appearance="subtle" shape="pill" size="sm">{tag}</Tag>
            {/each}
          </div>
        {/if}
      </div>
      {#if job.description != null}
        <p class="block-careers__description text-default-body-medium">{job.description}</p>
      {/if}
    </div>
    {#if job.location != null || job.type != null}
      <ul class="block-careers__facts text-default-body-medium">
        {#if job.location != null}
          <li class="block-careers__fact block-careers__fact--location">{job.location}</li>
        {/if}
        {#if job.type != null}
          <li class="block-careers__fact block-careers__fact--type">{job.type}</li>
        {/if}
      </ul>
    {/if}
  </li>
{/snippet}

<!-- A department: its name and how many openings it has, over its jobs. -->
{#snippet department_(group: CareersGroup<CareersJob>)}
  {@const label = group.id == null ? otherLabel : group.label}
  {@const headed = label != null}
  <!-- One level under the department's name, or at its level when it has none. -->
  {@const jobLevel = headed ? below(groupLevel) : groupLevel}
  <div class="block-careers__group">
    {#if headed}
      <div class="block-careers__group-header">
        <svelte:element
          this={`h${groupLevel}`}
          class="block-careers__department text-strong-heading-small"
        >
          {label}
        </svelte:element>
        <span class="block-careers__count">
          <Tag variant="neutral" appearance="subtle" shape="pill" size="sm" aria-hidden="true">
            {group.jobs.length}
          </Tag>
          <span class="block-careers__count-label">
            {filterCountLabel(openingsLabel, group.jobs.length)}
          </span>
        </span>
      </div>
    {/if}
    <ul class="block-careers__list">
      {#each group.jobs as job, index (job.id ?? index)}
        {@render jobRow(job, jobLevel)}
      {/each}
    </ul>
  </div>
{/snippet}

{#snippet openings()}
  {#if count > 0}
    <div class="block-careers__groups">
      {#each groups as group (group.id ?? "\u0000other")}
        {@render department_(group)}
      {/each}
    </div>
  {:else}
    <div class="block-careers__empty">{@render noJobs?.()}</div>
  {/if}
{/snippet}

<Section
  aria-labelledby={hasTitle && !named ? titleId : undefined}
  {...rest}
  class={cx(blockCareersStyles({ filter, align }), className)}
>
  <div class="block-careers__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {title} {description} {actions} {headingLevel} />
    {/if}
    <div class="block-careers__body">
      {#if filter === "tabs"}
        <!-- The chosen tab's panel holds the openings; the others are empty and
             hidden, so a job is in the page once. -->
        <Tabs
          class="block-careers__tabs"
          bind:value={control.get, control.set}
          tabs={options.map((option) => ({
            ...option,
            content: option.value === value ? openings : "",
          }))}
        />
      {/if}
      {#if filter === "select"}
        <div class="block-careers__controls">
          <div class="block-careers__filter">
            <Select
              label={filterLabel}
              {options}
              bind:value={() => String(control.get()), control.set}
            />
          </div>
        </div>
      {/if}
      {#if filter !== "none"}
        <p class="block-careers__status" role="status">{announcement}</p>
      {/if}
      {#if filter !== "tabs"}{@render openings()}{/if}
    </div>
    {#if footer}
      <div class="block-careers__footer">{@render footer()}</div>
    {/if}
  </div>
</Section>
