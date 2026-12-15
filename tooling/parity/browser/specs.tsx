import { useEffect, useState } from "react";
import type { ComponentType, ReactElement } from "react";
import {
  Menu as RMenu,
  MenuTrigger as RMenuTrigger,
  MenuContent as RMenuContent,
  MenuGroup as RMenuGroup,
  MenuGroupLabel as RMenuGroupLabel,
  MenuCheckboxItem as RMenuCheckboxItem,
  MenuRadioGroup as RMenuRadioGroup,
  MenuRadioItem as RMenuRadioItem,
  ToastProvider as RToastProvider,
  useToastManager as useReactToastManager,
  Dialog as RDialog,
  DialogTrigger as RDialogTrigger,
  DialogContent as RDialogContent,
  DialogTitle as RDialogTitle,
  Select as RSelect,
  Combobox as RCombobox,
  CommandMenu as RCommandMenu,
  Tour as RTour,
  type ToastOptions as ReactToastOptions,
} from "@ui-organized/react";
import { SPECS } from "../src/cases/index.js";
import ToastFixture from "./fixtures/ToastFixture.svelte";
import VueToastFixture from "./fixtures/vue/ToastFixture.vue";
import SelectInDialogFixture from "./fixtures/SelectInDialogFixture.svelte";
import VueSelectInDialogFixture from "./fixtures/vue/SelectInDialogFixture.vue";
import MenuOptionsFixture from "./fixtures/MenuOptionsFixture.svelte";
import VueMenuOptionsFixture from "./fixtures/vue/MenuOptionsFixture.vue";
import ComboboxAsyncFixture from "./fixtures/ComboboxAsyncFixture.svelte";
import VueComboboxAsyncFixture from "./fixtures/vue/ComboboxAsyncFixture.vue";
import { OPTIONS_ARRIVE_AFTER } from "./fixtures/comboboxAsync.js";
import CommandMenuFixture from "./fixtures/CommandMenuFixture.svelte";
import VueCommandMenuFixture from "./fixtures/vue/CommandMenuFixture.vue";
import TourAnchoredFixture from "./fixtures/TourAnchoredFixture.svelte";
import VueTourAnchoredFixture from "./fixtures/vue/TourAnchoredFixture.vue";
import { TOUR_ANCHORED_STEPS } from "./fixtures/tourAnchored.js";
import { BarChart as RBarChart, LineChart as RLineChart } from "@ui-organized/react-charts";
import LinkedChartsFixture from "./fixtures/LinkedChartsFixture.svelte";
import VueLinkedChartsFixture from "./fixtures/vue/LinkedChartsFixture.vue";
import { LINKED_BARS, LINKED_LINE } from "./fixtures/linkedCharts.js";

/**
 * What the harness pages can mount.
 *
 * Mostly the SSR gate's own specs, reused rather than restated: a browser
 * scenario differs from a static one in what is *done* to the component, not in
 * what is rendered, and keeping two parallel component lists in step by hand is
 * exactly the kind of drift this package exists to catch.
 *
 * The extras below are the states static rendering cannot reach at all.
 */
export interface BrowserSpec {
  react: (props: Record<string, any>) => ReactElement;
  /**
   * Optional, because tier-1 is not the same list in every library. Alert is in
   * React's, Vue's and Angular's and not in Svelte's, so for that one library
   * there is nothing to compare rather than something failing. A scenario for
   * such a component declares the absence with a `skip` entry, which has to
   * state a reason.
   */
  svelte?: ComponentType<any>;
  vue?: ComponentType<any>;
  angular?: unknown;
}

/**
 * A toast exists only once something creates it, so the fixture is a button
 * rather than a component with props — there is no such thing as a statically
 * rendered toast to compare.
 */
function ReactToastFixture({ toasts = [] }: { toasts?: ReactToastOptions[] }) {
  const toast = useReactToastManager();
  return (
    <RToastProvider>
      <button id="fire" onClick={() => toasts.forEach((t) => toast.add(t))}>
        Fire
      </button>
    </RToastProvider>
  );
}

/**
 * A Select inside a Dialog: two portalled surfaces at once, and the pair the
 * shared stylesheet deliberately stacks in a particular order. Ark writes the
 * z-index onto each positioner by reading it off the popup's own rule, so this
 * is the case that proves the reading happened — and the one Angular's CDK
 * overlay container will have to reproduce.
 */
function ReactSelectInDialogFixture({ options = [] }: { options?: any[] }) {
  return (
    <RDialog>
      <RDialogTrigger>Open</RDialogTrigger>
      <RDialogContent>
        <RDialogTitle>Title</RDialogTitle>
        <RSelect options={options} label="Fruit" />
      </RDialogContent>
    </RDialog>
  );
}

/**
 * The parts that make a menu a *view options* or *sort* menu: a named group,
 * checkbox items, and a radio group with a chosen item.
 *
 * Its own key rather than an addition to the `Menu` case, because every existing
 * Menu scenario compares that fixture's markup and folding four more parts into
 * it would rewrite all of them. Angular had none of these until now, which is
 * why the table's toolbar could not be ported.
 */
