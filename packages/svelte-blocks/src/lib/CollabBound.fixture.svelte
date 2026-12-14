<!--
  Test fixture: Wave 6's bindable state (ChatPanel's `conversationId` and
  `draft`, TodoList's `filter`, EventCalendar's `view` and `date`, and
  OnboardingChecklist's `open`), each bound to the caller's own state, which
  it writes out beside them, with a button per value that sets it as a
  caller's own control would.
-->
<script lang="ts">
  import ChatPanel from "./components/ChatPanel/ChatPanel.svelte";
  import EventCalendar from "./components/EventCalendar/EventCalendar.svelte";
  import OnboardingChecklist from "./components/OnboardingChecklist/OnboardingChecklist.svelte";
  import TodoList from "./components/TodoList/TodoList.svelte";
  import type {
    ChatPanelConversation,
    EventCalendarEvent,
    EventCalendarView,
    OnboardingChecklistTask,
    TodoListFilter,
    TodoListItem,
  } from "./types.js";

  let {
    conversations,
    todos,
    events,
    tasks,
    formats,
  }: {
    conversations: ChatPanelConversation[];
    todos: TodoListItem[];
    events: EventCalendarEvent[];
    tasks: OnboardingChecklistTask[];
    formats: Record<string, any>;
  } = $props();

  let conversationId = $state<string | null | undefined>("c1");
  let draft = $state<string | undefined>("Hello");
  let filter = $state<TodoListFilter | undefined>("active");
  let view = $state<EventCalendarView | undefined>("week");
  let date = $state<string | undefined>("2026-03-11");
  let open = $state<boolean | undefined>(true);
</script>

<ChatPanel
  title="Messages"
  {conversations}
  messages={[]}
  composer={{ label: "Message", submitLabel: "Send" }}
  bind:conversationId
  bind:draft
/>
<TodoList
  title="Tasks"
  items={todos}
  filterLabels={{ all: "All", active: "Active", completed: "Done" }}
  bind:filter
/>
<EventCalendar
  title="Calendar"
  {events}
  {...formats as any}
  viewLabels={{ month: "Month", week: "Week", day: "Day", agenda: "Agenda" }}
  previousLabel="Previous"
  nextLabel="Next"
  bind:view
  bind:date
/>
<OnboardingChecklist title="Get started" {tasks} progressLabel={"{completed} of {total}"} bind:open />
<output data-bound="conversationId">{String(conversationId)}</output>
<output data-bound="draft">{String(draft)}</output>
<output data-bound="filter">{String(filter)}</output>
<output data-bound="view">{String(view)}</output>
<output data-bound="date">{String(date)}</output>
<output data-bound="open">{String(open)}</output>
<button type="button" data-set="conversationId" onclick={() => (conversationId = "c2")}>c2</button>
<button type="button" data-set="draft" onclick={() => (draft = "Set")}>Draft</button>
<button type="button" data-set="filter" onclick={() => (filter = "completed")}>Done</button>
<button type="button" data-set="view" onclick={() => (view = "agenda")}>Agenda</button>
<button type="button" data-set="date" onclick={() => (date = "2026-04-01")}>April</button>
<button type="button" data-set="open" onclick={() => (open = false)}>Close</button>
