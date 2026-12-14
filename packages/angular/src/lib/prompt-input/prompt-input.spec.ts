import { Component, Input, ViewChild, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { UioPromptInput } from "./prompt-input.js";

// JIT has no compiler transform for signal inputs, so the ones bound here are
// declared by hand (see app-shell.spec.ts). The binding still runs through each
// input's own transform.
for (const name of ["status", "stopLabel"]) {
  Input({ isSignal: true, alias: name } as Input)(UioPromptInput.prototype, name);
}
ViewChild("textarea", { isSignal: true } as never)(UioPromptInput.prototype, "textarea");

@Component({
  standalone: true,
  imports: [UioPromptInput],
  template: `<form uioPromptInput [status]="status" [stopLabel]="stopLabel"></form>`,
})
class Host {
  status: "ready" | "streaming" = "ready";
  stopLabel: string | undefined = undefined;
}

describe("UioPromptInput", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  const button = (fixture: { nativeElement: HTMLElement }) =>
    fixture.nativeElement.querySelector<HTMLButtonElement>(".prompt-input__submit")!;

  it("marks an empty Send aria-disabled in the render itself, not after it", () => {
    // React has it in the server render. A view check alone runs no
    // after-render hook, which is where it used to be written.
    const fixture = TestBed.createComponent(Host);
    fixture.componentRef.changeDetectorRef.detectChanges();
    expect(button(fixture).getAttribute("aria-disabled")).toBe("true");

    const textarea = fixture.nativeElement.querySelector("textarea") as HTMLTextAreaElement;
    textarea.value = "Hello";
    textarea.dispatchEvent(new Event("input"));
    fixture.detectChanges();
    expect(button(fixture).hasAttribute("aria-disabled")).toBe(false);
  });

  it('names Stop "Stop" when its label is bound to undefined', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.status = "streaming";
    fixture.detectChanges();
    expect(button(fixture).getAttribute("aria-label")).toBe("Stop");

    fixture.componentInstance.stopLabel = "Stop generating";
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(button(fixture).getAttribute("aria-label")).toBe("Stop generating");
  });
});
