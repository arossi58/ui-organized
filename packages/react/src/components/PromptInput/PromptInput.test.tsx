// @vitest-environment jsdom
/**
 * PromptInput's keys and states: Enter sends and clears, Shift+Enter and an IME
 * composition never send, blank text is never sent, and while a reply is on
 * its way the one button is Stop. jsdom has no layout, so the auto-grow is
 * tested in core (`autosize.test.ts`) and in the browser.
 */
import { act, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import { PromptInput } from "./PromptInput.js";
import { registerIconSet } from "../../icons/registry.js";

let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  registerIconSet({
    library: "lucide",
    outline: new Proxy({}, { get: () => () => null }),
    svgProps: () => ({}),
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function mount(node: ReactNode) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root.render(node));
  const textarea = container.querySelector("textarea")!;
  const button = () => container.querySelector<HTMLButtonElement>(".prompt-input__submit")!;
  return { textarea, button };
}

const setNativeValue = Object.getOwnPropertyDescriptor(
  HTMLTextAreaElement.prototype,
  "value",
)!.set!;

function type(textarea: HTMLTextAreaElement, text: string) {
  act(() => {
    setNativeValue.call(textarea, text);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

function press(textarea: HTMLTextAreaElement, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key: "Enter",
    bubbles: true,
    cancelable: true,
    ...init,
  });
  act(() => {
    textarea.dispatchEvent(event);
  });
  return event;
}

describe("PromptInput", () => {
  it("sends the text on Enter and clears itself", () => {
    const onSubmit = vi.fn();
    const { textarea } = mount(<PromptInput onSubmit={onSubmit} />);
    type(textarea, "Where's my order?");
    const event = press(textarea);
    expect(event.defaultPrevented).toBe(true);
    expect(onSubmit).toHaveBeenCalledWith("Where's my order?");
    expect(textarea.value).toBe("");
  });

  it("sends from the button too", () => {
    const onSubmit = vi.fn();
    const { textarea, button } = mount(<PromptInput onSubmit={onSubmit} />);
    type(textarea, "Hello");
    expect(button().getAttribute("type")).toBe("submit");
    act(() => button().click());
    expect(onSubmit).toHaveBeenCalledWith("Hello");
  });

  it("leaves Shift+Enter, and the Enter that ends an IME composition, to the textarea", () => {
    const onSubmit = vi.fn();
    const { textarea } = mount(<PromptInput onSubmit={onSubmit} />);
    type(textarea, "こんにちは");
    expect(press(textarea, { shiftKey: true }).defaultPrevented).toBe(false);
    expect(press(textarea, { isComposing: true }).defaultPrevented).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(textarea.value).toBe("こんにちは");
  });

  it("never sends blank text, and marks the button unavailable until there is some", () => {
    const onSubmit = vi.fn();
    const { textarea, button } = mount(<PromptInput onSubmit={onSubmit} />);
    // aria-disabled, not disabled, so a focused button keeps its focus.
    expect(button().disabled).toBe(false);
    expect(button().getAttribute("aria-disabled")).toBe("true");
    act(() => button().click());
    type(textarea, "  \n  ");
    press(textarea);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(button().getAttribute("aria-disabled")).toBe("true");
    type(textarea, "Hi");
    expect(button().hasAttribute("aria-disabled")).toBe(false);
    expect(button().hasAttribute("data-disabled")).toBe(false);
  });

  it("disables everything when disabled", () => {
    const { textarea, button } = mount(<PromptInput disabled defaultValue="Hi" />);
    expect(textarea.disabled).toBe(true);
    expect(button().disabled).toBe(true);
    expect(container.querySelector("form")!.hasAttribute("data-disabled")).toBe(true);
  });

  it("turns the button into Stop while a reply is on its way, and Enter does nothing", () => {
    const onSubmit = vi.fn();
    const onStop = vi.fn();
    const { textarea, button } = mount(
      <PromptInput
        status="streaming"
        onSubmit={onSubmit}
        onStop={onStop}
        defaultValue="Next question"
      />,
    );
    expect(button().getAttribute("aria-label")).toBe("Stop");
    expect(button().getAttribute("type")).toBe("button");
    expect(button().disabled).toBe(false);
    press(textarea);
    expect(onSubmit).not.toHaveBeenCalled();
    act(() => button().click());
    expect(onStop).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(textarea.value).toBe("Next question");
  });

  it("sends again after an error", () => {
    const onSubmit = vi.fn();
    const { textarea, button } = mount(
      <PromptInput status="error" onSubmit={onSubmit} defaultValue="Retry" />,
    );
    expect(button().getAttribute("aria-label")).toBe("Send");
    press(textarea);
    expect(onSubmit).toHaveBeenCalledWith("Retry");
  });

  it("reports every change when controlled, and asks for '' after sending", () => {
    const changes: string[] = [];
    function Controlled() {
      const [value, setValue] = useState("Draft");
      return (
        <PromptInput
          value={value}
          onValueChange={(next) => {
            changes.push(next);
            setValue(next);
          }}
        />
      );
    }
    const { textarea } = mount(<Controlled />);
    expect(textarea.value).toBe("Draft");
    type(textarea, "Draft two");
    press(textarea);
    expect(changes).toEqual(["Draft two", ""]);
    expect(textarea.value).toBe("");
  });

  it("names the textarea and the button, and forwards ref to the textarea", () => {
    let node: HTMLTextAreaElement | null = null;
    const { textarea, button } = mount(
      <PromptInput ref={(el) => (node = el)} label="Ask Jordan" submitLabel="Send message" />,
    );
    expect(node).toBe(textarea);
    expect(textarea.getAttribute("aria-label")).toBe("Ask Jordan");
    expect(textarea.getAttribute("rows")).toBe("1");
    expect(button().getAttribute("aria-label")).toBe("Send message");
  });

  it("hands a press on its surface to the textarea, but not a press on a tool", () => {
    const { textarea } = mount(<PromptInput tools={<button type="button">Attach</button>} />);
    const form = container.querySelector("form")!;
    act(() => {
      form.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
    });
    expect(document.activeElement).toBe(textarea);
    act(() => textarea.blur());
    const tool = container.querySelector<HTMLButtonElement>(".prompt-input__tools button")!;
    const pressTool = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    act(() => {
      tool.dispatchEvent(pressTool);
    });
    expect(pressTool.defaultPrevented).toBe(false);
    expect(document.activeElement).not.toBe(textarea);
  });
});
