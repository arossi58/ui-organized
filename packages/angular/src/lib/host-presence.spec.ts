import {
  Component,
  Directive,
  inject,
  provideZonelessChangeDetection,
  signal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { HostPresence } from "./host-presence.js";

/** A host that can be taken out and put back, as `uioTableSubBar` is. */
@Directive({ selector: "[probe]", standalone: true, providers: [HostPresence] })
class Probe {
  readonly presence = inject(HostPresence);
}

/**
 * The DataTable's shape: a part that hides itself, then a block Angular swaps
 * when the table goes from cards back to rows.
 */
@Component({
  standalone: true,
  imports: [Probe],
  template: `
    <div class="root">
      <span probe></span>
      @if (cards()) {
        <p class="cards"></p>
      } @else {
        <p class="rows"></p>
      }
      @if (shown()) {
        <span class="inner" probe></span>
      }
    </div>
  `,
})
class Host {
  readonly cards = signal(true);
  readonly shown = signal(true);
}

describe("HostPresence", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  const render = () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const root = fixture.nativeElement.querySelector(".root") as HTMLElement;
    const probe = root.querySelector("[probe]") as HTMLElement;
    const presence = fixture.debugElement.children[0]!.children[0]!.injector.get(Probe).presence;
    /** The root's elements, in order. */
    const elements = () => [...root.children].map((el) => el.className || el.localName);
    return { fixture, root, probe, presence, elements };
  };

  it("takes the host out and puts it back where it was", () => {
    const { root, probe, presence, elements } = render();
    presence.hide();
    expect(root.contains(probe)).toBe(false);
    expect(elements()).toEqual(["cards", "inner"]);
    presence.show();
    expect(elements()).toEqual(["span", "cards", "inner"]);
  });

  it("puts the host back after Angular has replaced the node that followed it", () => {
    const { fixture, presence, elements } = render();
    presence.hide();
    fixture.componentInstance.cards.set(false);
    fixture.detectChanges();
    expect(elements()).toEqual(["rows", "inner"]);
    // Threw NotFoundError: it went back before the cards, which were gone.
    expect(() => presence.show()).not.toThrow();
    expect(elements()).toEqual(["span", "rows", "inner"]);
  });

  it("leaves nothing behind when a hidden host is destroyed", () => {
    const { fixture, root } = render();
    const inner = fixture.debugElement.queryAll((d) => d.nativeElement.className === "inner")[0]!;
    inner.injector.get(Probe).presence.hide();
    const comments = () =>
      [...root.childNodes].filter((n) => n.nodeType === Node.COMMENT_NODE && n.nodeValue === "")
        .length;
    expect(comments()).toBe(1);
    fixture.componentInstance.shown.set(false);
    fixture.detectChanges();
    expect(comments()).toBe(0);
  });
});
