import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  contentChild,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  HostPresence,
  UioButton,
  UioFeaturedIcon,
  UioIcon,
  UioTimer,
  internalGlyph as glyph,
} from "@ui-organized/angular";
import {
  BANNER_COUNTDOWN_PARTS,
  bannerRemaining,
  blockBannerStyles,
  blockContainerStyles,
  blockToneAttributes,
  cx,
  type BlockBannerVariant,
  type BlockWidth,
} from "@ui-organized/blocks-core";
import { UioBlockLink, UioBlockLinkButton, blockLinkEntries } from "./block-link";
import type { BannerCountdown, BannerTone, BlockHeadingLevel, BlockLink } from "./types";

/**
 * A short announcement: a strip across the top of the page, a raised strip
 * floating over it, or a card between sections. A message with an optional
 * title, icon, link and countdown, and a button that dismisses it.
 *
 * Not a section: a region named "Announcement" (`regionLabel`), so a screen
 * reader can find it and skip it, unless `aria-label` or `aria-labelledby` on
 * the host names it. Dismissed, it takes its host element out of the page and
 * emits `dismiss`; remembering that is the caller's. Its countdown starts once
 * the page has loaded, so the server never renders a time the reader's clock
 * changes. The action renders as a link: give the banner an
 * `ng-template[uioBlockLink]` to render it as a router link.
 *
 * ```html
 * <div uioBanner message="Charts now ship in every library." dismissible (dismiss)="remember()"></div>
 * ```
 */
@Component({
  selector: "[uioBanner]",
  standalone: true,
  providers: [HostPresence],
  imports: [NgTemplateOutlet, UioBlockLinkButton, UioButton, UioFeaturedIcon, UioIcon, UioTimer],
  template: `
    @if (!dismissed()) {
      <div class="block-banner__panel">
        <div class="block-banner__content">
          @if (card() && icon() != null) {
            <span class="block-banner__icon">
              <span uioFeaturedIcon [icon]="icon()!" [size]="'md'"></span>
            </span>
          }
          <div class="block-banner__text">
            @if (card()) {
              @if (title() != null) {
                @switch (headingLevel()) {
                  @case (1) {
                    <h1 class="block-banner__title text-strong-heading-small">{{ title() }}</h1>
                  }
                  @case (3) {
                    <h3 class="block-banner__title text-strong-heading-small">{{ title() }}</h3>
                  }
                  @case (4) {
                    <h4 class="block-banner__title text-strong-heading-small">{{ title() }}</h4>
                  }
                  @case (5) {
                    <h5 class="block-banner__title text-strong-heading-small">{{ title() }}</h5>
                  }
                  @case (6) {
                    <h6 class="block-banner__title text-strong-heading-small">{{ title() }}</h6>
                  }
                  @default {
                    <h2 class="block-banner__title text-strong-heading-small">{{ title() }}</h2>
                  }
                }
              }
              <p class="block-banner__message text-default-body-medium">{{ message() }}</p>
            } @else {
              <!-- The icon sits in the sentence's first line, so the two never part. -->
              <p class="block-banner__message text-default-body-medium">
                @if (icon() != null) {
                  <span class="block-banner__icon">
                    <span uioIcon [name]="icon()!" [size]="20"></span>
                  </span>
                }
                @if (title() != null) {
                  <strong class="block-banner__title">{{ title() }}</strong>
                }
                {{ message() }}
              </p>
            }
          </div>
          @if (countdown() != null && remaining() !== 0) {
            <div class="block-banner__countdown">
              @if (remaining() === null) {
                <!-- Holds the countdown's place until the clock is read: at zero, never started. -->
                <span class="block-banner__placeholder" aria-hidden="true">
                  <div uioTimer [parts]="parts()" [size]="timerSize()"></div>
                </span>
              } @else {
                @for (start of [remaining()!]; track start) {
                  <div
                    uioTimer
                    [countdown]="true"
                    [startMs]="start"
                    [targetMs]="0"
                    [autoStart]="true"
                    [parts]="parts()"
                    [size]="timerSize()"
                    (complete)="countdownComplete.emit()"
                  ></div>
                }
              }
            </div>
          }
          @if (actionEntry(); as link) {
            <div class="block-banner__action">
              <ng-container
                [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                [ngTemplateOutletContext]="{ $implicit: link.link }"
                [ngTemplateOutletInjector]="link.injector"
              />
            </div>
          }
        </div>
        @if (dismissible()) {
          <button
            uioButton
            class="block-banner__dismiss"
            [intent]="'ghost'"
            [size]="'sm'"
            [icon]="close"
            [attr.aria-label]="dismissLabel()"
            (click)="onDismiss()"
          ></button>
        }
      </div>
    }

    <ng-template #defaultLink let-link>
      @if (link.href !== undefined) {
        <a uioBlockLinkButton [href]="link.href"></a>
      } @else {
        <button uioBlockLinkButton></button>
      }
    </ng-template>
  `,
  host: {
    role: "region",
    "[class]": "hostClass()",
    "[attr.aria-label]": "regionName()",
    "[attr.data-tone]": "dataTone()",
    "[attr.title]": "null",
  },
})
export class UioBanner {
  /**
   * `bar` is a full-width strip, for the top of the page. `floating` is a
   * rounded, raised strip; where it floats is the page's own CSS, such as
   * `position: fixed` at the foot of the window. `card` sits between sections,
   * or inside one, in a rounded panel. Defaults to `bar`.
   */
  readonly variant = input<BlockBannerVariant>("bar");
  /**
   * The banner's surface: the page's (`default`), its secondary (`subtle`),
   * the other mode's (`inverse`), none (`none`), or the brand fill (`brand`).
   * Defaults to `default`.
   */
  readonly tone = input<BannerTone>("default");
  /**
   * A few words before the message: bold in a `bar` or `floating` banner, and
   * a heading over it in a `card`.
   */
  readonly title = input<string | undefined>(undefined);
  /** What the banner says. */
  readonly message = input.required<string>();
  /** A registered icon's name, drawn before the message, or in a FeaturedIcon in a `card`. */
  readonly icon = input<string | undefined>(undefined);
  /** A link after the message, such as "See what's new". */
  readonly action = input<BlockLink | undefined>(undefined);
  /**
   * Show a button that hides the banner. Remembering that it was dismissed, so
   * it stays hidden on the next page, is the caller's: do it in `(dismiss)`.
   * Defaults to false.
   */
  readonly dismissible = input(false);
  /** The dismiss button's accessible name. Defaults to "Dismiss". */
  readonly dismissLabel = input("Dismiss");
  /**
   * A countdown after the message, through Timer. It starts once the page has
   * loaded, so the server never renders a time the reader's clock then
   * changes; until then its space is held empty. Show days when the end may
   * be more than a day away: without them the hours wrap at 24.
   */
  readonly countdown = input<BannerCountdown | undefined>(undefined);
  /** `card` only: the widest the card gets. Defaults to `lg`. */
  readonly width = input<BlockWidth>("lg");
  /** `card` only: the title's heading level. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /**
   * The name of the banner's region, unless `aria-label` or `aria-labelledby`
   * on the host names it. Defaults to "Announcement".
   */
  readonly regionLabel = input("Announcement");

