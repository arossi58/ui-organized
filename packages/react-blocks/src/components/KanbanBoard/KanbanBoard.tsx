import {
  createElement,
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
} from "react";
import {
  AvatarGroup,
  Button,
  Card,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Tag,
  internalGlyph as glyph,
} from "@ui-organized/react";
import {
  KANBAN_BOARD_LABELS,
  blockKanbanBoardStyles,
  cx,
  formatCartLabel,
  formatKanbanMoved,
  kanbanColumnCount,
  kanbanDropBefore,
  kanbanDropIndex,
  kanbanMove,
  kanbanMoveTargetLabel,
  kanbanMoveTargets,
  type BlockKanbanMoveTarget,
} from "@ui-organized/blocks-core";
import { blockLink } from "../../internal/link.js";
import { renderHost } from "../../internal/host.js";
import type { RenderLink } from "../../types.js";
import type {
  KanbanBoardCard,
  KanbanBoardColumn,
  KanbanBoardMove,
  KanbanBoardProps,
} from "./KanbanBoard.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;
const below = (level: number, by: number) => Math.min(level + by, 6) as Level;

/** Where a dragged card would land: before the card at `before` in `columnId`. */
interface Drop {
  columnId: string;
  before: number;
}

/**
 * A board of columns, each a list of cards that can be moved between and
 * within columns: from a "Move" menu on each card (the keyboard and
 * screen-reader way, and the only one on touch), or by dragging a card with a
 * mouse.
 *
 * The board is controlled and holds no cards. Both ways report one
 * `onCardMove`, and nothing moves until the caller passes the new `columns`.
 * Once it does, a polite live region says where the card went, and focus is on
 * the moved card's Move button.
 */
