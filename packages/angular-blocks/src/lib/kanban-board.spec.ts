/**
 * KanbanBoard in jsdom, from the built package, for the reason blocks.spec.ts
 * gives.
 *
 * The parity cases compare its markup with React's element for element; these
 * cover what they don't: defaults and every input, slots coming and going, the
 * link override, the Move menu and what a move does once the caller applies
 * it (the announcement, focus), dragging, how a caller names the board, and
 * what it renders before it has mounted, which is what a server sends and
 * hydration starts from.
 */
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  type WritableSignal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { registerIconSet } from "@ui-organized/angular";
import { kanbanMove, type BlockKanbanColumnData } from "@ui-organized/blocks-core";
import {
  UioBlockLink,
  UioBlockLinkButton,
  UioKanbanBoard,
  UioKanbanBoardActions,
  UioKanbanBoardCardContent,
  UioKanbanBoardColumnActions,
  UioKanbanBoardColumnFooter,
  UioKanbanBoardEmptyColumn,
} from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";

const GLYPH = `<svg data-glyph=""></svg>`;
registerIconSet({
  library: "lucide",
  outline: { "grip-vertical": GLYPH, grip: GLYPH, user: GLYPH },
  solid: {},
  svgProps: (size: number) => ({ "data-size": size }),
});

const server = globalThis as { ngServerMode?: boolean };

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  document.body.innerHTML = "";
  delete server.ngServerMode;
});

const IMPORTS = [
  UioBlockLink,
  UioBlockLinkButton,
  UioKanbanBoard,
  UioKanbanBoardActions,
  UioKanbanBoardCardContent,
  UioKanbanBoardColumnActions,
  UioKanbanBoardColumnFooter,
  UioKanbanBoardEmptyColumn,
];

/** Mount `template` with `v` (a signal per key of `init`) and `log`. See content-blocks.spec.ts. */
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
    readonly kanbanMove = kanbanMove;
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
    log: fixture.componentInstance.log,
    v: fixture.componentInstance.v,
    el: (selector: string) => document.querySelector<HTMLElement>(selector)!,
    all: (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)],
    settle,
    async set(key: string, value: unknown) {
      fixture.componentInstance.v[key]!.set(value);
      await settle();
    },
    async click(target: HTMLElement) {
      target.click();
      await settle();
    },
  };
}

