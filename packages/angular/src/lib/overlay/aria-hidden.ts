/**
 * Hiding the rest of the page from assistive technology while a modal dialog is
 * open, and putting it back.
 *
 * ── What has to be reproduced ───────────────────────────────────────────────
 *
 * `aria-modal="true"` on the dialog is not enough on its own — support for it is
 * uneven, and every headless library still marks the siblings. Zag does it with
 * `@zag-js/aria-hidden`, which walks up from the dialog and marks the siblings
 * at every level, leaving `aria-hidden="true"` and its own `data-aria-hidden`
 * marker on each. Both attributes are part of the rendered contract: the parity
 * gate compares `#mount` itself, and a Select rendered inside a dialog is
 * compared *with* whatever marks the dialog left on its positioner.
 *
 * ── Why it is not a straight port of that walk ──────────────────────────────
 *
 * In the other three libraries a portalled surface is a child of `document.body`,
 * so walking up from the dialog reaches its siblings directly. The CDK puts two
 * elements in between — one `.cdk-overlay-container` for every overlay on the
 * page, and inside it a `popover` host and a `.cdk-overlay-pane` per surface —
 * so the same walk would mark a *pane*, and the positioner inside it would carry
 * no marks at all. The subtree would be hidden either way; the rendered contract
 * would not match, and the gate compares the positioner.
 *
 * So the set is named directly instead: everything in the body except the
 * overlay container, plus every surface inside the container that is not this
 * dialog's own. That is exactly the set zag's walk produces, addressed by what
 * the elements *are* rather than by where the CDK happened to put them.
 */

const MARKER = "data-aria-hidden";

/** What an element's `aria-hidden` was before, so it can be given back. */
interface Mark {
  element: HTMLElement;
  previous: string | null;
}

function markable(element: Element): element is HTMLElement {
  return element instanceof element.ownerDocument.defaultView!.HTMLElement;
}

/** zag's `isIgnoredNode`, plus styles, which are not in the accessibility tree. */
function ignored(element: HTMLElement): boolean {
  if (["SCRIPT", "STYLE", "OUTPUT", "STATUS", "NEXT-ROUTE-ANNOUNCER"].includes(element.tagName)) {
    return true;
  }
  return (
    element.getAttribute("role") === "status" ||
    element.hasAttribute("aria-live") ||
    element.matches("[data-live-announcer]")
  );
}

/** zag's `INTERACTIVE_CONTAINER_ROLE`: what an expanded control may keep visible. */
const CONTAINER_ROLES = new Set([
  "menu",
  "listbox",
  "dialog",
  "grid",
  "tree",
  "region",
  "application",
]);

/**
 * zag's `findControlledElements`: every non-modal container an expanded control
 * inside `root` names, and every one those name in turn.
 */
function controlledFrom(root: HTMLElement): HTMLElement[] {
  const document = root.ownerDocument;
  const found: HTMLElement[] = [];
  const visited = new Set<string>();
  const walk = (from: HTMLElement) => {
    for (const controller of Array.from(from.querySelectorAll("[aria-controls]"))) {
      if (controller.getAttribute("aria-expanded") !== "true") continue;
      for (const id of (controller.getAttribute("aria-controls") ?? "").split(" ")) {
        if (!id || visited.has(id)) continue;
        visited.add(id);
        const controlled = document.getElementById(id);
        if (!controlled) continue;
        const role = controlled.getAttribute("role");
        if (!role || !CONTAINER_ROLES.has(role)) continue;
        if (controlled.getAttribute("aria-modal") === "true") continue;
        found.push(controlled);
        walk(controlled);
      }
    }
  };
  walk(root);
  return found;
}

function hide(element: HTMLElement, marks: Mark[]): void {
  // Already marked by something else: leave it, and leave its saved value alone.
  if (element.hasAttribute(MARKER)) return;
  marks.push({ element, previous: element.getAttribute("aria-hidden") });
  element.setAttribute("aria-hidden", "true");
  element.setAttribute(MARKER, "");
}

function release(marks: Mark[]): void {
  for (const { element, previous } of marks) {
    element.removeAttribute(MARKER);
    if (previous === null) element.removeAttribute("aria-hidden");
    else element.setAttribute("aria-hidden", previous);
  }
  marks.length = 0;
}

/** Mark everything that is not `keep`, nor anything it has opened. */
function apply(keep: HTMLElement, marks: Mark[]): void {
  const document = keep.ownerDocument;
  const kept = [keep, ...controlledFrom(keep)];
  const holdsKept = (element: Element) => kept.some((k) => element === k || element.contains(k));

  for (const child of Array.from(document.body.children)) {
    // The overlay container holds the dialog itself; it is handled surface by
    // surface below.
    if (!markable(child) || ignored(child) || holdsKept(child)) continue;
    hide(child, marks);
  }

  /**
   * The elements that *are* body children in the other three libraries: the
   * positioner of every other overlay, and this dialog's own backdrop. Named by
   * their part rather than by depth, because the CDK's scaffolding is not always
   * the same depth — a surface rendered from a component portal has its own host
   * element between the pane and the positioner.
   */
  const SURFACES = '[data-part="positioner"], [data-part="backdrop"]';
  for (const surface of Array.from(
    document.querySelectorAll(`.cdk-overlay-container ${SURFACES}`),
  )) {
    if (!markable(surface) || ignored(surface) || holdsKept(surface)) continue;
    hide(surface, marks);
  }
}

interface Lock {
  pause(): void;
  resume(): void;
}

/** zag's lock stack: only the most recent modal hides, one per document. */
const stacks = new WeakMap<Document, Lock[]>();

/**
 * Hide everything that is not `keep` (the dialog's own positioner) nor what a
 * control inside it has opened, keep that true until the undo is called, and
 * return the undo.
 *
 * The dialog's backdrop is deliberately *not* excluded: it is a sibling of the
 * positioner inside the same pane, it is decoration, and Ark marks it too.
 */
export function hideOthersFrom(keep: HTMLElement): () => void {
  const document = keep.ownerDocument;
  const view = document.defaultView;
  const marks: Mark[] = [];
  let observer: MutationObserver | undefined;

  const refresh = () => {
    release(marks);
    apply(keep, marks);
  };
  const lock: Lock = {
    pause() {
      observer?.disconnect();
      observer = undefined;
      release(marks);
    },
    resume() {
      refresh();
      if (!view?.MutationObserver) return;
      // Re-worked whenever an expansion changes outside what is already hidden,
      // which is when an opened surface starts or stops needing to be read.
      observer = new view.MutationObserver((records) => {
        if (
          records.some(
            ({ target }) =>
              target instanceof view.Element && !target.closest('[aria-hidden="true"]'),
          )
        ) {
          refresh();
        }
      });
      observer.observe(document.body, {
        attributes: true,
        attributeFilter: ["aria-expanded"],
        subtree: true,
      });
    },
  };

  let stack = stacks.get(document);
  if (!stack) stacks.set(document, (stack = []));
  stack.at(-1)?.pause();
  stack.push(lock);
  lock.resume();

  return () => {
    const locks = stacks.get(document) ?? [];
    const index = locks.indexOf(lock);
    if (index === -1) return;
    const top = index === locks.length - 1;
    locks.splice(index, 1);
    if (!top) return;
    lock.pause();
    locks.at(-1)?.resume();
  };
}
