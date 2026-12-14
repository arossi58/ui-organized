import { Component } from "@angular/core";
import {
  UioActivityFeed,
  UioActivityFeedActions,
  UioActivityFeedEmpty,
  UioActivityFeedFooter,
} from "@ui-organized/angular-blocks";
// The items' icons resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `empty`, `footer`): see block-slots.ts. `activatable`
 * sets the block's own `activatable` input, Angular's spelling of React's
 * `onItemActivate` being given. `aria-label` goes on the host, where the block
 * reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioActivityFeed, UioActivityFeedActions, UioActivityFeedEmpty, UioActivityFeedFooter],
  template: `
    <section
      uioActivityFeed
      [attr.aria-label]="p['aria-label']"
      [title]="p['title']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [description]="p['description']"
      [variant]="p['variant'] ?? 'feed'"
      [groups]="p['groups']"
      [items]="p['items']"
      [unreadLabel]="p['unreadLabel'] ?? 'Unread'"
      [unreadCount]="p['unreadCount']"
      [unreadCountLabel]="p['unreadCountLabel'] ?? 'Unread: {count}'"
      [markAllReadLabel]="p['markAllReadLabel']"
      [loading]="p['loading'] ?? false"
      [activatable]="p['activatable'] ?? false"
    >
      @if (s["actions"] != null) {
        <div uioActivityFeedActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["empty"] != null) {
        <div uioActivityFeedEmpty class="parity-slot" data-slot="empty">{{ s["empty"] }}</div>
      }
      @if (s["footer"] != null) {
        <div uioActivityFeedFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
      }
    </section>
  `,
})
export class ActivityFeedFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
