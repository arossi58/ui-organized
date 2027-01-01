/**
 * The locale the charts write in (#396): the `locale` input, else the app's
 * `LOCALE_ID`, which Angular sets to en-US unless the app provides one. Never
 * the environment's, which differs between a server and its readers.
 *
 * The environment here is German: an Intl formatter given no locale writes
 * German, as it would in a German reader's browser. Like charts.spec.ts, this
 * imports the built package.
 */
import { Component, LOCALE_ID, provideZonelessChangeDetection, type Provider } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { installChartTestDom } from "@ui-organized/charts-core/testing";
import { UioLineChart, UioSparkline } from "../../dist/fesm2022/ui-organized-angular-charts.mjs";

const ENVIRONMENT = "de-DE";
const real = { NumberFormat: Intl.NumberFormat, DateTimeFormat: Intl.DateTimeFormat };
/** How many formatters were made with no locale, so in the environment's. */
let unasked = 0;
const inEnvironment = <T extends object>(target: T): T =>
  new Proxy(target, {
    construct(t, args, newTarget) {
      if (args[0] === undefined) unasked++;
      return Reflect.construct(t as never, [args[0] ?? ENVIRONMENT, ...args.slice(1)], newTarget);
    },
  });

beforeAll(() => {
  installChartTestDom(window);
  Intl.NumberFormat = inEnvironment(real.NumberFormat);
  Intl.DateTimeFormat = inEnvironment(real.DateTimeFormat);
});
afterAll(() => {
  Intl.NumberFormat = real.NumberFormat;
  Intl.DateTimeFormat = real.DateTimeFormat;
});
afterEach(() => {
  TestBed.resetTestingModule();
  unasked = 0;
});

@Component({
  standalone: true,
  imports: [UioLineChart, UioSparkline],
  template: `
    <figure
      uioLineChart
      id="app"
      label="Revenue"
      [data]="days"
      index="day"
      [series]="series"
    ></figure>
    <figure
      uioLineChart
      id="own"
      label="Revenue"
      [data]="days"
      index="day"
      [series]="series"
      locale="en-US"
    ></figure>
    <div uioSparkline id="spark" label="Revenue" [data]="days" value="revenue"></div>
  `,
})
class Host {
  days = [9, 10].map((d) => ({ day: new Date(2026, 2, d), revenue: 1200 + d }));
  series = [{ key: "revenue", label: "Revenue" }];
}

async function render(providers: Provider[] = []) {
  TestBed.configureTestingModule({
    imports: [Host],
    providers: [provideZonelessChangeDetection(), ...providers],
  });
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  await new Promise((r) => setTimeout(r, 50));
  return fixture.nativeElement as HTMLElement;
}

const rows = (root: HTMLElement, id: string) =>
  [...root.querySelectorAll(`#${id} .chart__table tbody tr`)].map((tr) =>
    [...tr.children].map((c) => c.textContent),
  );

describe("the locale angular charts write in", () => {
  it("is en-US with no LOCALE_ID, whatever the environment's", async () => {
    const root = await render();
    expect(rows(root, "app")).toEqual([
      ["Mar 9, 2026", "1,209"],
      ["Mar 10, 2026", "1,210"],
    ]);
    expect(root.querySelector("#spark")!.getAttribute("aria-label")).toContain("1,209");
    expect(unasked).toBe(0);
  });

  it("is the app's LOCALE_ID", async () => {
    const root = await render([{ provide: LOCALE_ID, useValue: "de-DE" }]);
    expect(rows(root, "app")).toEqual([
      ["09.03.2026", "1.209"],
      ["10.03.2026", "1.210"],
    ]);
    expect(root.querySelector("#spark")!.getAttribute("aria-label")).toContain("1.209");
    expect(unasked).toBe(0);
  });

  it("is the locale input's over LOCALE_ID", async () => {
    const root = await render([{ provide: LOCALE_ID, useValue: "de-DE" }]);
    expect(rows(root, "own")).toEqual([
      ["Mar 9, 2026", "1,209"],
      ["Mar 10, 2026", "1,210"],
    ]);
  });
});
