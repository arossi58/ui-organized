# @ui-organized/angular-table

The Angular data table for the ui-organized design system, built on
[`@ui-organized/table-core`](../table-core) — the same framework-free engine the
React, Vue and Svelte tables use. Same class names, same stylesheet, same token
contract, no fork of the logic.

## Stylesheets

The table's stylesheet goes after the component library's, once, at your app
entry. The snippets below import it inline for brevity; in an app, keep all of
these together in this order:

```ts
import "@ui-organized/tokens/variables.css";
import "@angular/cdk/overlay-prebuilt.css";
import "@ui-organized/angular/styles.css";
import "@ui-organized/angular/overlay.css";
import "@ui-organized/angular-table/styles"; // after the component styles
import "./styles/theme.css"; // your theme, last
```

## Three layers

| Layer        | What it is                                                           |
| ------------ | -------------------------------------------------------------------- |
| 1 — headless | `createDataTable(options)` — signals, called in an injection context |
| 2 — parts    | `UioTableHeader`, `UioTableRow`, `UioTableToolbar`, …                |
| 3 — wrapper  | `<div uioDataTable>` — the whole table from its inputs               |

## Using it

```ts
import { Component, signal } from "@angular/core";
import { UioDataTable, type TableColumn } from "@ui-organized/angular-table";
import "@ui-organized/angular-table/styles";

interface Member {
  id: string;
  name: string;
  role: string;
}

const COLUMNS: TableColumn<Member>[] = [
  { accessorKey: "name", header: "Name", meta: { primary: true, filter: true } },
  { accessorKey: "role", header: "Role", meta: { filter: { type: "enum" } } },
];

@Component({
  selector: "app-members",
  standalone: true,
  imports: [UioDataTable],
  template: `
    <div
      uioDataTable
      [data]="members()"
      [columns]="columns"
      label="Members"
      [getRowId]="rowId"
      selection="multiple"
    ></div>
  `,
})
export class MembersPage {
  protected readonly members = signal<Member[]>([]);
  protected readonly columns = COLUMNS;
  protected readonly rowId = (row: Member) => row.id;
}
```

## Everything is an attribute directive

Every part selects on a real element — `div[uioTable]`, `thead[uioTableHeader]`,
`tbody[uioTableBody]`, `tr[uioTableRow]` — and none of them is a custom element.

That is not a style preference. HTML's table content model rejects unknown
elements inside `<table>`: a `<uio-table-row>` between `<tbody>` and `<tr>` is
parsed _out_ of the table and hoisted before it, so the table silently loses its
rows. An attribute directive adds no node at all, which is also what keeps this
package's DOM identical to React's under the parity gate.

Parts that render nothing in some states — the selection bar, the empty
toolbar — use `HostPresence` from `@ui-organized/angular` to take their own host
element out of the DOM. A React component returns `null`; an Angular host element
cannot.

## Composing your own toolbar

The toolbar's controls are parts too, written on an `<ng-container>`: each
renders exactly the elements React's does, with no host element of its own, so
they can go in any order with anything of yours between them. Like every part,
they find the table through `provideDataTable(() => createDataTable(…))` on a
component above them.

```html
<div uioTable>
  <div class="data-table__toolbar">
    <ng-container uioTableSearch placeholder="Find a member" />
    <ng-container uioTableScrollButtons />
    <div class="data-table__toolbar-spacer"></div>
    <button uioButton intent="primary" (click)="invite()">Invite</button>
    <ng-container uioTableSortMenu />
    <ng-container uioTableFilterAdd iconOnly />
    <ng-container uioTableExportMenu />
    <ng-container uioTableViewOptions />
  </div>
  <div uioTableViewport>…</div>
</div>
```

`UioTableSearch`, `UioTableScrollButtons`, `UioTableActions`, `UioTableSortMenu`,
`UioTableFilterAdd`, `UioTableExportMenu` and `UioTableViewOptions` take React's
props as inputs, less `className`, which has no element to go on.
`UioTableSheetButton` opens one of card mode's sheets and takes the sheet as
`[sheet]`, where React's is wrapped in the sheet's trigger. A part's markup is an
`<ng-template>` stamped where the `<ng-container>` is, as the CDK's
`TemplatePortal` does; `src/lib/core/render-in-place.ts` explains why. They were
inlined into `UioTableToolbar` before 6.4.1.

## What is Angular's rather than React's

Four things in the port are written rather than translated, all in `src/lib/core`:

**`element-props.ts`** stands in for JSX's prop spread, which Angular has no
equivalent of. Core's eleven prop builders return a bag whose _shape_ changes
between renders, not just its values, so `applyElementProps` diffs the previous
bag against the next one and removes what is gone. Numeric styles get `px`
appended, as React does — without it `width: 180` is not a length and every sized
column falls back to auto.

**`create-deferred.ts`** stands in for `useDeferredValue`. The search string and
the condition list update urgently so an input never lags a keystroke, while the
row-model pass they drive reads a deferred copy. Its initial value is resolved
lazily through `untracked`, because a required input has no value yet when the
factory runs.

**`create-data-table.ts`** seeds its four controlled states with `linkedSignal`
rather than `signal`, for the same reason: the factory is constructed before
Angular has set the required inputs, and reading one there is NG0950.

**`table-props-host.ts`** exists because a component cannot bind a host directive's
input to itself. Parts that need their own prop bag applied extend it instead.

## Scope

**Not in v1:** grouping and aggregation, expandable sub-rows, URL or
localStorage state persistence. Everything else the table does is listed under
[`@ui-organized/table-core`'s scope](../table-core#scope) — the behaviour lives
in the engine, so it is identical across all four adapters.

## Peer dependencies

`@angular/core >= 21`, `@angular/common >= 21`, `@angular/cdk >= 21`,
`@ui-organized/angular >= 6.3.0`.

If you build with Vite rather than the Angular CLI, you need the `style` resolve
condition for the CDK's overlay stylesheet — see
[`@ui-organized/angular`'s README](../angular#if-you-build-with-vite-rather-than-the-angular-cli).
`examples/angular-table-smoke` is a working consumer of exactly that setup.

## Token contract

`token-contract.json` ships with this package, at
`@ui-organized/angular-table/token-contract.json`: every CSS custom property the
table's stylesheet reads and doesn't define, generated from it, so it matches the
version you install. A theme must define them all. The components the table is
built from read the tokens in `@ui-organized/angular/token-contract.json`.

## License

Apache-2.0
