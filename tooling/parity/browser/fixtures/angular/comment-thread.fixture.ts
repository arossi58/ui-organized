import { Component } from "@angular/core";
import {
  UioCommentThread,
  UioCommentThreadEmpty,
  UioCommentThreadSignedOut,
} from "@ui-organized/angular-blocks";
import { COMMENT_THREAD_LABELS } from "@ui-organized/blocks-core";
// The field error's glyph resolves through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`empty`, `signedOut`): see block-slots.ts. No case needs an output
 * answered (blockCommentThread.ts). `aria-label` goes on the host, where the
 * block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioCommentThread, UioCommentThreadEmpty, UioCommentThreadSignedOut],
  template: `
    <section
      uioCommentThread
      [attr.aria-label]="p['aria-label']"
      [title]="p['title']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [countLabel]="p['countLabel']"
      [comments]="p['comments']"
      [composer]="p['composer']"
      [replyComposer]="p['replyComposer']"
      [allowReplies]="p['allowReplies'] ?? true"
      [replyLabel]="p['replyLabel']"
      [deleteLabel]="p['deleteLabel']"
      [deleteItemLabel]="p['deleteItemLabel'] ?? labels.deleteItem"
      [currentUser]="p['currentUser']"
      [status]="p['status'] ?? 'idle'"
      [errorMessage]="p['errorMessage']"
      [maxLength]="p['maxLength']"
      [remainingLabel]="p['remainingLabel'] ?? labels.remaining"
      [repliesLabel]="p['repliesLabel'] ?? labels.replies"
    >
      @if (s["empty"] != null) {
        <div uioCommentThreadEmpty class="parity-slot" data-slot="empty">{{ s["empty"] }}</div>
      }
      @if (s["signedOut"] != null) {
        <div uioCommentThreadSignedOut class="parity-slot" data-slot="signedOut">
          {{ s["signedOut"] }}
        </div>
      }
    </section>
  `,
})
export class CommentThreadFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
  protected readonly labels = COMMENT_THREAD_LABELS;
}
