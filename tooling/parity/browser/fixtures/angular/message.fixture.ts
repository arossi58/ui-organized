import { Component } from "@angular/core";
import {
  UioBubble,
  UioBubbleReactions,
  UioMessage,
  UioMessageAvatar,
  UioMessageFooter,
  UioMessageGroup,
  UioMessageHeader,
} from "@ui-organized/angular";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/** `avatar`, `header`, `footer` and `second` stand for projected content; see cases/Message.tsx. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioMessage, UioMessageAvatar, UioMessageHeader, UioMessageFooter, UioBubble],
  template: `
    <div uioMessage [align]="p['align']">
      @if (p["avatar"]) {
        <div uioMessageAvatar><span class="parity-avatar">JL</span></div>
      }
      @if (p["header"]) {
        <div uioMessageHeader><span>Jordan, 10:41</span></div>
      }
      <div uioBubble [variant]="p['bubbleVariant'] ?? 'neutral'">Hi there.</div>
      @if (p["second"]) {
        <div uioBubble [variant]="p['bubbleVariant'] ?? 'neutral'">How can I help?</div>
      }
      @if (p["footer"]) {
        <div uioMessageFooter><button type="button">Copy</button></div>
      }
    </div>
  `,
})
export class MessageFixture {
  protected readonly p = parityProps();
}

/** Two fixed Messages; see cases/MessageGroup.tsx. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioMessageGroup, UioMessage, UioMessageAvatar, UioMessageHeader, UioBubble],
  template: `
    <div uioMessageGroup [align]="p['align'] ?? 'start'">
      @if (p["avatar"]) {
        <div uioMessageAvatar><span class="parity-avatar">JL</span></div>
      }
      @if (p["header"]) {
        <div uioMessageHeader><span>Jordan, 10:41</span></div>
      }
      <div uioMessage><div uioBubble>Hi there.</div></div>
      <div uioMessage><div uioBubble>How can I help?</div></div>
    </div>
  `,
})
export class MessageGroupFixture {
  protected readonly p = parityProps();
}

/** `reactions` stands for projected content; see cases/Bubble.tsx. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioBubble, UioBubbleReactions],
  template: `
    <div uioBubble [variant]="p['variant'] ?? 'neutral'" [align]="p['align']">
      On its way.
      @if (p["reactions"]) {
        <div uioBubbleReactions><span role="img" aria-label="2 thumbs up">👍 2</span></div>
      }
    </div>
  `,
})
export class BubbleFixture {
  protected readonly p = parityProps();
}
