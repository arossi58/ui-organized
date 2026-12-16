// @vitest-environment jsdom
import * as React from "react";
import { act, createRef, useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { kanbanMove } from "@ui-organized/blocks-core";
import {
  KanbanBoard,
  type KanbanBoardColumn,
  type KanbanBoardMove,
  type KanbanBoardProps,
} from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The Move menu is a zag machine, which finds its parts by escaped id and
// measures them; jsdom has neither CSS.escape nor ResizeObserver.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

let host: HTMLElement;
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

async function render(ui: React.ReactElement) {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return {
    el: host,
    rerender: (next: React.ReactElement) => act(async () => root.render(next)),
  };
}

/** Hydrate the server markup of `ui`, and fail on any console error. */
async function hydrates(ui: React.ReactElement, note: string): Promise<HTMLElement> {
  const el = document.createElement("div");
  el.innerHTML = renderToString(ui);
  document.body.appendChild(el);
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  let root: ReturnType<typeof hydrateRoot> | undefined;
  await act(async () => {
    root = hydrateRoot(el, ui);
  });
  expect(errors, note).not.toHaveBeenCalled();
  errors.mockRestore();
  host = el;
  unmount = () => root!.unmount();
  return el;
}

const COLUMNS: KanbanBoardColumn[] = [
  {
    id: "todo",
    title: "To do",
    cards: [
      {
        id: "a",
        title: "Write the brief",
        description: "One page.",
        tags: [{ label: "Docs", tone: "info" }, { label: "Small" }],
        meta: "Due 3 March",
        assignees: [{ name: "Vinny Rossi" }, { name: "Angie Bonpensiero" }],
      },
      { id: "b", title: "Pick a venue" },
    ],
  },
  { id: "doing", title: "Doing", cards: [{ id: "c", title: "Book travel" }], limit: 1 },
  { id: "done", title: "Done", cards: [] },
];

/** Plays the caller: applies every move. */
function Held(props: Partial<KanbanBoardProps> & { spy?: (move: KanbanBoardMove) => void }) {
  const { spy, ...rest } = props;
  const [columns, setColumns] = useState(COLUMNS);
  return (
    <KanbanBoard
      title="Launch"
      {...rest}
      columns={columns}
      onCardMove={(move) => {
        spy?.(move);
        setColumns((now) => kanbanMove(now, move.cardId, move.toColumnId, move.toIndex)!.columns);
      }}
    />
  );
}

const q = <T extends Element = HTMLElement>(el: ParentNode, selector: string) =>
  el.querySelector<T & HTMLElement>(selector)!;
const qa = (el: ParentNode, selector: string) => [...el.querySelectorAll<HTMLElement>(selector)];
const text = (els: Element[]) => els.map((e) => e.textContent);
const moveButton = (el: ParentNode, id: string) => q(el, `[data-kanban-move="${id}"]`);
const cardIds = (el: ParentNode, column: string) =>
  qa(el, `[data-column-id="${column}"] [data-kanban-card]`).map((c) => c.dataset.kanbanCard);

async function openMenu(el: ParentNode, id: string) {
  await act(async () => {
    moveButton(el, id).click();
  });
  return qa(document.body, '[role="menuitem"]');
}

async function choose(el: ParentNode, id: string, label: string) {
  const items = await openMenu(el, id);
  const item = items.find((i) => i.textContent === label);
  expect(item, `${label} in ${text(items).join(", ")}`).toBeDefined();
  await act(async () => {
    item!.click();
  });
}

describe("KanbanBoard", () => {
  it("is a section named by its title, holding a list of columns, each a section of an ordered list", async () => {
    const { el } = await render(
      <KanbanBoard title="Launch" description="This week." columns={COLUMNS} />,
    );
    const root = q(el, "section.block-kanban-board");
    expect(root.className).toBe("block-kanban-board");
    const title = q(root, "h2.block-kanban-board__title");
    expect(root.getAttribute("aria-labelledby")).toBe(title.id);
    expect(title.textContent).toBe("Launch");
    expect(q(root, ".block-kanban-board__description").textContent).toBe("This week.");

    const lanes = qa(root, "ul.block-kanban-board__columns > li.block-kanban-board__lane");
    expect(lanes.map((l) => l.dataset.columnId)).toEqual(["todo", "doing", "done"]);
    const column = q(lanes[0]!, "section.block-kanban-board__column");
    const [titleId, countId] = column.getAttribute("aria-labelledby")!.split(" ");
    expect(document.getElementById(titleId!)!.tagName).toBe("H3");
    expect(document.getElementById(titleId!)!.textContent).toBe("To do");
    expect(document.getElementById(countId!)!.textContent).toBe("Cards: 2");
    expect(q(column, ".block-kanban-board__count").getAttribute("aria-hidden")).toBe("true");
    expect(q(column, ".block-kanban-board__count").textContent).toBe("2");

    expect(cardIds(root, "todo")).toEqual(["a", "b"]);
    expect(q(column, "ol.block-kanban-board__cards")).not.toBeNull();
    const card = q(column, '[data-kanban-card="a"] .card.block-kanban-board__card');
    expect(q(card, "h4.block-kanban-board__card-title").textContent).toBe("Write the brief");
    expect(q(card, ".block-kanban-board__card-description").textContent).toBe("One page.");
    expect(text(qa(card, ".block-kanban-board__tags > li"))).toEqual(["Docs", "Small"]);
    expect(q(card, ".block-kanban-board__meta").textContent).toBe("Due 3 March");
    expect(qa(card, ".avatar-group .avatar")).toHaveLength(2);
    // A card with nothing but a title draws nothing else.
    const bare = q(column, '[data-kanban-card="b"] .card');
    expect([...bare.children].map((c) => c.className)).toEqual(["block-kanban-board__card-header"]);
  });

  it("draws a limit beside the count, as a warning once it is passed", async () => {
    const { el, rerender } = await render(<KanbanBoard title="Launch" columns={COLUMNS} />);
    const doing = q(el, '[data-column-id="doing"] section');
    expect(q(doing, ".block-kanban-board__count").textContent).toBe("1 of 1");
    expect(doing.hasAttribute("data-over-limit")).toBe(false);
    expect(q(doing, ".block-kanban-board__count").className).toContain("tag--neutral");
    await rerender(
      <KanbanBoard
        title="Launch"
        columns={[{ ...COLUMNS[1]!, cards: [...COLUMNS[1]!.cards, { id: "x", title: "X" }] }]}
        cardCountLabel="{count} cards"
        limitLabel="{count}/{limit}"
      />,
    );
    const over = q(el, '[data-column-id="doing"] section');
    expect(over.hasAttribute("data-over-limit")).toBe(true);
    expect(q(over, ".block-kanban-board__count").className).toContain("tag--caution");
    expect(q(over, ".block-kanban-board__count").textContent).toBe("2/1");
    expect(q(over, "span.block-kanban-board__hidden").textContent).toBe("2/1 cards");
  });

  it("draws an empty column's box, with the caller's words in it", async () => {
    const { el, rerender } = await render(<KanbanBoard title="Launch" columns={COLUMNS} />);
    const done = q(el, '[data-column-id="done"] .block-kanban-board__body');
    expect(done.querySelector("ol")).toBeNull();
    expect(q(done, ".block-kanban-board__empty").textContent).toBe("");
    await rerender(<KanbanBoard title="Launch" columns={COLUMNS} emptyColumn="Nothing here" />);
    expect(q(el, '[data-column-id="done"] .block-kanban-board__empty').textContent).toBe(
      "Nothing here",
    );
  });

  it("puts the caller's column actions, column footer and card content in place", async () => {
    const { el } = await render(
      <KanbanBoard
        title="Launch"
        columns={COLUMNS}
        columnActions={(column) =>
          column.id === "done" ? null : <button type="button">Add to {column.title}</button>
        }
        columnFooter={(column) => <span>{column.cards.length} total</span>}
        cardContent={(card, column) =>
          card.id === "a" ? <span>{`${card.title} in ${column.title}`}</span> : undefined
        }
      />,
    );
    // A wrapper on every column and card once the slot is given, empty where it gave nothing.
    expect(text(qa(el, ".block-kanban-board__column-actions"))).toEqual([
      "Add to To do",
      "Add to Doing",
      "",
    ]);
    expect(text(qa(el, ".block-kanban-board__column-footer"))).toEqual([
      "2 total",
      "1 total",
      "0 total",
    ]);
    expect(text(qa(el, ".block-kanban-board__card-content"))).toEqual([
      "Write the brief in To do",
      "",
      "",
    ]);
    // The footer sits under the body, and the actions at the end of the header.
    const todo = q(el, '[data-column-id="todo"] section');
    expect([...todo.children].map((c) => c.className)).toEqual([
      "block-kanban-board__column-header",
      "block-kanban-board__body",
      "block-kanban-board__column-footer",
    ]);
  });

  it("makes a card's title a link with an href, a button with onCardActivate, and text otherwise", async () => {
    const activate = vi.fn();
    const columns: KanbanBoardColumn[] = [
      {
        id: "todo",
        title: "To do",
        cards: [
          { id: "a", title: "Linked", href: "/cards/a" },
          { id: "b", title: "Pressed" },
        ],
      },
    ];
    const { el, rerender } = await render(
      <KanbanBoard title="Launch" columns={columns} onCardActivate={activate} />,
    );
    const link = q(el, '[data-kanban-card="a"] .block-kanban-board__card-title a');
    expect(link.getAttribute("href")).toBe("/cards/a");
    const button = q(el, '[data-kanban-card="b"] .block-kanban-board__card-title button');
    await act(async () => button.click());
    expect(activate).toHaveBeenCalledWith("b");
    link.addEventListener("click", (e) => e.preventDefault());
    await act(async () => link.click());
    expect(activate).toHaveBeenLastCalledWith("a");

    await rerender(
      <KanbanBoard
        title="Launch"
        columns={columns}
        // eslint-disable-next-line jsx-a11y/anchor-has-content -- the block passes the children
        renderLink={(l) => <a href={`/app${l.href}`} data-router="" />}
      />,
    );
    expect(q(el, '[data-kanban-card="a"] a').getAttribute("href")).toBe("/app/cards/a");
    expect(q(el, '[data-kanban-card="b"] .block-kanban-board__card-title').innerHTML).toBe(
      "Pressed",
    );
  });

  it("names each card's Move button, and describes it while cards can be dragged", async () => {
    const { el, rerender } = await render(
      <KanbanBoard title="Launch" columns={COLUMNS} dragLabel="Or drag the card" />,
    );
    const move = moveButton(el, "a");
    expect(move.getAttribute("aria-label")).toBe("Move Write the brief");
    expect(move.getAttribute("aria-haspopup")).toBe("menu");
    expect(document.getElementById(move.getAttribute("aria-describedby")!)!.textContent).toBe(
      "Or drag the card",
    );
    expect(q(el, '[data-kanban-card="a"]').getAttribute("draggable")).toBe("true");
    // No menus are rendered until one is opened.
    expect(document.querySelector(".menu__popup")).toBeNull();

    await rerender(
      <KanbanBoard
        title="Launch"
        columns={COLUMNS}
        dragLabel="Or drag the card"
        draggable={false}
        moveLabel="Shift {title}"
      />,
    );
    expect(moveButton(el, "a").getAttribute("aria-label")).toBe("Shift Write the brief");
    expect(moveButton(el, "a").hasAttribute("aria-describedby")).toBe(false);
    expect(q(el, '[data-kanban-card="a"]').hasAttribute("draggable")).toBe(false);
    expect(el.querySelector("p.block-kanban-board__hidden")).toBeNull();
  });

  it("read-only, draws no Move buttons and nothing drags", async () => {
    const { el } = await render(
      <KanbanBoard title="Launch" columns={COLUMNS} readOnly dragLabel="Or drag" />,
    );
    expect(q(el, "section").className).toBe("block-kanban-board block-kanban-board--read-only");
    expect(el.querySelector("[data-kanban-move]")).toBeNull();
    expect(el.querySelector("[draggable]")).toBeNull();
    expect(el.querySelector("p.block-kanban-board__hidden")).toBeNull();
  });

  it("offers up, down and the other columns in a card's Move menu", async () => {
    const { el } = await render(<KanbanBoard title="Launch" columns={COLUMNS} />);
    expect(text(await openMenu(el, "b"))).toEqual(["Move up", "Move to Doing", "Move to Done"]);
    expect(document.querySelector(".menu__popup .menu__separator")).not.toBeNull();
  });

  it("takes the caller's words for the menu", async () => {
    const { el } = await render(
      <KanbanBoard
        title="Launch"
        columns={COLUMNS}
        moveUpLabel="Up"
        moveDownLabel="Down"
        moveToLabel="To {column}"
      />,
    );
    expect(text(await openMenu(el, "a"))).toEqual(["Down", "To Doing", "To Done"]);
  });

  it("reports a move and draws nothing new itself", async () => {
    const onCardMove = vi.fn();
    const { el } = await render(
      <KanbanBoard title="Launch" columns={COLUMNS} onCardMove={onCardMove} />,
    );
    await choose(el, "a", "Move to Done");
    expect(onCardMove).toHaveBeenCalledWith({
      cardId: "a",
      fromColumnId: "todo",
      toColumnId: "done",
      toIndex: 0,
    });
    expect(cardIds(el, "todo")).toEqual(["a", "b"]);
    expect(q(el, ".block-kanban-board__status").textContent).toBe("");
  });

  it("once the caller moves the card, says where it went and keeps focus on its Move button", async () => {
    const spy = vi.fn();
    const { el } = await render(<Held spy={spy} />);
    const status = q(el, 'p.block-kanban-board__status[role="status"]');
    expect(status.textContent).toBe("");

    await choose(el, "a", "Move to Doing");
    expect(spy).toHaveBeenLastCalledWith({
      cardId: "a",
      fromColumnId: "todo",
      toColumnId: "doing",
      toIndex: 1,
    });
    expect(cardIds(el, "doing")).toEqual(["c", "a"]);
    expect(status.textContent).toBe("Write the brief moved to Doing, position 2 of 2");
    expect(document.activeElement).toBe(moveButton(el, "a"));

    await choose(el, "a", "Move up");
    expect(cardIds(el, "doing")).toEqual(["a", "c"]);
    expect(status.textContent).toBe("Write the brief moved to Doing, position 1 of 2");
    expect(document.activeElement).toBe(moveButton(el, "a"));

    await choose(el, "c", "Move to Done");
    expect(cardIds(el, "done")).toEqual(["c"]);
    expect(status.textContent).toBe("Book travel moved to Done, position 1 of 1");
    expect(document.activeElement).toBe(moveButton(el, "c"));
  });

  it("says it in the caller's words", async () => {
    const { el } = await render(<Held movedLabel="{title}: {column} {position}/{count}" />);
    await choose(el, "b", "Move up");
    expect(q(el, ".block-kanban-board__status").textContent).toBe("Pick a venue: To do 1/2");
  });

  describe("dragging", () => {
    function fire(target: Element, type: string, clientY = 0) {
      const data = new Map<string, string>();
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(event, "clientY", { value: clientY });
      Object.defineProperty(event, "dataTransfer", {
        value: {
          effectAllowed: "all",
          dropEffect: "none",
          setData: (k: string, v: string) => data.set(k, v),
          getData: (k: string) => data.get(k) ?? "",
        },
      });
      target.dispatchEvent(event);
      return event;
    }
    /** Give each card a box, 40px tall from 0 in its column, so the pointer has middles to read. */
    function boxes(el: HTMLElement) {
      for (const column of qa(el, ".block-kanban-board__cards")) {
        qa(column, "[data-kanban-card]").forEach((card, index) => {
          card.getBoundingClientRect = () =>
            ({ top: index * 40, height: 40, bottom: index * 40 + 40 }) as DOMRect;
        });
      }
    }

    it("draws where the card would land, and reports the drop", async () => {
      const spy = vi.fn();
      const { el } = await render(<Held spy={spy} />);
      boxes(el);
      const card = q(el, '[data-kanban-card="a"]');
      await act(async () => {
        fire(card, "dragstart");
      });
      expect(card.hasAttribute("data-dragging")).toBe(true);

      const doing = q(el, '[data-column-id="doing"] section');
      let over!: Event;
      await act(async () => {
        over = fire(q(doing, '[data-kanban-card="c"]'), "dragover", 5);
      });
      expect(over.defaultPrevented).toBe(true);
      expect(doing.hasAttribute("data-drop-target")).toBe(true);
      expect(q(doing, '[data-kanban-card="c"]').hasAttribute("data-drop-before")).toBe(true);

      await act(async () => {
        fire(q(doing, '[data-kanban-card="c"]'), "dragover", 30);
      });
      expect(q(doing, '[data-kanban-card="c"]').hasAttribute("data-drop-before")).toBe(false);
      expect(q(doing, ".block-kanban-board__body").hasAttribute("data-drop-end")).toBe(true);

      await act(async () => {
        fire(doing, "drop", 30);
      });
      expect(spy).toHaveBeenLastCalledWith({
        cardId: "a",
        fromColumnId: "todo",
        toColumnId: "doing",
        toIndex: 1,
      });
      expect(cardIds(el, "doing")).toEqual(["c", "a"]);
      expect(el.querySelector("[data-drop-target], [data-dragging], [data-drop-end]")).toBeNull();
      expect(q(el, ".block-kanban-board__status").textContent).toBe(
        "Write the brief moved to Doing, position 2 of 2",
      );
    });

    it("drops into an empty column, and within a column", async () => {
      const spy = vi.fn();
      const { el } = await render(<Held spy={spy} />);
      boxes(el);
      await act(async () => {
        fire(q(el, '[data-kanban-card="b"]'), "dragstart");
      });
      const done = q(el, '[data-column-id="done"] section');
      await act(async () => {
        fire(q(done, ".block-kanban-board__empty"), "dragover", 10);
      });
      expect(done.hasAttribute("data-drop-target")).toBe(true);
      await act(async () => {
        fire(done, "drop", 10);
      });
      expect(spy).toHaveBeenLastCalledWith({
        cardId: "b",
        fromColumnId: "todo",
        toColumnId: "done",
        toIndex: 0,
      });

      boxes(el);
      await act(async () => {
        fire(q(el, '[data-kanban-card="c"]'), "dragstart");
      });
      await act(async () => {
        fire(q(el, '[data-kanban-card="a"]'), "dragover", 5);
      });
      await act(async () => {
        fire(q(el, '[data-column-id="todo"] section'), "drop", 5);
      });
      expect(cardIds(el, "todo")).toEqual(["c", "a"]);
    });

    it("draws no indicator, and reports nothing, where the card already is", async () => {
      const spy = vi.fn();
      const { el } = await render(<Held spy={spy} />);
      boxes(el);
      const todo = q(el, '[data-column-id="todo"] section');
      await act(async () => {
        fire(q(el, '[data-kanban-card="a"]'), "dragstart");
      });
      await act(async () => {
        fire(q(todo, '[data-kanban-card="b"]'), "dragover", 30);
      });
      expect(todo.hasAttribute("data-drop-target")).toBe(false);
      expect(el.querySelector("[data-drop-before]")).toBeNull();
      await act(async () => {
        fire(todo, "drop", 30);
      });
      expect(spy).not.toHaveBeenCalled();
    });

    it("clears the indicator when the drag ends or leaves", async () => {
      const { el } = await render(<Held />);
      boxes(el);
      const card = q(el, '[data-kanban-card="a"]');
      await act(async () => {
        fire(card, "dragstart");
      });
      const done = q(el, '[data-column-id="done"] section');
      await act(async () => {
        fire(done, "dragover", 1);
      });
      expect(done.hasAttribute("data-drop-target")).toBe(true);
      await act(async () => {
        fire(done, "dragleave");
      });
      expect(done.hasAttribute("data-drop-target")).toBe(false);
      await act(async () => {
        fire(card, "dragend");
      });
      expect(card.hasAttribute("data-dragging")).toBe(false);
    });

    it("ignores a drag from outside the board", async () => {
      const { el } = await render(<Held />);
      const done = q(el, '[data-column-id="done"] section');
      let over!: Event;
      await act(async () => {
        over = fire(done, "dragover", 1);
      });
      expect(over.defaultPrevented).toBe(false);
      expect(done.hasAttribute("data-drop-target")).toBe(false);
    });
  });

  it("takes headingLevel, aria-label, render and a ref", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <KanbanBoard
        ref={ref}
        title="Launch"
        headingLevel={4}
        aria-label="Launch board"
        render={<div />}
        className="mine"
        columns={COLUMNS}
      />,
    );
    const root = q(el, ".block-kanban-board");
    expect(ref.current).toBe(root);
    expect(root.tagName).toBe("DIV");
    expect(root.className).toBe("block-kanban-board mine");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.getAttribute("aria-label")).toBe("Launch board");
    expect(q(root, "h4.block-kanban-board__title")).not.toBeNull();
    expect(q(root, "h5.block-kanban-board__column-title")).not.toBeNull();
    expect(q(root, "h6.block-kanban-board__card-title")).not.toBeNull();
  });

  it("stops its headings at h6", async () => {
    const { el } = await render(<KanbanBoard title="Launch" headingLevel={6} columns={COLUMNS} />);
    expect(q(el, "h6.block-kanban-board__column-title")).not.toBeNull();
    expect(q(el, "h6.block-kanban-board__card-title")).not.toBeNull();
  });

  it("draws the same markup right to left: only the library controls carry the direction", async () => {
    const ui = <KanbanBoard title="Launch" columns={COLUMNS} dragLabel="Or drag" />;
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(rtl).not.toContain('dir="ltr"');
    expect(rtl.replaceAll(' dir="rtl"', "")).toBe(ltr.replaceAll(' dir="ltr"', ""));
  });

  it("hydrates its server markup without a warning, the live region empty", async () => {
    const el = await hydrates(
      <KanbanBoard
        title="Launch"
        description="This week."
        columns={COLUMNS}
        dragLabel="Or drag"
        emptyColumn="Nothing"
        actions={<button type="button">New</button>}
      />,
      "board",
    );
    expect(q(el, ".block-kanban-board__status").textContent).toBe("");
    expect(el.querySelector(".menu__popup")).toBeNull();
    await hydrates(<KanbanBoard title="Launch" columns={COLUMNS} readOnly />, "read-only");
  });
});
