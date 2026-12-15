/**
 * OnboardingChecklist in jsdom, from the built package, for the reason
 * blocks.spec.ts gives. The parity cases compare its markup with React's;
 * these cover the rest: defaults and every input, slots coming and going, the
 * link override, the outputs, the checklist's fold (the block's own and the
 * caller's), one task open at a time, the page's hold on a checkable task's
 * box, how a caller names the checklist, and what renders before mount.
 */
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  type WritableSignal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { registerIconSet, registerLibraryIcons } from "@ui-organized/angular";
import { blockOnboardingChecklistStyles } from "@ui-organized/blocks-core";
import {
  UioBlockLink,
  UioBlockLinkButton,
  UioOnboardingChecklist,
  UioOnboardingChecklistComplete,
  UioOnboardingChecklistFooter,
} from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";

const IMPORTS = [
  UioBlockLink,
  UioBlockLinkButton,
  UioOnboardingChecklist,
  UioOnboardingChecklistComplete,
  UioOnboardingChecklistFooter,
];

const GLYPH = `<svg data-glyph=""></svg>`;
registerIconSet({
  library: "lucide",
  outline: { check: GLYPH, info: GLYPH, close: GLYPH, "chevron-down": GLYPH, user: GLYPH },
  solid: {},
  svgProps: (size: number) => ({ "data-size": size }),
});
registerLibraryIcons("lucide", { check: GLYPH, info: GLYPH });

const server = globalThis as { ngServerMode?: boolean };

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  document.body.innerHTML = "";
  delete server.ngServerMode;
});

/**
 * Mount `template` in a host with `v`, a signal per key of `init` that the
 * template reads as `v.key()`, and `log`, which an output can push to. With
 * `before: "mount"` Angular renders as a server does.
 */
