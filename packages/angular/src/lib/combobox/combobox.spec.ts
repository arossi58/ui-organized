import {
  Component,
  ViewChild,
  isSignal,
  type Type,
  provideZonelessChangeDetection,
  signal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { COMBOBOX_LIMIT, COMBOBOX_MORE_MESSAGE } from "@ui-organized/core";
import { UioCombobox, type ComboboxOption } from "./combobox.js";

/**
 * Filtering, the active descendant, and the forms integration — the three halves
 * of a combobox the browser gate cannot reach.
 *
 * The gate opens the popup and compares it. It does not type, because typing
 * moves `aria-activedescendant` and that makes zag append a live region to
 * `document.body` in React alone — an element with an id, in a gate that numbers
 * every id in the document. So the keyboard lives here.
 *
 * Inputs are replaced with writable signals rather than bound: JIT never
 * registers initializer-based inputs. See `select.spec.ts`.
 */
const FRUIT: ComboboxOption[] = [
  { value: "a", label: "Apple" },
  { value: "b", label: "Banana" },
  { value: "c", label: "Cherry", disabled: true },
];

@Component({
  standalone: true,
  imports: [UioCombobox, ReactiveFormsModule],
  template: `<div uioCombobox [formControl]="control"></div>`,
})
class Host {
  @ViewChild(UioCombobox, { static: true }) combobox!: UioCombobox;
  readonly control = new FormControl<string | null>(null);
}

/** No form: one would write its own value, `null`, over the input's. */
@Component({
  standalone: true,
  imports: [UioCombobox],
  template: `<div uioCombobox></div>`,
})
class PlainHost {
  @ViewChild(UioCombobox, { static: true }) combobox!: UioCombobox;
}

describe("UioCombobox", () => {
  /**
   * Destroyed by hand between tests, because the popup is not under the host.
   *
   * The CDK parents every overlay to one `.cdk-overlay-container` that outlives
   * a fixture, so a pane left behind is still the first thing
   * `document.querySelector` finds — and the next test asserts against the
   * previous test's popup.
   */
  let live: { destroy(): void }[] = [];

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => {
    for (const fixture of live) fixture.destroy();
    live = [];
    TestBed.resetTestingModule();
  });

  const render = <T extends Host | PlainHost = Host>(
    props: Record<string, unknown> = {},
    before?: (host: T) => void,
    component: Type<T> = Host as Type<T>,
  ) => {
    const fixture = TestBed.createComponent(component);
    live.push(fixture);
    before?.(fixture.componentInstance);
    const instance = fixture.componentInstance.combobox as unknown as Record<string, unknown>;
    // A signal is taken as-is, so a test can change the list after mount.
    const options = props["options"] ?? FRUIT;
    instance["options"] = isSignal(options) ? options : signal(options);
    for (const [key, value] of Object.entries(props)) {
      if (key !== "options") instance[key] = signal(value);
    }
    fixture.detectChanges();

    const host = fixture.nativeElement.querySelector("div[uioCombobox]") as HTMLElement;
    const input = host.querySelector<HTMLInputElement>('[data-part="input"]')!;
    const trigger = host.querySelector<HTMLButtonElement>('[data-part="trigger"]')!;
    // The popup lives in the CDK's overlay container, not under the host.
    const content = () =>
      document.querySelector<HTMLElement>('.cdk-overlay-container [data-part="content"]')!;
    const items = () => [
      ...document.querySelectorAll<HTMLElement>('.cdk-overlay-container [data-part="item"]'),
    ];
    const labels = () => items().map((item) => item.textContent?.trim());
    const type = (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      fixture.detectChanges();
    };
    const press = (key: string) => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      fixture.detectChanges();
    };
    const open = () => {
      trigger.click();
      fixture.detectChanges();
    };
    return { fixture, host, input, trigger, content, items, labels, type, press, open };
  };

  it("filters the list against the typed text, and opens to show it", () => {
    const { input, content, labels, type } = render();
    expect(content().getAttribute("data-state")).toBe("closed");

    type("ban");
    // Typing opens: a filtered list nobody can see is the one state this control
    // must never be in.
    expect(content().getAttribute("data-state")).toBe("open");
    expect(labels()).toEqual(["Banana"]);
    expect(input.getAttribute("aria-expanded")).toBe("true");
  });

  it("matches without regard to case or accent, which lowercasing does not", () => {
    const { labels, type } = render({
      options: [
        { value: "1", label: "Café" },
        { value: "2", label: "Cabbage" },
      ],
    });
    type("CAFE");
    // A `search`-usage collator at base sensitivity, exactly as zag's filter
    // does it. `toLowerCase().includes()` finds nothing here.
    expect(labels()).toEqual(["Café"]);
  });

  it("shows Ark's Empty part when nothing matches, and no items beside it", () => {
    const { content, items, type } = render({ emptyMessage: "No results found." });
    type("zzz");
    expect(items()).toEqual([]);
    expect(content().getAttribute("data-empty")).toBe("");
    expect(
      document
        .querySelector('.cdk-overlay-container [data-part="empty"]')
        ?.textContent?.trim(),
    ).toBe("No results found.");
  });

  it("moves aria-activedescendant with the arrows, skipping what cannot be chosen", () => {
    const { input, items, open, press } = render();
    open();
    // Opening highlights nothing when nothing is chosen, so the input names no
    // descendant at all.
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);

    press("ArrowDown");
    expect(input.getAttribute("aria-activedescendant")).toBe(items()[0]!.id);
    expect(items()[0]!.getAttribute("data-highlighted")).toBe("");

    press("ArrowDown");
    expect(input.getAttribute("aria-activedescendant")).toBe(items()[1]!.id);
    expect(items()[0]!.hasAttribute("data-highlighted")).toBe(false);

    // Cherry is disabled, and `loopFocus` is on for a combobox — so this wraps
    // to the first option rather than stopping. `UioListbox` stops.
    press("ArrowDown");
    expect(input.getAttribute("aria-activedescendant")).toBe(items()[0]!.id);

    press("ArrowUp");
    expect(input.getAttribute("aria-activedescendant")).toBe(items()[1]!.id);
  });

  it("drops a highlight that has just been filtered away", () => {
    const { input, open, press, type } = render();
    open();
    press("ArrowDown");
    expect(input.hasAttribute("aria-activedescendant")).toBe(true);

    type("cher");
    // Apple is gone from the list; naming it would point assistive tech at an
    // element that is no longer in the document.
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
  });

  it("chooses with Enter, closes, and reports to the form", () => {
    const { fixture, input, content, press, open } = render();
    open();
    press("ArrowDown");
    press("Enter");

    expect(fixture.componentInstance.control.value).toBe("a");
    expect(input.value).toBe("Apple");
    expect(content().getAttribute("data-state")).toBe("closed");
    expect(content().hasAttribute("hidden")).toBe(true);
  });

  it("shows only the chosen option when reopened, because the text is the filter", () => {
    const { fixture, items, labels, open } = render();
    open();
    items()[1]!.click();
    fixture.detectChanges();
    open();

    // Verified against React in the browser: the chosen label is left in the box
    // and the box is what filters. Every library here does this; a port that
    // "fixed" it would be the odd one out.
    expect(labels()).toEqual(["Banana"]);
    expect(items()[0]!.getAttribute("data-state")).toBe("checked");
    expect(items()[0]!.getAttribute("data-highlighted")).toBe("");
  });

  /**
   * The label a combobox starts with is not a query (#217). The other three
   * filter on Ark's `onInputValueChange`, which zag does not fire for the text
   * it starts with, so they open onto every option; Angular filtered by the
   * text itself and opened onto the chosen one alone.
   */
  describe("when it starts with a value", () => {
    it("opens onto every option, the chosen one checked", () => {
      const { input, items, labels, open } = render({ value: "b" }, undefined, PlainHost);
      expect(input.value).toBe("Banana");
      open();
      expect(labels()).toEqual(["Apple", "Banana", "Cherry"]);
      expect(items()[1]!.getAttribute("data-state")).toBe("checked");
    });

    it("does the same for a value a form starts it with", () => {
      const { input, labels, open } = render({}, (host) => host.control.setValue("b"));
      expect(input.value).toBe("Banana");
      open();
      expect(labels()).toEqual(["Apple", "Banana", "Cherry"]);
    });

    it("still filters by what is typed, and by a choice made since", () => {
      const { fixture, items, labels, open, type } = render({ value: "b" }, undefined, PlainHost);
      type("ap");
      expect(labels()).toEqual(["Apple"]);
      items()[0]!.click();
      fixture.detectChanges();
      open();
      expect(labels()).toEqual(["Apple"]);
    });
  });

  it("takes a value from the form and puts its label in the box", () => {
    const { fixture, input } = render();
    fixture.componentInstance.control.setValue("b");
    fixture.detectChanges();
    expect(input.value).toBe("Banana");
  });

  /**
   * A value that arrives before its options — a list fetched after the form was
   * filled in. The value effect tracks `value` alone, so on its own it ran once,
   * found nothing to show, and never looked again: an empty box with the
   * placeholder over a perfectly good selection. Ark's three libraries had the
   * same bug for their own reason; see `SelectedLabelSync` in each.
   */
  describe("when the options arrive after the value", () => {
    const loading = () => {
      const options = signal<ComboboxOption[]>([]);
      const view = render({ options });
      const load = (next: ComboboxOption[]) => {
        options.set(next);
        view.fixture.detectChanges();
      };
      return { ...view, load };
    };

    it("shows the chosen label once the options holding it arrive", () => {
      const { fixture, input, load } = loading();
      fixture.componentInstance.control.setValue("b");
      fixture.detectChanges();
      expect(input.value).toBe("");

      load(FRUIT);
      expect(input.value).toBe("Banana");
    });

    it("waits for the option it needs, not merely for some options", () => {
      const { fixture, input, load } = loading();
      fixture.componentInstance.control.setValue("b");
      fixture.detectChanges();

      load([FRUIT[0]!]);
      expect(input.value).toBe("");
      load(FRUIT);
      expect(input.value).toBe("Banana");
    });

    it("leaves typed text alone when the options arrive mid-query", () => {
      const { fixture, input, load, type } = loading();
      fixture.componentInstance.control.setValue("b");
      fixture.detectChanges();
      type("ch");

      load(FRUIT);
      expect(input.value).toBe("ch");
    });

    it("leaves typed text alone when the options re-render", () => {
      const { fixture, input, load, type } = loading();
      fixture.componentInstance.control.setValue("b");
      load(FRUIT);
      type("ch");

      // A fresh array with the same options in it — a refetch, or a parent that
      // rebuilds the list every render — must not put the label back.
      load(FRUIT.map((option) => ({ ...option })));
      expect(input.value).toBe("ch");
    });
  });

  // #393: Enter accepts a word and Escape drops one while typing Japanese,
  // Chinese or Korean. Chromium and Firefox flag those keydowns `isComposing`;
  // Safari gives only keyCode 229.
  it.each([
    ["isComposing", { isComposing: true }],
    ["keyCode 229", { keyCode: 229 }],
  ])("leaves Enter and Escape to the IME while a word is composed (%s)", (_, composing) => {
    const { fixture, input, content, press, open } = render();
    open();
    press("ArrowDown");
    for (const key of ["Enter", "Escape"]) {
      input.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...composing }),
      );
      fixture.detectChanges();
    }
    expect(fixture.componentInstance.control.value).toBeNull();
    expect(content().getAttribute("data-state")).toBe("open");
  });

  it("closes on Escape without clearing what was chosen", () => {
    const { fixture, content, items, press, open } = render();
    open();
    items()[0]!.click();
    fixture.detectChanges();
    open();
    press("Escape");

    expect(content().getAttribute("data-state")).toBe("closed");
    expect(fixture.componentInstance.control.value).toBe("a");
  });

  it("refuses to open while a reactive form has it disabled", () => {
    const { fixture, content, open } = render();
    fixture.componentInstance.control.disable();
    fixture.detectChanges();
    open();
    expect(content().getAttribute("data-state")).toBe("closed");
    expect(fixture.nativeElement.querySelector("div[uioCombobox]").getAttribute("data-disabled")).toBe("");
  });

  /**
   * Every drawn option is a part the arrow keys walk and Angular renders, so
   * past `limit` (100) the rest are left to typing, behind a row that says so.
   * The chosen option is drawn even past the cap, as the other three must for
   * zag's sake (see `limitMatches` in core).
   */
  describe("with more matches than it draws (#283)", () => {
    /** Option 1 … Option 150: "Option 14" matches eleven of them. */
    const MANY: ComboboxOption[] = Array.from({ length: 150 }, (_, i) => ({
      value: `v${i}`,
      label: `Option ${i + 1}`,
    }));
    const more = () => document.querySelector(".cdk-overlay-container .combobox-popup__more");

    it("draws the first hundred, then a row that says to keep typing", () => {
      const { items, open } = render({ options: MANY }, undefined, PlainHost);
      open();
      // The inputs' written-out defaults, held to core's.
      expect(COMBOBOX_LIMIT).toBe(100);
      expect(items()).toHaveLength(COMBOBOX_LIMIT);
      expect(items()[99]?.dataset["value"]).toBe("v99");
      expect(more()?.textContent?.trim()).toBe(COMBOBOX_MORE_MESSAGE);
      expect(more()?.getAttribute("role")).toBe("presentation");
      expect(more()?.previousElementSibling).toBe(items()[99]);
    });

    it("drops the row once typing narrows the matches below the cap", () => {
      const { items, type } = render({ options: MANY }, undefined, PlainHost);
      type("Option 14");
      expect(items().map((item) => item.dataset["value"])).toEqual([
        "v13",
        ...Array.from({ length: 10 }, (_, i) => `v${139 + i}`),
      ]);
      expect(more()).toBeNull();
    });

    it("draws a chosen option past the cap, and shows its label in the box", () => {
      const { input, items, open } = render({ options: MANY, value: "v139" }, undefined, PlainHost);
      expect(input.value).toBe("Option 140");
      open();
      expect(items()).toHaveLength(101);
      expect(items()[100]?.dataset["value"]).toBe("v139");
      expect(more()).not.toBeNull();
    });

    it("walks only the drawn options with the arrow keys", () => {
      const { input, items, open, press } = render({ options: MANY }, undefined, PlainHost);
      open();
      press("ArrowUp");
      // From nothing highlighted, one step back is the last option drawn.
      expect(input.getAttribute("aria-activedescendant")).toBe(items()[99]!.id);
    });

    it("keeps the tags of chosen options past the cap in multiple mode", () => {
      const { host, items, open } = render(
        { options: MANY, multiple: true, values: ["v2", "v130"] },
        undefined,
        PlainHost,
      );
      const tags = [...host.querySelectorAll(".combobox-field__tags .tag__label")].map((tag) =>
        tag.textContent?.trim(),
      );
      expect(tags).toEqual(["Option 3", "Option 131"]);
      open();
      expect(items()).toHaveLength(101);
    });

    it("draws every match for an Infinity limit, with no row", () => {
      const { items, open } = render({ options: MANY, limit: Infinity }, undefined, PlainHost);
      open();
      expect(items()).toHaveLength(150);
      expect(more()).toBeNull();
    });

    it("takes its own limit and message", () => {
      const { items, open } = render(
        { options: MANY, limit: 20, moreMessage: "Type to narrow" },
        undefined,
        PlainHost,
      );
      open();
      expect(items()).toHaveLength(20);
      expect(more()?.textContent?.trim()).toBe("Type to narrow");
    });
  });

  // #325: the box submits its text, so text that isn't an option must not
  // survive focus leaving it.
  it("puts the chosen label back when focus leaves with other text (#325)", () => {
    const { fixture, input, type, press } = render({ value: "a" }, undefined, PlainHost);
    type("nowhere");
    press("Escape");
    input.dispatchEvent(new FocusEvent("blur"));
    fixture.detectChanges();
    expect(input.value).toBe("Apple");
  });

  it("empties the box when focus leaves with nothing chosen", () => {
    const { fixture, input, type } = render({}, undefined, PlainHost);
    type("nowhere");
    input.dispatchEvent(new FocusEvent("blur"));
    fixture.detectChanges();
    expect(input.value).toBe("");
  });

  it("multiple: empties the query when focus leaves, and keeps the values", () => {
    const { fixture, input, type } = render(
      { multiple: true, values: ["a"] },
      undefined,
      PlainHost,
    );
    type("ban");
    input.dispatchEvent(new FocusEvent("blur"));
    fixture.detectChanges();
    expect(input.value).toBe("");
    const instance = fixture.componentInstance.combobox as unknown as { values(): string[] };
    expect(instance.values()).toEqual(["a"]);
  });

  it("multiple: is required only while nothing is chosen", () => {
    const empty = render({ multiple: true, name: "fruit", required: true, values: [] }, undefined, PlainHost);
    expect(empty.input.required).toBe(true);
    expect(empty.input.getAttribute("aria-required")).toBe("true");
    expect(empty.input.checkValidity()).toBe(false);

    const chosen = render({ multiple: true, name: "fruit", required: true, values: ["a"] }, undefined, PlainHost);
    expect(chosen.input.required).toBe(false);
    expect(chosen.input.getAttribute("aria-required")).toBe("true");
  });

  it("multiple: sends nothing when disabled (#323)", () => {
    const { host } = render(
      { multiple: true, name: "fruit", values: ["a", "b"], disabledInput: true },
      undefined,
      PlainHost,
    );
    const hidden = [...host.querySelectorAll<HTMLInputElement>('input[type="hidden"][name="fruit"]')];
    expect(hidden.map((input) => input.value)).toEqual(["a", "b"]);
    expect(hidden.every((input) => input.disabled)).toBe(true);
  });
});
