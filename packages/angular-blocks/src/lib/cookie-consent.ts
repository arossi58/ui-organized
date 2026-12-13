import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  HostPresence,
  UioButton,
  UioDialog,
  UioDialogDescription,
  UioDialogFooter,
  UioDialogTitle,
  UioSwitch,
} from "@ui-organized/angular";
import {
  blockCookieConsentStyles,
  consentAll,
  consentDefaults,
  consentEquals,
  consentToggle,
  hasOptionalConsent,
  returnGalleryFocus,
  type BlockCookieConsentVariant,
} from "@ui-organized/blocks-core";
import type { Consent, ConsentCategory, ConsentSave, ConsentSource } from "./types";

/**
 * What the block asks, such as a sentence with a link to the cookie policy.
 * In the banner it is a `<div>`'s content; in the `dialog` variant it is the
 * dialog's description.
 */
@Directive({ selector: "[uioCookieConsentMessage]", standalone: true })
export class UioCookieConsentMessage {}

/**
 * Asks a visitor which cookies a site may set: a strip that doesn't block the
 * page, with the switches behind its customize button, or a modal dialog with
 * the switches in it.
 *
 * Reject and accept are the same Button at the same size, in two equal
 * columns, so refusing is never harder than agreeing. A required category's
 * switch is on and disabled. The block holds the switches' state, hands every
 * choice to `(consentSave)` and then closes itself; it sets no cookie and
 * stores nothing, which is the caller's. Closed, it takes its host element out
 * of the page. An open banner's server markup is the banner itself; the
 * `dialog` variant renders once the page has loaded, in the Dialog's popup,
 * so its host element leaves the page then too, and only its `class` goes
 * with it, onto the element inside the popup.
 *
 * `open` and `consent` are two-way: unbound, the block keeps them, starting
 * from `defaultOpen` and `defaultConsent`; `[(open)]` and `[(consent)]` keep
 * them in yours. The banner is a region named by `regionLabel`, unless
 * `aria-label` or `aria-labelledby` on the host names it.
 *
 * ```html
 * <div
 *   uioCookieConsent
 *   [categories]="categories"
 *   acceptLabel="Accept all"
 *   rejectLabel="Reject all"
 *   customizeLabel="Customize"
 *   saveLabel="Save choices"
 *   preferencesTitle="Cookie preferences"
 *   (consentSave)="store($event.consent)"
 * >
 *   <span uioCookieConsentMessage>We use cookies. <a href="/cookies">Read the policy</a></span>
 * </div>
 * ```
 */
