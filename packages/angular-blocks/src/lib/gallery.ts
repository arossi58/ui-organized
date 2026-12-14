import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Renderer2,
  afterRenderEffect,
  computed,
  contentChild,
  inject,
  input,
  signal,
  viewChild,
  viewChildren,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioCarousel,
  UioDialog,
  UioSectionHeaderActions,
  type CarouselSlide,
} from "@ui-organized/angular";
import {
  blockGalleryListStyles,
  blockGalleryStyles,
  galleryImageKey,
  galleryKeyIndex,
  returnGalleryFocus,
  type BlockAlign,
  type BlockGalleryAspectRatio,
  type BlockGalleryColumns,
  type BlockGalleryVariant,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { BlockItemView, itemViews } from "./block-item-view";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, GalleryImage } from "./types";

/** Gallery's actions: buttons or links beside the heading. */
@Directive({ selector: "[uioGalleryActions]", standalone: true })
export class UioGalleryActions {}

/**
 * A grid of images, a masonry of them at their own heights, or a carousel,
 * under a heading, each with its caption.
 *
 * The images are a list, so a screen reader hears how many there are, and
 * each with a caption is a figure. With `lightbox`, each is a button that
 * opens a dialog holding every image in a carousel, at the one pressed. The
 * dialog is only rendered while open, and closing it puts focus on the button
 * of the image it closed on. The title names the section, unless `aria-label`
 * or `aria-labelledby` on the host does.
 *
 * ```html
 * <section uioGallery title="A year in the hills" [images]="pictures" lightbox></section>
 * ```
 */
