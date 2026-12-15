import { Component } from "@angular/core";
import {
  UioHero,
  UioHeroActions,
  UioHeroBadge,
  UioHeroContent,
  UioHeroMedia,
} from "@ui-organized/angular-blocks";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/** `slots`: see block-slots.ts. React's `children` is the `uioHeroContent` slot. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioHero, UioHeroBadge, UioHeroActions, UioHeroMedia, UioHeroContent],
  template: `
    <section
      uioHero
      [title]="p['title']"
      [description]="p['description']"
      [align]="p['align'] ?? 'center'"
      [headingLevel]="p['headingLevel'] ?? 1"
      [padding]="p['padding'] ?? 'lg'"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (s["badge"] != null) {
        <div uioHeroBadge class="parity-slot" data-slot="badge">{{ s["badge"] }}</div>
      }
      @if (s["actions"] != null) {
        <div uioHeroActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["media"] != null) {
        <div uioHeroMedia class="parity-slot" data-slot="media">{{ s["media"] }}</div>
      }
      @if (s["children"] != null) {
        <div uioHeroContent class="parity-slot" data-slot="children">{{ s["children"] }}</div>
      }
    </section>
  `,
})
export class HeroFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
