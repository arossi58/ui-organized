import { Directive, computed, input } from "@angular/core";
import {
  blockGridStyles,
  type BlockGridColumns,
  type BlockGridGap,
} from "@ui-organized/blocks-core";

/**
 * Equal columns that step up with the Section or Container around it. Outside
 * one there is no width to respond to, so it stays a single column.
 *
 * A directive, not a component: each of the caller's children is a cell as it
 * stands. The selector is the bare attribute, so a list works too
 * (`<ul uioGrid>` with `<li>` cells).
 *
 * ```html
 * <div uioGrid [columns]="4" gap="lg">
 *   <div>…</div>
 * </div>
 * ```
 */
@Directive({
  selector: "[uioGrid]",
  standalone: true,
  host: { "[class]": "hostClass()" },
})
export class UioGrid {
  /**
   * Columns at the widest. Narrower containers get fewer: 3 is two from 30rem
   * and three from 45rem; 4 is two from 30rem and four from 60rem; 2 is two
   * from 45rem. Defaults to 3.
   */
  readonly columns = input<BlockGridColumns>(3);
  /** The space between cells: 24px (`md`) or 32px (`lg`). Defaults to `md`. */
  readonly gap = input<BlockGridGap>("md");

  protected readonly hostClass = computed(() =>
    blockGridStyles({ columns: this.columns(), gap: this.gap() }),
  );
}
