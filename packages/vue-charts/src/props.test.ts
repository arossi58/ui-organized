import { describe, expect, expectTypeOf, it } from "vitest";
import type {
  ChartIndexFormat as CoreIndexFormat,
  ChartValueFormat as CoreValueFormat,
  GanttDateFormat as CoreGanttDateFormat,
} from "@ui-organized/charts-core";
import * as charts from "./index.js";
import type { ChartIndexFormat, ChartValueFormat, GanttDateFormat } from "./index.js";

/**
 * Every format prop takes an object or a function, at runtime as in its type.
 *
 * `valueFormat`, `indexFormat`, Gantt's `dateFormat` and the rest are
 * `Intl.*FormatOptions | fn`. Vue builds each prop's runtime check from its
 * TypeScript type and cannot resolve `Intl`, so the published build declared
 * them `{ type: Function }` and warned at every object format (issue #219).
 *
 * Read from the compiled `props` rather than by watching for the warning:
 * vitest compiles in dev mode, where a type Vue cannot resolve is marked
 * `skipCheck` and never warns. Only the production build, the one that ships,
 * dropped the object half without saying so.
 */
interface PropDeclaration {
  type?: unknown;
  skipCheck?: boolean;
}

const formatProps = Object.entries(charts).flatMap(([component, value]) => {
  const props = (value as { props?: Record<string, PropDeclaration> }).props;
  if (!props || typeof props !== "object") return [];
  return Object.entries(props)
    .filter(([name]) => name.endsWith("Format"))
    .map(([name, declaration]) => [component, name, declaration] as const);
});

describe("format props", () => {
  it("are found", () => {
    // Guards the scan: finding none would pass the check below.
    const names = new Set(formatProps.map(([, name]) => name));
    expect([...names].sort()).toEqual(
      expect.arrayContaining(["dateFormat", "indexFormat", "valueFormat"]),
    );
  });

  it.each(formatProps)("%s's %s takes an object or a function", (_, __, declaration) => {
    expect(declaration.type).toEqual(expect.arrayContaining([Object, Function]));
    expect(declaration.skipCheck).toBeFalsy();
  });

  it("are typed exactly as charts-core's", () => {
    // vue-charts declares its own copies so Vue can read them; they must not drift.
    expectTypeOf<ChartValueFormat>().toEqualTypeOf<CoreValueFormat>();
    expectTypeOf<ChartIndexFormat>().toEqualTypeOf<CoreIndexFormat>();
    expectTypeOf<GanttDateFormat>().toEqualTypeOf<CoreGanttDateFormat>();
  });
});
