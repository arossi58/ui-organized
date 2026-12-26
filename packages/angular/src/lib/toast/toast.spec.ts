import { ApplicationRef, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { UioToaster } from "./toast.js";

/**
 * The imperative surface, which nothing else can reach.
 *
 * The browser parity gate fires two toasts and compares the markup, and that is
 * all it can do: `close` and `update` have no static rendering to be compared
 * against, the auto-dismiss is a timer, and hover-to-pause is a state no
 * screenshot shows. All of it is the *service*, which is the part of this
 * component that is Angular's own shape rather than a reproduction of Ark's DOM.
 *
 * No host component. `UioToaster` is `providedIn: "root"` and renders its region
 * into a CDK overlay the first time something is added, so a spec asks the
 * injector for it exactly as an application would — which is itself the claim
 * worth testing, since the alternative shape would have needed a provider
 * component in every one of these cases.
 */
describe("UioToaster", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  const setup = () => {
    const toaster = TestBed.inject(UioToaster);
    const appRef = TestBed.inject(ApplicationRef);
    const flush = () => {
      try {
        appRef.tick();
      } catch {
        // Already inside a pass — see `overlay/flush.ts`.
      }
    };
    const group = () =>
      document.querySelector<HTMLElement>('.cdk-overlay-container [data-part="group"]');
    const roots = () => [
      ...document.querySelectorAll<HTMLElement>('.cdk-overlay-container [data-part="root"]'),
    ];
    const textOf = (root: HTMLElement, part: string) =>
      root.querySelector<HTMLElement>(`[data-part="${part}"]`)?.textContent;
    /** One frame, which is where `data-mounted` lands. */
    const frame = () => {
      vi.advanceTimersByTime(20);
      flush();
    };
    return { toaster, flush, group, roots, textOf, frame };
  };

  it("creates its region on the first toast and not before", () => {
    // The whole reason this is a service and not a provider component: an
    // application that never toasts must render nothing at all.
    const { toaster, group, roots } = setup();
    expect(group()).toBeNull();

    toaster.add({ title: "Saved", type: "success" });
    expect(group()).not.toBeNull();
    expect(roots().length).toBe(1);
    expect(roots()[0]!.getAttribute("data-type")).toBe("success");
    expect(roots()[0]!.classList.contains("toast__root--success")).toBe(true);
  });

  it("keeps an unrecognised type on the attribute and falls back for the styling", () => {
    // Zag reports `type` verbatim so an application can key its own CSS off it,
    // while only the four statuses have an accent and an icon in this system.
    const { toaster, roots } = setup();
    toaster.add({ title: "Deployed", type: "deploy-finished" });
    expect(roots()[0]!.getAttribute("data-type")).toBe("deploy-finished");
    expect(roots()[0]!.classList.contains("toast__root--info")).toBe(true);
  });

  it("marks itself mounted a frame after it opens, never in the same tick", () => {
    /**
     * The race the browser gate had to learn to wait for. An entrance transition
     * needs one frame at the "before" state, so `data-state="open"` lands first
     * and `data-mounted` follows — a toast that reported both at once would jump
     * into place with no animation at all.
     */
    const { toaster, roots, frame } = setup();
    toaster.add({ title: "Saved" });
    expect(roots()[0]!.getAttribute("data-state")).toBe("open");
    expect(roots()[0]!.hasAttribute("data-mounted")).toBe(false);

    frame();
    expect(roots()[0]!.hasAttribute("data-mounted")).toBe(true);
  });

  it("stacks the newest toast first and marks the ends of the stack", () => {
    const { toaster, roots, textOf } = setup();
    toaster.add({ title: "First" });
    toaster.add({ title: "Second" });
    // Zag unshifts, so the newest is the frontmost — and `data-first` /
    // `data-sibling` are how the stylesheet could ever tell them apart.
    expect(textOf(roots()[0]!, "title")).toBe("Second");
    expect(roots()[0]!.hasAttribute("data-first")).toBe(true);
    expect(roots()[0]!.hasAttribute("data-sibling")).toBe(false);
    expect(roots()[1]!.hasAttribute("data-sibling")).toBe(true);
  });

  it("closes to the exit state first, and leaves the DOM after it", () => {
    /**
     * Removing the element on `close` would be simpler and would delete the
     * transition: `.toast__root[data-state="closed"]` fades it out, and there has
     * to be an element left to fade.
     */
    const { toaster, roots, flush } = setup();
    const id = toaster.add({ title: "Saved" });
    toaster.close(id);
    expect(roots().length).toBe(1);
    expect(roots()[0]!.getAttribute("data-state")).toBe("closed");

    vi.advanceTimersByTime(250);
    flush();
    expect(roots().length).toBe(0);
  });

  it("dismisses itself when its time is up", () => {
    const { toaster, roots, flush } = setup();
    toaster.add({ title: "Saved" });
    vi.advanceTimersByTime(4999);
    flush();
    expect(roots()[0]!.getAttribute("data-state")).toBe("open");

    vi.advanceTimersByTime(2);
    flush();
    expect(roots()[0]!.getAttribute("data-state")).toBe("closed");
  });

  it("never dismisses a toast whose duration is infinite", () => {
    const { toaster, roots, flush } = setup();
    toaster.add({ title: "Uploading", duration: Infinity });
    vi.advanceTimersByTime(60_000);
    flush();
    expect(roots()[0]!.getAttribute("data-state")).toBe("open");
  });

  it("updates a live toast in place, and restarts its countdown when its type changes", () => {
    /**
     * In place, meaning the same element: an update that removed and re-added
     * would replay the entrance animation and re-announce the whole toast to a
     * screen reader, which is the opposite of what "update" means.
     *
     * The countdown restarts because the type changed. Zag's toast watches
     * `type` and `duration` and resets the clock when either moves (#301).
     */
    const { toaster, roots, textOf, frame, flush } = setup();
    const id = toaster.add({ title: "Uploading", type: "info" });
    frame();
    const element = roots()[0]!;

    vi.advanceTimersByTime(4000);
    toaster.update(id, { title: "Uploaded", type: "success" });
    flush();
    expect(roots()[0]).toBe(element);
    expect(textOf(element, "title")).toBe("Uploaded");
    expect(element.getAttribute("data-type")).toBe("success");
    // Still mounted: an update is not a new entrance.
    expect(element.hasAttribute("data-mounted")).toBe(true);

    // The original 5s would have expired 3s ago.
    vi.advanceTimersByTime(3000);
    flush();
    expect(element.getAttribute("data-state")).toBe("open");
  });

  it("carries forward the fields an update does not mention", () => {
    const { toaster, roots, textOf, flush } = setup();
    const id = toaster.add({ title: "Uploading", description: "12 files", type: "info" });
    toaster.update(id, { title: "Uploaded" });
    flush();
    expect(textOf(roots()[0]!, "description")).toBe("12 files");
  });

  it("ignores close for a toast that is not there", () => {
    // Called with an id the caller has been holding on to, and the toast may
    // well have dismissed itself in the meantime.
    const { toaster } = setup();
    expect(() => toaster.close("toast:gone")).not.toThrow();
  });

  it("keeps the running time when an update changes only the text (#301)", () => {
    // Zag restarts the clock only for `type` or `duration`. A new title shown
    // at 1.5s of 2s is on screen for the half second that was left.
    const { toaster, roots, textOf, flush } = setup();
    const id = toaster.add({ title: "Uploading", duration: 2000 });
    vi.advanceTimersByTime(1500);
    toaster.update(id, { title: "Uploaded" });
    flush();
    expect(textOf(roots()[0]!, "title")).toBe("Uploaded");

    vi.advanceTimersByTime(600);
    flush();
    expect(roots()[0]!.getAttribute("data-state")).toBe("closed");
  });

  it("restarts the full countdown when an update changes the duration (#301)", () => {
    const { toaster, roots, flush } = setup();
    const id = toaster.add({ title: "Uploading", duration: 2000 });
    vi.advanceTimersByTime(1500);
    toaster.update(id, { duration: 1000 });
    vi.advanceTimersByTime(900);
    flush();
    expect(roots()[0]!.getAttribute("data-state")).toBe("open");
    vi.advanceTimersByTime(200);
    flush();
    expect(roots()[0]!.getAttribute("data-state")).toBe("closed");
  });

  it("raises a toast again when an update arrives after it has gone (#301)", () => {
    // Zag's `update` is `create` with an id: once a toast has left, the id is
    // free and the update brings a new toast from its own options alone.
    const { toaster, roots, textOf, flush } = setup();
    const id = toaster.add({ title: "Uploading", description: "12 files" });
    toaster.close(id);
    vi.advanceTimersByTime(250);
    flush();
    expect(roots().length).toBe(0);

    toaster.update(id, { title: "Uploaded", type: "success" });
    flush();
    expect(roots().length).toBe(1);
    expect(roots()[0]!.id).toBe(`toast:${id}`);
    expect(textOf(roots()[0]!, "title")).toBe("Uploaded");
    // Nothing carries over from the toast that left.
    expect(textOf(roots()[0]!, "description")).toBe("");
    expect(roots()[0]!.getAttribute("data-type")).toBe("success");
  });

  it("raises a toast for an update to an id that was never added", () => {
    const { toaster, roots, flush } = setup();
    toaster.update("toast:later", { title: "Done" });
    flush();
    expect(roots().map((root) => root.id)).toEqual(["toast:toast:later"]);
  });

  it("leaves a toast that is still leaving alone", () => {
    // Zag's store skips a toast in `closingToasts`: an update during the exit
    // transition must neither revive it nor raise a second one beside it.
    const { toaster, roots, flush } = setup();
    const id = toaster.add({ title: "Uploading" });
    toaster.close(id);
    toaster.update(id, { title: "Uploaded" });
    flush();
    expect(roots().length).toBe(1);
    expect(roots()[0]!.getAttribute("data-state")).toBe("closed");
    vi.advanceTimersByTime(250);
    flush();
    expect(roots().length).toBe(0);
  });

  it("never dismisses a loading toast, and reports it paused, until its type changes", () => {
    // Zag's `shouldPersist`: loading or infinite. Both sit in `visible:persist`,
    // which carries the "paused" tag and so `data-paused`.
    const { toaster, roots, flush } = setup();
    const id = toaster.add({ title: "Uploading", type: "loading" });
    vi.advanceTimersByTime(60_000);
    flush();
    expect(roots()[0]!.getAttribute("data-state")).toBe("open");
    expect(roots()[0]!.hasAttribute("data-paused")).toBe(true);

    toaster.update(id, { title: "Uploaded", type: "success" });
    flush();
    expect(roots()[0]!.hasAttribute("data-paused")).toBe(false);
    vi.advanceTimersByTime(5100);
    flush();
    expect(roots()[0]!.getAttribute("data-state")).toBe("closed");
  });

  it("holds the countdown while paused, and banks what was left of it", () => {
    /**
     * The remaining time has to be *banked* when the timer is cleared. Resuming
     * with the full duration is the easy mistake and it is invisible in every
     * test that pauses for less time than it has left.
     */
    const { toaster, roots, flush } = setup();
    toaster.add({ title: "Saved" });

    vi.advanceTimersByTime(4000);
    toaster.pause();
    expect(roots()[0]!.hasAttribute("data-paused")).toBe(true);

    vi.advanceTimersByTime(30_000);
    flush();
    expect(roots()[0]!.getAttribute("data-state")).toBe("open");

    toaster.resume();
    expect(roots()[0]!.hasAttribute("data-paused")).toBe(false);
    // One second was left, not five.
    vi.advanceTimersByTime(1100);
    flush();
    expect(roots()[0]!.getAttribute("data-state")).toBe("closed");
  });

  it("banks the elapsed time once, however many times it is paused", () => {
    // The region pauses on pointer *and* on focus, so both fire when a user tabs
    // into a toast they are already hovering. Subtracting the same elapsed time
    // twice leaves nothing on the clock and dismisses the toast the moment the
    // pointer leaves — which is the exact opposite of what pausing is for.
    const { toaster, roots, flush } = setup();
    toaster.add({ title: "Saved" });
    vi.advanceTimersByTime(4000);
    toaster.pause();
    toaster.pause();
    toaster.resume();

    vi.advanceTimersByTime(900);
    flush();
    expect(roots()[0]!.getAttribute("data-state")).toBe("open");
    vi.advanceTimersByTime(200);
    flush();
    expect(roots()[0]!.getAttribute("data-state")).toBe("closed");
  });

  it("names its title and its description, and only when they exist", () => {
    // A dangling `aria-labelledby` outranks everything beside it, so an empty
    // title must not be referenced at all.
    const { toaster, roots } = setup();
    toaster.add({ title: "Saved" });
    const root = roots()[0]!;
    expect(root.getAttribute("aria-labelledby")).toBe(
      root.querySelector('[data-part="title"]')!.id,
    );
    expect(root.hasAttribute("aria-describedby")).toBe(false);
  });

  it("closes everything at once", () => {
    const { toaster, roots } = setup();
    toaster.add({ title: "One" });
    toaster.add({ title: "Two" });
    toaster.closeAll();
    expect(roots().every((root) => root.getAttribute("data-state") === "closed")).toBe(true);
  });

  /**
   * The group's pause and focus rules, which are Zag's group machine.
   *
   * Events are dispatched by hand: jsdom has no pointer to move, and the region
   * listens for `mouseenter`/`mouseleave` as Zag's group props do. Its focus-out
   * handling waits a microtask, as Zag's REGION.BLUR does, and fake timers leave
   * microtasks real, so those cases `await settle()`.
   */
  describe("the group", () => {
    const hover = (el: HTMLElement) => el.dispatchEvent(new MouseEvent("mouseenter"));
    const unhover = (el: HTMLElement) => el.dispatchEvent(new MouseEvent("mouseleave"));
    const settle = () => Promise.resolve();
    const state = (root: HTMLElement | undefined) => root?.getAttribute("data-state");

    let visibility: DocumentVisibilityState = "visible";
    const setVisibility = (next: DocumentVisibilityState) => {
      visibility = next;
      document.dispatchEvent(new Event("visibilitychange"));
    };
    /** Whether `:focus-visible` matches: the keyboard's answer, or the pointer's. */
    let keyboard = true;
    const outside: HTMLElement[] = [];
    const button = (label: string) => {
      const element = document.createElement("button");
      element.textContent = label;
      document.body.prepend(element);
      outside.push(element);
      return element;
    };

    beforeEach(() => {
      visibility = "visible";
      keyboard = true;
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        get: () => visibility,
      });
      const matches = Element.prototype.matches;
      vi.spyOn(Element.prototype, "matches").mockImplementation(function (
        this: Element,
        selector: string,
      ) {
        return selector === ":focus-visible"
          ? keyboard && document.activeElement === this
          : matches.call(this, selector);
      });
    });
    afterEach(() => {
      delete (document as { visibilityState?: unknown }).visibilityState;
      vi.restoreAllMocks();
      for (const element of outside.splice(0)) element.remove();
    });

    it("keeps a toast updated while hovered held, and runs its new time once the pointer leaves (#297)", () => {
      /**
       * The update cleared the timer and, because the toast was paused, started
       * no new one — so `resume()` found nothing to resume and the toast stayed
       * up for good. Held, it now keeps the new duration on the clock.
       */
      const { toaster, roots, group, flush } = setup();
      const id = toaster.add({ title: "Uploading", duration: 1500 });
      hover(group()!);
      toaster.update(id, { title: "Uploaded", duration: 1000 });
      vi.advanceTimersByTime(12_000);
      flush();
      expect(state(roots()[0])).toBe("open");

      unhover(group()!);
      vi.advanceTimersByTime(900);
      flush();
      expect(state(roots()[0])).toBe("open");
      vi.advanceTimersByTime(200);
      flush();
      expect(state(roots()[0])).toBe("closed");
    });

    it("holds a toast added while another is hovered (#298)", () => {
      // Zag's store is paused, not each toast: a toast born into a paused group
      // starts held, where it used to run out under the reader's pointer.
      const { toaster, roots, group, flush } = setup();
      toaster.add({ title: "First" });
      hover(group()!);
      toaster.add({ title: "Second" });
      expect(roots()[0]!.hasAttribute("data-paused")).toBe(true);
      vi.advanceTimersByTime(10_000);
      flush();
      expect(roots().map(state)).toEqual(["open", "open"]);

      unhover(group()!);
      vi.advanceTimersByTime(5100);
      flush();
      expect(roots().map(state)).toEqual(["closed", "closed"]);
    });

    it("holds every toast while the page is hidden, and carries on from there (#298)", () => {
      const { toaster, roots, flush } = setup();
      toaster.add({ title: "Saved" });
      vi.advanceTimersByTime(3000);
      setVisibility("hidden");
      vi.advanceTimersByTime(60_000);
      flush();
      expect(state(roots()[0])).toBe("open");
      expect(roots()[0]!.hasAttribute("data-paused")).toBe(true);

      setVisibility("visible");
      vi.advanceTimersByTime(1900);
      flush();
      expect(state(roots()[0])).toBe("open");
      vi.advanceTimersByTime(200);
      flush();
      expect(state(roots()[0])).toBe("closed");
    });

    it("starts a toast held when it is raised in a hidden page (#298)", () => {
      // The region does not exist until the first toast, so it has to look at
      // the page when it is created, as Zag's effect does when it starts.
      const { toaster, roots, flush } = setup();
      visibility = "hidden";
      toaster.add({ title: "Saved" });
      vi.advanceTimersByTime(60_000);
      flush();
      expect(state(roots()[0])).toBe("open");

      setVisibility("visible");
      vi.advanceTimersByTime(5100);
      flush();
      expect(state(roots()[0])).toBe("closed");
    });

    it("stays paused when focus leaves while the pointer is still on the toasts (#298)", async () => {
      const { toaster, roots, group, flush } = setup();
      toaster.add({ title: "Saved" });
      hover(group()!);
      roots()[0]!.focus();
      button("Elsewhere").focus();
      await settle();
      vi.advanceTimersByTime(60_000);
      flush();
      expect(state(roots()[0])).toBe("open");

      unhover(group()!);
      vi.advanceTimersByTime(5100);
      flush();
      expect(state(roots()[0])).toBe("closed");
    });

    it("stays paused when the pointer leaves while focus is still inside", () => {
      const { toaster, roots, group, flush } = setup();
      toaster.add({ title: "Saved" });
      roots()[0]!.focus();
      hover(group()!);
      unhover(group()!);
      vi.advanceTimersByTime(60_000);
      flush();
      expect(state(roots()[0])).toBe("open");
    });

    it("lets the next toast run once the last one has gone from under the pointer", () => {
      // Zag's `resetInteractionIfEmpty`: no `mouseleave` fires when the toast
      // under a still pointer leaves the DOM, so an empty group lets go itself.
      const { toaster, roots, group, flush } = setup();
      const id = toaster.add({ title: "First" });
      hover(group()!);
      toaster.close(id);
      vi.advanceTimersByTime(250);
      flush();

      toaster.add({ title: "Second" });
      expect(roots()[0]!.hasAttribute("data-paused")).toBe(false);
      vi.advanceTimersByTime(5100);
      flush();
      expect(state(roots()[0])).toBe("closed");
    });

    it("moves focus to the region on Alt+T, and back where it was once focus leaves (#299)", async () => {
      const { toaster, group } = setup();
      const before = button("Before");
      before.focus();
      toaster.add({ title: "Saved" });

      before.dispatchEvent(new KeyboardEvent("keydown", { key: "t", code: "KeyT", bubbles: true }));
      await settle();
      expect(document.activeElement).toBe(before);

      // `code`, not `key`: on a Mac keyboard Alt+T types "†".
      before.dispatchEvent(
        new KeyboardEvent("keydown", { key: "†", code: "KeyT", altKey: true, bubbles: true }),
      );
      await settle();
      expect(document.activeElement).toBe(group());

      // Zag's `restoreFocusIfPointerOut`: leaving the region sends focus back to
      // where the hotkey took it from.
      button("Next").focus();
      await settle();
      expect(document.activeElement).toBe(before);
    });

    it("moves focus to the next open toast when the focused one is closed from the keyboard (#299)", async () => {
      const { toaster, roots, flush } = setup();
      const before = button("Before");
      before.focus();
      toaster.add({ title: "First" });
      toaster.add({ title: "Second" });
      // Newest first: [Second, First]. Closing Second moves on to First.
      const [second, first] = roots();
      second!.querySelector<HTMLElement>('[data-part="close-trigger"]')!.focus();
      second!.querySelector<HTMLElement>('[data-part="close-trigger"]')!.click();
      flush();
      expect(document.activeElement).toBe(first);
      await settle();

      // The last one open: focus goes back where it came from, never to the body.
      first!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      flush();
      expect(state(first)).toBe("closed");
      expect(document.activeElement).toBe(before);
    });

    it("lets focus go when a toast is closed by the pointer", () => {
      // Zag blurs instead of moving focus when it did not get there by keyboard:
      // a mouse user is not reading the stack with focus.
      const { toaster, roots, flush } = setup();
      toaster.add({ title: "First" });
      toaster.add({ title: "Second" });
      keyboard = false;
      const close = roots()[0]!.querySelector<HTMLElement>('[data-part="close-trigger"]')!;
      close.focus();
      close.click();
      flush();
      expect(document.activeElement).toBe(document.body);
    });
  });
});
