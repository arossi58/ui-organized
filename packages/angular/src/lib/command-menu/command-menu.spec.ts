import { Component, ViewChild, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { UioCommandMenu, type CommandMenuItem } from "./command-menu.js";

/**
 * Inputs are replaced with writable signals rather than bound, and outputs are
 * subscribed to rather than bound: JIT never registers initializer-based
 * inputs or outputs. See `select.spec.ts`.
 */
@Component({
  standalone: true,
  imports: [UioCommandMenu],
  template: `<uio-command-menu />`,
})
class Host {
  @ViewChild(UioCommandMenu, { static: true }) menu!: UioCommandMenu;
}

const ITEMS: CommandMenuItem[] = [
  { value: "new", label: "New file" },
  { value: "open", label: "Open file" },
];

describe("UioCommandMenu", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  const render = () => {
    const fixture = TestBed.createComponent(Host);
    const { menu } = fixture.componentInstance;
    (menu as unknown as Record<string, unknown>)["items"] = signal(ITEMS);
    const ran: string[] = [];
    menu.select.subscribe((value) => ran.push(value));
    menu.open.set(true);
    fixture.detectChanges();
    const input = document.querySelector<HTMLInputElement>(".command-menu__input")!;
    const press = (key: string, init: KeyboardEventInit = {}) => {
      input.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }),
      );
      fixture.detectChanges();
    };
    return { fixture, input, press, ran };
  };

  // #393: Enter accepts a word while typing Japanese, Chinese or Korean.
  // Chromium and Firefox flag that keydown `isComposing`; Safari gives only
  // keyCode 229.
  it.each([
    ["isComposing", { isComposing: true }],
    ["keyCode 229", { keyCode: 229 }],
  ])("runs nothing on an Enter that accepts an IME word (%s)", (_, composing) => {
    const { fixture, input, press, ran } = render();
    expect(input).not.toBeNull();
    press("ArrowDown");
    press("Enter", composing);
    expect(ran).toEqual([]);

    press("Enter");
    expect(ran).toEqual(["open"]);
    fixture.destroy();
  });
});
