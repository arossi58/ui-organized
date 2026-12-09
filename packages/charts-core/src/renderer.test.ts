// @vitest-environment jsdom
/**
 * The mount's contract with a renderer, without Unovis.
 *
 * Every kind added after the first five reaches the page through
 * `mountChart(element, spec, renderer)`, so what the driver promises a renderer
 * is asserted here on a fake one: a spec of the same structure updates the
 * instance in place, a new structure rebuilds it, and nothing outlives
 * `destroy`.
 */
import { describe, expect, it } from "vitest";
import { mountChart } from "./mount.js";
import type { ChartInstance, ChartRenderer } from "./renderer.js";

interface FakeSpec {
  shape: string;
  value: number;
}

function fakeRenderer() {
  const log: string[] = [];
  const renderer: ChartRenderer<FakeSpec> = {
    structureOf: (spec) => spec.shape,
    create(element, spec): ChartInstance<FakeSpec> {
      log.push(`create ${spec.shape} ${spec.value}`);
      const mark = element.appendChild(document.createElement("i"));
      mark.textContent = String(spec.value);
      return {
        structure: spec.shape,
        update(next) {
          log.push(`update ${next.value}`);
          mark.textContent = String(next.value);
        },
        destroy() {
          log.push(`destroy ${spec.shape}`);
          mark.remove();
        },
      };
    },
  };
  return { renderer, log };
}

describe("mountChart with a renderer", () => {
  it("updates in place for the same structure and rebuilds for a new one", () => {
    const el = document.body.appendChild(document.createElement("div"));
    const { renderer, log } = fakeRenderer();
    const chart = mountChart(el, { shape: "ring", value: 1 }, renderer);
    chart.update({ shape: "ring", value: 2 });
    expect(el.textContent).toBe("2");
    chart.update({ shape: "arc", value: 3 });
    expect(el.querySelectorAll("i")).toHaveLength(1);
    expect(el.textContent).toBe("3");
    chart.destroy();
    expect(el.childElementCount).toBe(0);
    expect(log).toEqual([
      "create ring 1",
      "update 2",
      "destroy ring",
      "create arc 3",
      "destroy arc",
    ]);
  });

  it("skips an update whose spec holds the same values", () => {
    const el = document.body.appendChild(document.createElement("div"));
    const { renderer, log } = fakeRenderer();
    const chart = mountChart(el, { shape: "ring", value: 1 }, renderer);
    chart.update({ shape: "ring", value: 1 });
    chart.update({ shape: "ring", value: 2 });
    chart.update({ shape: "ring", value: 2 });
    expect(log).toEqual(["create ring 1", "update 2"]);
    chart.destroy();
  });

  it("draws nothing once destroyed", () => {
    const el = document.body.appendChild(document.createElement("div"));
    const { renderer, log } = fakeRenderer();
    const chart = mountChart(el, { shape: "ring", value: 1 }, renderer);
    chart.destroy();
    chart.update({ shape: "arc", value: 2 });
    expect(el.childElementCount).toBe(0);
    expect(log).toEqual(["create ring 1", "destroy ring"]);
  });

  it("draws the latest spec when an update arrives before the first draw", async () => {
    // A webfont still loading holds the first draw; props can change meanwhile.
    const el = document.body.appendChild(document.createElement("div"));
    el.style.fontFamily = "Test Face";
    let release!: () => void;
    const loaded = new Promise<void>((resolve) => (release = resolve));
    const fonts = {
      status: "loading",
      check: () => false,
      load: () => loaded.then(() => []),
      ready: Promise.resolve(),
    };
    Object.defineProperty(document, "fonts", { value: fonts, configurable: true });
    try {
      const { renderer, log } = fakeRenderer();
      const chart = mountChart(el, { shape: "ring", value: 1 }, renderer);
      chart.update({ shape: "ring", value: 2 });
      expect(log).toEqual([]);
      release();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(log).toEqual(["create ring 2"]);
      chart.destroy();
    } finally {
      delete (document as { fonts?: unknown }).fonts;
    }
  });
});
