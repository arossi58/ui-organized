// Puts a form component back to its starting value when its form is reset.
//
// A form's Reset button restores native inputs by itself, but a component's
// value lives in the component, and its inputs only mirror it. Left to the
// browser, a reset either clears a hidden input under a component still
// showing the changed value, or leaves both changed. Every form component in
// the four libraries subscribes with this and restores its own value.
//
// DOM-touching, like focusModality and chat, so it lives behind its own
// "./form-reset" entry and never reaches the recipes in "./index".

/** What the reset event says, described structurally: core compiles without the DOM lib. */
export interface FormResetEvent {
  readonly defaultPrevented: boolean;
  readonly target?: unknown;
}

type ResetListener = (event: FormResetEvent) => void;

/** Something the reset event reaches: the form, or the document it bubbles to. */
interface ResetEventTarget {
  addEventListener(type: "reset", listener: ResetListener): void;
  removeEventListener(type: "reset", listener: ResetListener): void;
}

/** The form, as far as this helper uses it. */
export type ResettableForm = ResetEventTarget;

/** A form control, as far as pinning one uses it. */
interface Control {
  readonly tagName?: string;
  readonly type?: string;
  value?: string;
  defaultValue?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  readonly options?: ArrayLike<{ selected: boolean; defaultSelected: boolean }>;
}

/**
 * The component's root element: it finds the form (through its own `form` when
 * it is an input, which honours a `form="…"` attribute, else its nearest
 * `<form>`), and the controls inside it are the component's own.
 */
export interface FormResetTarget {
  readonly form?: ResettableForm | null;
  readonly ownerDocument?: unknown;
  closest?(selector: string): unknown;
  querySelectorAll?(selector: string): ArrayLike<unknown>;
}

interface TaskClock {
  setTimeout(callback: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

const CONTROLS = "input, select, textarea";

/**
 * Makes the browser's own reset leave a control as it is: its default becomes
 * what it holds now. A file input is left alone; it cannot hold a default, and
 * the reset emptying it is right, since the components drop their files too.
 */
function pin(control: Control): void {
  if (control.tagName === "SELECT") {
    for (const option of Array.from(control.options ?? []))
      option.defaultSelected = option.selected;
  } else if (control.type === "checkbox" || control.type === "radio") {
    control.defaultChecked = control.checked;
  } else if (control.type !== "file" && control.value !== undefined) {
    control.defaultValue = control.value;
  }
}

/**
 * Calls `onReset` once the form around `root` has been reset, and returns the
 * cleanup. A no-op, returning a no-op, when `root` is missing or in no form.
 *
 * The component's own controls are kept out of the browser's reset. The form's
 * `reset` event fires before the browser puts its controls back to their
 * defaults, and a component's controls have whatever defaults its framework
 * happened to render, usually none: left alone, the browser blanks a hidden
 * input, or unchecks every radio, under a component that has just restored
 * itself. So when the event reaches the document, after every listener on the
 * form and whatever renders they caused, each control's default is set to what
 * it holds then, and the browser's reset changes nothing of the component's.
 *
 * `onReset` then runs a task later, once the browser is done: not a microtask,
 * because when a person clicks a Reset button the microtasks run between the
 * event's listeners and the reset itself. It restores the starting value
 * through the component's own state, which renders the controls to match. A
 * reset that a listener cancels is no reset, as for the browser's own controls.
 */
export function trackFormReset(
  root: FormResetTarget | null | undefined,
  onReset: () => void,
): () => void {
  const form = root
    ? (root.form ?? (root.closest?.("form") as ResettableForm | null | undefined))
    : null;
  if (!root || !form) return () => {};
  const doc = root.ownerDocument as ResetEventTarget | undefined;
  const clock = globalThis as unknown as TaskClock;
  let pending: unknown;

  const schedule: ResetListener = (event) => {
    clock.clearTimeout(pending);
    pending = clock.setTimeout(() => {
      pending = undefined;
      if (!event.defaultPrevented) onReset();
    }, 0);
  };
  const keep: ResetListener = (event) => {
    if (event.target !== form || event.defaultPrevented) return;
    const own = root.querySelectorAll ? Array.from(root.querySelectorAll(CONTROLS)) : [];
    for (const control of [root, ...own] as Control[]) {
      if (
        control.tagName === "INPUT" ||
        control.tagName === "SELECT" ||
        control.tagName === "TEXTAREA"
      )
        pin(control);
    }
  };

  form.addEventListener("reset", schedule);
  doc?.addEventListener("reset", keep);
  return () => {
    clock.clearTimeout(pending);
    form.removeEventListener("reset", schedule);
    doc?.removeEventListener("reset", keep);
  };
}
