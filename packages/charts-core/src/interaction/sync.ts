/**
 * Linked cursors: charts given the same `syncId` read out the same index value
 * together, so small multiples can be read across.
 *
 * The chart the pointer or the keyboard is on drives; every other chart in its
 * group shows its own readout, and marks its own step, at the same index
 * value. They match by value, never by position: a chart without that value
 * shows nothing. A follower is only shown to: its pin and its live region stay
 * its own, and a chart showing a step of its own (a keyboard step, a pin)
 * ignores the group until it lets the step go.
 *
 * The groups live in one map, made the first time a chart joins one, so a page
 * whose charts set no `syncId` never makes it, and nothing here runs at import.
 */
import type { ChartInteraction } from "../renderer.js";

interface Member {
  follow(value: unknown): void;
}

let groups: Map<string, Set<Member>> | undefined;

/** Join group `id`; returns a function that leaves it. */
export function joinSyncGroup(id: string, member: Member): () => void {
  const map = (groups ??= new Map());
  let group = map.get(id);
  if (!group) map.set(id, (group = new Set()));
  group.add(member);
  return () => {
    group!.delete(member);
    if (!group!.size && map.get(id) === group) map.delete(id);
  };
}

/** Show `value` on every chart in group `id` but `from`; `undefined` clears them. */
export function syncGroup(id: string, from: Member, value: unknown): void {
  groups?.get(id)?.forEach((member) => member !== from && member.follow(value));
}

/** How many charts are in group `id`: for tests, and for leaks. */
export function syncGroupSize(id: string): number {
  return groups?.get(id)?.size ?? 0;
}

/**
 * Whether two index values are the same: dates by their time, anything else
 * as it is, so `"Mar"` matches `"Mar"` and a `Date` matches an equal `Date`.
 */
export function sameIndexValue(a: unknown, b: unknown): boolean {
  return Object.is(a instanceof Date ? a.getTime() : a, b instanceof Date ? b.getTime() : b);
}

/** The step whose index value is `value`, if `interaction` has one. */
export function stepOfValue(interaction: ChartInteraction, value: unknown): number | undefined {
  if (!interaction.valueAt) return undefined;
  for (let i = 0; i < interaction.count; i++) {
    if (sameIndexValue(interaction.valueAt(i), value)) return i;
  }
  return undefined;
}

export interface ChartSync {
  /**
   * The interaction the keyboard driver should use: the chart's own, with each
   * step it shows or clears passed on to the group.
   */
  wrap(target: ChartInteraction | undefined): ChartInteraction | undefined;
  /** Join another group, or none. */
  setId(id: string | undefined): void;
  /** Show again what the group asked for, after the plot redrew. */
  refresh(): void;
  destroy(): void;
}

/**
 * Bind `plot`'s chart to its sync group. Hover is read from the plot: after a
 * mouse move, in the next animation frame, the step under the pointer
 * (`stepAt`) is passed on; leaving the plot clears the group.
 */
export function bindSync(
  plot: HTMLElement,
  interaction: () => ChartInteraction | undefined,
  id: string | undefined,
): ChartSync {
  const view = plot.ownerDocument.defaultView;
  let leave: (() => void) | undefined;
  let current: string | undefined;
  // What this chart passes on: the value its pointer or keyboard is on. And
  // what it shows for the group, if anything.
  let sent: unknown;
  let driving = false;
  let following = false;
  let followed: unknown;
  let frame = 0;

  const send = (value: unknown) => {
    if (sameIndexValue(value, sent)) return;
    sent = value;
    if (current) syncGroup(current, member, value);
  };

  const member: Member = {
    follow(value) {
      followed = value;
      const target = interaction();
      if (driving || !target) return;
      const i = value === undefined ? undefined : stepOfValue(target, value);
      if (i === undefined) {
        if (following) target.clear();
        following = false;
      } else {
        target.show(i);
        following = true;
      }
    },
  };

  const valueOf = (target: ChartInteraction, i: number | undefined) =>
    i === undefined ? undefined : target.valueAt?.(i);

  const onMouseMove = (event: MouseEvent) => {
    const target = interaction();
    if (!target) return;
    // The pointer takes a follower back for its own hover.
    if (following) {
      target.clear();
      following = false;
    }
    // The row is read from the move's point where the chart can (a
    // crosshair's), so it never waits on the frame Unovis takes it in.
    const read = () => {
      if (!driving) send(valueOf(target, target.stepAt(event.target, event)));
    };
    if (!view?.requestAnimationFrame) return read();
    view.cancelAnimationFrame(frame);
    frame = view.requestAnimationFrame(read);
  };

  const onMouseLeave = () => {
    view?.cancelAnimationFrame?.(frame);
    if (!driving) send(undefined);
  };

  const setId = (next: string | undefined) => {
    if (next === current) return;
    // Followers of this chart let its value go; others keep theirs.
    if (current && sent !== undefined) syncGroup(current, member, undefined);
    leave?.();
    leave = undefined;
    current = next;
    sent = undefined;
    if (following) interaction()?.clear();
    following = false;
    followed = undefined;
    if (next) {
      leave = joinSyncGroup(next, member);
      // In the capture phase: Unovis' tooltip stops a move over a bar from
      // reaching the plot.
      plot.addEventListener("mousemove", onMouseMove, true);
      plot.addEventListener("mouseleave", onMouseLeave);
    } else {
      plot.removeEventListener("mousemove", onMouseMove, true);
      plot.removeEventListener("mouseleave", onMouseLeave);
    }
  };

  setId(id);

  return {
    wrap(target) {
      if (!target || !current) return target;
      return {
        get count() {
          return target.count;
        },
        // A zoomed chart's range, for the keyboard's zoom keys and panning.
        get offset() {
          return target.offset;
        },
        zoom: target.zoom && ((action, at) => target.zoom!(action, at)),
        valueAt: target.valueAt && ((i) => target.valueAt!(i)),
        stepAt: (t, point) => target.stepAt(t, point),
        show(i) {
          driving = true;
          following = false;
          const text = target.show(i);
          send(valueOf(target, i));
          return text;
        },
        clear() {
          driving = false;
          target.clear();
          send(undefined);
        },
      };
    },
    setId,
    refresh() {
      if (following) member.follow(followed);
    },
    destroy() {
      view?.cancelAnimationFrame?.(frame);
      setId(undefined);
    },
  };
}
