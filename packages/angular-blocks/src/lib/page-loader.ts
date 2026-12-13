import {
  Component,
  Directive,
  afterNextRender,
  computed,
  contentChild,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { HostPresence, UioProgress, UioSpinner } from "@ui-organized/angular";
import {
  blockPageLoaderStyles,
  pageLoaderShowsAtOnce,
  startPageLoaderDelay,
  type BlockPageLoaderVariant,
} from "@ui-organized/blocks-core";

/**
 * What the loader stands over while it shows: the page, or one region of it.
 * Put it on the element that holds the content. The loader marks it busy and
 * inert while it loads, and leaves it mounted in the same place when the load
 * ends, so nothing it holds is lost.
 */
@Directive({ selector: "[uioPageLoaderContent]", standalone: true })
export class UioPageLoaderContent {}

/**
 * What a route, or one region of it, shows while it loads: a spinner in the
 * middle of its area, or a bar along its top edge.
 *
 * The indicator is a status named by `label`, so a screen reader says it once
 * when it appears. With a `delay` it appears only if the load outlasts the
 * wait, and never in the server's markup. Wrapped round content
 * (`uioPageLoaderContent`), it lies over it while it shows and marks it busy
 * and inert. With no content and nothing loading it renders nothing: the host
 * element leaves the page until the next load.
 *
 * ```html
 * <div uioPageLoader [loading]="pending()" [delay]="200">
 *   <div uioPageLoaderContent>…</div>
 * </div>
 * ```
 */
@Component({
  selector: "[uioPageLoader]",
  standalone: true,
  providers: [HostPresence],
  imports: [UioProgress, UioSpinner],
  template: `
    @if (content()) {
      <div
        class="block-page-loader__content"
        [attr.aria-busy]="active() ? 'true' : null"
        [attr.inert]="active() ? '' : null"
      >
        <ng-content select="[uioPageLoaderContent]" />
      </div>
    }
    @if (active()) {
      <div
        class="block-page-loader__indicator"
        role="status"
        [attr.aria-label]="variant() === 'spinner' && showLabel() ? null : label()"
      >
        @if (variant() === "bar") {
          <div class="block-page-loader__bar" aria-hidden="true">
            <div uioProgress [size]="'sm'"></div>
          </div>
        } @else {
          <span uioSpinner [size]="'xl'" [decorative]="true"></span>
          @if (showLabel()) {
            <span class="block-page-loader__label text-default-body-medium">{{ label() }}</span>
          }
        }
      </div>
    }
  `,
  host: {
    "[class]": "hostClass()",
  },
})
export class UioPageLoader {
  /**
   * `spinner` shows a spinner in the middle of the loader's area. `bar` shows
   * a thin bar along its top edge. Defaults to `spinner`.
   */
  readonly variant = input<BlockPageLoaderVariant>("spinner");
  /** Whether the load is still going. Defaults to true. */
  readonly loading = input(true);
  /**
   * Milliseconds to wait before the indicator shows, so a quick load never
   * flashes one. It waits again whenever `loading` or `delay` changes.
   * Defaults to 0: at once, and in the server's markup.
   */
  readonly delay = input(0);
  /** The status's accessible name, and the text beside the spinner with `showLabel`. Defaults to "Loading". */
  readonly label = input("Loading");
  /** `spinner` only: show the label under the spinner. Defaults to false. */
  readonly showLabel = input(false);
  /** Cover the window, rather than fill the loader's container. Defaults to false. */
  readonly fill = input(false);

  protected readonly content = contentChild(UioPageLoaderContent);
  private readonly presence = inject(HostPresence);

  /**
   * Whether this load's wait is over. It starts after mount only, so the
   * server's markup and the first render agree, and starts again whenever the
   * load or the delay changes.
   */
  private readonly waited = signal(false);
  private readonly mounted = signal(false);

  protected readonly active = computed(
    () => pageLoaderShowsAtOnce(this.loading(), this.delay()) || (this.loading() && this.waited()),
  );
  protected readonly hostClass = computed(() =>
    blockPageLoaderStyles({
      variant: this.variant(),
      fill: this.fill(),
      wrapping: this.content() != null,
      active: this.active(),
    }),
  );

  constructor() {
    afterNextRender(() => this.mounted.set(true));
    effect((onCleanup) => {
      const loading = this.loading();
      const delay = this.delay();
      if (!this.mounted() || !loading || !(delay > 0)) return;
      const stop = startPageLoaderDelay(delay, () => this.waited.set(true));
      onCleanup(() => {
        stop();
        this.waited.set(false);
      });
    });
    // Nothing to show and nothing to stand over: no element at all.
    effect(() => this.presence.set(this.loading() || this.content() != null));
  }
}
