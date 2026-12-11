/**
 * The polar charts in jsdom, from the built package, as `charts.spec.ts` runs
 * the others (see there for why the spec imports `dist/`).
 */
import { Component, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { installChartTestDom } from "@ui-organized/charts-core/testing";
import { UioRadarChart } from "../../dist/fesm2022/ui-organized-angular-charts.mjs";

beforeAll(() => installChartTestDom(window));
afterEach(() => TestBed.resetTestingModule());

const rowsOf = (el: Element) =>
  [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
    [...tr.children].map((c) => c.textContent?.trim()),
  );

@Component({
  standalone: true,
  imports: [UioRadarChart],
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
});