export const KanbanBoard = forwardRef<HTMLElement, KanbanBoardProps>(function KanbanBoard(
  {
    title,
    headingLevel = 2,
    description,
    actions,
    columns,
    onCardMove,
    onCardActivate,
    cardContent,
    columnActions,
    columnFooter,
    emptyColumn,
    moveLabel = KANBAN_BOARD_LABELS.move,
    moveToLabel = KANBAN_BOARD_LABELS.moveTo,
    moveUpLabel = KANBAN_BOARD_LABELS.moveUp,
    moveDownLabel = KANBAN_BOARD_LABELS.moveDown,
    cardCountLabel = KANBAN_BOARD_LABELS.cardCount,
    limitLabel = KANBAN_BOARD_LABELS.limit,
    movedLabel = KANBAN_BOARD_LABELS.moved,
    dragLabel,
    draggable = true,
    readOnly = false,
    renderLink,
    render,
    className,
    ...props
  },
  ref,
) {
  const id = useId();
  const titleId = `${id}title`;
  const dragId = `${id}drag`;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const canDrag = draggable && !readOnly;
  const columnLevel = below(headingLevel, 1);
  const cardLevel = below(headingLevel, 2);

  // A move waits for the caller's columns: then it is announced, and focus
  // goes to the card's Move button, wherever the card now is.
  const board = useRef<HTMLUListElement>(null);
  const pending = useRef<{ cardId: string; toColumnId: string } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    const move = pending.current;
    if (move == null) return;
    pending.current = null;
    const landed = columns
      .find((column) => column.id === move.toColumnId)
      ?.cards.some((card) => card.id === move.cardId);
    if (!landed) return;
    setAnnouncement(formatKanbanMoved(movedLabel, columns, move.cardId) ?? "");
    const button = [
      ...(board.current?.querySelectorAll<HTMLElement>("[data-kanban-move]") ?? []),
    ].find((el) => el.dataset.kanbanMove === move.cardId);
    button?.focus();
  }, [columns, movedLabel]);

  const report = (move: KanbanBoardMove) => {
    pending.current = { cardId: move.cardId, toColumnId: move.toColumnId };
    onCardMove?.(move);
  };

  const moveTo = (cardId: string, toColumnId: string, toIndex: number) => {
    const result = kanbanMove(columns, cardId, toColumnId, toIndex);
    if (result != null) report(result.move);
  };

  // ── Dragging ──
  const [dragging, setDragging] = useState<string | null>(null);
  const [drop, setDrop] = useState<Drop | null>(null);
  const endDrag = () => {
    setDragging(null);
    setDrop(null);
  };
  // The drop a pointer over `column` makes, or null when it would leave the card where it is.
  const dropAt = (event: DragEvent<HTMLElement>, column: KanbanBoardColumn): Drop | null => {
    if (dragging == null) return null;
    const items = event.currentTarget.querySelectorAll<HTMLElement>("[data-kanban-card]");
    const middles = [...items].map((item) => {
      const box = item.getBoundingClientRect();
      return box.top + box.height / 2;
    });
    const before = kanbanDropBefore(middles, event.clientY);
    const toIndex = kanbanDropIndex(columns, dragging, column.id, before);
    return kanbanMove(columns, dragging, column.id, toIndex)
      ? { columnId: column.id, before }
      : null;
  };
  const dragHandlers = (column: KanbanBoardColumn) =>
    canDrag
      ? {
          onDragOver: (event: DragEvent<HTMLElement>) => {
            if (dragging == null) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            const next = dropAt(event, column);
            if (next?.columnId !== drop?.columnId || next?.before !== drop?.before) setDrop(next);
          },
          onDragLeave: (event: DragEvent<HTMLElement>) => {
            if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
            if (drop?.columnId === column.id) setDrop(null);
          },
          onDrop: (event: DragEvent<HTMLElement>) => {
            if (dragging == null) return;
            event.preventDefault();
            const at = dropAt(event, column);
            const cardId = dragging;
            endDrag();
            if (at != null) {
              moveTo(cardId, column.id, kanbanDropIndex(columns, cardId, column.id, at.before));
            }
          },
        }
      : {};

  const labels = { moveToLabel, moveUpLabel, moveDownLabel };

  return renderHost(
    "section",
    render,
    {
      "aria-labelledby": named ? undefined : titleId,
      ...props,
      className: cx(blockKanbanBoardStyles({ readOnly }), className),
      ref: ref as never,
    },
    <>
      <div className="block-kanban-board__header">
        <div className="block-kanban-board__heading">
          {createElement(
            `h${headingLevel}`,
            { id: titleId, className: "block-kanban-board__title text-strong-heading-small" },
            title,
          )}
          {description != null && (
            <p className="block-kanban-board__description text-default-body-medium">
              {description}
            </p>
          )}
        </div>
        {actions != null && <div className="block-kanban-board__actions">{actions}</div>}
      </div>
      <ul ref={board} className="block-kanban-board__columns">
        {columns.map((column, columnIndex) => {
          const columnTitleId = `${id}c${columnIndex}`;
          const countId = `${id}n${columnIndex}`;
          const count = kanbanColumnCount(column, { cardCountLabel, limitLabel });
          const target = drop?.columnId === column.id ? drop : null;
          return (
            <li key={column.id} className="block-kanban-board__lane" data-column-id={column.id}>
              <section
                className="block-kanban-board__column"
                aria-labelledby={`${columnTitleId} ${countId}`}
                data-over-limit={count.overLimit ? "" : undefined}
                data-drop-target={target ? "" : undefined}
                {...dragHandlers(column)}
              >
                <div className="block-kanban-board__column-header">
                  {createElement(
                    `h${columnLevel}`,
                    {
                      id: columnTitleId,
                      className: "block-kanban-board__column-title text-strong-body-medium",
                    },
                    column.title,
                  )}
                  <Tag
                    size="sm"
                    shape="pill"
                    appearance="subtle"
                    variant={count.overLimit ? "caution" : "neutral"}
                    aria-hidden="true"
                    className="block-kanban-board__count"
                  >
                    {count.text}
                  </Tag>
                  <span id={countId} className="block-kanban-board__hidden">
                    {count.label}
                  </span>
                  {columnActions != null && (
                    <div className="block-kanban-board__column-actions">
                      {columnActions(column)}
                    </div>
                  )}
                </div>
                <div
                  className="block-kanban-board__body"
                  data-drop-end={
                    target != null &&
                    column.cards.length > 0 &&
                    target.before >= column.cards.length
                      ? ""
                      : undefined
                  }
                >
                  {column.cards.length > 0 ? (
                    <ol className="block-kanban-board__cards">
                      {column.cards.map((card, index) => (
                        // The pointer path: a card is dragged by mouse. The
                        // Move menu inside it is the keyboard's, so the item
                        // needs no role of its own.
                        // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
                        <li
                          key={card.id}
                          className="block-kanban-board__item"
                          data-kanban-card={card.id}
                          draggable={canDrag || undefined}
                          data-dragging={dragging === card.id ? "" : undefined}
                          data-drop-before={target?.before === index ? "" : undefined}
                          onDragStart={
                            canDrag
                              ? (event) => {
                                  event.dataTransfer.effectAllowed = "move";
                                  event.dataTransfer.setData("text/plain", card.id);
                                  setDragging(card.id);
                                }
                              : undefined
                          }
                          onDragEnd={canDrag ? endDrag : undefined}
                        >
                          <KanbanCard
                            card={card}
                            level={cardLevel}
                            targets={readOnly ? [] : kanbanMoveTargets(columns, card.id)}
                            moveLabel={formatCartLabel(moveLabel, { title: card.title })}
                            labels={labels}
                            describedBy={canDrag && dragLabel != null ? dragId : undefined}
                            content={cardContent ? cardContent(card, column) : undefined}
                            hasContent={cardContent != null}
                            renderLink={renderLink}
                            onCardActivate={onCardActivate}
                            onMove={(target) => moveTo(card.id, target.columnId, target.toIndex)}
                          />
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <div className="block-kanban-board__empty text-default-body-small">
                      {emptyColumn}
                    </div>
                  )}
                </div>
                {columnFooter != null && (
                  <div className="block-kanban-board__column-footer">{columnFooter(column)}</div>
                )}
              </section>
            </li>
          );
        })}
      </ul>
      {canDrag && dragLabel != null && (
        <p id={dragId} className="block-kanban-board__hidden">
          {dragLabel}
        </p>
      )}
      <p className="block-kanban-board__status" role="status">
        {announcement}
      </p>
    </>,
  );
});

/** One card: its title (a link, a button or text), its Move menu, and what else it carries. */
function KanbanCard({
  card,
  level,
  targets,
  moveLabel,
  labels,
  describedBy,
  content,
  hasContent,
  renderLink,
  onCardActivate,
  onMove,
}: {
  card: KanbanBoardCard;
  level: Level;
  targets: BlockKanbanMoveTarget[];
  moveLabel: string;
  labels: { moveToLabel: string; moveUpLabel: string; moveDownLabel: string };
  describedBy: string | undefined;
  content: ReactNode;
  hasContent: boolean;
  renderLink: RenderLink | undefined;
  onCardActivate: ((id: string) => void) | undefined;
  onMove: (target: BlockKanbanMoveTarget) => void;
}) {
  const activate = onCardActivate ? () => onCardActivate(card.id) : undefined;
  const titleContent =
    card.href != null ? (
      blockLink({ label: card.title, href: card.href, onClick: activate }, renderLink, {
        className: "block-kanban-board__card-link",
      })
    ) : activate != null ? (
      <Button intent="link-neutral" className="block-kanban-board__card-link" onClick={activate}>
        {card.title}
      </Button>
    ) : (
      card.title
    );
  const tags = card.tags ?? [];
  const assignees = card.assignees ?? [];

  return (
    <Card padding="sm" className="block-kanban-board__card">
      <div className="block-kanban-board__card-header">
        {createElement(
          `h${level}`,
          { className: "block-kanban-board__card-title text-emphasis-body-medium" },
          titleContent,
        )}
        {targets.length > 0 && (
          <MoveMenu
            cardId={card.id}
            label={moveLabel}
            describedBy={describedBy}
            targets={targets}
            labels={labels}
            onMove={onMove}
          />
        )}
      </div>
      {card.description != null && (
        <p className="block-kanban-board__card-description text-default-body-small">
          {card.description}
        </p>
      )}
      {tags.length > 0 && (
        <ul className="block-kanban-board__tags">
          {tags.map((tag, index) => (
            <li key={`${tag.label}${index}`}>
              <Tag size="sm" appearance="subtle" variant={tag.tone ?? "neutral"}>
                {tag.label}
              </Tag>
            </li>
          ))}
        </ul>
      )}
      {hasContent && <div className="block-kanban-board__card-content">{content}</div>}
      {(card.meta != null || assignees.length > 0) && (
        <div className="block-kanban-board__card-footer">
          {card.meta != null && (
            <p className="block-kanban-board__meta text-default-body-small">{card.meta}</p>
          )}
          {assignees.length > 0 && (
            <AvatarGroup
              size="xs"
              max={3}
              items={assignees.map((person) => ({ name: person.name, src: person.avatar }))}
            />
          )}
        </div>
      )}
    </Card>
  );
}

/**
 * A card's Move menu: up, down, then the other columns. Its items are
 * rendered only while it is open, so a board of many cards carries one
 * button per card and no hidden menus.
 */
function MoveMenu({
  cardId,
  label,
  describedBy,
  targets,
  labels,
  onMove,
}: {
  cardId: string;
  label: string;
  describedBy: string | undefined;
  targets: BlockKanbanMoveTarget[];
  labels: { moveToLabel: string; moveUpLabel: string; moveDownLabel: string };
  onMove: (target: BlockKanbanMoveTarget) => void;
}) {
  const [open, setOpen] = useState(false);
  const within = targets.filter((target) => target.kind !== "column");
  const across = targets.filter((target) => target.kind === "column");
  const item = (target: BlockKanbanMoveTarget) => (
    <MenuItem
      key={`${target.kind}:${target.columnId}`}
      value={target.kind === "column" ? `column:${target.columnId}` : target.kind}
      onSelect={() => onMove(target)}
    >
      {kanbanMoveTargetLabel(target, labels)}
    </MenuItem>
  );
  return (
    <Menu open={open} onOpenChange={setOpen}>
      <MenuTrigger
        render={
          <Button
            intent="ghost"
            size="sm"
            icon={glyph("grip")}
            aria-label={label}
            aria-describedby={describedBy}
            className="block-kanban-board__move"
            data-kanban-move={cardId}
          />
        }
      />
      {open && (
        <MenuContent align="end">
          {within.map(item)}
          {within.length > 0 && across.length > 0 && <MenuSeparator />}
          {across.map(item)}
        </MenuContent>
      )}
    </Menu>
  );
}