@Component({
  selector: "[uioCookieConsent]",
  standalone: true,
  providers: [HostPresence],
  imports: [
    NgTemplateOutlet,
    UioButton,
    UioDialog,
    UioDialogDescription,
    UioDialogFooter,
    UioDialogTitle,
    UioSwitch,
  ],
  template: `
    @if (isOpen()) {
      @if (variant() === "dialog") {
        <!-- A modal dialog can't trap focus or hide the page in server markup, so it waits for the page. -->
        @if (mounted()) {
          <uio-dialog
            #modal="uioDialog"
            [open]="armed()"
            (openChange)="keepOpen($event)"
            [showClose]="false"
            contentClass="block-cookie-consent__dialog"
            [label]="title() != null ? undefined : regionLabel()"
          >
            <div [class]="bodyClass()">
              <div class="block-cookie-consent__text">
                @if (title() != null) {
                  <h2 uioDialogTitle class="block-cookie-consent__title">{{ title() }}</h2>
                }
                <div uioDialogDescription class="block-cookie-consent__message">
                  <ng-container [ngTemplateOutlet]="message" />
                </div>
              </div>
              <ng-container [ngTemplateOutlet]="list" />
              <div uioDialogFooter class="block-cookie-consent__actions">
                @if (optional() && saveLabel() != null) {
                  <button
                    uioButton
                    [intent]="'tertiary'"
                    class="block-cookie-consent__more"
                    (click)="save('save')"
                  >
                    {{ saveLabel() }}
                  </button>
                }
                <ng-container [ngTemplateOutlet]="choices" />
              </div>
            </div>
          </uio-dialog>
        }
      } @else {
        <div class="block-cookie-consent__panel">
          <div class="block-cookie-consent__layout">
            <div class="block-cookie-consent__text">
              @if (title() != null) {
                <p class="block-cookie-consent__title text-strong-body-large">{{ title() }}</p>
              }
              <div class="block-cookie-consent__message text-default-body-medium">
                <ng-container [ngTemplateOutlet]="message" />
              </div>
            </div>
            <div class="block-cookie-consent__actions">
              @if (optional() && customizeLabel() != null) {
                <button
                  #customize
                  uioButton
                  [intent]="'tertiary'"
                  class="block-cookie-consent__more"
                  aria-haspopup="dialog"
                  (click)="openPreferences($event)"
                >
                  {{ customizeLabel() }}
                </button>
              }
              <ng-container [ngTemplateOutlet]="choices" />
            </div>
          </div>
        </div>
        <!-- The preferences, only while open: a switch for each category. -->
        @if (customizing() && optional()) {
          <uio-dialog
            [open]="true"
            (openChange)="onPreferencesOpenChange($event)"
            contentClass="block-cookie-consent__dialog block-cookie-consent__preferences"
            [label]="preferencesTitle() != null ? undefined : regionLabel()"
          >
            @if (preferencesTitle() != null) {
              <h2 uioDialogTitle>{{ preferencesTitle() }}</h2>
            }
            <ng-container [ngTemplateOutlet]="list" />
            <div uioDialogFooter class="block-cookie-consent__actions">
              <button uioButton [intent]="'primary'" (click)="save('save')">
                {{ saveLabel() }}
              </button>
            </div>
          </uio-dialog>
        }
      }
    }

    <!-- The message sits in the banner or in the dialog, and an ng-content fills only one place. -->
    <ng-template #message><ng-content select="[uioCookieConsentMessage]" /></ng-template>

    <ng-template #list>
      @if (categories().length > 0) {
        <ul class="block-cookie-consent__categories">
          @for (category of categories(); track category.id) {
            <li class="block-cookie-consent__category">
              <label
                uioSwitch
                [label]="category.label"
                [checked]="current()[category.id] === true"
                [disabled]="category.required === true"
                (checkedChange)="toggle(category.id, $event)"
              ></label>
              @if (category.description != null) {
                <p class="block-cookie-consent__category-description text-default-body-small">
                  {{ category.description }}
                </p>
              }
            </li>
          }
        </ul>
      }
    </ng-template>

    <!-- The same Button twice, in two equal columns. -->
    <ng-template #choices>
      <div class="block-cookie-consent__choices">
        <button uioButton [intent]="'primary'" (click)="save('reject')">{{ rejectLabel() }}</button>
        <button uioButton [intent]="'primary'" (click)="save('accept')">{{ acceptLabel() }}</button>
      </div>
    </ng-template>
  `,
  host: {
    role: "region",
    "[class]": "hostClass()",
    "[attr.aria-label]": "regionName()",
    "[attr.title]": "null",
  },
})
export class UioCookieConsent {
  /**
   * `banner` is a strip that doesn't block the page; where it sits is the
   * page's own CSS, such as `position: fixed` at the foot of the window.
   * `dialog` is a modal dialog that only a choice closes. Defaults to `banner`.
   */
  readonly variant = input<BlockCookieConsentVariant>("banner");
  /**
   * Whether the block shows. Two-way: unbound, the block keeps it, starting
   * from `defaultOpen`, and closes itself after a save; `[(open)]` keeps it in
   * yours. It only ever changes to false.
   */
  readonly open = model<boolean | undefined>(undefined);
  /** Whether it shows at first while `open` is unset. Defaults to true. */
  readonly defaultOpen = input(true);
  /** A few words over the message: a line in the banner, the dialog's heading and name in `dialog`. */
  readonly title = input<string | undefined>(undefined);
  /** The kinds of cookie, in order. A `required` one is always on, its switch disabled. */
  readonly categories = input<readonly ConsentCategory[]>([]);
  /**
   * Each category's choice, by id. Two-way: unbound, the block keeps it,
   * starting from `defaultConsent`; `[(consent)]` keeps it in yours. A
   * required category reads true whatever this says, and a missing one false.
   */
  readonly consent = model<Consent | undefined>(undefined);
  /** The choices at first while `consent` is unset. Defaults to the required categories alone. */
  readonly defaultConsent = input<Consent | undefined>(undefined);
  /** The accept button's text. */
  readonly acceptLabel = input.required<string>();
  /** The reject button's text. */
  readonly rejectLabel = input.required<string>();
  /** `banner` only: the text of the button that opens the preferences. Without it there is no button. */
  readonly customizeLabel = input<string | undefined>(undefined);
  /**
   * The text of the button that saves the switches as they are: in the
   * banner's preferences, and, in `dialog`, beside reject and accept, where
   * there is no button without it.
   */
  readonly saveLabel = input<string | undefined>(undefined);
  /** `banner` only: the heading and name of the preferences dialog. */
  readonly preferencesTitle = input<string | undefined>(undefined);
  /**
   * The name of the banner's region, unless `aria-label` or `aria-labelledby`
   * on the host names it, and of any dialog with no heading. Defaults to
   * "Cookie consent".
   */
  readonly regionLabel = input("Cookie consent");

