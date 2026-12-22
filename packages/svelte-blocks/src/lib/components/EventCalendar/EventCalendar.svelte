<!--
  A calendar of events: a month grid, a week or a day of hours, or an agenda
  of the days that have events.

  It holds no events and reads no clock. The page passes the events, today's
  date and the time now, and formats every date and time the reader sees; the
  calendar places them, with blocks-core's date logic. Moving between months,
  weeks and days, or switching the view, is reported (`onDateChange`,
  `onViewChange`, `onRangeChange`) so the page can load what the new range
  needs.

  Every event and every day button is in the tab order, row by row in the
  month grid. There is no arrow-key grid navigation. React's EventCalendar
  renders the same markup.
-->
<script lang="ts" generics="Event extends EventCalendarEvent">
  import { untrack } from "svelte";
  import { Button, SegmentedControl, internalGlyph as glyph } from "@ui-organized/svelte";
  import {
    EVENT_CALENDAR_DEFAULTS,
    EVENT_CALENDAR_LABELS,
    EVENT_CALENDAR_VIEWS,
    blockEventCalendarStyles,
    blockHeadingLevelBelow,
    calendarAgendaDays,
    calendarColumns,
    calendarDatePart,
    calendarDayNumber,
    calendarEventName,
    calendarEventTime,
    calendarHours,
    calendarNowOffset,
    calendarRange,
    calendarSlot,
    calendarView,
    cx,
    eventsOnDay,
    formatCalendarMore,
    hasAllDayEvents,
    layoutDay,
    monthCellEvents,
    monthGrid,
    sameMonth,
    shiftCalendarDate,
    type CalendarDayEvent,
  } from "@ui-organized/blocks-core";
  import { announcement } from "../../internal/announce.svelte.js";
  import { heldValue, keptValue } from "../../internal/held.svelte.js";
  import type { EventCalendarEvent, EventCalendarProps, EventCalendarView } from "../../types.js";

  let {
    title,
    headingLevel = 2,
    actions,
    events,
    view = $bindable(),
    defaultView = "month",
    onViewChange,
    views = EVENT_CALENDAR_VIEWS as EventCalendarView[],
    viewLabels,
    viewLabel = EVENT_CALENDAR_LABELS.view,
    date = $bindable(),
    defaultDate,
    onDateChange,
    today,
    now,
    onRangeChange,
    previousLabel,
    nextLabel,
    todayLabel,
    formatTitle,
    formatWeekday,
    formatDay,
    formatTime,
    formatDayNumber = calendarDayNumber,
    weekStartsOn = EVENT_CALENDAR_DEFAULTS.weekStartsOn,
    dayStartHour = EVENT_CALENDAR_DEFAULTS.dayStartHour,
    dayEndHour = EVENT_CALENDAR_DEFAULTS.dayEndHour,
    onEventActivate,
    onSlotActivate,
    maxEventsPerDay = EVENT_CALENDAR_DEFAULTS.maxEventsPerDay,
    moreLabel = EVENT_CALENDAR_LABELS.more,
    onMoreActivate,
    eventLabel = EVENT_CALENDAR_LABELS.event,
    allDayLabel,
    noEventsLabel,
    continuedLabel = EVENT_CALENDAR_LABELS.continued,
    eventContent,
    as = "section",
    class: className,
    ...rest
  }: EventCalendarProps<Event> = $props();

  // The view and date moved to, kept past a change to a spread caller's props.
  const keptView = keptValue(() => view, (next) => (view = next));
  const keptDate = keptValue(() => date, (next) => (date = next));

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);

  // What the calendar starts with before any is given or chosen: read once,
  // as React's `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initialView = defaultView;
  // svelte-ignore state_referenced_locally
  const initialDate = defaultDate;

  // The views the switch offers: all four when given none, as `calendarView` reads it.
  const offered = $derived(
    views.length > 0 ? views : (EVENT_CALENDAR_VIEWS as EventCalendarView[]),
  );
  const shown = $derived(calendarView(keptView.current ?? initialView, views));
  const anchor = $derived(calendarDatePart(keptDate.current ?? initialDate ?? ""));
  const range = $derived(calendarRange(shown, anchor, weekStartsOn));
  const rangeTitle = $derived(formatTitle(range));
  const rangeKey = $derived(`${range.view}|${range.date}|${range.start}|${range.end}`);

  function changeView(next: EventCalendarView) {
    if (next === shown) return;
    keptView.current = next;
    onViewChange?.(next);
  }
  function changeDate(next: string) {
    if (next === anchor) return;
    keptDate.current = next;
    onDateChange?.(next);
  }
  // The switch's value: still the block's to decide, so a view the caller
  // holds stays shown whatever is picked.
  const picked = heldValue<string>(
    () => shown,
    (next) => {
      if (next != null) changeView(next as EventCalendarView);
    },
  );

  // Once on mount, then after each move: the page loads the events it needs.
  $effect(() => {
    void rangeKey;
    untrack(() => onRangeChange?.(range));
  });

  // The range's title, said after a move, never on the first render.
  const status = announcement(
    () => rangeKey,
    () => rangeTitle,
  );

  // A day's "more" replaces the month with that day: the button pressed is
  // gone, so focus goes to the heading that names what is now shown.
  let rangeEl: HTMLParagraphElement | undefined = $state();
  let focusRange = false;
  $effect(() => {
    void rangeKey;
    if (!focusRange) return;
    focusRange = false;
    rangeEl?.focus();
  });

  function openDay(day: string) {
    if (onMoreActivate) {
      onMoreActivate(day);
      return;
    }
    const toDay = offered.includes("day") && shown !== "day";
    // Only when the range moves: a flag left set would pull focus to the
    // heading on some later, unrelated move.
    if (!toDay && day === anchor) return;
    focusRange = true;
    if (toDay) changeView("day");
    changeDate(day);
  }

  const subLevel = $derived(blockHeadingLevelBelow(headingLevel));
  const todayDate = $derived(today != null ? calendarDatePart(today) : undefined);
  const nameOptions = $derived({
    eventLabel,
    allDayLabel,
    continuedLabel,
    formatTime,
    formatDay,
  });
