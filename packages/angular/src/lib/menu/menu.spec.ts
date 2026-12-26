import {
  Component,
  QueryList,
  ViewChild,
  ViewChildren,
  provideZonelessChangeDetection,
  signal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { UioMenu, UioMenuItem, UioMenuSeparator, UioMenuTrigger } from "./menu.js";

/**
 * The keyboard, which is the whole of a menu that a DOM diff cannot reach.
 *
 * The parity gate compares one keypress — the first ArrowDown — because that is
 * the cheapest way to make `[data-highlighted]` exist at all. Everything after
 * it is here: stopping at the ends, Home/End, type-ahead, choosing, and the two
 * ways out.
 *
 * ── What these specs cannot bind ────────────────────────────────────────────
 *
 * `value` and `select` are initializer-based, and JIT registers neither — so the
 * items take their generated fallback values and the output is subscribed on the
 * instance rather than through `(select)`. Neither is a limitation of the
 * component: the parity harness renders the built package, where both bind
 * normally.
 */
@Component({
  standalone: true,
  imports: [UioMenu, UioMenuTrigger, UioMenuItem, UioMenuSeparator],
  template: `
    <button uioMenuTrigger [menu]="menu">Open</button>
    <uio-menu #menu="uioMenu">
      <div uioMenuItem>Cut</div>
      <div uioMenuSeparator></div>
      <div uioMenuItem>Copy</div>
    </uio-menu>
  `,
})
class Host {
  @ViewChild("menu", { static: true }) menu!: UioMenu;
}

/** Enough items for type-ahead to have choices: two Cs, and a P to disable. */
@Component({
  standalone: true,
  imports: [UioMenu, UioMenuTrigger, UioMenuItem],
  template: `
    <button uioMenuTrigger [menu]="menu">Open</button>
    <uio-menu #menu="uioMenu">
      <div uioMenuItem>Cut</div>
      <div uioMenuItem>Copy</div>
      <div uioMenuItem>Paste</div>
      <div uioMenuItem>Delete</div>
    </uio-menu>
  `,
})
class TypeHost {
  @ViewChildren(UioMenuItem) items!: QueryList<UioMenuItem>;
}

describe("UioMenu", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  const render = () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const trigger = fixture.nativeElement.querySelector("button") as HTMLButtonElement;
    const content = () =>
      document.querySelector<HTMLElement>('.cdk-overlay-container [data-part="content"]')!;
    const items = () => [
      ...document.querySelectorAll<HTMLElement>('.cdk-overlay-container [data-part="item"]'),
    ];
    const press = (key: string) => {
      content().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      fixture.detectChanges();
    };
    return { fixture, trigger, content, items, press, menu: fixture.componentInstance.menu };
  };

  it("focuses the menu itself, not an item", () => {
    // Ark drives a menu with aria-activedescendant, which is why the popup
    // carries tabindex="0". Moving real focus onto items instead would apply
    // every :focus-visible rule in the stylesheet to the wrong element.
    const { fixture, trigger, content } = render();
    trigger.click();
    fixture.detectChanges();
    expect(document.activeElement).toBe(content());
    expect(content().getAttribute("aria-activedescendant")).toBeNull();
    fixture.destroy();
  });

  it("walks the items with the arrows, naming the highlighted one", () => {
    const { fixture, trigger, content, items, press } = render();
    trigger.click();
    fixture.detectChanges();

    press("ArrowDown");
    expect(items()[0]!.hasAttribute("data-highlighted")).toBe(true);
    expect(content().getAttribute("aria-activedescendant")).toBe(items()[0]!.id);

    press("ArrowDown");
    expect(items()[1]!.hasAttribute("data-highlighted")).toBe(true);
    expect(items()[0]!.hasAttribute("data-highlighted")).toBe(false);

    // Stops rather than wrapping: zag's loopFocus is off for a menu.
    press("ArrowDown");
    expect(items()[1]!.hasAttribute("data-highlighted")).toBe(true);
    press("ArrowUp");
    expect(items()[0]!.hasAttribute("data-highlighted")).toBe(true);
    press("ArrowUp");
    expect(items()[0]!.hasAttribute("data-highlighted")).toBe(true);
    fixture.destroy();
  });

  it("jumps to the ends with Home and End", () => {
    const { fixture, trigger, items, press } = render();
    trigger.click();
    fixture.detectChanges();
    press("End");
    expect(items()[1]!.hasAttribute("data-highlighted")).toBe(true);
    press("Home");
    expect(items()[0]!.hasAttribute("data-highlighted")).toBe(true);
    fixture.destroy();
  });

  it("skips the separator, which is not an item", () => {
    // The separator sits between the two items in the DOM. Navigation that
    // counted children rather than registered items would land on it.
    const { fixture, trigger, press, items } = render();
    trigger.click();
    fixture.detectChanges();
    press("ArrowDown");
    press("ArrowDown");
    expect(items().length).toBe(2);
    expect(items()[1]!.hasAttribute("data-highlighted")).toBe(true);
    fixture.destroy();
  });

  it("chooses the highlighted item with Enter, closes, and hands focus back", () => {
    const { fixture, trigger, content, press, menu } = render();
    const chosen: string[] = [];
    menu.select.subscribe((value) => chosen.push(value));
    trigger.focus();
    trigger.click();
    fixture.detectChanges();

    press("ArrowDown");
    press("Enter");
    expect(chosen.length).toBe(1);
    expect(content().getAttribute("data-state")).toBe("closed");
    expect(document.activeElement).toBe(trigger);
    fixture.destroy();
  });

  it("highlights under the pointer as well as under the keyboard", () => {
    // `[data-highlighted]` *is* the hover treatment in the shared stylesheet, so
    // a menu that only wrote it from the keyboard would look dead to a mouse.
    const { fixture, trigger, items } = render();
    trigger.click();
    fixture.detectChanges();
    items()[1]!.dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
    fixture.detectChanges();
    expect(items()[1]!.hasAttribute("data-highlighted")).toBe(true);
    fixture.destroy();
  });

  it("closes on Escape and on Tab, and forgets the highlight", () => {
    const { fixture, trigger, content, press } = render();
    trigger.click();
    fixture.detectChanges();
    press("ArrowDown");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    fixture.detectChanges();
    expect(content().getAttribute("data-state")).toBe("closed");
    expect(content().getAttribute("aria-activedescendant")).toBeNull();

    trigger.click();
    fixture.detectChanges();
    press("Tab");
    expect(content().getAttribute("data-state")).toBe("closed");
    fixture.destroy();
  });

  it("opens from the trigger's own arrow keys", () => {
    // The one thing a click handler cannot give a keyboard user, and the APG's
    // requirement for a menu button.
    const { fixture, trigger, content } = render();
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    fixture.detectChanges();
    expect(content().getAttribute("data-state")).toBe("open");
    fixture.destroy();
  });

  it("opened from the keyboard, highlights an end, as zag does", async () => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    for (const [key, index] of [
      ["Enter", 0],
      [" ", 0],
      ["ArrowDown", 0],
      ["ArrowUp", 1],
    ] as const) {
      const { fixture, trigger, items, content } = render();
      const keydown = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
      trigger.dispatchEvent(keydown);
      fixture.detectChanges();
      // Prevented, or Enter and Space would also click the trigger shut.
      expect(keydown.defaultPrevented).toBe(true);
      await frame();
      fixture.detectChanges();
      expect(content().getAttribute("data-state")).toBe("open");
      expect(items()[index]!.hasAttribute("data-highlighted"), key).toBe(true);
      expect(content().getAttribute("aria-activedescendant")).toBe(items()[index]!.id);
      fixture.destroy();
    }
  });

  it("opened with a click, highlights nothing", async () => {
    const { fixture, trigger, items } = render();
    trigger.click();
    fixture.detectChanges();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    fixture.detectChanges();
    expect(items().some((item) => item.hasAttribute("data-highlighted"))).toBe(false);
    fixture.destroy();
  });

  it("with lazy, is in the document only while open", () => {
    // React's `{open && <MenuContent>}`: a closed menu leaves no popup behind,
    // so the first positioner on a page of many menus is the open one.
    const fixture = TestBed.createComponent(Host);
    const menu = fixture.componentInstance.menu as unknown as Record<string, unknown>;
    menu["lazy"] = signal(true);
    fixture.detectChanges();
    const trigger = fixture.nativeElement.querySelector("button") as HTMLButtonElement;
    const positioner = () => document.querySelector('[data-scope="menu"][data-part="positioner"]');
    const content = () =>
      document.querySelector<HTMLElement>('[data-scope="menu"][data-part="content"]');
    expect(positioner()).toBeNull();
    expect(trigger.getAttribute("data-controls")).toBe(
      fixture.componentInstance.menu.partId("content"),
    );

    trigger.focus();
    trigger.click();
    fixture.detectChanges();
    expect(content()?.getAttribute("data-state")).toBe("open");
    expect(document.activeElement).toBe(content());
    expect(document.querySelectorAll('[data-scope="menu"][data-part="item"]').length).toBe(2);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    fixture.detectChanges();
    expect(positioner()).toBeNull();
    expect(document.activeElement).toBe(trigger);

    // And opens again, onto a fresh surface.
    trigger.click();
    fixture.detectChanges();
    expect(content()?.getAttribute("data-state")).toBe("open");
    expect(document.querySelectorAll('[data-scope="menu"][data-part="positioner"]').length).toBe(1);
    fixture.destroy();
  });
});

