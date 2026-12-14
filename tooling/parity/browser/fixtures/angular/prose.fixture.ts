import { Component } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioProse } from "@ui-organized/angular-blocks";
import { PROSE_ARTICLE } from "../blockMarketing.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `as` is React's `render`: in Angular the attribute goes on another host. The
 * children are PROSE_ARTICLE, written out as elements (see blockMarketing.ts).
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioProse, NgTemplateOutlet],
  template: `
    <ng-template #article>
      <h2>{{ a.heading }}</h2>
      <p>
        {{ a.body }} <a [href]="a.link.href">{{ a.link.label }}</a>
      </p>
      <ul>
        @for (item of a.items; track item) {
          <li>{{ item }}</li>
        }
      </ul>
      <blockquote>
        <p>{{ a.quote }}</p>
      </blockquote>
    </ng-template>
    @if (p["as"] === "article") {
      <article uioProse [size]="p['size'] ?? 'md'" [class]="p['class'] ?? ''">
        <ng-container [ngTemplateOutlet]="article" />
      </article>
    } @else {
      <div uioProse [size]="p['size'] ?? 'md'" [class]="p['class'] ?? ''">
        <ng-container [ngTemplateOutlet]="article" />
      </div>
    }
  `,
})
export class ProseFixture {
  protected readonly p = parityProps();
  protected readonly a = PROSE_ARTICLE;
}