function again() {
  document.body.innerHTML = "";
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim();
const texts = (els: Element[]) => els.map((el) => text(el));
const byId = (id: string | null) => (id ? document.querySelector(`[id="${id}"]`) : null);

const COLUMNS: BlockKanbanColumnData[] = [
  {
    id: "todo",
    title: "To do",
    cards: [
      {
        id: "brief",
        title: "Write the brief",
        description: "One page.",
        tags: [{ label: "Docs", tone: "info" }, { label: "Small" }],
        meta: "Due 3 March",
        assignees: [{ name: "Vinny Rossi" }, { name: "Angie Bonpensiero" }],
      },
      { id: "venue", title: "Pick a venue" },
    ],
  },
  { id: "doing", title: "Doing", limit: 1, cards: [{ id: "travel", title: "Book travel" }] },
  { id: "done", title: "Done", cards: [] },
];

const BOARD = `<section uioKanbanBoard title="Launch" [columns]="v.columns()"></section>`;
const move = (id: string) => `[data-kanban-move="${id}"]`;
const card = (id: string) => `[data-kanban-card="${id}"]`;

describe("KanbanBoard", () => {
  it("renders a titled board of columns of cards with React's defaults", async () => {
    const { el, all } = await render(BOARD, { columns: COLUMNS });
    const root = el("[uioKanbanBoard]");
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toBe("block-kanban-board");
    expect(root.hasAttribute("title")).toBe(false);
    expect(root.hasAttribute("draggable")).toBe(false);
    const title = byId(root.getAttribute("aria-labelledby"))!;
    expect(title.tagName).toBe("H2");
    expect(text(title)).toBe("Launch");

    const columns = all(".block-kanban-board__column");
    expect(columns).toHaveLength(3);
    const [first, second] = columns;
    const [titleId, countId] = first!.getAttribute("aria-labelledby")!.split(" ");
    expect(byId(titleId!)!.tagName).toBe("H3");
    expect(text(byId(countId!))).toBe("Cards: 2");
    expect(text(first!.querySelector(".block-kanban-board__count"))).toBe("2");
    expect(first!.querySelector(".block-kanban-board__count")!.getAttribute("aria-hidden")).toBe(
      "true",
    );
    // Doing holds 1 of a limit of 1: not over.
    expect(text(second!.querySelector(".block-kanban-board__count"))).toBe("1 of 1");
    expect(second!.hasAttribute("data-over-limit")).toBe(false);

    expect(el(`${card("brief")} .block-kanban-board__card-title`).tagName).toBe("H4");
    expect(text(el(`${card("brief")} .block-kanban-board__card-title`))).toBe("Write the brief");
    expect(el(`${card("brief")} .block-kanban-board__card-link`)).toBeNull();
    expect(el(card("brief")).getAttribute("draggable")).toBe("true");
    expect(texts(all(`${card("brief")} .block-kanban-board__tags li`))).toEqual(["Docs", "Small"]);
    expect(el(`${card("brief")} .block-kanban-board__tags .tag`).className).toContain("tag--info");
    expect(text(el(`${card("brief")} .block-kanban-board__meta`))).toBe("Due 3 March");
    expect(all(`${card("brief")} .avatar`)).toHaveLength(2);
    expect(el(`${card("venue")} .block-kanban-board__card-footer`)).toBeNull();
    expect(el(".block-kanban-board__card-content")).toBeNull();

    const button = el(move("venue"));
    expect(button.getAttribute("aria-label")).toBe("Move Pick a venue");
    expect(button.getAttribute("aria-haspopup")).toBe("menu");
    expect(button.hasAttribute("aria-describedby")).toBe(false);
    expect(button.className).toContain("block-kanban-board__move");
    // The empty column: the empty div, with nothing in it.
    expect(
      el(".block-kanban-board__lane[data-column-id='done'] .block-kanban-board__empty"),
    ).not.toBeNull();
    expect(el(".block-kanban-board__lane[data-column-id='done'] ol")).toBeNull();
    // A closed board has no menu items anywhere.
    expect(all(".menu__item")).toHaveLength(0);
    const status = el(".block-kanban-board__status");
    expect(status.getAttribute("role")).toBe("status");
    expect(status.textContent).toBe("");
    expect(el("p.block-kanban-board__hidden")).toBeNull();
  });

  it("puts each heading one level below, capped at h6, and takes a description", async () => {
    const { el, set } = await render(
      `<section uioKanbanBoard title="Launch" [columns]="v.columns()" [headingLevel]="v.level()"
         [description]="v.description()"></section>`,
      { columns: COLUMNS, level: 4, description: undefined },
    );
    expect(el(".block-kanban-board__title").tagName).toBe("H4");
    expect(el(".block-kanban-board__column-title").tagName).toBe("H5");
    expect(el(".block-kanban-board__card-title").tagName).toBe("H6");
    expect(el(".block-kanban-board__description")).toBeNull();
    await set("level", 6);
    expect(el(".block-kanban-board__title").tagName).toBe("H6");
    expect(el(".block-kanban-board__column-title").tagName).toBe("H6");
    expect(el(".block-kanban-board__card-title").tagName).toBe("H6");
    await set("description", "What the team is on.");
    expect(text(el("p.block-kanban-board__description"))).toBe("What the team is on.");
  });

  it("is named by the caller's aria-label instead of its title", async () => {
    const { el } = await render(
      `<div uioKanbanBoard aria-label="Board" title="Launch" [columns]="v.columns()"></div>`,
      { columns: COLUMNS },
    );
    const root = el("[uioKanbanBoard]");
    expect(root.tagName).toBe("DIV");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("draws the count over the limit, and its labels", async () => {
    const over = COLUMNS.map((column) =>
      column.id === "doing"
        ? { ...column, cards: [...column.cards, { id: "visa", title: "Visas" }] }
        : column,
    );
    const { el, all } = await render(
      `<section uioKanbanBoard title="Launch" [columns]="v.columns()" moveLabel="Shift {title}"
         cardCountLabel="{count} cards" limitLabel="{count}/{limit}"></section>`,
      { columns: over },
    );
    const doing = all(".block-kanban-board__column")[1]!;
    expect(doing.hasAttribute("data-over-limit")).toBe(true);
    const count = doing.querySelector(".block-kanban-board__count")!;
    expect(text(count)).toBe("2/1");
    expect(count.className).toContain("tag--caution");
    expect(text(doing.querySelector("[id$='n1']"))).toBe("2/1 cards");
    expect(el(move("visa")).getAttribute("aria-label")).toBe("Shift Visas");
  });

  it("describes the Move buttons with the drag words while cards can be dragged", async () => {
    const { el, all, set } = await render(
      `<section uioKanbanBoard title="Launch" [columns]="v.columns()" dragLabel="Or drag it."
         [draggable]="v.draggable()" [readOnly]="v.readOnly()"></section>`,
      { columns: COLUMNS, draggable: true, readOnly: false },
    );
    const words = el("p.block-kanban-board__hidden");
    expect(text(words)).toBe("Or drag it.");
    expect(el(move("venue")).getAttribute("aria-describedby")).toBe(words.id);

    await set("draggable", false);
    expect(el("p.block-kanban-board__hidden")).toBeNull();
    expect(el(move("venue")).hasAttribute("aria-describedby")).toBe(false);
    expect(el(card("venue")).hasAttribute("draggable")).toBe(false);
    expect(all("[data-kanban-move]")).toHaveLength(3);

    await set("draggable", true);
    await set("readOnly", true);
    expect(el("[uioKanbanBoard]").className).toBe(
      "block-kanban-board block-kanban-board--read-only",
    );
    expect(all("[data-kanban-move]")).toHaveLength(0);
    expect(el(card("venue")).hasAttribute("draggable")).toBe(false);
    expect(el("p.block-kanban-board__hidden")).toBeNull();
  });

  it("draws no Move button for a card with nowhere to go", async () => {
    const { all } = await render(BOARD, {
      columns: [{ id: "todo", title: "To do", cards: [{ id: "a", title: "A" }] }],
    });
    expect(all("[data-kanban-move]")).toHaveLength(0);
  });

  it("draws an empty list for no columns", async () => {
    const { el, all } = await render(BOARD, { columns: [] });
    expect(el(".block-kanban-board__columns")).not.toBeNull();
    expect(all(".block-kanban-board__lane")).toHaveLength(0);
  });

  it("renders its slots only when given, the empty column's in every empty column", async () => {
    const { el, all, set } = await render(
      `<section uioKanbanBoard title="Launch" [columns]="v.columns()">
         @if (v.on()) {
           <button uioKanbanBoardActions id="new">New card</button>
        }
        @if (v.on()) {
           <ng-template uioKanbanBoardEmptyColumn let-column>
             <span class="nothing">Nothing in {{ column.title }}</span>
           </ng-template>
           <ng-template uioKanbanBoardCardContent let-card let-column="column">
             @if (card.id === "brief") { <span class="extra">{{ column.id }}</span> }
           </ng-template>
           <ng-template uioKanbanBoardColumnActions let-column>
             <button class="add">Add to {{ column.title }}</button>
           </ng-template>
           <ng-template uioKanbanBoardColumnFooter let-column>
             <span class="foot">{{ column.cards.length }}</span>
           </ng-template>
         }
       </section>`,
      {
        columns: [...COLUMNS, { id: "later", title: "Later", cards: [] }],
        on: true,
      },
    );
    expect(el(".block-kanban-board__actions > #new")).not.toBeNull();
    expect(texts(all(".block-kanban-board__empty .nothing"))).toEqual([
      "Nothing in Done",
      "Nothing in Later",
    ]);
    // On every card while given: empty where the template drew nothing.
    expect(all(".block-kanban-board__card-content")).toHaveLength(3);
    expect(text(el(`${card("brief")} .block-kanban-board__card-content`))).toBe("todo");
    expect(text(el(`${card("venue")} .block-kanban-board__card-content`))).toBe("");
    expect(texts(all(".block-kanban-board__column-actions"))).toEqual([
      "Add to To do",
      "Add to Doing",
      "Add to Done",
      "Add to Later",
    ]);
    expect(texts(all(".block-kanban-board__column-footer"))).toEqual(["2", "1", "0", "0"]);

    await set("on", false);
    expect(el(".block-kanban-board__actions")).toBeNull();
    expect(all(".block-kanban-board__empty")).toHaveLength(2);
    expect(text(el(".block-kanban-board__empty"))).toBe("");
    expect(el(".block-kanban-board__card-content")).toBeNull();
    expect(el(".block-kanban-board__column-actions")).toBeNull();
    expect(el(".block-kanban-board__column-footer")).toBeNull();
  });

  it("makes a title a link with an href, a button when activatable, and text otherwise", async () => {
    const linked = COLUMNS.map((column) => ({
      ...column,
      cards: column.cards.map((c) => (c.id === "brief" ? { ...c, href: "/cards/brief" } : c)),
    }));
    const { el, click, log, set } = await render(
      `<section uioKanbanBoard title="Launch" [columns]="v.columns()" [activatable]="v.on()"
         (cardActivate)="log.push($event)"></section>`,
      { columns: linked, on: false },
    );
    const link = el(`${card("brief")} a.block-kanban-board__card-link`);
    expect(link.getAttribute("href")).toBe("/cards/brief");
    expect(link.hasAttribute("data-block-link")).toBe(true);
    expect(link.className).toContain("btn--link-neutral");
    expect(el(`${card("venue")} .block-kanban-board__card-link`)).toBeNull();
    link.addEventListener("click", (event) => event.preventDefault());
    await click(link);
    expect(log).toEqual([]);

    await set("on", true);
    const button = el(`${card("venue")} button.block-kanban-board__card-link`);
    expect(button.getAttribute("type")).toBe("button");
    expect(text(button)).toBe("Pick a venue");
    await click(button);
    const again = el(`${card("brief")} a.block-kanban-board__card-link`);
    again.addEventListener("click", (event) => event.preventDefault());
    await click(again);
    expect(log).toEqual(["venue", "brief"]);
  });

  it("renders a card's link through the caller's template", async () => {
    const { el } = await render(
      `<section uioKanbanBoard title="Launch" [columns]="v.columns()">
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'/app' + link.href"></a>
         </ng-template>
       </section>`,
      {
        columns: [{ id: "a", title: "A", cards: [{ id: "x", title: "X", href: "/cards/x" }] }],
      },
    );
    const own = el(".block-kanban-board__card-link");
    expect(own.getAttribute("href")).toBe("/app/cards/x");
    expect(own.className).toContain("router");
  });

  describe("moving a card", () => {
    const HELD = `<section uioKanbanBoard title="Launch" [columns]="v.columns()"
      (cardMove)="log.push($event); v.held() && v.columns.set(kanbanMove(v.columns(), $event.cardId, $event.toColumnId, $event.toIndex).columns)">
    </section>`;

    it("lists up, down and the other columns, rendered only while open", async () => {
      const { el, all, click } = await render(HELD, { columns: COLUMNS, held: true });
      expect(all(".menu__item")).toHaveLength(0);
      await click(el(move("brief")));
      expect(el(move("brief")).getAttribute("aria-expanded")).toBe("true");
      const items = all(".menu__item");
      expect(items.map((item) => item.getAttribute("data-value"))).toEqual([
        "down",
        "column:doing",
        "column:done",
      ]);
      expect(texts(items)).toEqual(["Move down", "Move to Doing", "Move to Done"]);
      expect(all("[role='menu'] [role='separator']")).toHaveLength(1);
    });

    it("reports the move, and once the caller applies it says so and focuses the card's button", async () => {
      const { el, all, click, log } = await render(HELD, { columns: COLUMNS, held: true });
      await click(el(move("venue")));
      await click(el(".menu__item[data-value='column:done']"));
      expect(log).toEqual([
        { cardId: "venue", fromColumnId: "todo", toColumnId: "done", toIndex: 0 },
      ]);
      expect(
        el(`.block-kanban-board__lane[data-column-id='done'] ${card("venue")}`),
      ).not.toBeNull();
      expect(text(el(".block-kanban-board__status"))).toBe(
        "Pick a venue moved to Done, position 1 of 1",
      );
      expect(document.activeElement).toBe(el(move("venue")));
      expect(all(".menu__item")).toHaveLength(0);

      await click(el(move("brief")));
      await click(el(".menu__item[data-value='column:doing']"));
      expect(text(el(".block-kanban-board__status"))).toBe(
        "Write the brief moved to Doing, position 2 of 2",
      );
      expect(document.activeElement).toBe(el(move("brief")));
    });

    it("says nothing when the caller doesn't apply the move", async () => {
      const { el, click, log } = await render(HELD, { columns: COLUMNS, held: false });
      await click(el(move("venue")));
      await click(el(".menu__item[data-value='up']"));
      expect(log).toHaveLength(1);
      expect(el(".block-kanban-board__status").textContent).toBe("");
      expect(
        el(`.block-kanban-board__lane[data-column-id='todo'] ${card("venue")}`),
      ).not.toBeNull();
    });

    it("moves a dragged card where it is dropped, with the drop line on the way", async () => {
      const { el, log, settle } = await render(HELD, { columns: COLUMNS, held: true });
      const drag = (type: string, target: Element, clientY = 0) => {
        const event = new Event(type, { bubbles: true, cancelable: true }) as DragEvent;
        Object.assign(event, {
          clientY,
          relatedTarget: null,
          dataTransfer: { setData() {}, effectAllowed: "", dropEffect: "" },
        });
        target.dispatchEvent(event);
      };
      drag("dragstart", el(card("brief")));
      await settle();
      expect(el(card("brief")).hasAttribute("data-dragging")).toBe(true);
      const doing = el(".block-kanban-board__lane[data-column-id='doing'] section");
      // jsdom boxes are all zero high: a pointer below them lands at the end.
      drag("dragover", doing, 100);
      await settle();
      expect(doing.hasAttribute("data-drop-target")).toBe(true);
      expect(doing.querySelector(".block-kanban-board__body")!.hasAttribute("data-drop-end")).toBe(
        true,
      );
      drag("drop", doing, 100);
      await settle();
      expect(log).toEqual([
        { cardId: "brief", fromColumnId: "todo", toColumnId: "doing", toIndex: 1 },
      ]);
      expect(el("[data-drop-target]")).toBeNull();
      expect(el("[data-dragging]")).toBeNull();
      expect(
        el(`.block-kanban-board__lane[data-column-id='doing'] ${card("brief")}`),
      ).not.toBeNull();
    });
  });

  it("renders the same before mount, with the live region empty and no menu", async () => {
    const { el, all } = await render(BOARD, { columns: COLUMNS }, { before: "mount" });
    const before = el("[uioKanbanBoard]").outerHTML;
    expect(el(".block-kanban-board__status").textContent).toBe("");
    expect(all(".menu__item")).toHaveLength(0);
    again();
    const after = await render(BOARD, { columns: COLUMNS });
    const strip = (html: string) =>
      html.replace(/(id|aria-labelledby|aria-controls|data-controls|data-uid|for)="[^"]*"/g, "");
    expect(strip(after.el("[uioKanbanBoard]").outerHTML)).toBe(strip(before));
  });
});
