/**
 * Angular's TestBed, compiling components at runtime in jsdom.
 *
 * `@angular/compiler` is imported for its side effect: it installs the JIT
 * compiler, which is what lets a `@Component` decorator become a real component
 * without an Angular build step. That is the whole reason this package needs no
 * Angular bundler plugin — see `vitest.config.ts`.
 */
import "@angular/compiler";
import { Input } from "@angular/core";
import {
  UioTableActions,
  UioTableExportMenu,
  UioTableScrollButtons,
  UioTableSearch,
  UioTableSortMenu,
} from "./lib/components/table-controls.js";
import { UioTableFilterAdd } from "./lib/components/table-filters.js";
import { UioTableSheetButton } from "./lib/components/table-sheets.js";
import { UioTableViewOptions } from "./lib/components/table-view-options.js";
import { getTestBed } from "@angular/core/testing";
import {
  BrowserTestingModule,
  platformBrowserTesting,
} from "@angular/platform-browser/testing";

getTestBed().initTestEnvironment(BrowserTestingModule, platformBrowserTesting());

/**
 * The toolbar parts' inputs, registered by hand.
 *
 * JIT registers no initializer-based input (`input()`), so an input the
 * package's own templates bind on one of its own parts never reaches it here:
 * the toolbar's `<ng-container uioTableFilterAdd iconOnly />` would come out as
 * the filter bar's text button. `@ui-organized/angular`'s specs patch the same
 * decorator for the same reason. Built, the package needs none of this; the
 * specs that import `dist/` see the real declarations.
 */

const SIGNAL_INPUTS: [{ prototype: object }, string[], string[]?][] = [
  [UioTableSearch, ["placeholder", "label"]],
  [UioTableScrollButtons, ["leftLabel", "rightLabel"]],
  [UioTableActions, ["actions"]],
  [UioTableSortMenu, ["label"]],
  [UioTableExportMenu, ["label"]],
  [UioTableViewOptions, ["label"]],
  [UioTableFilterAdd, ["label", "iconOnly"]],
  [UioTableSheetButton, ["sheet", "label", "icon", "count", "unit"], ["sheet", "label"]],
];
for (const [part, names, required = []] of SIGNAL_INPUTS) {
  for (const name of names) {
    Input({ isSignal: true, alias: name, required: required.includes(name) } as Input)(
      part.prototype,
      name,
    );
  }
}
