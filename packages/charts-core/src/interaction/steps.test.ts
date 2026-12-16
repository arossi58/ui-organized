// @vitest-environment jsdom
/**
 * The keyboard's and a click's contract with a renderer, without Unovis: which
 * step is shown, what the live region says, and when a readout is let go.
 */
import { afterEach, describe, expect, it } from "vitest";
import type { ChartInteraction } from "../renderer.js";
import { bindSteps } from "./steps.js";

function frame({ focus = true } = {}) {
  const stage = document.body.appendChild(document.createElement("div"));
  stage.className = "chart__stage";
  const plot = stage.appendChild(document.createElement("div"));
  plot.className = "chart__plot";
  const mark = plot.appendChild(document.createElement("span"));
  mark.dataset.step = "2";
  let surface: HTMLElement | null = null;
  if (focus) {
    surface = stage.appendChild(document.createElement("div"));
    surface.className = "chart__focus";
    surface.tabIndex = 0;
  }
  const live = stage.appendChild(document.createElement("div"));
  live.className = "chart__live";
  const outside = document.body.appendChild(document.createElement("button"));
  return { stage, plot, mark, surface, live, outside };
}

function fake(count = 4) {
  const log: string[] = [];
  const interaction: ChartInteraction = {
    count,
    show(i) {
      log.push(`show ${i}`);
      return `step ${i}`;
    },
    stepAt(target) {
      const step = (target as HTMLElement | null)?.dataset?.step;
      return step === undefined ? undefined : Number(step);
    },
    clear() {
      log.push("clear");
    },
  };
  return { interaction, log };
}

const press = (el: Element, key: string) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  el.dispatchEvent(event);
  return event;
};

afterEach(() => {
  document.body.replaceChildren();
});

