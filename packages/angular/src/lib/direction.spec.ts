import { Directionality } from "@angular/cdk/bidi";
import { ApplicationRef, Component, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it } from "vitest";
import { injectDirection, provideDirection } from "./direction.js";

@Component({ standalone: true, template: "" })
class Reader {
  readonly dir = injectDirection();
}

describe("direction", () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.documentElement.removeAttribute("dir");
  });

  const read = (providers: unknown[] = []) => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), ...(providers as never[])],
    });
    return TestBed.createComponent(Reader).componentInstance.dir;
  };

  it("is ltr in a page that says nothing", () => {
    expect(read()()).toBe("ltr");
  });

  it("reads the page's dir, as the CDK does", () => {
    document.documentElement.dir = "rtl";
    expect(read()()).toBe("rtl");
  });

  it("is overridden by provideDirection, whatever the page says", () => {
    document.documentElement.dir = "rtl";
    expect(read([provideDirection("ltr")])()).toBe("ltr");
  });

  it("follows a signal, and announces the switch on Directionality.change", async () => {
    const source = signal<"ltr" | "rtl">("ltr");
    const dir = read([provideDirection(source)]);
    const changes: string[] = [];
    TestBed.inject(Directionality).change.subscribe((value) => changes.push(value));
    expect(dir()).toBe("ltr");

    source.set("rtl");
    TestBed.inject(ApplicationRef).tick();
    await Promise.resolve();
    TestBed.inject(ApplicationRef).tick();
    expect(dir()).toBe("rtl");
    expect(changes).toEqual(["rtl"]);
  });
});
