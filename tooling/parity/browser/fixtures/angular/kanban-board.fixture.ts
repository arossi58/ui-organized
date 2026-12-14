import { Component, signal } from "@angular/core";
import {
  KANBAN_BOARD_LABELS,
  kanbanMove,
  type BlockKanbanColumnData,
} from "@ui-organized/blocks-core";
import {
  UioKanbanBoard,
  UioKanbanBoardActions,
  UioKanbanBoardCardContent,
  UioKanbanBoardColumnActions,
  UioKanbanBoardColumnFooter,
  UioKanbanBoardEmptyColumn,
  type KanbanBoardMove,
} from "@ui-organized/angular-blocks";
// The Move button's grip glyph and the avatars resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `emptyColumn`): see block-slots.ts. `emptyColumn` is a
 * template here, as one element can't fill every empty column. The three
 * records (`cardContent`, `columnActions`, `columnFooter`) are the per-item
 * templates, given only when the record is, drawing the slot for the ids in
 * it. `held` plays the caller: it holds `columns` and applies blocks-core's
 * `kanbanMove` on `(cardMove)`. `activatable` is the block's own input, as
 * Angular can't tell that `(cardActivate)` is listened to. `as` is the host
 * element; `aria-label` goes on the host.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [
    UioKanbanBoard,
    UioKanbanBoardActions,
    UioKanbanBoardCardContent,
    UioKanbanBoardColumnActions,
    UioKanbanBoardColumnFooter,
    UioKanbanBoardEmptyColumn,
  ],
  template: `
    @if (p["as"] === "div") {
      <div
        uioKanbanBoard
        [attr.aria-label]="p['aria-label']"
        [title]="p['title']"
        [headingLevel]="p['headingLevel'] ?? 2"
        [description]="p['description']"
        [columns]="columns()"
        [activatable]="p['activatable'] ?? false"
        [moveLabel]="p['moveLabel'] ?? labels.move"
        [moveToLabel]="p['moveToLabel'] ?? labels.moveTo"
        [moveUpLabel]="p['moveUpLabel'] ?? labels.moveUp"
        [moveDownLabel]="p['moveDownLabel'] ?? labels.moveDown"
        [cardCountLabel]="p['cardCountLabel'] ?? labels.cardCount"
        [limitLabel]="p['limitLabel'] ?? labels.limit"
        [movedLabel]="p['movedLabel'] ?? labels.moved"
        [dragLabel]="p['dragLabel']"
        [draggable]="p['draggable'] ?? true"
        [readOnly]="p['readOnly'] ?? false"
        (cardMove)="onMove($event)"
      >
        @if (s["actions"] != null) {
          <div uioKanbanBoardActions class="parity-slot" data-slot="actions">
            {{ s["actions"] }}
          </div>
        }
        @if (s["emptyColumn"] != null) {
          <ng-template uioKanbanBoardEmptyColumn>
            <div class="parity-slot" data-slot="emptyColumn">{{ s["emptyColumn"] }}</div>
          </ng-template>
        }
        @if (cardContent) {
          <ng-template uioKanbanBoardCardContent let-card>
            @if (cardContent[card.id] != null) {
              <div class="parity-slot" data-slot="card-content">{{ cardContent[card.id] }}</div>
            }
          </ng-template>
        }
        @if (columnActions) {
          <ng-template uioKanbanBoardColumnActions let-column>
            @if (columnActions[column.id] != null) {
              <div class="parity-slot" data-slot="column-actions">
                {{ columnActions[column.id] }}
              </div>
            }
          </ng-template>
        }
        @if (columnFooter) {
          <ng-template uioKanbanBoardColumnFooter let-column>
            @if (columnFooter[column.id] != null) {
              <div class="parity-slot" data-slot="column-footer">
                {{ columnFooter[column.id] }}
              </div>
            }
          </ng-template>
        }
      </div>
    } @else {
      <section
        uioKanbanBoard
        [attr.aria-label]="p['aria-label']"
        [title]="p['title']"
        [headingLevel]="p['headingLevel'] ?? 2"
        [description]="p['description']"
        [columns]="columns()"
        [activatable]="p['activatable'] ?? false"
        [moveLabel]="p['moveLabel'] ?? labels.move"
        [moveToLabel]="p['moveToLabel'] ?? labels.moveTo"
        [moveUpLabel]="p['moveUpLabel'] ?? labels.moveUp"
        [moveDownLabel]="p['moveDownLabel'] ?? labels.moveDown"
        [cardCountLabel]="p['cardCountLabel'] ?? labels.cardCount"
        [limitLabel]="p['limitLabel'] ?? labels.limit"
        [movedLabel]="p['movedLabel'] ?? labels.moved"
        [dragLabel]="p['dragLabel']"
        [draggable]="p['draggable'] ?? true"
        [readOnly]="p['readOnly'] ?? false"
        (cardMove)="onMove($event)"
      >
        @if (s["actions"] != null) {
          <div uioKanbanBoardActions class="parity-slot" data-slot="actions">
            {{ s["actions"] }}
          </div>
        }
        @if (s["emptyColumn"] != null) {
          <ng-template uioKanbanBoardEmptyColumn>
            <div class="parity-slot" data-slot="emptyColumn">{{ s["emptyColumn"] }}</div>
          </ng-template>
        }
        @if (cardContent) {
          <ng-template uioKanbanBoardCardContent let-card>
            @if (cardContent[card.id] != null) {
              <div class="parity-slot" data-slot="card-content">{{ cardContent[card.id] }}</div>
            }
          </ng-template>
        }
        @if (columnActions) {
          <ng-template uioKanbanBoardColumnActions let-column>
            @if (columnActions[column.id] != null) {
              <div class="parity-slot" data-slot="column-actions">
                {{ columnActions[column.id] }}
              </div>
            }
          </ng-template>
        }
        @if (columnFooter) {
          <ng-template uioKanbanBoardColumnFooter let-column>
            @if (columnFooter[column.id] != null) {
              <div class="parity-slot" data-slot="column-footer">
                {{ columnFooter[column.id] }}
              </div>
            }
          </ng-template>
        }
      </section>
    }
  `,
})
export class KanbanBoardFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
  protected readonly labels = KANBAN_BOARD_LABELS;
  protected readonly cardContent = this.p["cardContent"] as Record<string, string> | undefined;
  protected readonly columnActions = this.p["columnActions"] as Record<string, string> | undefined;
  protected readonly columnFooter = this.p["columnFooter"] as Record<string, string> | undefined;
  protected readonly columns = signal<BlockKanbanColumnData[]>(this.p["columns"]);

  protected onMove(move: KanbanBoardMove): void {
    if (!this.p["held"]) return;
    this.columns.update(
      (now) => kanbanMove(now, move.cardId, move.toColumnId, move.toIndex)?.columns ?? now,
    );
  }
}
