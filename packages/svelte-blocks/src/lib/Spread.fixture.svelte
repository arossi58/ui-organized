<!--
  Test fixture: blocks given their props as a spread of a `$derived` object,
  as a wrapper component passes them, by a page that holds their data and
  feeds each callback back in (#261). None is given the state it keeps
  itself (AuthForm's `values`, TodoList's `filter`, FAQ's `open`, Pricing's
  `period`), which has to outlast any change to the spread.
-->
<script lang="ts">
  import AuthForm from "./components/AuthForm/AuthForm.svelte";
  import FAQ from "./components/FAQ/FAQ.svelte";
  import Pricing from "./components/Pricing/Pricing.svelte";
  import TodoList from "./components/TodoList/TodoList.svelte";
  import type { FAQItem, PricingPeriod, PricingTier, TodoListItem } from "./types.js";

  let {
    questions,
    periods,
    tiers,
    todos,
  }: {
    questions: FAQItem[];
    periods: PricingPeriod[];
    tiers: PricingTier[];
    todos: TodoListItem[];
  } = $props();

  // A sign-up the page sends, then answers with an error, as the issue's does.
  let status = $state<"idle" | "submitting" | "error" | "success">("idle");
  let errors = $state<Record<string, string> | undefined>();
  const auth = $derived({
    mode: "sign-up" as const,
    title: "Create your account",
    labels: { name: "Name", email: "Email", password: "Password" },
    submitLabel: "Create account",
    status,
    errors,
    onAuthSubmit: () => (status = "submitting"),
  });

  // The tasks are the page's, and it adds each one asked for.
  // svelte-ignore state_referenced_locally
  let items = $state<TodoListItem[]>(todos);
  const todo = $derived({
    title: "Tasks",
    items,
    add: { label: "New task", submitLabel: "Add" },
    filterLabels: { all: "All", active: "Active", completed: "Done" },
    onItemAdd: (label: string) => (items = [...items, { id: `t${items.length + 1}`, label }]),
  });

  // Props that change for some other reason of the page's.
  let renders = $state(0);
  const faq = $derived({ title: "Questions", items: questions, "data-renders": renders });
  const pricing = $derived({ title: "Plans", periods, tiers, "data-renders": renders });
</script>

<AuthForm {...auth} />
<TodoList {...todo} />
<FAQ {...faq} />
<Pricing {...pricing} />
<button
  type="button"
  data-set="answer"
  onclick={() => {
    status = "idle";
    errors = { email: "An account with this email already exists." };
  }}
>
  Answer
</button>
<button type="button" data-set="renders" onclick={() => renders++}>Render</button>
