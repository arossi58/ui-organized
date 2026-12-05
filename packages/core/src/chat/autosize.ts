// Grows a textarea with its text, from one line up to the cap its stylesheet
// sets, and shrinks it again when text is deleted or the field is cleared.
//
// The cap is CSS (PromptInput's `max-block-size`, in `lh`), so this only has to
// say how tall the text is: it collapses the textarea, reads `scrollHeight` and
// sets the height to that. Past the cap the textarea scrolls. It measures on
// every `input` event and whenever the textarea's width changes, which rewraps
// the text. A value set from code doesn't fire `input`, so the libraries call
// `update()` after rendering one.
//
// CSS `field-sizing: content` does this without script, but not yet in every
// browser, and one behaviour everywhere is worth a few lines.
//
// Core compiles without the DOM lib, so the shapes used here are structural.

import type { ResizeObserverConstructor } from "./stickToBottom.js";

/** The textarea. An `HTMLTextAreaElement` satisfies it. */
export interface AutosizeTextarea {
  readonly scrollHeight: number;
  readonly offsetHeight: number;
  readonly clientHeight: number;
  readonly clientWidth: number;
  readonly style: { height: string };
  addEventListener(type: "input", listener: () => void): void;
  removeEventListener(type: "input", listener: () => void): void;
}

export interface AutosizeOptions {
  /** For tests. Defaults to the global `ResizeObserver`; without one, width changes aren't seen. */
  ResizeObserver?: ResizeObserverConstructor;
}

export interface Autosize {
  /** Measure again, after the value was set from code. */
  update(): void;
  destroy(): void;
}

export function autosize(textarea: AutosizeTextarea, options: AutosizeOptions = {}): Autosize {
  const update = () => {
    textarea.style.height = "auto";
    // `scrollHeight` counts the padding but not the border, which a border-box
    // height includes.
    const border = textarea.offsetHeight - textarea.clientHeight;
    textarea.style.height = `${textarea.scrollHeight + border}px`;
  };

  // Our own height changes resize it too; only a new width rewraps the text.
  let width = textarea.clientWidth;
  const onResize = () => {
    if (textarea.clientWidth === width) return;
    width = textarea.clientWidth;
    update();
  };

  textarea.addEventListener("input", update);
  const Observer =
    options.ResizeObserver ??
    (globalThis as { ResizeObserver?: ResizeObserverConstructor }).ResizeObserver;
  const observer = Observer ? new Observer(onResize) : null;
  observer?.observe(textarea);
  update();

  return {
    update,
    destroy() {
      observer?.disconnect();
      textarea.removeEventListener("input", update);
    },
  };
}