describe("bindSteps", () => {
  it("steps with the arrow keys, says each step, and stops at the ends", () => {
    const { plot, surface, live } = frame();
    const { interaction, log } = fake(3);
    bindSteps(plot, () => interaction);
    press(surface!, "ArrowRight");
    expect(live.textContent).toBe("step 0");
    press(surface!, "ArrowDown");
    press(surface!, "ArrowRight");
    press(surface!, "ArrowRight");
    expect(live.textContent).toBe("step 2");
    press(surface!, "ArrowLeft");
    press(surface!, "Home");
    press(surface!, "End");
    expect(log).toEqual(["show 0", "show 1", "show 2", "show 2", "show 1", "show 0", "show 2"]);
    expect(plot.hasAttribute("data-active")).toBe(true);
  });

  it("starts from the end the first arrow points from", () => {
    const { plot, surface } = frame();
    const { interaction, log } = fake(5);
    bindSteps(plot, () => interaction);
    press(surface!, "ArrowLeft");
    expect(log).toEqual(["show 4"]);
  });

  it("takes the keys it handles from the page, and leaves Escape alone when nothing shows", () => {
    const { plot, surface } = frame();
    const { interaction } = fake();
    bindSteps(plot, () => interaction);
    expect(press(surface!, "ArrowDown").defaultPrevented).toBe(true);
    expect(press(surface!, "Tab").defaultPrevented).toBe(false);
    expect(press(surface!, "Escape").defaultPrevented).toBe(true);
    expect(press(surface!, "Escape").defaultPrevented).toBe(false);
  });

  it("clears an unpinned readout when focus leaves, and keeps a pinned one", () => {
    const { plot, surface, live } = frame();
    const { interaction, log } = fake();
    bindSteps(plot, () => interaction);
    surface!.focus();
    press(surface!, "ArrowRight");
    surface!.blur();
    expect(log.at(-1)).toBe("clear");
    expect(live.textContent).toBe("");

    surface!.focus();
    press(surface!, "ArrowRight");
    press(surface!, "Enter");
    expect(plot.hasAttribute("data-pinned")).toBe(true);
    surface!.blur();
    expect(log.at(-1)).toBe("show 0");
    press(surface!, "Enter");
    expect(plot.hasAttribute("data-pinned")).toBe(false);
  });

  it("pins the first step on Enter when nothing shows", () => {
    const { plot, surface } = frame();
    const { interaction, log } = fake();
    bindSteps(plot, () => interaction);
    press(surface!, "Enter");
    expect(log).toEqual(["show 0"]);
    expect(plot.hasAttribute("data-pinned")).toBe(true);
  });

  it("gives an unpinned step back to the pointer, but not a pinned one", () => {
    const { plot, surface } = frame();
    const { interaction, log } = fake();
    bindSteps(plot, () => interaction);
    press(surface!, "ArrowRight");
    plot.dispatchEvent(new Event("pointermove"));
    expect(log).toEqual(["show 0", "clear"]);
    press(surface!, "Enter");
    plot.dispatchEvent(new Event("pointermove"));
    expect(log).toEqual(["show 0", "clear", "show 0"]);
  });

  it("pins the mark a click lands on, moves focus to the surface, and lets go on the next click", () => {
    const { plot, mark, surface } = frame();
    const { interaction, log } = fake();
    bindSteps(plot, () => interaction);
    mark.click();
    expect(log).toEqual(["show 2"]);
    expect(plot.hasAttribute("data-pinned")).toBe(true);
    expect(document.activeElement).toBe(surface);
    plot.click();
    expect(log).toEqual(["show 2", "clear"]);
    expect(plot.hasAttribute("data-pinned")).toBe(false);
    plot.click();
    expect(log).toEqual(["show 2", "clear"]);
  });

  it("lets a pin go on a press outside the chart, or Escape anywhere", () => {
    const { plot, mark, outside } = frame({ focus: false });
    const { interaction, log } = fake();
    bindSteps(plot, () => interaction);
    mark.click();
    outside.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(log).toEqual(["show 2", "clear"]);
    mark.click();
    press(outside, "Escape");
    expect(log).toEqual(["show 2", "clear", "show 2", "clear"]);
  });

  it("reads a click's step at its point, for a chart that finds the row nearest the pointer", () => {
    const { plot } = frame();
    const { interaction, log } = fake();
    interaction.stepAt = (_target, point) => (point && point.clientX > 50 ? 3 : 1);
    bindSteps(plot, () => interaction);
    plot.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: 80, clientY: 10 }));
    expect(log).toEqual(["show 3"]);
  });

  it("leaves another chart's pin alone, and clears its own step, on Escape at its surface", () => {
    const a = frame();
    const fakeA = fake();
    bindSteps(a.plot, () => fakeA.interaction);
    const b = frame();
    const fakeB = fake();
    bindSteps(b.plot, () => fakeB.interaction);
    a.mark.click();
    expect(a.plot.hasAttribute("data-pinned")).toBe(true);
    // Nothing shown on B: its Escape is no one's.
    b.surface!.focus();
    press(b.surface!, "Escape");
    expect(a.plot.hasAttribute("data-pinned")).toBe(true);
    // A step on B: Escape there clears B only.
    press(b.surface!, "ArrowRight");
    press(b.surface!, "Escape");
    expect(fakeB.log).toEqual(["show 0", "clear"]);
    expect(b.plot.hasAttribute("data-active")).toBe(false);
    expect(fakeA.log).toEqual(["show 2"]);
    expect(a.plot.hasAttribute("data-pinned")).toBe(true);
  });

  it("takes keys only from its own surface, even one inside its stage", () => {
    const outer = frame();
    const { interaction, log } = fake();
    bindSteps(outer.plot, () => interaction);
    // Another chart's stage and surface, nested in this one's.
    const inner = outer.stage.appendChild(document.createElement("div"));
    inner.className = "chart__stage";
    const surface = inner.appendChild(document.createElement("div"));
    surface.className = "chart__focus";
    surface.tabIndex = 0;
    press(surface, "ArrowRight");
    expect(log).toEqual([]);
  });

  it("never pins from a click inside the pinned readout, which is selecting its text", () => {
    const { plot, mark } = frame();
    const { interaction, log } = fake();
    bindSteps(plot, () => interaction);
    mark.click();
    const readout = plot.appendChild(document.createElement("div"));
    readout.className = "chart-readout";
    readout.click();
    expect(log).toEqual(["show 2"]);
  });

  it("shows the same step again after a redraw, or lets it go when it is gone", () => {
    const { plot, surface, live } = frame();
    let current = fake(4);
    const steps = bindSteps(plot, () => current.interaction);
    press(surface!, "End");
    current = fake(4);
    steps.refresh();
    expect(current.log).toEqual(["show 3"]);
    // A redraw is not a step: the live region still says the last one.
    expect(live.textContent).toBe("step 3");
    current = fake(2);
    steps.refresh();
    expect(current.log).toEqual(["clear"]);
    expect(plot.hasAttribute("data-active")).toBe(false);
  });

  it("shows the step under a dragged finger, follows it, and hides it on lift", () => {
    const { plot } = frame();
    const log: string[] = [];
    const interaction: ChartInteraction = {
      count: 10,
      show(i) {
        log.push(`show ${i}`);
        return `step ${i}`;
      },
      stepAt: (_t, point) => (point ? Math.floor(point.clientX / 10) : undefined),
      clear: () => log.push("clear"),
    };
    bindSteps(plot, () => interaction);
    const touch = (type: string, clientX: number) => {
      const event = new MouseEvent(type, { bubbles: true, clientX, clientY: 5 });
      Object.defineProperties(event, {
        pointerType: { value: "touch" },
        pointerId: { value: 7 },
        isPrimary: { value: true },
      });
      plot.dispatchEvent(event);
    };
    touch("pointerdown", 12);
    touch("pointermove", 14);
    expect(log).toEqual([]);
    touch("pointermove", 25);
    touch("pointermove", 41);
    expect(plot.hasAttribute("data-active")).toBe(true);
    expect(plot.hasAttribute("data-pinned")).toBe(false);
    touch("pointerup", 41);
    expect(log).toEqual(["show 2", "show 4", "clear"]);
    expect(plot.hasAttribute("data-active")).toBe(false);
  });

  it("stops listening once destroyed", () => {
    const { plot, surface, mark } = frame();
    const { interaction, log } = fake();
    bindSteps(plot, () => interaction).destroy();
    press(surface!, "ArrowRight");
    mark.click();
    expect(log).toEqual([]);
  });

  it("does nothing on a plot with no stage around it", () => {
    const plot = document.body.appendChild(document.createElement("div"));
    const { interaction, log } = fake();
    const steps = bindSteps(plot, () => interaction);
    plot.click();
    steps.refresh();
    expect(log).toEqual([]);
  });
});
