import { useState, type ComponentType } from "react";
import { kanbanMove } from "@ui-organized/blocks-core";
import { KanbanBoard as RKanbanBoard } from "@ui-organized/react-blocks";
import KanbanBoardFixture from "../fixtures/KanbanBoardFixture.svelte";
import VueKanbanBoardFixture from "../fixtures/vue/KanbanBoardFixture.vue";
// The Move button's grip glyph and the avatars resolve through the stub icon set.
import "../fixtures/reactIcons.js";
import {
  KANBAN_BOARD_CASES,
  type KanbanBoardCaseProps,
} from "../../browser/fixtures/blockKanbanBoard.js";
import { hostElement, paritySlot, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** A per-item slot from the case's record: the slot for the ids in it, nothing for the rest. */
const perItem = (name: string, record: Record<string, string> | undefined) =>
  record
    ? (item: { id: string }) => {
        const text = record[item.id];
        return text != null ? paritySlot(name, text) : null;
      }
    : undefined;

/**
 * React's fixture. `held` plays the caller, `activatable` passes a listener,
 * and the three records are the per-item slots: see blockKanbanBoard.ts.
 */
function KanbanBoardCase({
  slots,
  as,
  held,
  activatable,
  cardContent,
  columnActions,
  columnFooter,
  columns,
  ...p
}: KanbanBoardCaseProps) {
  const [own, setOwn] = useState(columns);
  return (
    <RKanbanBoard
      {...p}
      render={hostElement(as)}
      {...slotProps(slots)}
      columns={held ? own : columns}
      onCardMove={
        held
          ? (move) =>
              setOwn(
                (now) =>
                  kanbanMove(now, move.cardId, move.toColumnId, move.toIndex)?.columns ?? now,
              )
          : undefined
      }
      onCardActivate={activatable ? () => {} : undefined}
      cardContent={perItem("card-content", cardContent)}
      columnActions={perItem("column-actions", columnActions)}
      columnFooter={perItem("column-footer", columnFooter)}
    />
  );
}

/** Columns of cards with a Move menu each. `slots`, `held`, `activatable`, the records: see blockKanbanBoard.ts. */
const spec: ParitySpec = {
  component: "KanbanBoard",
  react: (props) => <KanbanBoardCase {...(props as KanbanBoardCaseProps)} />,
  svelte: KanbanBoardFixture as unknown as ComponentType<any>,
  vue: VueKanbanBoardFixture as unknown as ComponentType<any>,
  cases: KANBAN_BOARD_CASES,
};

export default spec;
