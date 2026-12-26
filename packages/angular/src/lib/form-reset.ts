import {
  DestroyRef,
  ElementRef,
  Injector,
  PendingTasks,
  afterNextRender,
  inject,
  untracked,
} from "@angular/core";
import { ControlContainer, NgControl, type AbstractControl } from "@angular/forms";
import { trackFormReset } from "@ui-organized/core/form-reset";

/**
 * Puts a form component back to its starting value when its form is reset.
 * Call it from a constructor or field initialiser (it injects).
 *
 * `read` gives the starting value: the model as the component mounted with
 * it, read once after the first render and a microtask more, so both a
 * one-way `[value]` and a form control's first `writeValue` have arrived
 * (`ngModel` writes its first value a microtask after the first pass).
 * `restore` gets that value after every reset of the host's form, and puts
 * it back through the component's own change path, as an edit would: the
 * model, the change output and the ControlValueAccessor's `onChange`, so a
 * bound model and a form control follow.
 *
 * The browser's own reset is kept off the host's controls (see core's
 * `trackFormReset`), and the restore, a task after the reset, is a pending
 * task, so `whenStable` waits for the value it puts back.
 *
 * Except under Angular's own forms: a control that belongs to an `NgForm` or
 * a `[formGroup]` was already reset by that directive, during the reset event,
 * to the value the app gave it (pristine and untouched, or `null` for a
 * nullable control), and that is the app's reset. Restoring the mounted value
 * on top would mark the control dirty and undo it. A standalone `[formControl]`
 * or `ngModel`, which no directive resets, is restored as above.
 */
export function formReset<T>(read: () => T, restore: (start: T) => void): FormResetRef {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const tasks = inject(PendingTasks);
  const injector = inject(Injector);
  const container = inject(ControlContainer, { optional: true });
  let stop = (): void => {};
  let destroyed = false;
  inject(DestroyRef).onDestroy(() => {
    destroyed = true;
    stop();
  });
  afterNextRender(() => {
    void Promise.resolve().then(() => {
      if (destroyed) return;
      const start = untracked(read);
      const untrack = trackFormReset(host, () => {
        if (!resetByAngularForms(injector, container)) restore(start);
      });
      // Registered after trackFormReset's own listener, so its timer runs
      // after the restore: the restore's render is pending by then.
      const form = host.closest("form");
      const pending = (): void => {
        const done = tasks.add();
        setTimeout(done, 0);
      };
      form?.addEventListener("reset", pending);
      stop = () => {
        untrack();
        form?.removeEventListener("reset", pending);
      };
    });
  });
  return { destroy: () => stop() };
}

/**
 * Whether the host's form control belongs to the form directive above it, so
 * that directive's own reset has already put it back. `NgControl` is looked up
 * at reset time, not injected: it depends on the host as its value accessor.
 */
function resetByAngularForms(injector: Injector, container: ControlContainer | null): boolean {
  if (!container) return false;
  const control = injector.get(NgControl, null, { self: true, optional: true })?.control;
  const root = (container.formDirective as { form?: AbstractControl } | null)?.form;
  for (let node: AbstractControl | null | undefined = control; node; node = node.parent) {
    if (node === root) return true;
  }
  return false;
}

/** What `formReset` returns: the subscription, which ends with the component anyway. */
export interface FormResetRef {
  destroy(): void;
}

/** Whether two values are the same, a list by its items: what a reset compares. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((item, i) => Object.is(item, b[i]));
  return Object.is(a, b);
}
