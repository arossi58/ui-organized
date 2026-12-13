/**
 * ServiceStatus: its class recipes, what each state looks like (a colour and
 * an icon, never the colour alone), and the logic every adapter shares: the
 * worst of several states, the legend, the heading levels, and the one tab
 * stop a row of ticks has.
 *
 * The markup each adapter renders is written out at the top of
 * `styles/service-status.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type {
  BlockServiceData,
  BlockServiceState,
  BlockStatusTone,
  BlockUptimeTickData,
} from "./app.js";
import { galleryKeyIndex, type GalleryKey } from "./gallery.js";

/** A tick's state: a service's, or no data for that slice. */
export type BlockServiceTickState = BlockServiceState | "no-data";

/** Every state, from the best to the worst. The legend lists them in this order. */
export const SERVICE_STATES: readonly BlockServiceState[] = [
  "operational",
  "maintenance",
  "degraded",
  "partial-outage",
  "major-outage",
];

/**
 * The colour each state is drawn in: the library Tag's `variant` in a service
 * row and an incident, and the overall banner's tint. `degraded` and
 * `partial-outage` share one; their icons and their words tell them apart, and
 * a tick's own colours (the stylesheet's) differ.
 */
export const SERVICE_STATE_TONES: Readonly<Record<BlockServiceTickState, BlockStatusTone>> = {
  operational: "success",
  maintenance: "info",
  degraded: "caution",
  "partial-outage": "caution",
  "major-outage": "error",
  "no-data": "neutral",
};

/** One of the libraries' own system glyphs, which every icon adapter has. */
export type BlockServiceStateGlyph =
  | "check-circle"
  | "settings"
  | "alert-triangle"
  | "minus"
  | "alert-circle";

/** The icon beside each state's words: in the overall banner and in each Tag. */
export const SERVICE_STATE_ICONS: Readonly<Record<BlockServiceState, BlockServiceStateGlyph>> = {
  operational: "check-circle",
  maintenance: "settings",
  degraded: "alert-triangle",
  "partial-outage": "minus",
  "major-outage": "alert-circle",
};

/** A ServiceStatus's root, on top of the section classes. */
export const blockServiceStatusStyles = cva("block-service-status");

/** The overall banner, tinted for its state. */
export const blockServiceOverallStyles = cva("block-service-status__overall", {
  variants: {
    tone: {
      neutral: "block-service-status__overall--neutral",
      info: "block-service-status__overall--info",
      success: "block-service-status__overall--success",
      caution: "block-service-status__overall--caution",
      error: "block-service-status__overall--error",
    } satisfies Record<BlockStatusTone, string>,
  },
  defaultVariants: { tone: "success" },
});

export type BlockServiceOverallVariants = VariantProps<typeof blockServiceOverallStyles>;

/** One tick of a service's history: a button, coloured for its state. */
export const blockServiceTickStyles = cva("block-service-status__tick", {
  variants: {
    state: {
      operational: "block-service-status__tick--operational",
      maintenance: "block-service-status__tick--maintenance",
      degraded: "block-service-status__tick--degraded",
      "partial-outage": "block-service-status__tick--partial-outage",
      "major-outage": "block-service-status__tick--major-outage",
      "no-data": "block-service-status__tick--no-data",
    } satisfies Record<BlockServiceTickState, string>,
  },
  defaultVariants: { state: "operational" },
});

export type BlockServiceTickVariants = VariantProps<typeof blockServiceTickStyles>;

/** A legend entry's swatch: a tick's colour, not a control. */
export const blockServiceSwatchStyles = cva("block-service-status__swatch", {
  variants: {
    state: {
      operational: "block-service-status__swatch--operational",
      maintenance: "block-service-status__swatch--maintenance",
      degraded: "block-service-status__swatch--degraded",
      "partial-outage": "block-service-status__swatch--partial-outage",
      "major-outage": "block-service-status__swatch--major-outage",
      "no-data": "block-service-status__swatch--no-data",
    } satisfies Record<BlockServiceTickState, string>,
  },
  defaultVariants: { state: "operational" },
});

export type BlockServiceSwatchVariants = VariantProps<typeof blockServiceSwatchStyles>;

/**
 * The worst state among `services`: a major outage over a partial one, over
 * degraded, over maintenance, over operational. `operational` for none. A
 * page can hand it to the banner as `overall.state`; the banner's words stay
 * the page's own.
 */
export function worstServiceState(
  services: readonly Pick<BlockServiceData, "state">[] | undefined,
): BlockServiceState {
  let worst = 0;
  for (const service of services ?? []) {
    worst = Math.max(worst, SERVICE_STATES.indexOf(service.state));
  }
  return SERVICE_STATES[worst]!;
}

