import { describe, expect, it } from "vitest";
import type { BlockKanbanColumnData } from "./collab.js";
import {
  KANBAN_BOARD_LABELS,
  blockKanbanBoardStyles,
  formatKanbanMoved,
  kanbanCardPosition,
  kanbanColumnCount,
  kanbanDropBefore,
  kanbanDropIndex,
  kanbanFindCard,
  kanbanMove,
  kanbanMoveTargetLabel,
  kanbanMoveTargets,
  kanbanOverLimit,
} from "./kanban-board.js";

const card = (id: string) => ({ id, title: id.toUpperCase() });

const BOARD: BlockKanbanColumnData[] = [
  { id: "todo", title: "To do", cards: [card("a"), card("b"), card("c")] },
  { id: "doing", title: "Doing", cards: [card("d")], limit: 2 },
  { id: "done", title: "Done", cards: [] },
];

const ids = (columns: BlockKanbanColumnData[]) =>
  Object.fromEntries(columns.map((column) => [column.id, column.cards.map((c) => c.id)]));

describe("blockKanbanBoardStyles", () => {
  it("is movable unless read-only", () => {
    expect(blockKanbanBoardStyles()).toBe("block-kanban-board");
    expect(blockKanbanBoardStyles({ readOnly: true })).toBe(
      "block-kanban-board block-kanban-board--read-only",
    );
  });
});

describe("KANBAN_BOARD_LABELS", () => {
  it("reads right for any number", () => {
    expect(KANBAN_BOARD_LABELS).toEqual({
      move: "Move {title}",
      moveTo: "Move to {column}",
      moveUp: "Move up",
      moveDown: "Move down",
      cardCount: "Cards: {count}",
      limit: "{count} of {limit}",
      moved: "{title} moved to {column}, position {position} of {count}",
    });
  });
});

describe("kanbanFindCard", () => {
  it("finds a card's column and place", () => {
    const at = kanbanFindCard(BOARD, "d")!;
    expect(at.column.id).toBe("doing");
    expect(at.columnIndex).toBe(1);
    expect(at.index).toBe(0);
    expect(at.card.title).toBe("D");
  });

  it("is null for a card no column holds", () => {
    expect(kanbanFindCard(BOARD, "z")).toBeNull();
    expect(kanbanFindCard([], "a")).toBeNull();
  });
});

describe("kanbanMove", () => {
  it("moves a card to another column at a place, and reports it", () => {
    const result = kanbanMove(BOARD, "b", "doing", 0)!;
    expect(result.move).toEqual({
      cardId: "b",
      fromColumnId: "todo",
      toColumnId: "doing",
      toIndex: 0,
    });
    expect(ids(result.columns)).toEqual({ todo: ["a", "c"], doing: ["b", "d"], done: [] });
  });

  it("moves within a column", () => {
    expect(ids(kanbanMove(BOARD, "a", "todo", 2)!.columns).todo).toEqual(["b", "c", "a"]);
    expect(ids(kanbanMove(BOARD, "c", "todo", 0)!.columns).todo).toEqual(["c", "a", "b"]);
    expect(ids(kanbanMove(BOARD, "b", "todo", 0)!.columns).todo).toEqual(["b", "a", "c"]);
  });

  it("moves into an empty column", () => {
    const result = kanbanMove(BOARD, "a", "done", 0)!;
    expect(ids(result.columns)).toEqual({ todo: ["b", "c"], doing: ["d"], done: ["a"] });
  });

  it("clamps the place to the ones there are", () => {
    expect(kanbanMove(BOARD, "a", "doing", 9)!.move.toIndex).toBe(1);
    expect(kanbanMove(BOARD, "a", "doing", -3)!.move.toIndex).toBe(0);
    expect(kanbanMove(BOARD, "a", "todo", 9)!.move.toIndex).toBe(2);
    expect(kanbanMove(BOARD, "a", "doing", Number.NaN)!.move.toIndex).toBe(1);
    expect(kanbanMove(BOARD, "a", "doing", 0.7)!.move.toIndex).toBe(0);
  });

  it("leaves the given columns as they were, and every untouched one the same object", () => {
    const before = JSON.stringify(BOARD);
    const result = kanbanMove(BOARD, "a", "doing", 0)!;
    expect(JSON.stringify(BOARD)).toBe(before);
    expect(result.columns[2]).toBe(BOARD[2]);
    expect(result.columns[1]!.cards[0]).toBe(BOARD[0]!.cards[0]);
    expect(result.columns[1]!.limit).toBe(2);
  });

  it("is null for a card or column that doesn't exist, or a card that would stay put", () => {
    expect(kanbanMove(BOARD, "z", "todo", 0)).toBeNull();
    expect(kanbanMove(BOARD, "a", "nowhere", 0)).toBeNull();
    expect(kanbanMove(BOARD, "b", "todo", 1)).toBeNull();
    expect(kanbanMove(BOARD, "c", "todo", 9)).toBeNull();
  });
});

describe("kanbanDropIndex", () => {
  it("counts a place below the card one less within its own column", () => {
    // Dropped before c (index 2): a leaves, so it lands at 1.
    expect(kanbanDropIndex(BOARD, "a", "todo", 2)).toBe(1);
    // At the end of its own column.
    expect(kanbanDropIndex(BOARD, "a", "todo", 3)).toBe(2);
    // Above itself is the place it names.
    expect(kanbanDropIndex(BOARD, "c", "todo", 0)).toBe(0);
    // Just before or after itself: where it is.
    expect(kanbanDropIndex(BOARD, "b", "todo", 1)).toBe(1);
    expect(kanbanDropIndex(BOARD, "b", "todo", 2)).toBe(1);
  });

  it("is the place itself in another column", () => {
    expect(kanbanDropIndex(BOARD, "a", "doing", 1)).toBe(1);
    expect(kanbanDropIndex(BOARD, "z", "doing", 1)).toBe(1);
  });

  it("feeds kanbanMove", () => {
    const at = kanbanDropIndex(BOARD, "a", "todo", 2);
    expect(ids(kanbanMove(BOARD, "a", "todo", at)!.columns).todo).toEqual(["b", "a", "c"]);
    expect(kanbanMove(BOARD, "b", "todo", kanbanDropIndex(BOARD, "b", "todo", 2))).toBeNull();
  });
});

