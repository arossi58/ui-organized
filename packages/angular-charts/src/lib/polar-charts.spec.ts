/**
 * The polar charts in jsdom, from the built package, as `charts.spec.ts` runs
 * the others (see there for why the spec imports `dist/`).
 */
import { Component, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { installChartTestDom } from "@ui-organized/charts-core/testing";
import {
  UioGaugeChart,
  UioRadarChart,
  UioRadialChart,
} from "../../dist/fesm2022/ui-organized-angular-charts.mjs";

beforeAll(() => installChartTestDom(window));
afterEach(() => TestBed.resetTestingModule());

const rowsOf = (el: Element) =>
  [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
    [...tr.children].map((c) => c.textContent?.trim()),
  );

@Component({
  standalone: true,
  imports: [UioGaugeChart, UioRadarChart, UioRadialChart],
  template: `
    <figure
      uioRadarChart
      id="radar"
      label="Skills"
      [data]="skills"
      index="skill"
      [series]="players"
      [(hiddenSeries)]="hidden"
      locale="en-US"
    ></figure>
    <figure
      uioRadialChart
      id="radial"
      label="Orders by hour"
      [data]="hours"
      index="hour"
      [series]="channels"
      [variant]="variant()"
      locale="en-US"
    ></figure>
    <figure
      uioGaugeChart
      id="gauge"
      label="Goals"
      [data]="goals"
      index="goal"
      value="done"
      max="target"
      shape="ring"
      [(hiddenSeries)]="hiddenGoals"
      locale="en-US"
    ></figure>
  `,
})
class Host {
  skills = [
    { skill: "Speed", a: 3, b: 5 },
    { skill: "Reach", a: 4, b: 2 },
    { skill: "Power", a: 5, b: 1 },
  ];
  players = [
    { key: "a", label: "Alpha" },
    { key: "b", label: "Beta" },
  ];
  hidden = signal<readonly string[] | undefined>(undefined);
  hours = [
    { hour: "00", web: 4, app: 2 },
    { hour: "06", web: 9, app: 5 },
    { hour: "12", web: 14, app: 11 },
    { hour: "18", web: 10, app: 7 },
  ];
  channels = [
    { key: "web", label: "Web" },
    { key: "app", label: "App" },
  ];
  variant = signal<"bar" | "line" | "area">("bar");
  goals = [
    { goal: "Orders", done: 412, target: 500 },
    { goal: "Tickets", done: 38, target: 45 },
    { goal: "Reviews", done: 9, target: 12 },
  ];
  hiddenGoals = signal<readonly string[] | undefined>(undefined);
}

async function render() {
  TestBed.configureTestingModule({
    imports: [Host],
    providers: [provideZonelessChangeDetection()],
  });
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  await new Promise((r) => setTimeout(r, 50));
  return fixture;
}

describe("angular polar charts", () => {
  it("draw a radar's polygons and table, and hide a series through [(hiddenSeries)]", async () => {
    const fixture = await render();
    const radar = (fixture.nativeElement as HTMLElement).querySelector("#radar")!;
    expect(radar.classList.contains("chart--radar")).toBe(true);
    expect(radar.querySelectorAll(".chart__radar-area")).toHaveLength(2);
    expect(radar.querySelectorAll(".chart__radar-spoke")).toHaveLength(3);
    expect(rowsOf(radar)).toEqual([
      ["Speed", "3", "5"],
      ["Reach", "4", "2"],
      ["Power", "5", "1"],
    ]);
    radar.querySelector<HTMLButtonElement>('.chart__legend-item[data-series="a"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 50));
    expect(fixture.componentInstance.hidden()).toEqual(["a"]);
    expect(
      [...radar.querySelectorAll(".chart__radar-area")].map((a) =>
        a.getAttribute("unovis-series-key"),
      ),
    ).toEqual(["key:b"]);
  });

  it("draw a radial chart's bars and table, and its lines through [variant]", async () => {
    const fixture = await render();
    const radial = (fixture.nativeElement as HTMLElement).querySelector("#radial")!;
    expect(radial.classList.contains("chart--radial")).toBe(true);
    expect(radial.querySelectorAll(".chart__radial-sector")).toHaveLength(4);
    expect(radial.querySelectorAll(".chart__radial-bar")).toHaveLength(8);
    expect(rowsOf(radial)).toEqual([
      ["00", "4", "2"],
      ["06", "9", "5"],
      ["12", "14", "11"],
      ["18", "10", "7"],
    ]);
    fixture.componentInstance.variant.set("line");
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 50));
    expect(radial.querySelectorAll(".chart__radial-bar")).toHaveLength(0);
    expect(radial.querySelectorAll(".chart__radial-line")).toHaveLength(2);
  });

  it("draw a gauge's rings and table, and hide a ring through [(hiddenSeries)]", async () => {
    const fixture = await render();
    const gauge = (fixture.nativeElement as HTMLElement).querySelector("#gauge")!;
    expect(gauge.classList.contains("chart--gauge")).toBe(true);
    expect(gauge.querySelectorAll(".chart__gauge-ring")).toHaveLength(3);
    expect(rowsOf(gauge)).toEqual([
      ["Orders", "412", "500", "82.4%"],
      ["Tickets", "38", "45", "84.4%"],
      ["Reviews", "9", "12", "75%"],
    ]);
    gauge.querySelector<HTMLButtonElement>('.chart__legend-item[data-series="Orders"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 50));
    expect(fixture.componentInstance.hiddenGoals()).toEqual(["Orders"]);
    expect(rowsOf(gauge).map((r) => r[0])).toEqual(["Tickets", "Reviews"]);
  });
});