/** A tick's key in its list: its position and its label, since two slices may read alike. */
export function serviceTickKey(tick: Pick<BlockUptimeTickData, "label">, index: number): string {
  return `${index}:${tick.label}`;
}

/** Whether any service has a history to draw. */
export function serviceHasTicks(
  services: readonly Pick<BlockServiceData, "ticks">[] | undefined,
): boolean {
  return (services ?? []).some((service) => (service.ticks?.length ?? 0) > 0);
}

/** Whether the legend shows: as the block is told, or whenever a service has ticks. */
export function serviceLegendShown(
  legend: boolean | null | undefined,
  services: readonly Pick<BlockServiceData, "ticks">[] | undefined,
): boolean {
  return (legend ?? true) && serviceHasTicks(services);
}

/**
 * The states the legend lists: those some tick has, in `SERVICE_STATES` order,
 * then `no-data` when a tick has none and the block has a word for it.
 */
export function serviceLegendStates(
  services: readonly Pick<BlockServiceData, "ticks">[] | undefined,
  hasNoDataLabel = true,
): BlockServiceTickState[] {
  const seen = new Set<BlockServiceTickState>();
  for (const service of services ?? []) {
    for (const tick of service.ticks ?? []) seen.add(tick.state);
  }
  const states: BlockServiceTickState[] = SERVICE_STATES.filter((state) => seen.has(state));
  if (seen.has("no-data") && hasNoDataLabel) states.push("no-data");
  return states;
}

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * The heading levels under the section's: a group's title (Services,
 * Incidents, Maintenance) one below the section's title, or at the section's
 * own level without one, and an incident's title one below its group's, or at
 * the group's level when the group has no title. Never past 6.
 */
export function serviceHeadingLevels(
  headingLevel: number,
  hasTitle: boolean,
): { group: Level; incident: (hasGroupTitle: boolean) => Level } {
  const clamp = (level: number) => Math.min(Math.max(level, 1), 6) as Level;
  const group = clamp(hasTitle ? headingLevel + 1 : headingLevel);
  return { group, incident: (hasGroupTitle) => clamp(hasGroupTitle ? group + 1 : group) };
}

/**
 * The one tick of a row that is in the tab order: `active` when it is a tick
 * of the row, or the last one, the newest. `-1` for a row with none.
 *
 * A row of ninety ticks is one tab stop. Each tick is a button so its tooltip
 * opens from the keyboard, every one but this has `tabindex="-1"`, and the
 * arrow keys move between them (`serviceTickIndex`).
 */
export function serviceTickStop(count: number, active?: number | null): number {
  if (count <= 0) return -1;
  if (active != null && Number.isInteger(active) && active >= 0 && active < count) return active;
  return count - 1;
}

/**
 * The tick a key moves focus to, from `index` of `count`: the next for the
 * arrow that points along the line (ArrowRight, or ArrowLeft right to left),
 * the previous for the other, the first or last for Home and End. `null` for
 * any other key, a key with a modifier, or an arrow at an end. The lightbox's
 * rule (`galleryKeyIndex`), shared rather than written twice.
 *
 * `first` is the first tick the row shows: a narrow row hides its oldest
 * ticks (the stylesheet's `display: none`), and focus never moves to one, so
 * Home and the back arrow stop there.
 */
export function serviceTickIndex(
  event: GalleryKey,
  index: number,
  count: number,
  dir: "ltr" | "rtl" = "ltr",
  first = 0,
): number | null {
  const start = Math.min(Math.max(first, 0), Math.max(count - 1, 0));
  const next = galleryKeyIndex(event, Math.max(index, start) - start, count - start, dir);
  return next == null ? null : next + start;
}

/** The part of a tick `moveServiceTickFocus` touches. An `HTMLElement` is one. */
export interface ServiceTickTarget {
  focus(): void;
  blur(): void;
}

/**
 * Move focus from one tick to another, so the tooltip of the one arrived at
 * opens: leave `from` now, and focus `to` a task later. Returns a cleanup
 * that cancels a move still waiting.
 *
 * Each library's Tooltip opens on keyboard focus, but when focus goes straight
 * from one trigger to its neighbour the one being left is still closing, and
 * the one arrived at opens only every other time. Leaving first and arriving
 * a task later lets the first close. Between the two, focus is on the page:
 * a row that resets its tab stop when focus leaves it must not do so while a
 * move is waiting.
 */
export function moveServiceTickFocus(
  from: ServiceTickTarget | null | undefined,
  to: ServiceTickTarget,
): () => void {
  const timers = globalThis as unknown as {
    setTimeout: (callback: () => void, ms?: number) => unknown;
    clearTimeout: (handle: never) => void;
  };
  from?.blur();
  const handle = timers.setTimeout(() => to.focus(), 0);
  return () => timers.clearTimeout(handle as never);
}
