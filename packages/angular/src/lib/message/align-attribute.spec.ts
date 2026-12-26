import { Component, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { UioMarker } from "../marker/marker.js";
import { UioSectionHeader } from "../page-header/page-header.js";
import { UioBubble, UioMessage, UioMessageGroup } from "./message.js";

/**
 * `align` written on a host is an input, and must not stay on the element too
 * (#293). On a div it is HTML's old alignment attribute, which browsers turn
 * into `text-align`: a Bubble with `align="end"` ran its wrapped lines flush
 * right, ragged on the left, and Message's body and footer did the same. React
 * renders no such attribute. The parity harness sets inputs as properties, so
 * it never wrote the attribute and could not see this.
 */
@Component({
  standalone: true,
  imports: [UioBubble, UioMessage, UioMessageGroup, UioMarker],
  template: `
    <div uioMessageGroup align="end">
      <div uioMessage align="end"><div uioBubble align="end">Long enough to wrap</div></div>
    </div>
    <div uioMarker align="end">1</div>
  `,
})
class Host {}

describe("an align input leaves no align attribute on its host", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  it.each(["uioMessageGroup", "uioMessage", "uioBubble", "uioMarker"])("%s", (selector) => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const host = fixture.nativeElement.querySelector(`[${selector}]`) as HTMLElement;
    expect(host).not.toBeNull();
    expect(host.hasAttribute("align")).toBe(false);
    fixture.destroy();
  });

  it("uioSectionHeader", () => {
    // Created on its own: JIT does not register signal inputs, so its required
    // `title` cannot come from a template here. The attribute is put on the
    // host before the first check, as a template's static attribute would be.
    const fixture = TestBed.createComponent(UioSectionHeader);
    const header = fixture.componentInstance as unknown as Record<string, unknown>;
    header["title"] = signal("Section");
    header["align"] = signal("center");
    const host = fixture.nativeElement as HTMLElement;
    host.setAttribute("align", "center");
    fixture.detectChanges();
    expect(host.classList).toContain("section-header--center");
    expect(host.hasAttribute("align")).toBe(false);
    fixture.destroy();
  });
});