@Component({
  selector: "[uioGallery]",
  standalone: true,
  imports: [
    BlockHeading,
    BlockItemView,
    NgTemplateOutlet,
    UioCarousel,
    UioDialog,
    UioSectionHeaderActions,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-gallery__layout">
        @if (title() != null) {
          <div
            uioBlockHeading
            [size]="'lg'"
            [align]="align()"
            [eyebrow]="eyebrow()"
            [title]="title()!"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          >
            @if (actions()) {
              <div uioSectionHeaderActions><ng-content select="[uioGalleryActions]" /></div>
            }
          </div>
        }
        @if (variant() === "carousel") {
          <!-- One template a slide, which the Carousel renders. -->
          @for (entry of entries(); track entry.key) {
            <ng-template [uioBlockItemView]="entry.slide">
              <ng-container
                [ngTemplateOutlet]="figure"
                [ngTemplateOutletContext]="{ $implicit: entry }"
              />
            </ng-template>
          }
          <div
            uioCarousel
            class="block-gallery__carousel"
            [label]="label()"
            [page]="page()"
            (pageChange)="page.set($event)"
            [slides]="carouselSlides()"
          ></div>
        } @else {
          <ul [class]="listClass()">
            @for (entry of entries(); track entry.key) {
              <li class="block-gallery__item">
                <ng-container
                  [ngTemplateOutlet]="figure"
                  [ngTemplateOutletContext]="{ $implicit: entry }"
                />
              </li>
            }
          </ul>
        }
      </div>
    </div>

    <!-- The lightbox, only while open: every image a slide, at the one pressed. -->
    @if (showing()) {
      @for (entry of entries(); track entry.key) {
        <ng-template [uioBlockItemView]="entry.view">
          <figure class="block-gallery__view">
            <ng-container
              [ngTemplateOutlet]="picture"
              [ngTemplateOutletContext]="{
                $implicit: entry.image,
                className: 'block-gallery__view-image',
              }"
            />
            @if (entry.image.caption != null) {
              <figcaption class="block-gallery__view-caption text-default-body-medium">
                {{ entry.image.caption }}
              </figcaption>
            }
          </figure>
        </ng-template>
      }
      <uio-dialog
        [open]="true"
        (openChange)="onOpenChange($event)"
        [size]="'lg'"
        contentClass="block-gallery__lightbox"
        [label]="lightboxLabel()"
      >
        <div
          #viewer
          uioCarousel
          class="block-gallery__viewer"
          [page]="current()"
          (pageChange)="index.set($event)"
          [slides]="viewerSlides()"
        ></div>
      </uio-dialog>
    }

    <ng-template #figure let-entry>
      <figure class="block-gallery__figure">
        @if (lightbox()) {
          <!--
            A slide out of view is hidden from screen readers, so its button
            leaves the tab order too.
          -->
          <button
            type="button"
            class="block-gallery__open"
            aria-haspopup="dialog"
            [attr.tabindex]="variant() === 'carousel' && entry.index !== page() ? -1 : null"
            (click)="openAt(entry.index, $event)"
          >
            <ng-container
              [ngTemplateOutlet]="picture"
              [ngTemplateOutletContext]="{
                $implicit: entry.image,
                className: 'block-gallery__image',
              }"
            />
          </button>
        } @else {
          <ng-container
            [ngTemplateOutlet]="picture"
            [ngTemplateOutletContext]="{
              $implicit: entry.image,
              className: 'block-gallery__image',
            }"
          />
        }
        @if (entry.image.caption != null) {
          <figcaption class="block-gallery__caption text-default-body-small">
            {{ entry.image.caption }}
          </figcaption>
        }
      </figure>
    </ng-template>

    <!--
      The picture itself. Lazy, so a long gallery loads as it is scrolled to;
      its width and height hold its space until then.
    -->
    <ng-template #picture let-image let-className="className">
      <img
        [class]="className"
        [attr.src]="image.src"
        [attr.alt]="image.alt"
        [attr.width]="image.width ?? null"
        [attr.height]="image.height ?? null"
        loading="lazy"
        decoding="async"
      />
    </ng-template>
  `,
})
export class UioGallery extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "Gallery". */
  readonly eyebrow = input<string | undefined>(undefined);
  /** The section's title, an `<h2>` unless `headingLevel` says otherwise. Without one there's no heading. */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /**
   * The images, in order. Each needs `alt` text unless it is decoration, and
   * always with `lightbox`, where the alt names the button that opens it.
   * Give each its `width` and `height`, so the page holds its space while it
   * loads: the images load lazily, as they near the screen.
   */
  readonly images = input<readonly GalleryImage[]>([]);
  /**
   * `grid` sets the images in equal cells, cropped to `aspectRatio`.
   * `masonry` sets them in columns, each at its own height. `carousel` shows
   * one at a time, cropped to `aspectRatio`, with buttons and dots to move
   * between them. Defaults to `grid`.
   */
  readonly variant = input<BlockGalleryVariant>("grid");
  /**
   * The columns of a grid or masonry at its widest: two at first, three from
   * md, and four from lg when set. Defaults to 3.
   */
  readonly columns = input<BlockGalleryColumns>(3);
  /**
   * The shape a grid or carousel crops each image to: 1:1 (`square`), 4:3
   * (`landscape`) or 3:4 (`portrait`). Masonry keeps each image's own shape.
   * Defaults to `landscape`.
   */
  readonly aspectRatio = input<BlockGalleryAspectRatio>("landscape");
  /** Whether the heading centres or starts at the edge. Defaults to `center`. */
  readonly align = input<BlockAlign>("center");
  /**
   * Makes each image a button that opens it large in a dialog, with every
   * image a slide in a carousel that the arrow keys move through. Closing it
   * puts focus on the button of the image it closed on. Defaults to false.
   */
  readonly lightbox = input(false);
  /** What a screen reader calls the lightbox's dialog. Defaults to "Image viewer". */
  readonly lightboxLabel = input("Image viewer");
  /** What a screen reader calls the carousel. Defaults to "Gallery". */
  readonly label = input("Gallery");

  protected readonly actions = contentChild(UioGalleryActions);
  private readonly views = viewChildren(BlockItemView);
  private readonly viewer = viewChild<unknown, ElementRef<HTMLElement>>("viewer", {
    read: ElementRef,
  });

  private readonly galleryElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);

  /**
   * The carousel's page, held here so the lightbox can leave it on the image
   * it closed on, and so only that slide's button is in the tab order.
   */
  protected readonly page = signal(0);
  /** The lightbox: whether it is open, and the image it shows. */
  private readonly open = signal(false);
  protected readonly index = signal(0);
  /** The button that opened it, and what had focus then (in Safari, not the button). */
  private opener = 0;
  private focused: Element | null = null;
  private cancelFocus: (() => void) | undefined;

  protected readonly current = computed(() => Math.min(this.index(), this.images().length - 1));
  protected readonly showing = computed(
    () => this.lightbox() && this.open() && this.images().length > 0,
  );

  protected readonly entries = computed(() =>
    this.images().map((image, index) => {
      const key = galleryImageKey(image);
      return { key, image, index, slide: `slide:${key}`, view: `view:${key}` };
    }),
  );

  protected readonly listClass = computed(() => {
    const variant = this.variant();
    return blockGalleryListStyles({
      variant: variant === "carousel" ? undefined : variant,
      columns: this.columns(),
    });
  });

  protected readonly carouselSlides = computed<CarouselSlide[]>(() => {
    const templates = itemViews(this.views);
    return this.entries().map((entry) => ({ id: entry.key, content: templates.get(entry.slide) }));
  });
  protected readonly viewerSlides = computed<CarouselSlide[]>(() => {
    const templates = itemViews(this.views);
    return this.entries().map((entry) => ({ id: entry.key, content: templates.get(entry.view) }));
  });

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => this.cancelFocus?.());
    // The arrows move from anywhere in the dialog, so the keys are heard on
    // its content, the element the Dialog projects the viewer into.
    afterRenderEffect((onCleanup) => {
      const content = this.viewer()?.nativeElement.closest<HTMLElement>('[data-part="content"]');
      if (!content) return;
      onCleanup(
        this.renderer.listen(content, "keydown", (event: KeyboardEvent) =>
          this.onViewerKeyDown(event, content),
        ),
      );
    });
  }

  private buttons(): HTMLButtonElement[] {
    return [...this.galleryElement.querySelectorAll<HTMLButtonElement>(".block-gallery__open")];
  }

  protected openAt(at: number, event: Event): void {
    this.cancelFocus?.();
    this.opener = at;
    this.focused = (event.currentTarget as HTMLElement).ownerDocument.activeElement;
    this.index.set(at);
    this.open.set(true);
  }

  protected onOpenChange(next: boolean): void {
    if (!next && this.open()) this.close();
  }

  private close(): void {
    const current = this.current();
    this.open.set(false);
    if (this.variant() === "carousel") this.page.set(current);
    const buttons = this.buttons();
    const target = buttons[current];
    if (target) {
      this.cancelFocus = returnGalleryFocus(target, [buttons[this.opener], this.focused]);
    }
  }

  /**
   * A key the carousel's own parts have already handled (its dots, or its
   * track once focused) is marked handled, and left alone here.
   */
  private onViewerKeyDown(event: KeyboardEvent, content: HTMLElement): void {
    if (event.defaultPrevented) return;
    const dir = getComputedStyle(content).direction === "rtl" ? "rtl" : "ltr";
    const next = galleryKeyIndex(event, this.current(), this.images().length, dir);
    if (next == null) return;
    event.preventDefault();
    this.index.set(next);
  }

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockGalleryStyles({
      variant: this.variant(),
      align: this.align(),
      aspectRatio: this.aspectRatio(),
    });
  }
}
