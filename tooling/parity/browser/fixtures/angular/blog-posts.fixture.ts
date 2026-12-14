import { Component } from "@angular/core";
import {
  UioBlogPosts,
  UioBlogPostsActions,
  UioBlogPostsFooter,
  UioBlogPostsNoPosts,
} from "@ui-organized/angular-blocks";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `noPosts`, `footer`): see block-slots.ts. `aria-label`
 * goes on the host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioBlogPosts, UioBlogPostsActions, UioBlogPostsFooter, UioBlogPostsNoPosts],
  template: `
    <section
      uioBlogPosts
      [attr.aria-label]="p['aria-label']"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [posts]="p['posts']"
      [variant]="p['variant'] ?? 'grid'"
      [columns]="p['columns']"
      [align]="p['align'] ?? 'start'"
      [tone]="p['tone'] ?? 'default'"
      [padding]="p['padding'] ?? 'md'"
      [width]="p['width'] ?? 'lg'"
    >
      @if (s["actions"] != null) {
        <div uioBlogPostsActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["noPosts"] != null) {
        <div uioBlogPostsNoPosts class="parity-slot" data-slot="noPosts">{{ s["noPosts"] }}</div>
      }
      @if (s["footer"] != null) {
        <div uioBlogPostsFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
      }
    </section>
  `,
})
export class BlogPostsFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
