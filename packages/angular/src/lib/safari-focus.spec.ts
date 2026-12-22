import { Component, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { focusClickedInSafari, isSafari } from "./safari-focus.js";
import { UioSwitch } from "./switch/switch.js";

/** Reports the platform and vendor `navigator` gives, as a browser would. */
function pretend(platform: string, vendor: string): void {
  Object.defineProperty(navigator, "platform", { value: platform, configurable: true });
  Object.defineProperty(navigator, "vendor", { value: vendor, configurable: true });
}

const APPLE = "Apple Computer, Inc.";

afterEach(() => {
  // Back to jsdom's own, which sit on the prototype.
  delete (navigator as unknown as Record<string, unknown>)["platform"];
  delete (navigator as unknown as Record<string, unknown>)["vendor"];
});

describe("isSafari", () => {
  it("is Safari on a Mac, an iPhone and an iPad", () => {
    for (const platform of ["MacIntel", "iPhone", "iPad"]) {
      pretend(platform, APPLE);
      expect(isSafari(), platform).toBe(true);
    }
  });

  it("is not Chrome or Firefox on a Mac, nor Safari's vendor elsewhere", () => {
    pretend("MacIntel", "Google Inc.");
    expect(isSafari()).toBe(false);
    pretend("MacIntel", "");
    expect(isSafari()).toBe(false);
    pretend("Linux x86_64", APPLE);
    expect(isSafari()).toBe(false);
  });
});

describe("focusClickedInSafari", () => {
  it("focuses the element the listener is on, in Safari only", () => {
    const button = document.body.appendChild(document.createElement("button"));
    const click = () => {
      button.addEventListener("click", (e) => focusClickedInSafari(e), { once: true });
      button.click();
    };
    pretend("MacIntel", "Google Inc.");
    click();
    // jsdom, like Safari, does not focus a clicked button by itself.
    expect(document.activeElement).toBe(document.body);
    pretend("MacIntel", APPLE);
    click();
    expect(document.activeElement).toBe(button);
    button.remove();
  });
});

@Component({
  standalone: true,
  imports: [UioSwitch],
  template: `<label uioSwitch aria-label="Wifi"></label>`,
})
class SwitchHost {}

describe("a clicked Switch in Safari", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  it("takes focus, so the keyboard carries on from it", () => {
    pretend("MacIntel", APPLE);
    const fixture = TestBed.createComponent(SwitchHost);
    fixture.detectChanges();
    const root = fixture.nativeElement.querySelector("label") as HTMLLabelElement;
    const input = root.querySelector("input") as HTMLInputElement;
    root.click();
    expect(input.checked).toBe(true);
    expect(document.activeElement).toBe(input);
  });
});
