import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Button, EmptyState, PageHeader, Splitter, useToastManager } from "@ui-organized/react";
import {
  KanbanBoard,
  TodoList,
  kanbanMove,
  type KanbanBoardColumn,
  type KanbanBoardMove,
  type TodoListFilter,
  type TodoListItem,
} from "@ui-organized/react-blocks";
import { TEAM } from "../data";
import { useAppIcon } from "../icons";
import { personPhoto } from "../photos";
import styles from "./ProjectsPage.module.css";

/**
 * The team's launch board and the signed-in person's own tasks. Both blocks
 * hold nothing: the page keeps the columns and the tasks, applies every move
 * with the board's own `kanbanMove`, and "saves" by keeping them in state.
 */

// ─── People ───────────────────────────────────────────────────────────────────

function who(...ids: string[]) {
  return ids.map((id) => {
    const member = TEAM.find((m) => m.id === id)!;
    return { name: member.name, avatar: personPhoto(member.id) };
  });
}

// ─── The board ────────────────────────────────────────────────────────────────

const COLUMNS: KanbanBoardColumn[] = [
  {
    id: "backlog",
    title: "Backlog",
    cards: [
      {
        id: "gift-guide",
        title: "Holiday gift guide email",
        tags: [{ label: "Marketing", tone: "info" }],
        assignees: who("christopher"),
        meta: "Due Fri 11 Dec",
      },
      {
        id: "arm-guide",
        title: "Replacement arm how-to video",
        tags: [{ label: "Support" }],
        assignees: who("carmela", "silvio"),
      },
      {
        id: "wholesale-deck",
        title: "Wholesale price sheet for 2027",
        tags: [{ label: "Sales" }],
        assignees: who("vinny"),
        meta: "Due Mon 14 Dec",
      },
    ],
  },
  {
    id: "doing",
    title: "In progress",
    // Four cards against a limit of three: the board warns and refuses nothing.
    limit: 3,
    cards: [
      {
        id: "pick-counts",
        title: "Final pick counts for launch day",
        tags: [
          { label: "Warehouse", tone: "success" },
          { label: "Blocker", tone: "error" },
        ],
        assignees: who("adriana"),
        meta: "Due Fri 4 Dec",
      },
      {
        id: "firmware",
        title: "Firmware 3.2 for the taller arm",
        tags: [{ label: "Firmware", tone: "info" }],
        assignees: who("meadow"),
        meta: "Due Thu 3 Dec",
      },
      {
        id: "store-page",
        title: "Pod Max store page photos",
        tags: [{ label: "Design" }],
        assignees: who("silvio", "christopher"),
      },
      {
        id: "faq",
        title: "Day-one support answers",
        tags: [{ label: "Support" }],
        assignees: who("carmela", "meadow", "adriana", "vinny"),
        meta: "Due Mon 7 Dec",
      },
    ],
  },
  {
    id: "review",
    title: "In review",
    limit: 2,
    cards: [
      {
        id: "press-kit",
        title: "Press kit and review units",
        tags: [{ label: "Marketing", tone: "info" }],
        assignees: who("christopher"),
        meta: "Sent for review yesterday",
      },
    ],
  },
  {
    id: "done",
    title: "Done",
    cards: [
      {
        id: "packaging",
        title: "Recycled packaging sign-off",
        tags: [{ label: "Operations", tone: "success" }],
        assignees: who("adriana", "vinny"),
      },
      {
        id: "preorders",
        title: "Open pre-orders",
        tags: [{ label: "Store", tone: "success" }],
        assignees: who("vinny"),
        meta: "214 so far",
      },
    ],
  },
];

// ─── Your tasks ───────────────────────────────────────────────────────────────

const TASKS: TodoListItem[] = [
  { id: "t1", label: "Reply to the Leeds stockist", description: "Today", completed: false },
  { id: "t2", label: "Approve the press kit", description: "Today", completed: false },
  { id: "t3", label: "Sign the wholesale contract", completed: true },
  { id: "t4", label: "Water the office basil", completed: true },
  { id: "t5", label: "Book the launch day lunch", description: "Tuesday", completed: false },
];

const FILTER_LABELS: Record<TodoListFilter, string> = {
  all: "All",
  active: "To do",
  completed: "Done",
};

