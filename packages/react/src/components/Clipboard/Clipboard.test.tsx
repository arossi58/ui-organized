// @vitest-environment jsdom
/**
 * The trigger's accessible name is the text on it (WCAG 2.5.3, Label in Name).
 *
 * Ark names the trigger "Copy to clipboard" / "Copied to clipboard" whatever it
 * shows. That passed only while the visible text was the default "Copy", which
 * the name happens to contain; a `copyLabel` of "Copy URL" left a voice-control
 * user saying a word the button did not answer to. Svelte, Vue and Angular pin
 * the same cases in their own Clipboard tests.
 */
import { StrictMode, act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import { Clipboard } from "./Clipboard.js";
import { CodeBlock } from "../CodeBlock/CodeBlock.js";
import { registerIconSet } from "../../icons/registry.js";

let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  // The trigger's glyphs are icons; a stub set keeps the missing-set warning out.
  registerIconSet({
    library: "lucide",
    outline: new Proxy({}, { get: () => () => null }),
    svgProps: () => ({}),
  });
  allowCopy();
});

// jsdom has no clipboard, and the fallback it would take needs execCommand.
function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
}
const allowCopy = () => stubClipboard(vi.fn(() => Promise.resolve()));

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
  allowCopy();
});

function mount(node: ReactNode) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root.render(node));
  return container.querySelector<HTMLButtonElement>('[data-part="trigger"]')!;
}

describe("Clipboard trigger name", () => {
  it("is the copy label, and contains the visible text", () => {
    const trigger = mount(<Clipboard value="v" copyLabel="Copy URL" copiedLabel="Done" />);
    expect(trigger.textContent?.trim()).toBe("Copy URL");
    expect(trigger.getAttribute("aria-label")).toBe("Copy URL");
  });

  it("follows the copied label once copied", async () => {
    const trigger = mount(<Clipboard value="v" copyLabel="Copy URL" copiedLabel="Done" />);
    await act(async () => trigger.click());
    expect(trigger.textContent?.trim()).toBe("Done");
    expect(trigger.getAttribute("aria-label")).toBe("Done");
  });

  it("is the visible default too", () => {
    expect(mount(<Clipboard value="v" />).getAttribute("aria-label")).toBe("Copy");
  });

  it("keeps a name when the label is empty and the trigger shows only its icon", () => {
    expect(mount(<Clipboard value="v" copyLabel="" />).getAttribute("aria-label")).toBe(
      "Copy to clipboard",
    );
  });
});

/**
 * #271: a copy the browser refuses must not say "Copied".
 *
 * Ark's machine entered its copied state on every press without waiting for the
 * write, so a page without clipboard permission showed "Copied" over an empty
 * clipboard, and the rejection went unhandled. Svelte, Vue and Angular pin the
 * same cases.
 */
describe("Clipboard copy outcome", () => {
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

  it.each([
    ["Clipboard", (props: object) => <Clipboard value="v" {...props} />],
    ["CodeBlock", (props: object) => <CodeBlock code="v" {...props} />],
  ])(
    "%s: says Copied once the write succeeds, and reverts after the timeout",
    async (_, render) => {
      vi.useFakeTimers();
      const writeText = vi.fn(() => Promise.resolve());
      stubClipboard(writeText);
      const trigger = mount(render({}));

      await act(async () => trigger.click());
      expect(writeText).toHaveBeenCalledWith("v");
      expect(trigger.textContent?.trim()).toBe("Copied");
      expect(trigger.getAttribute("aria-label")).toBe("Copied");
      expect(trigger.hasAttribute("data-copied")).toBe(true);

      act(() => vi.advanceTimersByTime(3000));
      expect(trigger.textContent?.trim()).toBe("Copy");
      expect(trigger.getAttribute("aria-label")).toBe("Copy");
      expect(trigger.hasAttribute("data-copied")).toBe(false);
    },
  );

  it("still copies under StrictMode, whose second mount follows a destroying unmount", async () => {
    const trigger = mount(
      <StrictMode>
        <Clipboard value="v" />
      </StrictMode>,
    );
    await act(async () => trigger.click());
    expect(trigger.textContent?.trim()).toBe("Copied");
  });

  it("reports each success to onStatusChange", async () => {
    const onStatusChange = vi.fn();
    const trigger = mount(<Clipboard value="v" onStatusChange={onStatusChange} />);
    await act(async () => trigger.click());
    expect(onStatusChange.mock.calls).toEqual([[true]]);
  });

  it.each([
    ["Clipboard", (props: object) => <Clipboard value="v" {...props} />],
    ["CodeBlock", (props: object) => <CodeBlock code="v" {...props} />],
  ])("%s: stays on Copy when the write is refused, and reports it", async (_, render) => {
    const error = new DOMException("denied", "NotAllowedError");
    stubClipboard(() => Promise.reject(error));
    const onCopyError = vi.fn();
    const trigger = mount(render({ onCopyError }));

    const unhandled = await unhandledDuring(async () => {
      await act(async () => trigger.click());
    });
    expect(trigger.textContent?.trim()).toBe("Copy");
    expect(trigger.getAttribute("aria-label")).toBe("Copy");
    expect(container.querySelector("[data-copied]")).toBeNull();
    expect(onCopyError.mock.calls).toEqual([[error]]);
    expect(unhandled).toEqual([]);
  });

  it("leaves no rejection unhandled when nobody listens for the error", async () => {
    stubClipboard(() => Promise.reject(new DOMException("denied", "NotAllowedError")));
    const trigger = mount(<Clipboard value="v" />);
    const unhandled = await unhandledDuring(async () => {
      await act(async () => trigger.click());
    });
    expect(unhandled).toEqual([]);
    expect(trigger.textContent?.trim()).toBe("Copy");
  });
});
