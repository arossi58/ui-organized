import {
  ChangeDetectorRef,
  Component,
  ViewChild,
  provideZonelessChangeDetection,
  signal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { UioClipboard } from "./clipboard.js";
import { UioCodeBlock } from "../code-block/code-block.js";

/**
 * The copy transition. The browser parity gate drives it too, with the
 * clipboard stubbed, but the timeout and the outputs are asserted here.
 *
 * The copied state is entered only once the write resolves (#271): a refused
 * write keeps the trigger on its copy label and goes to `copyError`. jsdom has
 * no clipboard, so every test stubs `navigator.clipboard`.
 *
 * Inputs are replaced with writable signals rather than bound: JIT never
 * registers initializer-based inputs. See `select.spec.ts`.
 */
@Component({
  standalone: true,
  imports: [UioClipboard],
  template: `<div uioClipboard></div>`,
})
class Host {
  @ViewChild(UioClipboard, { static: true }) clipboard!: UioClipboard;
}

@Component({
  standalone: true,
  imports: [UioCodeBlock],
  template: `<div uioCodeBlock></div>`,
})
class CodeBlockHost {
  @ViewChild(UioCodeBlock, { static: true }) block!: UioCodeBlock;
}

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
}
const allowCopy = () => stubClipboard(vi.fn(() => Promise.resolve()));

/** Lets a write's promise chain settle. */
async function settled() {
  for (let i = 0; i < 10; i++) await Promise.resolve();
}

/** Unhandled rejections Node reports while `run` and one macrotask after it run. */
async function unhandledDuring(run: () => Promise<void>) {
  const seen: unknown[] = [];
  const record = (reason: unknown) => seen.push(reason);
  process.on("unhandledRejection", record);
  try {
    await run();
    await new Promise((resolve) => setTimeout(resolve, 0));
  } finally {
    process.off("unhandledRejection", record);
  }
  return seen;
}

