import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { keepCarouselOnPage, type CarouselStrip } from "./Carousel.styles.js";

/**
 * A strip and its window, as far as `keepCarouselOnPage` touches them. Animation
 * frames run on the (fake) timer queue, so a test advances time to reach them.
 */
function strip(scrollLeft: number) {
  const win = Object.assign(new EventTarget(), {
    setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms) as unknown as number,
    clearTimeout: (id: number | undefined) => clearTimeout(id),
    requestAnimationFrame: (fn: () => void) => setTimeout(fn, 16) as unknown as number,
    cancelAnimationFrame: (id: number) => clearTimeout(id),
  });
  const el = Object.assign(new EventTarget(), {
    scrollLeft,
    scrollTop: 0,
    ownerDocument: { defaultView: win },
    scrollTo: vi.fn((options: { left?: number; top?: number }) => {
      if (options.left != null) el.scrollLeft = options.left;
    }),
  });
  return { el, win };
}

/** Page 1 of a strip whose pages start at 0, 584 and 1168. */
const onPageOne = { snapPoint: () => 584, horizontal: () => true };

describe("keepCarouselOnPage", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("puts a strip that came to rest between pages back on its page, at once", () => {
    const { el } = strip(660);
    keepCarouselOnPage(el as unknown as CarouselStrip, onPageOne);
    el.dispatchEvent(new Event("scrollend"));
    vi.advanceTimersByTime(16);
    expect(el.scrollTo).toHaveBeenCalledWith({ left: 584, behavior: "instant" });
    expect(el.scrollLeft).toBe(584);
  });

  it("takes a quiet spell as the end of a scroll where scrollend never fires", () => {
    const { el } = strip(660);
    keepCarouselOnPage(el as unknown as CarouselStrip, onPageOne);
    el.dispatchEvent(new Event("scroll"));
    vi.advanceTimersByTime(100);
    el.dispatchEvent(new Event("scroll"));
    vi.advanceTimersByTime(140);
    expect(el.scrollTo).not.toHaveBeenCalled();
    vi.advanceTimersByTime(30);
    expect(el.scrollTo).toHaveBeenCalledOnce();
  });

  it("leaves a strip within a pixel of its page alone", () => {
    const { el } = strip(585);
    keepCarouselOnPage(el as unknown as CarouselStrip, onPageOne);
    el.dispatchEvent(new Event("scrollend"));
    vi.advanceTimersByTime(16);
    expect(el.scrollTo).not.toHaveBeenCalled();
  });

  it("does not pull a strip the user is still holding", () => {
    const { el, win } = strip(660);
    keepCarouselOnPage(el as unknown as CarouselStrip, onPageOne);
    el.dispatchEvent(new Event("pointerdown"));
    el.dispatchEvent(new Event("scrollend"));
    vi.advanceTimersByTime(16);
    expect(el.scrollTo).not.toHaveBeenCalled();

    win.dispatchEvent(new Event("pointerup"));
    el.dispatchEvent(new Event("scrollend"));
    vi.advanceTimersByTime(16);
    expect(el.scrollTo).toHaveBeenCalledOnce();
  });

  it("scrolls down a vertical strip, and waits while the page is unknown", () => {
    const { el } = strip(0);
    el.scrollTop = 30;
    const page: { snap?: number } = {};
    keepCarouselOnPage(el as unknown as CarouselStrip, {
      snapPoint: () => page.snap,
      horizontal: () => false,
    });
    el.dispatchEvent(new Event("scrollend"));
    vi.advanceTimersByTime(16);
    expect(el.scrollTo).not.toHaveBeenCalled();

    page.snap = 0;
    el.dispatchEvent(new Event("scrollend"));
    vi.advanceTimersByTime(16);
    expect(el.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("stops watching once stopped", () => {
    const { el } = strip(660);
    const stop = keepCarouselOnPage(el as unknown as CarouselStrip, onPageOne);
    el.dispatchEvent(new Event("scroll"));
    stop();
    el.dispatchEvent(new Event("scrollend"));
    vi.advanceTimersByTime(500);
    expect(el.scrollTo).not.toHaveBeenCalled();
  });
});