  /**
   * A button saved the choices: every category's, and which button (`accept`,
   * `reject` or `save`). Store them here; the block then closes.
   */
  readonly consentSave = output<ConsentSave>();

  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly presence = inject(HostPresence);

  private readonly customize = viewChild<unknown, ElementRef<HTMLElement>>("customize", {
    read: ElementRef,
  });
  private readonly modal = viewChild<UioDialog>("modal");
  /**
   * The dialog variant opens one render after its Dialog exists. A Dialog
   * created open takes focus before the components in its content have drawn
   * themselves, so it would pass the first switch and land on a button.
   */
  protected readonly armed = signal(false);

  protected readonly isOpen = computed(() => this.open() ?? this.defaultOpen());
  protected readonly current = computed(() =>
    consentDefaults(this.categories(), this.consent() ?? this.defaultConsent()),
  );
  protected readonly optional = computed(() => hasOptionalConsent(this.categories()));
  protected readonly hostClass = computed(() =>
    blockCookieConsentStyles({ variant: this.variant() }),
  );

  /** The `dialog` variant waits for the page: the server renders none. */
  protected readonly mounted = signal(false);
  /**
   * The banner's preferences dialog: whether it is open, and what had focus
   * when it opened (the customize button, or in Safari, which never focuses a
   * clicked button, whatever had it before).
   */
  protected readonly customizing = signal(false);
  private focused: Element | null = null;
  private cancelFocus: (() => void) | undefined;

  /** The region's name as this last wrote it, to tell it from a caller's. */
  private written: string | null = null;

  constructor() {
    afterNextRender(() => this.mounted.set(true));
    afterRenderEffect(() => this.armed.set(this.modal() != null));
    inject(DestroyRef).onDestroy(() => this.cancelFocus?.());
    // A component can't unrender its host, so the host element leaves the
    // page while the block is closed, and while it is a dialog, whose popup
    // is elsewhere (`HostPresence`, as the library's own components use).
    effect(() => this.presence.set(this.isOpen() && this.variant() !== "dialog"));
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
   * The `dialog` variant's element inside the popup takes the host's classes:
   * the block's own and the caller's. Read as the template renders, after the
   * host bindings have written them.
   */
  protected bodyClass(): string {
    return this.hostElement.className;
  }

  private change(next: Consent): void {
    this.consent.set(next);
  }

  protected toggle(id: string, allowed: boolean): void {
    this.change(consentToggle(this.categories(), this.current(), id, allowed));
  }

  protected save(source: ConsentSource): void {
    const categories = this.categories();
    const current = this.current();
    const next = source === "save" ? current : consentAll(categories, source === "accept");
    if (!consentEquals(categories, next, current)) this.change(next);
    this.consentSave.emit({ consent: next, source });
    this.cancelFocus?.();
    this.customizing.set(false);
    this.open.set(false);
  }

  protected openPreferences(event: Event): void {
    this.cancelFocus?.();
    this.focused = (event.currentTarget as HTMLElement).ownerDocument.activeElement;
    this.customizing.set(true);
  }

  /** Closed without saving: back to the banner, focus on the customize button. */
  protected onPreferencesOpenChange(next: boolean): void {
    if (next || !this.customizing()) return;
    this.customizing.set(false);
    const target = this.customize()?.nativeElement;
    if (target) this.cancelFocus = returnGalleryFocus(target, [target, this.focused]);
  }

  /**
   * The `dialog` variant is never told to close: Escape and a click outside
   * ask, and the answer is no. The library's Dialog has no way to refuse (its
   * `open` is a model it has already written by now), so it is opened again
   * before anything renders, and again once its own close has run, which
   * takes it off the stack of layers Escape reaches.
   */
  protected keepOpen(next: boolean): void {
    if (next) return;
    const dialog = this.modal();
    if (!dialog) return;
    dialog.open.set(true);
    queueMicrotask(() => {
      if (this.modal() === dialog) dialog.show();
    });
  }
}