  /** The dismiss button was pressed, and the banner has hidden itself. */
  readonly dismiss = output<void>();
  /**
   * The countdown reached zero, or had already on load. Swap the message (and
   * drop the countdown) here.
   */
  readonly countdownComplete = output<void>();

  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly presence = inject(HostPresence);
  private readonly injector = inject(Injector);

  protected readonly close = glyph("close");
  protected readonly dismissed = signal(false);
  protected readonly card = computed(() => this.variant() === "card");

  protected readonly hostClass = computed(() =>
    cx(
      blockBannerStyles({
        variant: this.variant(),
        tone: this.tone(),
        dismissible: this.dismissible(),
      }),
      this.card() && blockContainerStyles({ width: this.width() }),
    ),
  );
  /** `"inverse"` or `undefined`. The brand fill is a class only. */
  protected readonly dataTone = computed(() => {
    const tone = this.tone();
    return blockToneAttributes(tone === "brand" ? "default" : tone)["data-tone"];
  });

  protected readonly actionEntry = computed(() => {
    const action = this.action();
    return action
      ? blockLinkEntries([action], this.injector, {
          intent: "link",
          size: this.card() ? "md" : "sm",
        })[0]
      : undefined;
  });

  // ── Countdown ─────────────────────────────────────────────────────────────

  protected readonly parts = computed(() => [
    ...(this.countdown()?.parts ?? BANNER_COUNTDOWN_PARTS),
  ]);
  protected readonly timerSize = computed(() => (this.card() ? "md" : "sm"));
  /**
   * What is left, in milliseconds: `null` until the page has loaded and the
   * clock is read, and 0 once the countdown is over, which renders nothing.
   */
  protected readonly remaining = signal<number | null>(null);
  private readonly mounted = signal(false);
  private readonly end = computed(() => this.countdown()?.to);

  /** The region's name as this last wrote it, to tell it from a caller's. */
  private written: string | null = null;

  constructor() {
    afterNextRender(() => this.mounted.set(true));
    // The clock is read after mount, and again when the end changes.
    effect(() => {
      const end = this.end();
      if (!this.mounted()) return;
      untracked(() => {
        if (end === undefined) {
          this.remaining.set(null);
          return;
        }
        const remaining = bannerRemaining(end, Date.now());
        this.remaining.set(remaining);
        if (remaining === 0) this.countdownComplete.emit();
      });
    });
  }

  /**
   * A caller's `aria-label` or `aria-labelledby` names the region; otherwise
   * `regionLabel` does. Read off the host as the host bindings run, after the
   * caller's own, as a titled block's `aria-labelledby` is.
   */
  protected regionName(): string | null {
    const own = this.hostElement.getAttribute("aria-label");
    if (own !== null && own !== this.written) return own;
    if (this.hostElement.getAttribute("aria-labelledby") !== null) return (this.written = null);
    return (this.written = this.regionLabel());
  }

  /**
   * Hide the banner, then say so. A component can't unrender its host, so the
   * host element leaves the page with the banner's content, as the library's
   * own components do when they render nothing (`HostPresence`).
   */
  protected onDismiss(): void {
    this.dismissed.set(true);
    this.presence.hide();
    this.dismiss.emit();
  }
}
