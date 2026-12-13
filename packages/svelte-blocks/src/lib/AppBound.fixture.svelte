<!--
  Test fixture: Wave 5's bindable state (AuthForm's `values`, DashboardPanel's
  `rangeValue`, and ResourcePage's `view`, `query` and `panel`), each bound to
  the caller's own state, which it writes out beside them. The page's own
  button opens ResourcePage's panels, as a caller's would.
-->
<script lang="ts">
  import AuthForm from "./components/AuthForm/AuthForm.svelte";
  import DashboardPanel from "./components/DashboardPanel/DashboardPanel.svelte";
  import ResourcePage from "./components/ResourcePage/ResourcePage.svelte";
  import type {
    BlockResourcePanel,
    DashboardPanelRange,
    ResourcePageView,
  } from "./types.js";

  let {
    range,
    views,
  }: { range: DashboardPanelRange; views: ResourcePageView[] } = $props();

  let values = $state<Record<string, string> | undefined>({ email: "a@b.co", password: "" });
  let rangeValue = $state<string | undefined>("30d");
  let view = $state<string | undefined>("unpaid");
  let query = $state<string | undefined>("acme");
  let panel = $state<BlockResourcePanel | undefined>("none");
</script>

{#snippet table()}<p data-slot="table">Rows</p>{/snippet}
{#snippet editContent()}<input data-slot="editContent" aria-label="Name" />{/snippet}
{#snippet actions()}
  <button type="button" data-open="edit" onclick={() => (panel = "edit")}>Edit</button>
  <button type="button" data-open="delete" onclick={() => (panel = "delete")}>Delete</button>
{/snippet}

<AuthForm
  mode="sign-in"
  title="Sign in"
  labels={{ email: "Email", password: "Password" }}
  submitLabel="Sign in"
  bind:values
/>
<DashboardPanel title="Revenue" {range} bind:rangeValue />
<ResourcePage
  title="Invoices"
  {views}
  search={{ label: "Search invoices" }}
  {table}
  {actions}
  {editContent}
  edit={{ title: "Edit invoice", submitLabel: "Save", cancelLabel: "Cancel" }}
  remove={{
    title: "Delete invoice?",
    description: "It can't be undone.",
    confirmLabel: "Delete",
    cancelLabel: "Keep it",
  }}
  bind:view
  bind:query
  bind:panel
/>
<output data-bound="values">{JSON.stringify(values)}</output>
<output data-bound="rangeValue">{String(rangeValue)}</output>
<output data-bound="view">{String(view)}</output>
<output data-bound="query">{String(query)}</output>
<output data-bound="panel">{String(panel)}</output>
<button
  type="button"
  data-set="values"
  onclick={() => (values = { email: "c@d.co", password: "hunter22" })}
>
  Values
</button>
<button type="button" data-set="rangeValue" onclick={() => (rangeValue = "7d")}>7d</button>
<button type="button" data-set="view" onclick={() => (view = "all")}>All</button>
<button type="button" data-set="panel" onclick={() => (panel = "none")}>Close</button>
