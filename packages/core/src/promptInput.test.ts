import { describe, expect, it } from "vitest";
import {
  canSubmitPrompt,
  isPromptBusy,
  isPromptSubmitKey,
  pressFocusesPrompt,
} from "./promptInput.js";

const key = (overrides: Partial<Parameters<typeof isPromptSubmitKey>[0]> = {}) => ({
  key: "Enter",
  shiftKey: false,
  altKey: false,
  ...overrides,
});

describe("isPromptSubmitKey", () => {
  it("sends on Enter, and on Ctrl+Enter or ⌘+Enter", () => {
    expect(isPromptSubmitKey(key())).toBe(true);
    expect(isPromptSubmitKey({ ...key(), ctrlKey: true } as never)).toBe(true);
    expect(isPromptSubmitKey({ ...key(), metaKey: true } as never)).toBe(true);
  });

  it("leaves Shift+Enter and Alt+Enter to add a line", () => {
    expect(isPromptSubmitKey(key({ shiftKey: true }))).toBe(false);
    expect(isPromptSubmitKey(key({ altKey: true }))).toBe(false);
  });

  it("never sends on the Enter that ends an IME composition", () => {
    expect(isPromptSubmitKey(key({ isComposing: true }))).toBe(false);
    // Safari: the flag is already cleared, but the keyCode isn't.
    expect(isPromptSubmitKey(key({ isComposing: false, keyCode: 229 }))).toBe(false);
  });

  it("ignores every other key", () => {
    expect(isPromptSubmitKey(key({ key: "a" }))).toBe(false);
    expect(isPromptSubmitKey(key({ key: "Tab" }))).toBe(false);
  });
});

describe("isPromptBusy and canSubmitPrompt", () => {
  it("is busy while a reply is submitted or streaming", () => {
    expect(isPromptBusy("submitted")).toBe(true);
    expect(isPromptBusy("streaming")).toBe(true);
    expect(isPromptBusy("ready")).toBe(false);
    expect(isPromptBusy("error")).toBe(false);
  });

  it("sends text, never blank space, and nothing while busy or disabled", () => {
    expect(canSubmitPrompt("Hi", "ready")).toBe(true);
    expect(canSubmitPrompt("Try again", "error")).toBe(true);
    expect(canSubmitPrompt("  \n ", "ready")).toBe(false);
    expect(canSubmitPrompt("Hi", "streaming")).toBe(false);
    expect(canSubmitPrompt("Hi", "ready", true)).toBe(false);
  });
});

describe("pressFocusesPrompt", () => {
  const at = (insideControl: boolean) => ({ closest: () => (insideControl ? {} : null) });

  it("hands a press on the surface to the textarea, and leaves controls alone", () => {
    expect(pressFocusesPrompt(at(false))).toBe(true);
    expect(pressFocusesPrompt(at(true))).toBe(false);
    expect(pressFocusesPrompt(null)).toBe(false);
  });
});