function ReactMenuOptionsFixture() {
  // Stateful, because React's checkbox item is controlled: without a handler it
  // is pinned to whatever it was given and a click changes nothing. The other
  // three libraries hold this state internally, so the fixtures differ here in
  // exactly the way the libraries do.
  const [columns, setColumns] = useState<Record<string, boolean>>({ name: true, email: false });
  const [direction, setDirection] = useState("asc");
  return (
    <RMenu>
      <RMenuTrigger>Open</RMenuTrigger>
      <RMenuContent>
        <RMenuGroup>
          <RMenuGroupLabel>Columns</RMenuGroupLabel>
          {["name", "email"].map((id) => (
            <RMenuCheckboxItem
              key={id}
              value={id}
              checked={columns[id] ?? false}
              onCheckedChange={(checked) => setColumns((prev) => ({ ...prev, [id]: checked }))}
            >
              {id === "name" ? "Name" : "Email"}
            </RMenuCheckboxItem>
          ))}
        </RMenuGroup>
        <RMenuRadioGroup value={direction} onValueChange={setDirection}>
          <RMenuGroupLabel>Direction</RMenuGroupLabel>
          <RMenuRadioItem value="asc">Ascending</RMenuRadioItem>
          <RMenuRadioItem value="desc">Descending</RMenuRadioItem>
        </RMenuRadioGroup>
      </RMenuContent>
    </RMenu>
  );
}

/**
 * A Combobox whose value is set before its options arrive, the way a saved form
 * meets a list it fetches. See `fixtures/comboboxAsync.ts`.
 */
function ReactComboboxAsyncFixture({ options = [], ...props }: { options?: any[] }) {
  const [loaded, setLoaded] = useState<any[]>([]);
  useEffect(() => {
    const timer = setTimeout(() => setLoaded(options), OPTIONS_ARRIVE_AFTER);
    return () => clearTimeout(timer);
    // A scenario's props are fixed for the life of the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <RCombobox {...props} options={loaded} />;
}

/**
 * A tour over a page taller than the window, opened from a click. See
 * `fixtures/tourAnchored.ts`.
 */
function ReactTourAnchoredFixture() {
  const [stepId, setStepId] = useState<string | null>(null);
  return (
    <>
      <button id="start" onClick={() => setStepId("first")}>
        Start
      </button>
      <div id="tour-first" className="parity-tour-target">
        First
      </div>
      <div className="parity-tour-spacer" />
      <div id="tour-second" className="parity-tour-target">
        Second
      </div>
      <div className="parity-tour-spacer" />
      <RTour steps={TOUR_ANCHORED_STEPS as any} stepId={stepId} onStepChange={setStepId} />
    </>
  );
}

const EXTRA: Record<string, BrowserSpec> = {
  MenuOptions: {
    react: () => <ReactMenuOptionsFixture />,
    svelte: MenuOptionsFixture as unknown as ComponentType<any>,
    vue: VueMenuOptionsFixture as unknown as ComponentType<any>,
  },
  Toast: {
    react: (p) => <ReactToastFixture {...p} />,
    svelte: ToastFixture as unknown as ComponentType<any>,
    vue: VueToastFixture as unknown as ComponentType<any>,
  },
  SelectInDialog: {
    react: (p) => <ReactSelectInDialogFixture {...p} />,
    svelte: SelectInDialogFixture as unknown as ComponentType<any>,
    vue: VueSelectInDialogFixture as unknown as ComponentType<any>,
  },
  // Browser only: everything it renders is portalled, so SSR draws nothing in
  // any library and there is nothing for that gate to compare.
  CommandMenu: {
    react: (p) => <RCommandMenu {...(p as any)} />,
    svelte: CommandMenuFixture as unknown as ComponentType<any>,
    vue: VueCommandMenuFixture as unknown as ComponentType<any>,
  },
  ComboboxAsync: {
    react: (p) => <ReactComboboxAsyncFixture {...p} />,
    svelte: ComboboxAsyncFixture as unknown as ComponentType<any>,
    vue: VueComboboxAsyncFixture as unknown as ComponentType<any>,
  },
  // Browser only, and a standalone test rather than a scenario: what it checks
  // is where the tour is drawn, which no attribute records.
  // Two charts whose cursors move together (`syncId`): a single chart has no
  // linked state to compare.
  LinkedCharts: {
    react: () => (
      <>
        <RLineChart {...LINKED_LINE} />
        <RBarChart {...LINKED_BARS} />
      </>
    ),
    svelte: LinkedChartsFixture as unknown as ComponentType<any>,
    vue: VueLinkedChartsFixture as unknown as ComponentType<any>,
  },
  TourAnchored: {
    react: () => <ReactTourAnchoredFixture />,
    svelte: TourAnchoredFixture as unknown as ComponentType<any>,
    vue: VueTourAnchoredFixture as unknown as ComponentType<any>,
  },
};

/**
 * Every SSR spec, whether or not the other libraries have caught up with it.
 *
 * The filter that used to sit here — only specs with a Vue fixture — made the
 * browser harness unable to mount anything React had first, which is the state
 * every component passes through. `BrowserSpec.svelte` and `.vue` are optional
 * for exactly this reason, and the entry pages already throw a message naming
 * the fix ("the scenario should skip it") when a fixture is missing.
 */
export const BROWSER_SPECS: Record<string, BrowserSpec> = {
  ...Object.fromEntries(
    SPECS.map((s) => [
      s.component,
      { react: s.react, svelte: s.svelte, vue: s.vue } satisfies BrowserSpec,
    ]),
  ),
  ...EXTRA,
};

export function specFor(component: string): BrowserSpec {
  const spec = BROWSER_SPECS[component];
  if (!spec) throw new Error(`parity harness: no browser spec named "${component}"`);
  return spec;
}