describe("UioClipboard", () => {
  beforeEach(() => {
    allowCopy();
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  const render = (props: Record<string, unknown> = {}) => {
    const fixture = TestBed.createComponent(Host);
    const clipboard = fixture.componentInstance.clipboard;
    const instance = clipboard as unknown as Record<string, unknown>;
    for (const [key, value] of Object.entries(props)) instance[key] = signal(value);
    fixture.detectChanges();

    const host = fixture.nativeElement.querySelector("div[uioClipboard]") as HTMLElement;
    const find = (part: string) => host.querySelector<HTMLElement>(`[data-part="${part}"]`);
    const copied = () =>
      [...host.querySelectorAll("[data-copied]")].map((el) => el.getAttribute("data-part"));
    return { fixture, clipboard, host, find, copied };
  };

  it("marks every part copied once the write succeeds, and puts the state in the accessible name", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(() => Promise.resolve());
    stubClipboard(writeText);
    const { fixture, host, find, copied } = render({ value: "https://ui-organized.dev" });
    const trigger = find("trigger")!;
    expect(host.hasAttribute("data-copied")).toBe(false);
    expect(trigger.getAttribute("aria-label")).toBe("Copy");

    trigger.click();
    await settled();
    fixture.detectChanges();

    expect(writeText).toHaveBeenCalledWith("https://ui-organized.dev");
    expect(host.getAttribute("data-copied")).toBe("");
    expect(copied().sort()).toEqual(["control", "input", "trigger"]);
    expect(trigger.getAttribute("aria-label")).toBe("Copied");
    // Both indicators swap: the glyph and the word.
    expect(trigger.textContent?.trim()).toBe("Copied");
  });

  it("emits statusChange for each success", async () => {
    const { fixture, clipboard, find } = render({ value: "v" });
    const statuses: boolean[] = [];
    clipboard.statusChange.subscribe((status) => statuses.push(status));
    find("trigger")!.click();
    await settled();
    fixture.detectChanges();
    expect(statuses).toEqual([true]);
  });

  it("stays on Copy when the write is refused, and emits copyError", async () => {
    const error = new DOMException("denied", "NotAllowedError");
    stubClipboard(() => Promise.reject(error));
    const { fixture, clipboard, host, find } = render({ value: "v" });
    const errors: unknown[] = [];
    const statuses: boolean[] = [];
    clipboard.copyError.subscribe((reason) => errors.push(reason));
    clipboard.statusChange.subscribe((status) => statuses.push(status));
    const trigger = find("trigger")!;

    const unhandled = await unhandledDuring(async () => {
      trigger.click();
      await settled();
      fixture.detectChanges();
    });
    expect(trigger.textContent?.trim()).toBe("Copy");
    expect(trigger.getAttribute("aria-label")).toBe("Copy");
    expect(host.querySelector("[data-copied]")).toBeNull();
    expect(host.hasAttribute("data-copied")).toBe(false);
    expect(errors).toEqual([error]);
    expect(statuses).toEqual([]);
    expect(unhandled).toEqual([]);
  });

  it("counts a copy made from the value box itself", () => {
    vi.useFakeTimers();
    const { fixture, host, find } = render({ value: "v", timeout: 500 });
    find("input")!.dispatchEvent(new Event("copy"));
    fixture.detectChanges();
    expect(host.getAttribute("data-copied")).toBe("");
    vi.advanceTimersByTime(500);
    fixture.detectChanges();
    expect(host.hasAttribute("data-copied")).toBe(false);
  });

  /**
   * WCAG 2.5.3, Label in Name: the name is the text on the trigger. Ark's fixed
   * "Copy to clipboard" contained the default "Copy" by luck and nothing else,
   * so a `copyLabel` of "Copy URL" left a voice-control user saying a word the
   * button did not answer to. The other three libraries pin the same cases.
   */
  it("names the trigger by its visible label, idle and copied", async () => {
    vi.useFakeTimers();
    const { fixture, find } = render({ value: "v", copyLabel: "Copy URL", copiedLabel: "Done" });
    const trigger = find("trigger")!;
    expect(trigger.textContent?.trim()).toBe("Copy URL");
    expect(trigger.getAttribute("aria-label")).toBe("Copy URL");

    trigger.click();
    await settled();
    fixture.detectChanges();
    expect(trigger.textContent?.trim()).toBe("Done");
    expect(trigger.getAttribute("aria-label")).toBe("Done");
  });

  it("keeps a name when the label is empty and the trigger shows only its icon", () => {
    const { find } = render({ value: "v", copyLabel: "" });
    expect(find("trigger")!.getAttribute("aria-label")).toBe("Copy to clipboard");
  });

  it("reverts after the timeout, and a second copy extends it rather than cutting it short", async () => {
    vi.useFakeTimers();
    const { fixture, host, find } = render({ value: "v", timeout: 1000 });
    const trigger = find("trigger")!;

    trigger.click();
    await settled();
    fixture.detectChanges();
    vi.advanceTimersByTime(600);
    trigger.click();
    await settled();
    fixture.detectChanges();

    // 600ms into the first copy plus 600 more: past the first timeout, and the
    // second must still be showing.
    vi.advanceTimersByTime(600);
    fixture.detectChanges();
    expect(host.getAttribute("data-copied")).toBe("");

    vi.advanceTimersByTime(500);
    fixture.detectChanges();
    expect(host.hasAttribute("data-copied")).toBe(false);
    expect(trigger.textContent?.trim()).toBe("Copy");
  });

  it("spells the input's read-only state the way Ark does, not the way the rest of the library does", () => {
    const { find } = render({ value: "v" });
    // `stateFlag` would write `""` here, which is right everywhere else in this
    // package and wrong here — zag emits the literal string. See the component.
    expect(find("input")!.getAttribute("data-readonly")).toBe("true");
  });

  it("drops the value box entirely in the button variant", () => {
    const { find } = render({ value: "v", variant: "button" });
    expect(find("input")).toBeNull();
    expect(find("trigger")).not.toBeNull();
  });
});

/**
 * CodeBlock's copy button is a Clipboard. JIT wires neither signal inputs nor
 * `output()`s between two components (see above), so the block's code is set on
 * the inner Clipboard here, and `copyError` is read from it; the block forwards
 * it in its template, which only an AOT build compiles.
 */
describe("UioCodeBlock copy button", () => {
  beforeEach(() => {
    allowCopy();
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  const render = () => {
    const fixture = TestBed.createComponent(CodeBlockHost);
    (fixture.componentInstance.block as unknown as Record<string, unknown>)["code"] = signal("v");
    fixture.detectChanges();
    const child = fixture.debugElement.query(By.directive(UioClipboard));
    const inner = child.componentInstance as UioClipboard;
    (inner as unknown as Record<string, unknown>)["value"] = signal("v");
    // The view read the signal this replaced, so nothing tells it to re-read.
    child.injector.get(ChangeDetectorRef).markForCheck();
    fixture.detectChanges();
    const host = fixture.nativeElement.querySelector("div[uioCodeBlock]") as HTMLElement;
    const trigger = host.querySelector<HTMLElement>('[data-part="trigger"]')!;
    return { fixture, inner, host, trigger };
  };

  it("says Copied once the write succeeds, and reverts after the timeout", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(() => Promise.resolve());
    stubClipboard(writeText);
    const { fixture, trigger } = render();

    trigger.click();
    await settled();
    fixture.detectChanges();
    expect(writeText).toHaveBeenCalledWith("v");
    expect(trigger.textContent?.trim()).toBe("Copied");
    expect(trigger.getAttribute("aria-label")).toBe("Copied");

    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    expect(trigger.textContent?.trim()).toBe("Copy");
    expect(trigger.hasAttribute("data-copied")).toBe(false);
  });

  it("stays on Copy when the write is refused, and reports it", async () => {
    const error = new DOMException("denied", "NotAllowedError");
    stubClipboard(() => Promise.reject(error));
    const { fixture, inner, host, trigger } = render();
    const errors: unknown[] = [];
    inner.copyError.subscribe((reason) => errors.push(reason));

    const unhandled = await unhandledDuring(async () => {
      trigger.click();
      await settled();
      fixture.detectChanges();
    });
    expect(trigger.textContent?.trim()).toBe("Copy");
    expect(trigger.getAttribute("aria-label")).toBe("Copy");
    expect(host.querySelector("[data-copied]")).toBeNull();
    expect(errors).toEqual([error]);
    expect(unhandled).toEqual([]);
  });
});
