<!--
  Test fixture: a page that holds TodoList's tasks in `$state` and takes each
  tick back into them, as the page in #373 does.
-->
<script lang="ts">
  import TodoList from "./components/TodoList/TodoList.svelte";
  import type { TodoListItem } from "./types.js";

  let { todos, onTick }: { todos: TodoListItem[]; onTick?: (id: string, completed: boolean) => void } =
    $props();
  // svelte-ignore state_referenced_locally
  let items = $state(todos.map((item) => ({ ...item })));
</script>

<TodoList
  title="Release checklist"
  {items}
  onItemCheckedChange={(id, completed) => {
    onTick?.(id, completed);
    items = items.map((item) => (item.id === id ? { ...item, completed } : item));
  }}
/>