async function render(
  template: string,
  init: Record<string, unknown> = {},
  options: { before?: "mount" } = {},
) {
  if (options.before === "mount") server.ngServerMode = true;

  @Component({ standalone: true, imports: IMPORTS, template })
  class Host {
    readonly v: Record<string, WritableSignal<unknown>> = Object.fromEntries(
      Object.entries(init).map(([key, value]) => [key, signal(value)]),
    );
    readonly log: unknown[] = [];
  }

  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await settle();
  return {
    root: fixture.nativeElement as HTMLElement,
    log: fixture.componentInstance.log,
    el: (selector: string) => document.querySelector<HTMLElement>(selector)!,
    all: (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)],
    settle,
    async set(key: string, value: unknown) {
      fixture.componentInstance.v[key]!.set(value);
      await settle();
      await new Promise((resolve) => requestAnimationFrame(resolve));
      await settle();
    },
    async click(target: HTMLElement) {
      target.click();
      await settle();
      // A closing Collapsible reads its animation a frame later.
      await new Promise((resolve) => requestAnimationFrame(resolve));
      await settle();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim();
const texts = (els: Element[]) => els.map((el) => text(el));
function labelOf(host: Element): Element | null {
  const id = host.getAttribute("aria-labelledby");
  return id ? host.ownerDocument.querySelector(`[id="${id}"]`) : null;
}
/** The markup with Angular's own attributes and every id dropped, for comparing two renders. */
function bare(el: Element): string {
  const copy = el.cloneNode(true) as Element;
  for (const node of [copy, ...copy.querySelectorAll("*")]) {
    for (const attr of [...node.attributes]) {
      if (
        attr.name === "id" ||
        attr.name === "aria-labelledby" ||
        attr.name === "aria-controls" ||
        attr.name === "for" ||
        attr.name.startsWith("_ng") ||
        attr.name.startsWith("ng-") ||
        attr.name.startsWith("uio")
      )
        node.removeAttribute(attr.name);
    }
  }
  return copy.outerHTML.replace(/<!--[^]*?-->/g, "");
}

const TASKS = [
  {
    id: "photo",
    title: "Add a photo",
    description: "So people know you.",
    completed: true,
    actionLabel: "Edit profile",
    href: "#profile",
  },
  { id: "invite", title: "Invite your team", description: "Faster.", actionLabel: "Invite" },
  { id: "project", title: "Create a project", actionLabel: "New project", href: "#new" },
  { id: "guide", title: "Read the guide", checkable: true },
];
const DONE = TASKS.map((task) => ({ ...task, completed: true }));
const PROGRESS = "{completed} of {total} done ({percent}%)";

const panelOf = (task: Element) =>
  task.querySelector<HTMLElement>(".block-onboarding-checklist__task-panel");
const shown = (el: HTMLElement | null) => el != null && !el.hasAttribute("hidden");

describe("OnboardingChecklist", () => {
  it("renders a section named by its title, in a Card, collapsible and open, with the first incomplete task open", async () => {
    const { el, all } = await render(
      `<section uioOnboardingChecklist title="Get started" [tasks]="v.tasks()" progressLabel="${PROGRESS}"></section>`,
      { tasks: TASKS },
    );
    const host = el("[uioonboardingchecklist]");
    expect(host.className).toBe(
      blockOnboardingChecklistStyles({ complete: false, collapsible: true }),
    );
    expect(host.getAttribute("title")).toBeNull();
    expect(labelOf(host)).toBe(el(".block-onboarding-checklist__title-text"));
    const heading = el("h3.block-onboarding-checklist__title");
    expect(text(heading)).toBe("Get startedShow steps");
    const toggle = heading.querySelector("button.block-onboarding-checklist__toggle")!;
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(
      el(".card.block-onboarding-checklist__card > .block-onboarding-checklist__collapsible"),
    ).not.toBeNull();
    expect(text(el(".progress__label"))).toBe("1 of 4 done (25%)");
    expect(el(".progress").className).not.toContain("progress--success");
    expect(el(".block-onboarding-checklist__dismiss")).toBeNull();
    const tasks = all(".block-onboarding-checklist__task");
    expect(tasks.map((t) => t.hasAttribute("data-completed"))).toEqual([true, false, false, false]);
    expect(tasks.map((t) => t.querySelector("h4")?.className)).toEqual(
      Array(4).fill("block-onboarding-checklist__task-title text-emphasis-body-medium"),
    );
    expect(tasks.slice(0, 3).map((t) => shown(panelOf(t)))).toEqual([false, true, false]);
    expect(texts(all(".block-onboarding-checklist__state"))).toEqual([
      "Completed",
      "Not completed",
      "Not completed",
    ]);
    // Actions: a link for an href (secondary once done), a button without.
    const actions = all(".block-onboarding-checklist__task-action > *");
    expect(actions.map((a) => a.tagName)).toEqual(["A", "BUTTON", "A"]);
    expect(actions[0]!.className).toContain("btn--secondary");
    expect(actions[1]!.className).toContain("btn--primary");
    expect(actions.map((a) => a.className.includes("btn--sm"))).toEqual([true, true, true]);
    // The checkable task: a box named by its title, no state words, no toggle.
    const box = tasks[3]!.querySelector<HTMLInputElement>(
      ".block-onboarding-checklist__checkbox input",
    )!;
    expect(box.getAttribute("aria-label")).toBe("Read the guide");
    expect(box.checked).toBe(false);
    expect(tasks[3]!.querySelector(".block-onboarding-checklist__task-toggle")).toBeNull();
  });

  it("opens one task at a time, and lets the choice lapse when the first incomplete task is done", async () => {
    const { all, click, set } = await render(
      `<section uioOnboardingChecklist title="T" [tasks]="v.tasks()" progressLabel="p"></section>`,
      { tasks: TASKS },
    );
    const toggles = () => all(".block-onboarding-checklist__task-toggle");
    const open = () =>
      all(".block-onboarding-checklist__task")
        .slice(0, 3)
        .map((t) => shown(panelOf(t)));
    await click(toggles()[2]!);
    expect(open()).toEqual([false, false, true]);
    expect(toggles().map((t) => t.getAttribute("aria-expanded"))).toEqual([
      "false",
      "false",
      "true",
    ]);
    await click(toggles()[2]!);
    expect(open()).toEqual([false, false, false]);
    await click(toggles()[0]!);
    expect(open()).toEqual([true, false, false]);
    // The reader finishes "invite": the next one not done opens.
    await set(
      "tasks",
      TASKS.map((t) => (t.id === "invite" ? { ...t, completed: true } : t)),
    );
    expect(open()).toEqual([false, false, true]);
  });

  it("shows every task's detail with expandFirstIncomplete off", async () => {
    const { all, el } = await render(
      `<section uioOnboardingChecklist title="T" [tasks]="v.tasks()" progressLabel="p"
         [expandFirstIncomplete]="false"></section>`,
      { tasks: TASKS },
    );
    expect(el(".block-onboarding-checklist__task-toggle")).toBeNull();
    expect(
      all(".block-onboarding-checklist__task-main > .block-onboarding-checklist__task-body"),
    ).toHaveLength(3);
  });

  it("folds the tasks away from its header, keeping the progress, and reports it", async () => {
    const { el, log, click } = await render(
      `<section uioOnboardingChecklist title="T" [tasks]="v.tasks()" progressLabel="p"
         (openChange)="log.push($event)"></section>`,
      { tasks: TASKS },
    );
    const toggle = el(".block-onboarding-checklist__toggle");
    await click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(el(".block-onboarding-checklist__panel").hasAttribute("hidden")).toBe(true);
    expect(el(".block-onboarding-checklist__progress")).not.toBeNull();
    await click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(log).toEqual([false, true]);
  });

  it("starts folded with defaultOpen false, and holds a bound open until the caller moves it", async () => {
    const { el, log, click, set } = await render(
      `<section uioOnboardingChecklist title="T" [tasks]="v.tasks()" progressLabel="p" [defaultOpen]="false"></section>
       <div uioOnboardingChecklist id="held" title="H" [tasks]="v.tasks()" progressLabel="p"
         [open]="v.open()" (openChange)="log.push($event)"></div>`,
      { tasks: TASKS, open: false },
    );
    expect(el("section .block-onboarding-checklist__toggle").getAttribute("aria-expanded")).toBe(
      "false",
    );
    const held = el("#held .block-onboarding-checklist__toggle");
    expect(held.getAttribute("aria-expanded")).toBe("false");
    await click(held);
    expect(log).toEqual([true]);
    expect(held.getAttribute("aria-expanded")).toBe("false");
    await set("open", true);
    expect(held.getAttribute("aria-expanded")).toBe("true");
  });

  it("draws no Collapsible with collapsible off: the title is plain heading text", async () => {
    const { el } = await render(
      `<section uioOnboardingChecklist title="T" [tasks]="v.tasks()" progressLabel="p" [collapsible]="false"
         [headingLevel]="2"></section>`,
      { tasks: TASKS },
    );
    expect(el("[uioonboardingchecklist]").className).toBe(
      blockOnboardingChecklistStyles({ complete: false, collapsible: false }),
    );
    expect(el(".block-onboarding-checklist__toggle")).toBeNull();
    expect(el(".block-onboarding-checklist__collapsible")).toBeNull();
    expect(
      el("h2.block-onboarding-checklist__title > .block-onboarding-checklist__title-text"),
    ).not.toBeNull();
    expect(
      el(".block-onboarding-checklist__card > .block-onboarding-checklist__body h3"),
    ).not.toBeNull();
  });

  it("reports actions, dismissal and a box's press, and keeps the box as the page holds it", async () => {
    const { el, all, log, click, set } = await render(
      `<section uioOnboardingChecklist title="T" [tasks]="v.tasks()" progressLabel="p" dismissLabel="Dismiss"
         (taskAction)="log.push('action ' + $event)" (dismiss)="log.push('dismiss')"
         (taskCheckedChange)="log.push($event)"></section>`,
      { tasks: TASKS },
    );
    const dismiss = el(
      ".block-onboarding-checklist__header > .block-onboarding-checklist__dismiss",
    );
    expect(dismiss.getAttribute("aria-label")).toBe("Dismiss");
    await click(dismiss);
    await click(all(".block-onboarding-checklist__task-action > button")[0]!);
    const input = el<HTMLInputElement>(
      ".block-onboarding-checklist__checkbox input",
    ) as HTMLInputElement;
    await click(input);
    expect(log).toEqual(["dismiss", "action invite", { id: "guide", completed: true }]);
    expect(input.checked).toBe(false);
    await set(
      "tasks",
      TASKS.map((t) => (t.id === "guide" ? { ...t, completed: true } : t)),
    );
    expect(input.checked).toBe(true);
  });

  it("gives way to the complete slot once every task is done, and draws the footer", async () => {
    const { el, set } = await render(
      `<section uioOnboardingChecklist title="T" description="Set up." [tasks]="v.tasks()" progressLabel="${PROGRESS}">
         @if (v.on()) { <p uioOnboardingChecklistComplete id="done">All set</p> }
         @if (v.on()) { <a uioOnboardingChecklistFooter id="guide" href="#g">Guide</a> }
       </section>`,
      { tasks: DONE, on: true },
    );
    expect(text(el("div.block-onboarding-checklist__description"))).toBe("Set up.");
    expect(el("[uioonboardingchecklist]").className.split(" ").sort()).toEqual(
      blockOnboardingChecklistStyles({ complete: true, collapsible: true }).split(" ").sort(),
    );
    expect(el(".progress").className).toContain("progress--success");
    expect(el(".block-onboarding-checklist__complete > #done")).not.toBeNull();
    expect(el(".block-onboarding-checklist__tasks")).toBeNull();
    expect(el(".block-onboarding-checklist__footer > #guide")).not.toBeNull();
    await set("on", false);
    expect(el(".block-onboarding-checklist__complete")).toBeNull();
    expect(el(".block-onboarding-checklist__tasks")).not.toBeNull();
    expect(el(".block-onboarding-checklist__footer")).toBeNull();
    await set("tasks", []);
    expect(el(".block-onboarding-checklist__tasks")).toBeNull();
  });

  it("takes its labels", async () => {
    const { all, el } = await render(
      `<section uioOnboardingChecklist title="T" [tasks]="v.tasks()" progressLabel="p"
         completedLabel="Done" incompleteLabel="To do" toggleLabel="Steps"></section>`,
      { tasks: TASKS },
    );
    expect(texts(all(".block-onboarding-checklist__state"))).toEqual(["Done", "To do", "To do"]);
    expect(text(el(".block-onboarding-checklist__toggle-label"))).toBe("Steps");
  });

  it("renders its links through an ng-template[uioBlockLink]", async () => {
    const { all } = await render(
      `<section uioOnboardingChecklist title="T" [tasks]="v.tasks()" progressLabel="p" [expandFirstIncomplete]="false">
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'/app' + link.href"></a>
         </ng-template>
       </section>`,
      { tasks: TASKS },
    );
    const links = all("a.router");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/app#profile", "/app#new"]);
    expect(texts(links)).toEqual(["Edit profile", "New project"]);
    expect(links[0]!.className).toContain("btn--secondary");
  });

  it("is named by the caller's aria-label or aria-labelledby when given, on any host", async () => {
    const { el } = await render(
      `<div uioOnboardingChecklist title="A" [tasks]="v.tasks()" progressLabel="p" aria-label="Onboarding"></div>
       <aside uioOnboardingChecklist title="B" [tasks]="v.tasks()" progressLabel="p" aria-labelledby="own"></aside>`,
      { tasks: TASKS },
    );
    expect(el("div[uioonboardingchecklist]").hasAttribute("aria-labelledby")).toBe(false);
    expect(el("aside[uioonboardingchecklist]").getAttribute("aria-labelledby")).toBe("own");
  });

  it("renders the same before mount as after, as a server's markup does", async () => {
    const template = `<section uioOnboardingChecklist title="A" [tasks]="v.tasks()" progressLabel="p" dismissLabel="D"></section>`;
    const before = await render(template, { tasks: TASKS }, { before: "mount" });
    const server = bare(before.el("[uioonboardingchecklist]"));
    document.body.innerHTML = "";
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    delete (globalThis as { ngServerMode?: boolean }).ngServerMode;
    const after = await render(template, { tasks: TASKS });
    expect(bare(after.el("[uioonboardingchecklist]"))).toBe(server);
  });
});
