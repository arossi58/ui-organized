// @vitest-environment jsdom
/** The legend's highlight driver, against a fake renderer: which key it asks for, and when. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { bindLegend } from "./legend.js";

afterEach(() => document.body.replaceChildren());

/** A frame as an adapter renders it: a legend of two entries, and the stage with the plot. */
function frame() {
  const figure = document.body.appendChild(document.createElement("figure"));
  const legend = figure.appendChild(document.createElement("ul"));
  const items = ["revenue", "refunds"].map((key) => {
    const button = legend
      .appendChild(document.createElement("li"))
      .appendChild(document.createElement("button"));
    button.className = "chart__legend-item";
    button.dataset.series = key;
    const label = button.appendChild(document.createElement("span"));
    label.textContent = key;
    return { button, label };
  });
  const stage = figure.appendChild(document.createElement("div"));
  stage.className = "chart__stage";
  const plot = stage.appendChild(document.createElement("div"));
  plot.className = "chart__plot";
  return { figure, plot, items };
}

const over = (el: Element) => el.dispatchEvent(new Event("pointerover", { bubbles: true }));

describe("bindLegend", () => {
  it("picks out the series whose entry the pointer is on, and lets go when it leaves", () => {
    const { figure, plot, items } = frame();
    const highlight = vi.fn();
    bindLegend(plot, highlight);
    over(items[1]!.label);
    expect(highlight).toHaveBeenLastCalledWith("refunds");
    over(items[1]!.button);
    expect(highlight).toHaveBeenCalledTimes(1);
    over(plot);
    expect(highlight).toHaveBeenLastCalledWith(null);
    over(items[0]!.button);
    figure.dispatchEvent(new Event("pointerleave"));
    expect(highlight.mock.calls.map(([key]) => key)).toEqual(["refunds", null, "revenue", null]);
  });

  it("follows focus that shows, and not focus a click left behind", () => {
    const { plot, items } = frame();
    const highlight = vi.fn();
    bindLegend(plot, highlight);
    const visible = vi.spyOn(items[0]!.button, "matches").mockReturnValue(true);
    items[0]!.button.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(highlight).toHaveBeenLastCalledWith("revenue");
    items[0]!.button.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(highlight).toHaveBeenLastCalledWith(null);
    visible.mockReturnValue(false);
    items[0]!.button.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(highlight).toHaveBeenCalledTimes(2);
  });

  it("prefers the pointer to focus, and goes back to focus when the pointer leaves", () => {
    const { figure, plot, items } = frame();
    const highlight = vi.fn();
    bindLegend(plot, highlight);
    vi.spyOn(items[0]!.button, "matches").mockReturnValue(true);
    items[0]!.button.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    over(items[1]!.button);
    figure.dispatchEvent(new Event("pointerleave"));
    expect(highlight.mock.calls.map(([key]) => key)).toEqual(["revenue", "refunds", "revenue"]);
  });

  it("picks the series out again after a redraw, and stops once destroyed", () => {
    const { plot, items } = frame();
    const highlight = vi.fn();
    const legend = bindLegend(plot, highlight);
    legend.refresh();
    expect(highlight).not.toHaveBeenCalled();
    over(items[0]!.button);
    legend.refresh();
    expect(highlight.mock.calls.map(([key]) => key)).toEqual(["revenue", "revenue"]);
    legend.destroy();
    over(items[1]!.button);
    expect(highlight).toHaveBeenCalledTimes(2);
  });

  it("leaves a plot outside a frame alone", () => {
    const plot = document.body.appendChild(document.createElement("div"));
    const legend = bindLegend(plot, vi.fn());
    expect(() => legend.refresh()).not.toThrow();
  });
});
