# @ui-organized/vue-table

The Vue data table for the ui-organized design system, built on
[`@ui-organized/table-core`](../table-core) — the same framework-free engine the
React, Svelte and Angular tables use. Same class names, same stylesheet, same token contract, no fork
of the logic.

## Stylesheets

The table's stylesheet goes after the component library's, once, at your app
entry. The snippets below import it inline for brevity; in an app, keep all of
these together in this order:

```ts
import "@ui-organized/tokens/variables.css";
import "@ui-organized/vue/styles";
import "@ui-organized/vue-table/styles"; // after the component styles
import "./styles/theme.css"; // your theme, last
```

## Three layers

| Layer        | What it is                                                   |
| ------------ | ------------------------------------------------------------ |
| 1 — headless | `useDataTable(options)` — the composable                     |
| 2 — parts    | `TableHeader`, `TableRow`, `TableToolbar`, `TableFilters`, … |
| 3 — wrapper  | `<DataTable>` — the whole table from a props object          |

## The composable

```vue
<script setup lang="ts">
import { useDataTable, provideTable, type TableColumn } from "@ui-organized/vue-table";
import "@ui-organized/vue-table/styles";

interface Member {
  id: string;
  name: string;
  role: string;
}

const props = defineProps<{ members: Member[] }>();

const columns: TableColumn<Member>[] = [
  { accessorKey: "name", header: "Name", meta: { primary: true, filter: true } },
  { accessorKey: "role", header: "Role", meta: { filter: { type: "enum" } } },
];

const table = useDataTable({
  get data() {
    return props.members;
  },
  columns,
  label: "Members",
  getRowId: (row) => row.id,
  selection: "multiple",
});
provideTable(table);
</script>
```

`useDataTable` takes the options object **reactively** — a component's `props` is
one, and that is the intended caller. Every option is read inside a `computed`,
so a reactive source updates the table and a plain object simply never changes.

Everything it returns that is derived is a `ComputedRef`; actions are plain
functions. A composable runs once, so anything that were a bare value would be a
snapshot of the first frame that silently never updates again.

## What is Vue's rather than React's

Two things in the port are written rather than translated, and both are in
`src/core`:

**`useDeferred`** stands in for React's `useDeferredValue`, which Vue has no
equivalent of. The table splits every expensive filter in two: the search string
and the condition list update urgently, so an input never lags a keystroke, while
the row-model pass they drive reads a deferred copy. Without the split, typing
"vinny" lands as "a". Vue has no priority scheduler, so the deferral is an idle
callback with a deadline — see the file's header for why idle rather than a
debounce.

**`useStore`** binds core's framework-free stores with `shallowRef` +
`onScopeDispose`, which is exactly what `table-core`'s `state.ts` predicted when
it chose that store shape.

## Scope

**Not in v1:** grouping and aggregation, expandable sub-rows, URL or
localStorage state persistence. Everything else the table does is listed under
[`@ui-organized/table-core`'s scope](../table-core#scope) — the behaviour lives
in the engine, so it is identical across all four adapters.

## Peer dependencies

`vue >= 3.5`, `@ui-organized/vue >= 6.3.0`.

## Token contract

`token-contract.json` ships with this package, at
`@ui-organized/vue-table/token-contract.json`: every CSS custom property the
table's stylesheet reads and doesn't define, generated from it, so it matches the
version you install. A theme must define them all. The components the table is
built from read the tokens in `@ui-organized/vue/token-contract.json`.

## License

Apache-2.0