describe("UioMenu type-ahead", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  const open = (disabled: number[] = []) => {
    const fixture = TestBed.createComponent(TypeHost);
    fixture.detectChanges();
    // `disabled` is initializer-based, which JIT does not bind, so the spec
    // replaces the signal the item reads — see the note at the top.
    for (const index of disabled) {
      (fixture.componentInstance.items.get(index) as unknown as Record<string, unknown>)[
        "disabled"
      ] = signal(true);
    }
    fixture.nativeElement.querySelector("button").click();
    fixture.detectChanges();
    const content = () =>
      document.querySelector<HTMLElement>('.cdk-overlay-container [data-part="content"]')!;
    const press = (key: string, init: KeyboardEventInit = {}) => {
      content().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, ...init }));
      fixture.detectChanges();
    };
    const highlighted = () =>
      [...document.querySelectorAll<HTMLElement>('.cdk-overlay-container [data-part="item"]')]
        .filter((item) => item.hasAttribute("data-highlighted"))
        .map((item) => item.textContent?.trim());
    return { fixture, content, press, highlighted };
  };

  it("highlights the next item starting with a typed letter, and cycles on a repeat", () => {
    const { fixture, press, highlighted } = open();
    press("c");
    expect(highlighted()).toEqual(["Cut"]);
    // "cc" is a search for "c" again, so it moves on to the next C.
    press("c");
    expect(highlighted()).toEqual(["Copy"]);
    fixture.destroy();
  });

  it("spells out more of a name, staying on the item while it still matches", () => {
    const { fixture, press, highlighted } = open();
    for (const key of "co") press(key);
    // zag's menu search tries the highlighted item first, so "co" goes from
    // Cut to Copy, and "cop" stays there.
    expect(highlighted()).toEqual(["Copy"]);
    press("p");
    expect(highlighted()).toEqual(["Copy"]);
    fixture.destroy();
  });

  it("never lands on a disabled item", () => {
    const { fixture, press, highlighted } = open([2]);
    press("p");
    expect(highlighted()).toEqual([]);
    fixture.destroy();
  });

  it("does not take Alt, Ctrl or Meta with a letter as typing", () => {
    const { fixture, press, highlighted } = open();
    press("d", { altKey: true });
    press("d", { ctrlKey: true });
    press("d", { metaKey: true });
    expect(highlighted()).toEqual([]);
    press("d");
    expect(highlighted()).toEqual(["Delete"]);
    fixture.destroy();
  });

  it("takes Space as part of a search in progress rather than choosing", () => {
    const { fixture, content, press, highlighted } = open();
    press("c");
    press(" ");
    expect(content().getAttribute("data-state")).toBe("open");
    expect(highlighted()).toEqual(["Cut"]);
    fixture.destroy();
  });
});
