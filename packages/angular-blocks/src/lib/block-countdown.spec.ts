/**
 * The countdown Banner and DetailHeader share, on blocks-core's clock, from the
 * built package as the other specs are, on fake timers: it ends at its end and
 * not a tick after, runs at one second a second when given a later end after
 * it ended, reads the date again when the page is shown, stops when the block
 * goes, and draws the library Timer's markup.
 */
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  type WritableSignal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UioTimer } from "@ui-organized/angular";
import { UioBanner, UioDetailHeader } from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";

const T0 = Date.UTC(2030, 0, 1);

beforeEach(() => {
  vi.useFakeTimers({ now: T0 });
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  document.body.innerHTML = "";
  vi.useRealTimers();
});

/**
 * Mount `template` with `to`, a signal it reads as `to()`, and `log`, the time
 * of each completion. Change detection is run by hand, since the timers it
 * would schedule itself on are fake.
 */
async function mount(template: string, end: number) {
  @Component({ standalone: true, imports: [UioBanner, UioDetailHeader, UioTimer], template })
  class Host {
    readonly to: WritableSignal<number> = signal(end);
    readonly log: number[] = [];
    done() {
      this.log.push(Date.now());
    }
  }
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  const flush = async () => {
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
  };
  await flush();
  const host = fixture.nativeElement as HTMLElement;
  return {
    host,
    fixture,
    log: fixture.componentInstance.log,
    seconds: () => host.querySelector('[data-type="seconds"]')?.textContent?.trim() ?? null,
    async advance(ms: number) {
      await vi.advanceTimersByTimeAsync(ms);
      await flush();
    },
    async setTo(next: number) {
      fixture.componentInstance.to.set(next);
      await flush();
    },
  };
}

const BANNER = `<div uioBanner message="Ends in" [countdown]="{ to: to() }" (countdownComplete)="done()"></div>`;
const DETAIL_HEADER = `<section uioDetailHeader title="Launch" [countdown]="{ to: to(), parts: ['minutes', 'seconds'] }" (countdownComplete)="done()"></section>`;

describe.each([
  ["UioBanner", BANNER, ".block-banner__countdown"],
  ["UioDetailHeader", DETAIL_HEADER, ".block-detail-header__countdown"],
])("%s's countdown", (_, template, wrapper) => {
  it("completes at its end, not a second after, and draws nothing then", async () => {
    const block = await mount(template, T0 + 3000);
    expect(block.seconds()).toBe("03");
    await block.advance(2999);
    expect(block.seconds()).toBe("01");
    expect(block.log).toEqual([]);
    await block.advance(1);
    expect(block.log).toEqual([T0 + 3000]);
    expect(block.host.querySelector(wrapper)).toBeNull();
    await block.advance(5000);
    expect(block.log).toHaveLength(1);
  });

  it("runs at one second a second when given a later end after it ended, twice", async () => {
    const block = await mount(template, T0 + 2000);
    await block.advance(2000);
    expect(block.log).toHaveLength(1);
    for (const extension of [5, 7]) {
      const from = Date.now();
      await block.setTo(from + extension * 1000);
      const shown = [block.seconds()];
      for (let i = 1; i < extension; i++) {
        await block.advance(1000);
        shown.push(block.seconds());
      }
      expect(shown).toEqual(
        Array.from({ length: extension }, (_, i) => String(extension - i).padStart(2, "0")),
      );
      expect(vi.getTimerCount()).toBe(1);
      await block.advance(1000);
      expect(block.log.at(-1)).toBe(from + extension * 1000);
    }
    expect(block.log).toHaveLength(3);
  });

  it("reads the date again when the page is shown, as after a sleep", async () => {
    const block = await mount(template, T0 + 10 * 60_000);
    const minutes = () => block.host.querySelector('[data-type="minutes"]')!.textContent?.trim();
    expect(minutes()).toBe("10");
    vi.setSystemTime(T0 + 3 * 60_000);
    document.dispatchEvent(new Event("visibilitychange"));
    block.fixture.detectChanges();
    expect(minutes()).toBe("07");
  });

  it("stops its clock when the block goes", async () => {
    const block = await mount(template, T0 + 60_000);
    expect(vi.getTimerCount()).toBe(1);
    block.fixture.destroy();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("the countdown's markup", () => {
  it("is the library Timer's, at zero before mount", async () => {
    const server = globalThis as { ngServerMode?: boolean };
    server.ngServerMode = true;
    try {
      const block = await mount(
        `<div uioBanner message="Ends in" [countdown]="{ to: to(), parts: ['hours', 'minutes'] }"></div>
         <div id="library"><div uioTimer [parts]="['hours', 'minutes']" [size]="'sm'"></div></div>`,
        T0 + 86_400_000,
      );
      const placeholder = block.host.querySelector(".block-banner__placeholder > .timer")!;
      const library = block.host.querySelector("#library > .timer")!;
      // The same elements, attributes and text, but for zag's ids, which named
      // its machine's elements, the selector Angular matched the Timer by, and
      // the order of the root's classes.
      const shape = (el: Element): string => {
        const attributes = [...el.attributes]
          .filter(({ name }) => !["id", "uiotimer"].includes(name))
          .map(({ name, value }) =>
            name === "class" ? `class=${value.split(/\s+/).sort().join(" ")}` : `${name}=${value}`,
          )
          .sort();
        const children = [...el.childNodes]
          .map((node) =>
            node.nodeType === Node.ELEMENT_NODE
              ? shape(node as Element)
              : node.nodeType === Node.TEXT_NODE
                ? (node.textContent ?? "").trim()
                : "",
          )
          .filter(Boolean);
        return `<${el.tagName} ${attributes.join(" ")}>${children.join("")}</${el.tagName}>`;
      };
      expect(shape(placeholder)).toBe(shape(library));
    } finally {
      delete server.ngServerMode;
    }
  });
});
