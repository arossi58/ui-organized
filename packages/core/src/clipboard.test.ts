import { afterEach, describe, expect, it, vi } from "vitest";
import {
  COPIED_TIMEOUT,
  copyText,
  createCopyStatus,
  type CopyDocument,
  type CopyNode,
} from "./clipboard.js";

/**
 * Just enough of a document: core compiles and tests without the DOM.
 *
 * `writeText` is the async clipboard, or `null` for a page without one, which
 * takes the `execCommand` path; `copied` is what that path's command answers.
 */
function fakeDocument({
  writeText = null as ((text: string) => Promise<void>) | null,
  copied = true,
  selection = true,
} = {}) {
  const attached: CopyNode[] = [];
  const log: string[] = [];
  const doc: CopyDocument = {
    defaultView: {
      navigator: { clipboard: writeText ? { writeText } : undefined },
      getSelection: () =>
        selection
          ? {
              removeAllRanges: () => log.push("clear"),
              addRange: () => log.push("select"),
            }
          : null,
    },
    body: {
      appendChild: (node) => attached.push(node),
      removeChild: (node) => attached.splice(attached.indexOf(node), 1),
    },
    createElement: () => ({ style: {}, textContent: null }),
    createRange: () => ({ selectNodeContents: (node) => log.push(`range:${node.textContent}`) }),
    execCommand: (command) => {
      log.push(`exec:${command}`);
      return copied;
    },
  };
  return { doc, attached, log };
}

const denied = () => Object.assign(new Error("denied"), { name: "NotAllowedError" });

describe("copyText", () => {
  it("writes through the async clipboard when the page has one", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const { doc, log } = fakeDocument({ writeText });
    await copyText("v", doc);
    expect(writeText).toHaveBeenCalledWith("v");
    expect(log).toEqual([]);
  });

  it("rejects with the browser's reason when the async clipboard refuses", async () => {
    const error = denied();
    const { doc } = fakeDocument({ writeText: () => Promise.reject(error) });
    await expect(copyText("v", doc)).rejects.toBe(error);
  });

  it("falls back to a selected node and execCommand, and cleans up after itself", async () => {
    const { doc, attached, log } = fakeDocument();
    await copyText("v", doc);
    expect(log).toEqual(["clear", "range:v", "select", "exec:copy", "clear"]);
    expect(attached).toEqual([]);
  });

  it("rejects when execCommand reports the copy did not happen", async () => {
    const { doc, attached } = fakeDocument({ copied: false });
    await expect(copyText("v", doc)).rejects.toThrow();
    expect(attached).toEqual([]);
  });

  it("rejects, and still removes its node, when execCommand throws", async () => {
    const { doc, attached } = fakeDocument();
    doc.execCommand = () => {
      throw new Error("unsupported");
    };
    await expect(copyText("v", doc)).rejects.toThrow("unsupported");
    expect(attached).toEqual([]);
  });

  it("rejects when there is no selection to copy from", async () => {
    const { doc } = fakeDocument({ selection: false });
    await expect(copyText("v", doc)).rejects.toThrow();
  });
});

describe("createCopyStatus", () => {
  afterEach(() => vi.useRealTimers());

  it("shows copied once the write succeeds, reports it, and reverts after the timeout", async () => {
    vi.useFakeTimers();
    const shown: boolean[] = [];
    const onStatusChange = vi.fn();
    const status = createCopyStatus((copied) => shown.push(copied));
    const { doc } = fakeDocument({ writeText: () => Promise.resolve() });

    await status.copy("v", { onStatusChange }, doc);
    expect(shown).toEqual([true]);
    expect(onStatusChange.mock.calls).toEqual([[true]]);

    vi.advanceTimersByTime(COPIED_TIMEOUT - 1);
    expect(shown).toEqual([true]);
    vi.advanceTimersByTime(1);
    expect(shown).toEqual([true, false]);
    // zag's machine never reported the revert, and neither does this.
    expect(onStatusChange).toHaveBeenCalledTimes(1);
  });

  it("stays on copy when the write fails, and hands the reason over", async () => {
    vi.useFakeTimers();
    const shown: boolean[] = [];
    const onStatusChange = vi.fn();
    const onCopyError = vi.fn();
    const error = denied();
    const status = createCopyStatus((copied) => shown.push(copied));
    const { doc } = fakeDocument({ writeText: () => Promise.reject(error) });

    await expect(status.copy("v", { onStatusChange, onCopyError }, doc)).resolves.toBeUndefined();
    expect(shown).not.toContain(true);
    expect(onStatusChange).not.toHaveBeenCalled();
    expect(onCopyError.mock.calls).toEqual([[error]]);
  });

  it("drops a copied state when a later copy fails", async () => {
    vi.useFakeTimers();
    const shown: boolean[] = [];
    const status = createCopyStatus((copied) => shown.push(copied));
    await status.copy("v", {}, fakeDocument({ writeText: () => Promise.resolve() }).doc);
    await status.copy("v", {}, fakeDocument({ writeText: () => Promise.reject(denied()) }).doc);
    expect(shown.at(-1)).toBe(false);
    // And the first copy's timer does not fire into the idle state later.
    shown.length = 0;
    vi.advanceTimersByTime(COPIED_TIMEOUT);
    expect(shown).toEqual([]);
  });

  it("restarts the timeout on a second copy rather than reverting early", async () => {
    vi.useFakeTimers();
    const shown: boolean[] = [];
    const status = createCopyStatus((copied) => shown.push(copied));
    const { doc } = fakeDocument({ writeText: () => Promise.resolve() });

    await status.copy("v", { timeout: 1000 }, doc);
    vi.advanceTimersByTime(600);
    await status.copy("v", { timeout: 1000 }, doc);
    vi.advanceTimersByTime(600);
    expect(shown.at(-1)).toBe(true);
    vi.advanceTimersByTime(400);
    expect(shown.at(-1)).toBe(false);
  });

  it("counts a copy the browser made itself from the value box", () => {
    vi.useFakeTimers();
    const shown: boolean[] = [];
    const onStatusChange = vi.fn();
    const status = createCopyStatus((copied) => shown.push(copied));
    status.copied({ onStatusChange, timeout: 500 });
    expect(shown).toEqual([true]);
    expect(onStatusChange).toHaveBeenCalledWith(true);
    vi.advanceTimersByTime(500);
    expect(shown).toEqual([true, false]);
  });

  it("changes nothing once destroyed, even for a write already in flight", async () => {
    vi.useFakeTimers();
    const shown: boolean[] = [];
    const onStatusChange = vi.fn();
    const onCopyError = vi.fn();
    let settle!: () => void;
    const pending = new Promise<void>((resolve) => (settle = resolve));
    const status = createCopyStatus((copied) => shown.push(copied));

    const { doc } = fakeDocument({ writeText: () => pending });
    const copy = status.copy("v", { onStatusChange, onCopyError }, doc);
    status.destroy();
    settle();
    await copy;
    expect(shown).toEqual([]);
    expect(onStatusChange).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