// ─── Layout ───────────────────────────────────────────────────────────────────

/**
 * From this content width the tasks sit beside the board, in a pane that
 * resizes; the board's columns scroll sideways inside their own pane. Below
 * it the tasks go under the board.
 */
const SIDE_BY_SIDE_FROM = 720;

function useWidth(ref: RefObject<HTMLElement | null>): number | null {
  const [width, setWidth] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry?.contentRect.width ?? el.getBoundingClientRect().width),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function ProjectsPage() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const rootRef = useRef<HTMLDivElement>(null);
  const width = useWidth(rootRef);
  const beside = width !== null && width >= SIDE_BY_SIDE_FROM;

  const [columns, setColumns] = useState(COLUMNS);
  const [tasks, setTasks] = useState(TASKS);
  const [filter, setFilter] = useState<TodoListFilter>("all");
  const [status, setStatus] = useState("");
  const added = useRef(TASKS.length);

  // The board reports a move; the page applies it with the same function the
  // board planned it with, and the board announces it once the columns arrive.
  const moveCard = (move: KanbanBoardMove) =>
    setColumns(
      (current) =>
        kanbanMove(current, move.cardId, move.toColumnId, move.toIndex)?.columns ?? current,
    );

  const labelOf = (id: string) => tasks.find((t) => t.id === id)?.label ?? "Task";

  const addTask = (label: string) => {
    added.current += 1;
    setTasks((ts) => [...ts, { id: `t${added.current}`, label, completed: false }]);
    setStatus(`Added ${label}`);
  };

  const checkTask = (id: string, completed: boolean) => {
    setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, completed } : t)));
    setStatus(`${labelOf(id)} ${completed ? "done" : "to do"}`);
  };

  const removeTask = (id: string) => {
    setStatus(`Removed ${labelOf(id)}`);
    setTasks((ts) => ts.filter((t) => t.id !== id));
  };

  const clearCompleted = () => {
    const done = tasks.filter((t) => t.completed).length;
    setTasks((ts) => ts.filter((t) => !t.completed));
    setStatus(`Cleared ${done} done ${done === 1 ? "task" : "tasks"}`);
  };

  const board = (
    <KanbanBoard
      className={styles.board}
      title="Pod Max launch"
      description="Launch day is Tuesday 8 December. Moves save for the whole team."
      actions={
        <Button
          intent="secondary"
          size="sm"
          icon={icon("share")}
          onClick={() =>
            toast.add({
              title: "Board link copied",
              description: "Anyone in the Mossway workspace can open it.",
              type: "success",
            })
          }
        >
          Share
        </Button>
      }
      columns={columns}
      onCardMove={moveCard}
      dragLabel="Or drag the card to another column."
      emptyColumn="Nothing here yet. Drag a card in."
    />
  );

  const todo = (
    <TodoList
      className={styles.todo}
      title="Your tasks"
      description="Only you see these."
      items={tasks}
      onItemCheckedChange={checkTask}
      add={{ label: "New task", placeholder: "Add a task", submitLabel: "Add" }}
      onItemAdd={addTask}
      onItemRemove={removeTask}
      filter={filter}
      onFilterChange={setFilter}
      filterLabels={FILTER_LABELS}
      filterLabel="Show"
      remainingLabel="Tasks left: {count}"
      clearCompletedLabel="Clear done"
      onClearCompleted={clearCompleted}
      statusLabel={status}
      empty={
        <EmptyState
          size="sm"
          headingLevel={3}
          icon={icon("success")}
          title="Nothing on your list"
          description="Add a task above when something comes up."
        />
      }
      emptyFiltered={<p className={styles.emptyFiltered}>No tasks under this filter.</p>}
    />
  );

  return (
    <div ref={rootRef} className={styles.root}>
      <PageHeader
        title="Projects"
        description="What the team is shipping for the Pod Max, and what's on your own plate."
      />
      {beside ? (
        <Splitter
          className={styles.split}
          panels={[
            { id: "board", label: "launch board", content: board, minSize: 50 },
            { id: "tasks", label: "your tasks", content: todo, minSize: 26, maxSize: 50 },
          ]}
          defaultSize={[70, 30]}
        />
      ) : (
        <div className={styles.stack}>
          {board}
          {todo}
        </div>
      )}
    </div>
  );
}
