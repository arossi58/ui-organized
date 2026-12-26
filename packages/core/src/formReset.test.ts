// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { trackFormReset, type FormResetTarget } from "./formReset.js";

// jsdom's real form reset, reached structurally: core compiles without the DOM
// lib, which is how "./index" is kept DOM-free, and this file is part of it.
interface Node {
  value: string;
  reset(): void;
  addEventListener(type: "reset", listener: (event: { preventDefault(): void }) => void): void;
  elements: { namedItem(name: string): Node };
}
const doc = (
  globalThis as unknown as {
    document: { body: { innerHTML: string }; getElementById(id: string): Node | null };
  }
).document;
const node = (id: string) => doc.getElementById(id)!;
const target = (id: string) => doc.getElementById(id) as unknown as FormResetTarget;
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function form(html: string): Node {
  doc.body.innerHTML = `<form id="f">${html}<button type="reset">Reset</button></form>`;
  return node("f");
}

afterEach(() => {
  doc.body.innerHTML = "";
});

describe("trackFormReset", () => {
  it("calls back after the browser has reset the native controls", async () => {
    const f = form(`<input name="a" value="start"><div id="root"></div>`);
    const input = f.elements.namedItem("a");
    input.value = "changed";
    const seen: string[] = [];
    trackFormReset(target("root"), () => seen.push(input.value));
    f.reset();
    expect(seen).toEqual([]);
    await tick();
    expect(seen).toEqual(["start"]);
  });

  it("keeps the browser's reset off the component's own controls", async () => {
    const f = form(`
      <input name="outside" value="start">
      <div id="root">
        <input name="text" value="start">
        <input type="radio" name="r" value="a"><input type="radio" name="r" value="b" checked>
        <select name="s"><option value="x" selected>X</option><option value="y">Y</option></select>
      </div>`);
    const [outside, text, a, b, select] = ["outside", "text", "r", "r", "s"].map((name, i) =>
      i === 2 || i === 3
        ? (f.elements.namedItem(name) as unknown as { [k: number]: Node })[i - 2]!
        : f.elements.namedItem(name),
    ) as unknown as [Node, Node, { checked: boolean }, { checked: boolean }, Node];
    outside.value = "changed";
    text.value = "changed";
    a.checked = true;
    select.value = "y";
    const seen: string[] = [];
    trackFormReset(target("root"), () =>
      seen.push([outside.value, text.value, a.checked, b.checked, select.value].join(" ")),
    );
    f.reset();
    await tick();
    // Outside the component the browser resets as ever; inside, nothing moves,
    // and the component restores itself from onReset.
    expect(seen).toEqual(["start changed true false y"]);
  });

  it("still lets the reset empty a file input", async () => {
    const f = form(`<div id="root"><input type="file" name="files"></div>`);
    const file = f.elements.namedItem("files") as unknown as { files: unknown; value: string };
    const onReset = vi.fn();
    trackFormReset(target("root"), onReset);
    f.reset();
    await tick();
    expect(onReset).toHaveBeenCalledOnce();
    expect(file.value).toBe("");
  });

  it("finds an input's form through its form attribute", async () => {
    doc.body.innerHTML = `<form id="f"></form><input id="x" form="f">`;
    const onReset = vi.fn();
    trackFormReset(target("x"), onReset);
    node("f").reset();
    await tick();
    expect(onReset).toHaveBeenCalledOnce();
  });

  it("does nothing when a listener cancels the reset, even one that ran after it", async () => {
    const f = form(`<div id="root"></div>`);
    const onReset = vi.fn();
    trackFormReset(target("root"), onReset);
    f.addEventListener("reset", (event) => event.preventDefault());
    f.reset();
    await tick();
    expect(onReset).not.toHaveBeenCalled();
  });

  it("stops listening, pending call included, once cleaned up", async () => {
    const f = form(`<div id="root"></div>`);
    const onReset = vi.fn();
    const stop = trackFormReset(target("root"), onReset);
    f.reset();
    stop();
    f.reset();
    await tick();
    expect(onReset).not.toHaveBeenCalled();
  });

  it("calls back once for resets in quick succession", async () => {
    const f = form(`<div id="root"></div>`);
    const onReset = vi.fn();
    trackFormReset(target("root"), onReset);
    f.reset();
    f.reset();
    await tick();
    expect(onReset).toHaveBeenCalledOnce();
  });

  it("is a no-op outside a form, or with no element", () => {
    doc.body.innerHTML = `<div id="root"></div>`;
    expect(() => trackFormReset(target("root"), vi.fn())()).not.toThrow();
    expect(() => trackFormReset(null, vi.fn())()).not.toThrow();
  });
});