</script>

<!--
  One event: a button when the page listens for `onEventActivate`, and a
  plain box otherwise. Its name is said once, in a visually hidden span; what
  is drawn (title, time, description, the page's extra) is hidden from
  assistive technology, so nothing is read twice.
-->
{#snippet calendarEvent(entry: CalendarDayEvent<Event>, time?: string, description?: boolean)}
  {@const event = entry.event}
  <!-- A button whenever it has a click handler: the element is the role. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <svelte:element
    this={onEventActivate ? "button" : "div"}
    type={onEventActivate ? "button" : undefined}
    class="block-event-calendar__event"
    data-color={event.color}
    data-all-day={entry.allDay ? "" : undefined}
    data-continues-before={entry.continuesBefore ? "" : undefined}
    data-continues-after={entry.continuesAfter ? "" : undefined}
    onclick={onEventActivate ? () => onEventActivate(event.id) : undefined}
  >
    <span class="block-event-calendar__event-name">{calendarEventName(entry, nameOptions)}</span>
    <span class="block-event-calendar__event-body" aria-hidden="true">
      <span class="block-event-calendar__event-title">{event.title}</span>
      {#if time != null}<span class="block-event-calendar__event-time">{time}</span>{/if}
      {#if description && event.description != null}
        <span class="block-event-calendar__event-description">{event.description}</span>
      {/if}
      {#if eventContent}
        <span class="block-event-calendar__event-extra">{@render eventContent(event)}</span>
      {/if}
    </span>
  </svelte:element>
{/snippet}

<!--
  A day's date: its full name said, its number drawn. A button that reports
  the day when the page listens for `onSlotActivate`, and text otherwise.
-->
{#snippet dayLabel(day: string, empty: boolean)}
  <!-- A button whenever it has a click handler: the element is the role. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <svelte:element
    this={onSlotActivate ? "button" : "span"}
    type={onSlotActivate ? "button" : undefined}
    class="block-event-calendar__day"
    aria-current={todayDate === day ? "date" : undefined}
    onclick={onSlotActivate ? () => onSlotActivate(day) : undefined}
  >
    <span class="block-event-calendar__day-name">
      {empty && noEventsLabel != null ? `${formatDay(day)}, ${noEventsLabel}` : formatDay(day)}
    </span>
    <span class="block-event-calendar__day-number" aria-hidden="true">{formatDayNumber(day)}</span>
  </svelte:element>
{/snippet}

{#snippet month()}
  {@const weeks = monthGrid(anchor, weekStartsOn)}
  <table class="block-event-calendar__month">
    <caption class="block-event-calendar__caption">{rangeTitle}</caption>
    <thead>
      <tr>
        {#each weeks[0]! as day (day)}
          <th scope="col" class="block-event-calendar__weekday">
            <span class="block-event-calendar__weekday-short" aria-hidden="true">
              {formatWeekday(day, "short")}
            </span>
            <span class="block-event-calendar__weekday-long">{formatWeekday(day, "long")}</span>
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each weeks as week (week[0])}
        <tr>
          {#each week as day (day)}
            {@const cell = monthCellEvents(events, day, maxEventsPerDay)}
            <td
              class="block-event-calendar__cell"
              data-outside={sameMonth(day, anchor) ? undefined : ""}
              data-today={todayDate === day ? "" : undefined}
            >
              {@render dayLabel(day, cell.shown.length === 0)}
              {#if cell.shown.length > 0}
                <ul class="block-event-calendar__events">
                  {#each cell.shown as entry (entry.event.id)}
                    <li class="block-event-calendar__item">
                      {@render calendarEvent(entry, calendarEventTime(entry, formatTime, "short"))}
                    </li>
                  {/each}
                </ul>
              {/if}
              {#if cell.more > 0}
                <button type="button" class="block-event-calendar__more" onclick={() => openDay(day)}>
                  {formatCalendarMore(moreLabel, cell.more)}<span
                    class="block-event-calendar__more-day">{`, ${formatDay(day)}`}</span
                  >
                </button>
              {/if}
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
{/snippet}

{#snippet time(hourly: "week" | "day")}
  {@const days = calendarColumns(hourly, anchor, weekStartsOn)}
  {@const hours = calendarHours(dayStartHour, dayEndHour)}
  {@const nowAt = now != null ? calendarNowOffset(now, dayStartHour, dayEndHour) : undefined}
  <div class="block-event-calendar__scroller">
    <div
      class="block-event-calendar__grid"
      style:--block-calendar-days={days.length}
      style:--block-calendar-hours={hours.length}
    >
      <div class="block-event-calendar__columns-head" aria-hidden="true">
        <span class="block-event-calendar__corner"></span>
        {#each days as day (day)}
          <span
            class="block-event-calendar__column-head"
            data-today={day === todayDate ? "" : undefined}
          >
            <span class="block-event-calendar__column-weekday">{formatWeekday(day, "short")}</span>
            <span class="block-event-calendar__column-number">{formatDayNumber(day)}</span>
          </span>
        {/each}
      </div>
      {#if hasAllDayEvents(events, days)}
        <div class="block-event-calendar__all-day">
          <span class="block-event-calendar__all-day-label" aria-hidden="true">{allDayLabel}</span>
          {#each days as day (day)}
            {@const entries = eventsOnDay(events, day).filter((entry) => entry.allDay)}
            <div class="block-event-calendar__all-day-day">
              {#if entries.length > 0}
                <ul class="block-event-calendar__events" aria-label={formatDay(day)}>
                  {#each entries as entry (entry.event.id)}
                    <li class="block-event-calendar__item">{@render calendarEvent(entry)}</li>
                  {/each}
                </ul>
              {/if}
            </div>
          {/each}
        </div>
      {/if}
      <div class="block-event-calendar__hours-body">
        <div class="block-event-calendar__hours" aria-hidden="true">
          {#each hours as hour, index (hour)}
            <span class="block-event-calendar__hour" style:--block-calendar-hour-index={index}>
              {formatTime(hour)}
            </span>
          {/each}
        </div>
        {#each days as day (day)}
          {@const placed = layoutDay(events, day, dayStartHour, dayEndHour)}
          {@const isToday = day === todayDate}
          <div
            role="group"
            aria-label={formatDay(day)}
            aria-current={isToday ? "date" : undefined}
            class="block-event-calendar__day-column"
            data-today={isToday ? "" : undefined}
          >
            {#if onSlotActivate != null}
              <div class="block-event-calendar__slots">
                {#each hours as hour (hour)}
                  <button
                    type="button"
                    class="block-event-calendar__slot"
                    aria-label={`${formatDay(day)}, ${formatTime(hour)}`}
                    onclick={() => onSlotActivate(calendarSlot(day, hour))}
                  ></button>
                {/each}
              </div>
            {/if}
            {#if placed.length > 0}
              <ol class="block-event-calendar__timed">
                {#each placed as place (place.event.id)}
                  <li
                    class="block-event-calendar__timed-item"
                    data-clipped-start={place.clippedStart ? "" : undefined}
                    data-clipped-end={place.clippedEnd ? "" : undefined}
                    style:--event-start={place.start}
                    style:--event-end={place.end}
                    style:--event-lane={place.lane}
                    style:--event-lanes={place.lanes}
                  >
                    {@render calendarEvent(place, calendarEventTime(place, formatTime, "range"), true)}
                  </li>
                {/each}
              </ol>
            {:else if noEventsLabel != null}
              <p class="block-event-calendar__none">{noEventsLabel}</p>
            {/if}
            {#if isToday && nowAt !== undefined}
              <span
                class="block-event-calendar__now"
                aria-hidden="true"
                style:--block-calendar-now={nowAt}
              ></span>
            {/if}
          </div>
        {/each}
      </div>
    </div>
  </div>
{/snippet}

{#snippet agenda()}
  {@const days = calendarAgendaDays(events, range)}
  {#if days.length === 0}
    {#if noEventsLabel != null}
      <p class="block-event-calendar__agenda-empty text-default-body-medium">{noEventsLabel}</p>
    {/if}
  {:else}
    <ol class="block-event-calendar__agenda">
      {#each days as day (day.date)}
        <li
          class="block-event-calendar__agenda-day"
          data-today={day.date === todayDate ? "" : undefined}
        >
          <svelte:element
            this={`h${subLevel}`}
            class="block-event-calendar__agenda-date text-strong-body-medium"
            aria-current={day.date === todayDate ? "date" : undefined}
          >
            {formatDay(day.date)}
          </svelte:element>
          <ul class="block-event-calendar__events">
            {#each day.events as entry (entry.event.id)}
              <li class="block-event-calendar__item">
                {@render calendarEvent(
                  entry,
                  entry.allDay ? allDayLabel : calendarEventTime(entry, formatTime, "range"),
                  true,
                )}
              </li>
            {/each}
          </ul>
        </li>
      {/each}
    </ol>
  {/if}
{/snippet}

<svelte:element
  this={as}
  aria-labelledby={named ? undefined : titleId}
  {...rest}
  class={cx(blockEventCalendarStyles({ view: shown }), className)}
>
  <div class="block-event-calendar__header">
    <div class="block-event-calendar__heading">
      <svelte:element
        this={`h${headingLevel}`}
        id={titleId}
        class="block-event-calendar__title text-strong-body-large"
      >
        {title}
      </svelte:element>
      <p
        bind:this={rangeEl}
        class="block-event-calendar__range text-strong-heading-small"
        tabindex="-1"
      >
        {rangeTitle}
      </p>
    </div>
    <div class="block-event-calendar__toolbar">
      <div class="block-event-calendar__nav">
        {#if today != null && todayLabel != null}
          <Button
            class="block-event-calendar__today"
            intent="secondary"
            size="sm"
            onclick={() => changeDate(calendarDatePart(today))}
          >
            {todayLabel}
          </Button>
        {/if}
        <Button
          class="block-event-calendar__previous"
          intent="ghost"
          size="sm"
          icon={glyph("chevron-left")}
          aria-label={previousLabel}
          onclick={() => changeDate(shiftCalendarDate(shown, anchor, -1))}
        />
        <Button
          class="block-event-calendar__next"
          intent="ghost"
          size="sm"
          icon={glyph("chevron-right")}
          aria-label={nextLabel}
          onclick={() => changeDate(shiftCalendarDate(shown, anchor, 1))}
        />
      </div>
      {#if offered.length > 1}
        <div class="block-event-calendar__views">
          <SegmentedControl
            size="sm"
            aria-label={viewLabel}
            items={offered.map((value) => ({ value, label: viewLabels[value] }))}
            bind:value={picked.get, picked.set}
          />
        </div>
      {/if}
      {#if actions}
        <div class="block-event-calendar__actions">{@render actions()}</div>
      {/if}
    </div>
  </div>
  <p class="block-event-calendar__status" role="status">{status.current}</p>
  <div class="block-event-calendar__body">
    {#if shown === "month"}
      {@render month()}
    {:else if shown === "agenda"}
      {@render agenda()}
    {:else}
      {@render time(shown)}
    {/if}
  </div>
</svelte:element>
