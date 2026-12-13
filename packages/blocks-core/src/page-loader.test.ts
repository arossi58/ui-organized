import { afterEach, describe, expect, it, vi } from "vitest";
import {
  blockPageLoaderStyles,
  pageLoaderShowsAtOnce,
  startPageLoaderDelay,
} from "./page-loader.js";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("PageLoader", () => {
  it("defaults to a spinner that fills its container", () => {
    expect(blockPageLoaderStyles()).toBe("block-page-loader block-page-loader--spinner");
    expect(
      blockPageLoaderStyles({ variant: "bar", fill: true, wrapping: true, active: true }),
    ).toBe(
      "block-page-loader block-page-loader--bar block-page-loader--fill block-page-loader--wrapping block-page-loader--active",
    );
  });

  it("shows on the first render only when loading with no delay", () => {
    expect(pageLoaderShowsAtOnce(true, 0)).toBe(true);
    expect(pageLoaderShowsAtOnce(true, -5)).toBe(true);
    expect(pageLoaderShowsAtOnce(true, Number.NaN)).toBe(true);
    expect(pageLoaderShowsAtOnce(true, 200)).toBe(false);
    expect(pageLoaderShowsAtOnce(false, 0)).toBe(false);
  });

  it("shows once the delay has passed, and only once", () => {
    vi.useFakeTimers();
    const show = vi.fn();
    startPageLoaderDelay(200, show);
    vi.advanceTimersByTime(199);
    expect(show).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(show).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1000);
    expect(show).toHaveBeenCalledTimes(1);
  });

  it("never shows after its cleanup, which is safe to call twice", () => {
    vi.useFakeTimers();
    const show = vi.fn();
    const stop = startPageLoaderDelay(200, show);
    vi.advanceTimersByTime(100);
    stop();
    stop();
    vi.advanceTimersByTime(1000);
    expect(show).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("shows in the same task with no delay, or one that isn't a number", () => {
    vi.useFakeTimers();
    for (const delay of [0, -1, Number.NaN]) {
      const show = vi.fn();
      const stop = startPageLoaderDelay(delay, show);
      expect(show, String(delay)).toHaveBeenCalledTimes(1);
      stop();
    }
    expect(vi.getTimerCount()).toBe(0);
  });

  it("shows at once where there is no timer", () => {
    vi.stubGlobal("setTimeout", undefined);
    const show = vi.fn();
    startPageLoaderDelay(200, show)();
    expect(show).toHaveBeenCalledTimes(1);
  });
});
