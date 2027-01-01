// @vitest-environment jsdom
//
// Set per file rather than in the package's vite config, for the reason
// Calendar.test.ts gives.
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApp, h, nextTick, type App } from "vue";
import { LocaleProvider } from "@ark-ui/vue";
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

/**
 * Typed dates (#398). zag read them with its own `parseDateString`, which knows
 * Latin digits only, and its field let nothing in but the locale's digits and
 * separator: a pasted `2026-04-03` became `20260403`, `April 3, 2026` became
 * `32026`, read as the year 32026 and saved as 9999-01-01. Typed a key at a
 * time, each partial date moved focus, through years like 20260, to 9999.
 */
describe("DatePicker typed dates", () => {
  const picker = (locale: string, defaultValue = ["2026-03-14"]) =>
    mount({ label: "Date", name: "when", formValue: "data", locale, defaultValue });
  const field = (host: HTMLElement) => host.querySelector<HTMLInputElement>('[data-part="input"]')!;
  const saved = (host: HTMLFormElement) => new FormData(host).getAll("when");

  async function leave(input: HTMLInputElement) {
    input.blur();
    await nextTick();
    await settle();
  }
  /** Gives the field `text` all at once, as a paste does, and leaves it. */
  async function paste(input: HTMLInputElement, text: string) {
    input.focus();
    input.value = text;
    input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertFromPaste" }));
    await nextTick();
    await leave(input);
  }
  /**
   * Types `text` over the field's text a key at a time, as after selecting it
   * all, and leaves it. Each key goes after what the machine left.
   */
  async function typeKeys(input: HTMLInputElement, text: string) {
    input.focus();
    let first = true;
    for (const key of text) {
      input.value = first ? key : input.value + key;
      first = false;
      input.dispatchEvent(
        new InputEvent("input", { bubbles: true, inputType: "insertText", data: key }),
      );
      await nextTick();
    }
    await leave(input);
  }

  it.each(["2026-04-03", "April 3, 2026"])(
    "saves 3 April for %j pasted in en-US, not 9999-01-01",
    async (text) => {
      const host = await picker("en-US");
      await paste(field(host), text);
      expect(saved(host)).toEqual(["2026-04-03"]);
      expect(field(host).value).toBe("04/03/2026");
    },
  );

  it("keeps its date, not 9999-01-01, for an ISO date typed a key at a time", async () => {
    // The field takes no hyphens from the keyboard, so this is 20260403.
    const host = await picker("en-US");
    await typeKeys(field(host), "2026-04-03");
    expect(saved(host)).toEqual(["2026-03-14"]);
    expect(field(host).value).toBe("03/14/2026");
  });

  it("keeps its date when the day typed does not exist", async () => {
    const host = await picker("en-GB");
    await typeKeys(field(host), "31/02/2026");
    expect(saved(host)).toEqual(["2026-03-14"]);
  });

  const shownIn = [
    ["ar-EG", "٠٣\u200f/٠٤\u200f/٢٠٢٦"],
    // Gregorian in Persian digits, not the Solar Hijri ۱۴۰۵/۰۱/۱۴.
    ["fa-IR", "۲۰۲۶/۰۴/۰۳"],
  ];

  it.each(shownIn)("shows 3 April in %s as %j", async (locale, shown) => {
    expect(field(await picker(locale, ["2026-04-03"])).value).toBe(shown);
  });

  it.each(shownIn)("reads %s's %j back, typed a key at a time", async (locale, shown) => {
    const host = await picker(locale);
    await typeKeys(field(host), shown!);
    expect(saved(host)).toEqual(["2026-04-03"]);
  });

  it("reads and shows dates in the LocaleProvider's locale when it has none", async () => {
    const form = document.createElement("form");
    document.body.append(form);
    const app = createApp({
      render: () =>
        h(LocaleProvider, { locale: "de-DE" }, () =>
          h(DatePicker, {
            label: "Date",
            name: "when",
            formValue: "data",
            defaultValue: ["2026-03-14"],
          }),
        ),
    });
    app.mount(form);
    mounted.push(app);
    await nextTick();
    await settle();
    expect(field(form).placeholder).toBe("dd.mm.yyyy");
    await paste(field(form), "3. April 2026");
    expect(saved(form)).toEqual(["2026-04-03"]);
    expect(field(form).value).toBe("03.04.2026");
  });
});
