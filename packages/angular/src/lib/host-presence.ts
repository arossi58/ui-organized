import { isPlatformServer } from "@angular/common";
import { DestroyRef, ElementRef, PLATFORM_ID, inject } from "@angular/core";

/** Marks a host hidden by the server, as opposed to one the caller hid. */
const SERVER_ABSENT = "data-absent";

/**
 * Take a component's own host element out of the DOM, and put it back.
 *
 * Several components in this library render **nothing** in some state — `Icon`
 * with a name its set does not have, `FieldError` with an empty message. In the
 * other three libraries that is a `return null` and no element exists. An
 * Angular directive cannot decline to render the element the caller wrote, so it
 * removes it instead.
 *
 * That has to be reversible. A one-way removal makes
 * `<span uioFieldError [message]="error()">` permanently dead the first time
 * `error()` is empty — which is its *initial* state on every form. So an empty
 * comment holds the host's place while it is out, and `show()` swaps the host
 * back in for it. The comment is ours, so Angular never moves or removes it;
 * remembering the host's next sibling instead broke as soon as Angular removed
 * that sibling, as a DataTable does with its cards when it widens back into a
 * table (`insertBefore` on a node no longer there).
 *
 * Leaving an empty element behind is not an option: `.icon` and `.field-error`
 * both carry layout, and an empty one holds space in a row that has none in the
 * other three libraries.
 *
 * On the server the host stays, `hidden`, and is taken out in the browser.
 * Hydration claims the server's elements where the template says they are, so
 * a host taken out on the server left a comment where hydration looked for the
 * element, and stopped it with NG0500 (#246). `data-absent` says the server hid
 * it, so the browser never strips a `hidden` the caller wrote.
 */
export class HostPresence {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly server = isPlatformServer(inject(PLATFORM_ID));
  /** Where the host was, while it is out of the DOM. */
  private placeholder: Comment | null = null;

  constructor() {
    // A host destroyed while out takes its placeholder with it.
    inject(DestroyRef).onDestroy(() => {
      this.placeholder?.parentNode?.removeChild(this.placeholder);
      this.placeholder = null;
    });
  }

  hide(): void {
    const element = this.host.nativeElement;
    if (this.server) {
      if (!element.hasAttribute("hidden")) {
        element.setAttribute("hidden", "");
        element.setAttribute(SERVER_ABSENT, "");
      }
      return;
    }
    this.unmarkServerAbsent();
    const parent = element.parentNode;
    if (!parent || this.placeholder) return;
    this.placeholder = element.ownerDocument.createComment("");
    parent.insertBefore(this.placeholder, element);
    parent.removeChild(element);
  }

  show(): void {
    this.unmarkServerAbsent();
    const placeholder = this.placeholder;
    if (!placeholder) return;
    this.placeholder = null;
    const parent = placeholder.parentNode;
    if (!parent) return;
    parent.insertBefore(this.host.nativeElement, placeholder);
    parent.removeChild(placeholder);
  }

  set(present: boolean): void {
    if (present) this.show();
    else this.hide();
  }

  /** Undo what `hide` did on the server: in the browser after hydration, or on the server itself. */
  private unmarkServerAbsent(): void {
    const element = this.host.nativeElement;
    if (!element.hasAttribute(SERVER_ABSENT)) return;
    element.removeAttribute(SERVER_ABSENT);
    element.removeAttribute("hidden");
  }
}