describe("kanbanDropBefore", () => {
  it("is the first card whose middle is below the pointer, or the end", () => {
    expect(kanbanDropBefore([10, 30, 50], 5)).toBe(0);
    expect(kanbanDropBefore([10, 30, 50], 20)).toBe(1);
    expect(kanbanDropBefore([10, 30, 50], 30)).toBe(2);
    expect(kanbanDropBefore([10, 30, 50], 99)).toBe(3);
    expect(kanbanDropBefore([], 99)).toBe(0);
  });
});

describe("kanbanMoveTargets", () => {
  it("offers up, down and every other column, in that order", () => {
    expect(kanbanMoveTargets(BOARD, "b")).toEqual([
      { kind: "up", columnId: "todo", toIndex: 0 },
      { kind: "down", columnId: "todo", toIndex: 2 },
      { kind: "column", columnId: "doing", title: "Doing", toIndex: 1 },
      { kind: "column", columnId: "done", title: "Done", toIndex: 0 },
    ]);
  });

  it("leaves out up for the first card, down for the last, and both for the only one", () => {
    expect(kanbanMoveTargets(BOARD, "a").map((t) => t.kind)).toEqual(["down", "column", "column"]);
    expect(kanbanMoveTargets(BOARD, "c").map((t) => t.kind)).toEqual(["up", "column", "column"]);
    expect(kanbanMoveTargets(BOARD, "d").map((t) => t.kind)).toEqual(["column", "column"]);
  });

  it("is nothing for a card no column holds, and only up or down on a one-column board", () => {
    expect(kanbanMoveTargets(BOARD, "z")).toEqual([]);
    expect(kanbanMoveTargets([BOARD[0]!], "a")).toEqual([
      { kind: "down", columnId: "todo", toIndex: 1 },
    ]);
  });

  it("each target is a move kanbanMove makes", () => {
    for (const target of kanbanMoveTargets(BOARD, "b")) {
      expect(kanbanMove(BOARD, "b", target.columnId, target.toIndex)).not.toBeNull();
    }
  });
});

describe("kanbanMoveTargetLabel", () => {
  it("words each target, with the defaults or the caller's", () => {
    const [up, down, doing] = kanbanMoveTargets(BOARD, "b");
    expect(kanbanMoveTargetLabel(up!)).toBe("Move up");
    expect(kanbanMoveTargetLabel(down!)).toBe("Move down");
    expect(kanbanMoveTargetLabel(doing!)).toBe("Move to Doing");
    expect(kanbanMoveTargetLabel(up!, { moveUpLabel: "Up" })).toBe("Up");
    expect(kanbanMoveTargetLabel(down!, { moveDownLabel: "Down" })).toBe("Down");
    expect(kanbanMoveTargetLabel(doing!, { moveToLabel: "To {column}" })).toBe("To Doing");
  });
});

describe("kanbanCardPosition", () => {
  it("is the card's column and place from 1", () => {
    expect(kanbanCardPosition(BOARD, "c")).toEqual({
      columnId: "todo",
      column: "To do",
      position: 3,
      count: 3,
    });
    expect(kanbanCardPosition(BOARD, "z")).toBeNull();
  });
});

describe("kanbanOverLimit", () => {
  it("is over only past a limit", () => {
    expect(kanbanOverLimit({ cards: [card("a")], limit: 1 })).toBe(false);
    expect(kanbanOverLimit({ cards: [card("a"), card("b")], limit: 1 })).toBe(true);
    expect(kanbanOverLimit({ cards: [card("a")], limit: 0 })).toBe(true);
    expect(kanbanOverLimit({ cards: [card("a"), card("b")] })).toBe(false);
  });
});

describe("kanbanColumnCount", () => {
  it("draws the number, and words it", () => {
    expect(kanbanColumnCount(BOARD[0]!)).toEqual({
      text: "3",
      label: "Cards: 3",
      overLimit: false,
    });
  });

  it("draws the limit beside it, and says so in the words", () => {
    expect(kanbanColumnCount(BOARD[1]!)).toEqual({
      text: "1 of 2",
      label: "Cards: 1 of 2",
      overLimit: false,
    });
    expect(kanbanColumnCount({ cards: [card("a"), card("b")], limit: 1 }).overLimit).toBe(true);
  });

  it("takes the caller's templates", () => {
    expect(
      kanbanColumnCount(BOARD[1]!, {
        cardCountLabel: "{count} cards",
        limitLabel: "{count}/{limit}",
      }),
    ).toEqual({ text: "1/2", label: "1/2 cards", overLimit: false });
  });
});

describe("formatKanbanMoved", () => {
  it("says where the card is now", () => {
    const after = kanbanMove(BOARD, "a", "doing", 1)!.columns;
    expect(formatKanbanMoved(KANBAN_BOARD_LABELS.moved, after, "a")).toBe(
      "A moved to Doing, position 2 of 2",
    );
    expect(formatKanbanMoved("{title}: {column}", after, "z")).toBeNull();
  });
});
