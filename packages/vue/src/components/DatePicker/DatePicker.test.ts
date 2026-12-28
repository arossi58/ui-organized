// @vitest-environment jsdom
//
// Set per file rather than in the package's vite config, for the reason
// Calendar.test.ts gives.
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApp, h, nextTick, type App } from "vue";
import DatePicker from "./DatePicker.vue";

/**
 * `numOfMonths` (#312) and multiple mode's field (#313).
 *
 * Ark counted every month in `numOfMonths` as on show but the component drew
 * one table, so a range could not reach the second month's days. Multiple mode
 * showed only the first date in its field. The parity harness checks the same
 * markup in a browser against the other three libraries; this is what it
 * cannot see: what a form submits, and tags overflowing a narrow field.
 */
beforeAll(() => {
  // The open calendar's positioner watches its size; jsdom has no observer.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

const mounted: App[] = [];
afterEach(() => {
  for (const app of mounted.splice(0)) app.unmount();
  document.body.innerHTML = "";
});

/** zag starts, and an open calendar focuses its day, a frame after mounting. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

async function mount(props: Record<string, unknown>) {
  const form = document.createElement("form");
  document.body.append(form);
  const app = createApp({ render: () => h(DatePicker, { locale: "en-US", ...props }) });
  app.mount(form);
  mounted.push(app);
  await nextTick();
  await settle();
  return form;
}

async function click(element: HTMLElement) {
  element.click();
  await nextTick();
  await settle();
}

const tables = () => [...document.querySelectorAll<HTMLElement>('[data-part="table"]')];
/** A day in its own month's table: a neighbour's table shows it too. */
const day = (iso: string) =>
  document.querySelector<HTMLElement>(
    `[data-part="table-cell-trigger"][data-value="${iso}"]:not([data-outside-range])`,
  )!;
const rangeText = () => document.querySelector('[data-part="range-text"]')?.textContent;

describe("DatePicker numOfMonths", () => {
  // The issue's own example.
  const issue = {
    label: "Stay",
    name: "stay",
    selectionMode: "range",
    numOfMonths: 2,
    defaultValue: ["2026-03-10", "2026-03-13"],
    min: "2026-03-05",
    max: "2026-04-20",
    defaultOpen: true,
  };

  it("draws one table per month, each named after its own", async () => {
    await mount(issue);
    expect(tables().map((table) => table.getAttribute("aria-label"))).toEqual([
      "March 2026",
      "April 2026",
    ]);
    expect(new Set(tables().map((table) => table.id)).size).toBe(2);
    expect(rangeText()).toBe("March 2026 - April 2026");
  });

  it("marks only each table's own month as in range", async () => {
    await mount(issue);
    const [march, april] = tables();
    const cell = '[data-part="table-cell-trigger"][data-value="2026-04-02"]';
    expect(march!.querySelector(cell)?.hasAttribute("data-outside-range")).toBe(true);
    expect(april!.querySelector(cell)?.hasAttribute("data-outside-range")).toBe(false);
  });

  it("lets 2 April be picked, the end of a range begun in March", async () => {
    const form = await mount({ ...issue, formValue: "data" });
    await click(day("2026-03-20"));
    await click(day("2026-04-02"));
    expect(new FormData(form).getAll("stay")).toEqual(["2026-03-20", "2026-04-02"]);
  });

  it("still draws one month by default", async () => {
    await mount({ label: "Date", defaultValue: ["2026-03-14"], defaultOpen: true });
    expect(tables()).toHaveLength(1);
    expect(tables()[0]!.getAttribute("aria-label")).toBe("March 2026");
    expect(rangeText()).toBe("March 2026");
  });
});

describe("DatePicker multiple", () => {
  const several = {
    label: "Dates",
    name: "dates",
    selectionMode: "multiple",
    defaultValue: ["2026-03-14", "2026-03-20"],
  };
  const tagText = (host: HTMLElement) =>
    [...host.querySelectorAll(".date-picker__tags > [data-tag] .tag__label")].map(
      (tag) => tag.textContent,
    );

  it("shows each picked date as a tag, with nothing to type", async () => {
    const host = await mount(several);
    expect(tagText(host)).toEqual(["03/14/2026", "03/20/2026"]);
    expect(host.querySelector('[data-part="input"]')).toBeNull();
    expect(host.querySelector(".date-picker__tags")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("makes the trigger the field, labelled by the label and the dates", async () => {
    const host = await mount(several);
    const trigger = host.querySelector<HTMLElement>('[data-part="trigger"]')!;
    const label = host.querySelector("label")!;
    expect(trigger.classList).toContain("date-picker__field");
    expect(label.htmlFor).toBe(trigger.id);
    const [labelledBy, valueId] = trigger.getAttribute("aria-labelledby")!.split(" ");
    expect(labelledBy).toBe(label.id);
    expect(document.getElementById(valueId!)?.textContent).toBe("03/14/2026, 03/20/2026");
  });

  it("keeps the label on the input in the other modes", async () => {
    const host = await mount({ label: "Date", defaultValue: ["2026-03-14"] });
    expect(host.querySelector("label")!.htmlFor).toBe(
      host.querySelector<HTMLElement>('[data-part="input"]')!.id,
    );
  });

  it("sends the dates as the field shows them, in one entry", async () => {
    const host = await mount(several);
    expect([...new FormData(host)]).toEqual([["dates", "03/14/2026, 03/20/2026"]]);
  });

  it("still sends each ISO date as an entry of its own as data", async () => {
    const host = await mount({ ...several, formValue: "data" });
    expect(new FormData(host).getAll("dates")).toEqual(["2026-03-14", "2026-03-20"]);
  });

  it("removes a date with its tag's button", async () => {
    const host = await mount(several);
    const remove = host.querySelector<HTMLButtonElement>('[aria-label="Remove 03/14/2026"]')!;
    expect(remove.tabIndex).toBe(-1);
    await click(remove);
    expect(tagText(host)).toEqual(["03/20/2026"]);
    expect([...new FormData(host)]).toEqual([["dates", "03/20/2026"]]);
  });

  it("offers no remove buttons when read-only or disabled", async () => {
    expect((await mount({ ...several, readOnly: true })).querySelector(".tag__remove")).toBeNull();
    expect((await mount({ ...several, disabled: true })).querySelector(".tag__remove")).toBeNull();
  });

  it("restores the starting dates on a form reset", async () => {
    const host = await mount(several);
    await click(host.querySelector<HTMLButtonElement>('[aria-label="Remove 03/14/2026"]')!);
    expect(tagText(host)).toEqual(["03/20/2026"]);
    host.reset();
    await nextTick();
    await settle();
    expect(tagText(host)).toEqual(["03/14/2026", "03/20/2026"]);
  });

  /** A 120px row, 50px tags and no gap fit one tag beside the 32px "+N". */
  it("marks the tags that do not fit and counts them in a +N tag", async () => {
    const width = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth")!;
    const rect = Element.prototype.getBoundingClientRect;
    Object.defineProperty(Element.prototype, "clientWidth", {
      configurable: true,
      get(this: Element) {
        return this.classList.contains("date-picker__tags") ? 120 : 0;
      },
    });
    Element.prototype.getBoundingClientRect = function (this: Element) {
      return { width: this.hasAttribute("data-tag") ? 50 : 0 } as DOMRect;
    };
    try {
      const host = await mount({
        ...several,
        defaultValue: ["2026-03-14", "2026-03-20", "2026-03-27"],
      });
      const tags = [...host.querySelectorAll(".date-picker__tags > [data-tag]")];
      expect(tags.map((tag) => tag.hasAttribute("data-overflowed"))).toEqual([false, true, true]);
      expect(host.querySelector(".date-picker__tag-more")?.textContent).toBe("+2");
    } finally {
      Object.defineProperty(Element.prototype, "clientWidth", width);
      Element.prototype.getBoundingClientRect = rect;
    }
  });

  it("leaves range mode's inputs as they were", async () => {
    const host = await mount({
      label: "Stay",
      selectionMode: "range",
      defaultValue: ["2026-03-10", "2026-03-13"],
    });
    expect(host.querySelectorAll('[data-part="input"]')).toHaveLength(2);
    expect(host.querySelector(".date-picker__tags")).toBeNull();
    expect(host.querySelector('[data-part="trigger"]')?.classList).toContain(
      "date-picker__trigger",
    );
  });
});
