import { Component } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioChatPanel,
  UioChatPanelAside,
  UioChatPanelComposerTools,
  UioChatPanelEmptyConversations,
  UioChatPanelEmptyMessages,
  UioChatPanelListActions,
  UioChatPanelListHeader,
  UioChatPanelMessageActions,
  UioChatPanelMessageContent,
  UioChatPanelThreadActions,
} from "@ui-organized/angular-blocks";
import type { ParityChatMessage } from "../blockChatPanel.js";
// The back and send glyphs resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`listActions`, `listHeader`, `emptyConversations`,
 * `threadActions`, `emptyMessages`, `composerTools`, `aside`): see
 * block-slots.ts. The messages reach the block with their `content` and
 * `actions` strings on them; the two per-message templates draw the
 * `item-content` and `item-actions` slots for the messages that have them.
 * `frame: "narrow"` mounts the block in a 30rem frame. `aria-label` goes on
 * the host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [
    NgTemplateOutlet,
    UioChatPanel,
    UioChatPanelAside,
    UioChatPanelComposerTools,
    UioChatPanelEmptyConversations,
    UioChatPanelEmptyMessages,
    UioChatPanelListActions,
    UioChatPanelListHeader,
    UioChatPanelMessageActions,
    UioChatPanelMessageContent,
    UioChatPanelThreadActions,
  ],
  template: `
    <ng-template #panel>
      <section
        uioChatPanel
        [attr.aria-label]="p['aria-label']"
        [layout]="p['layout'] ?? 'split'"
        [title]="p['title']"
        [headingLevel]="p['headingLevel'] ?? 2"
        [conversations]="p['conversations'] ?? []"
        [defaultConversationId]="p['defaultConversationId']"
        [listTitle]="p['listTitle']"
        [unreadCountLabel]="p['unreadCountLabel'] ?? 'Unread: {count}'"
        [threadTitle]="p['threadTitle']"
        [threadDescription]="p['threadDescription']"
        [messages]="p['messages']"
        [typing]="p['typing']"
        [composer]="p['composer']"
        [defaultDraft]="p['defaultDraft'] ?? ''"
        [status]="p['status'] ?? 'idle'"
        [errorMessage]="p['errorMessage']"
        [suggestions]="p['suggestions']"
        [suggestionsLabel]="p['suggestionsLabel'] ?? 'Suggested replies'"
        [logLabel]="p['logLabel'] ?? 'Messages: {title}'"
        [disabled]="p['disabled'] ?? false"
        [disabledNote]="p['disabledNote']"
        [backLabel]="p['backLabel']"
      >
        <ng-template [uioChatPanelMessageContent]="hasContent" let-message>
          <div class="parity-slot" data-slot="item-content">{{ message.content }}</div>
        </ng-template>
        <ng-template [uioChatPanelMessageActions]="hasActions" let-message>
          <div class="parity-slot" data-slot="item-actions">{{ message.actions }}</div>
        </ng-template>
        @if (s["listActions"] != null) {
          <div uioChatPanelListActions class="parity-slot" data-slot="listActions">
            {{ s["listActions"] }}
          </div>
        }
        @if (s["listHeader"] != null) {
          <div uioChatPanelListHeader class="parity-slot" data-slot="listHeader">
            {{ s["listHeader"] }}
          </div>
        }
        @if (s["emptyConversations"] != null) {
          <div uioChatPanelEmptyConversations class="parity-slot" data-slot="emptyConversations">
            {{ s["emptyConversations"] }}
          </div>
        }
        @if (s["threadActions"] != null) {
          <div uioChatPanelThreadActions class="parity-slot" data-slot="threadActions">
            {{ s["threadActions"] }}
          </div>
        }
        @if (s["emptyMessages"] != null) {
          <div uioChatPanelEmptyMessages class="parity-slot" data-slot="emptyMessages">
            {{ s["emptyMessages"] }}
          </div>
        }
        @if (s["composerTools"] != null) {
          <div uioChatPanelComposerTools class="parity-slot" data-slot="composerTools">
            {{ s["composerTools"] }}
          </div>
        }
        @if (s["aside"] != null) {
          <div uioChatPanelAside class="parity-slot" data-slot="aside">{{ s["aside"] }}</div>
        }
      </section>
    </ng-template>
    @if (p["frame"] === "narrow") {
      <div class="parity-frame" style="max-inline-size: 30rem">
        <ng-container [ngTemplateOutlet]="panel" />
      </div>
    } @else {
      <ng-container [ngTemplateOutlet]="panel" />
    }
  `,
})
export class ChatPanelFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
  protected readonly hasContent = (message: ParityChatMessage) => message.content !== undefined;
  protected readonly hasActions = (message: ParityChatMessage) => message.actions !== undefined;
}
