import {
  Component,
  Directive,
  ElementRef,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  output,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioButton, UioCard, nextMachineId } from "@ui-organized/angular";
import {
  blockSettingsSectionStyles,
  settingsCanSave,
  settingsFocusFallback,
  settingsHasSave,
  settingsInCard,
  settingsResetDisabled,
  settingsSaveDisabled,
  settingsSaving,
  settingsStatusLines,
  type BlockSettingsLayout,
  type BlockSettingsStatus,
  type BlockSettingsStatusMessagesData,
  type BlockSettingsVariant,
} from "@ui-organized/blocks-core";
import { blockFocusFallbackOnHost } from "./block-focus";
import { blockLabelledBy } from "./block-section";
import type { BlockHeadingLevel } from "./types";

/** SettingsSection's actions: a button or a link beside the heading. */
@Directive({ selector: "[uioSettingsSectionActions]", standalone: true })
export class UioSettingsSectionActions {}

/** SettingsSection's controls: the fields, switches or rows the section holds. */
@Directive({ selector: "[uioSettingsSectionContent]", standalone: true })
export class UioSettingsSectionContent {}

/**
 * SettingsSection's footer: a note beside the buttons, or, in a `danger`
 * section, the one button that does the dangerous thing.
 */
@Directive({ selector: "[uioSettingsSectionFooter]", standalone: true })
export class UioSettingsSectionFooter {}

/**
 * One titled group of a settings page: a heading beside its controls, with a
 * footer that saves them.
 *
 * The block holds no values and saves nothing. The page says where its save
 * is with `status`, and hears `(settingsSave)` and `(settingsReset)`. The two
 * status lines are there from the first render, empty until `statusMessages`
 * has a line for the status, so the line is announced when it arrives. A
 * `danger` section never has a save footer: its one action is the caller's own
 * button in the footer slot. The title names the section, unless `aria-label`
 * or `aria-labelledby` on the host does.
 *
 * `form` wraps the controls and the footer in a `<form novalidate>`, so Enter
 * in a field saves. The host element is whichever carries the attribute.
 *
 * ```html
 * <section
 *   uioSettingsSection
 *   title="Profile"
 *   description="How you appear to your team."
 *   saveLabel="Save changes"
 *   resetLabel="Discard"
 *   [status]="status()"
 *   [statusMessages]="{ dirty: 'Unsaved changes', saved: 'Saved' }"
 *   (settingsSave)="save()"
 *   (settingsReset)="reset()"
 * >
 *   <div uioSettingsSectionContent>…</div>
 * </section>
 * ```
 */
@Component({
  selector: "[uioSettingsSection]",
  standalone: true,
  imports: [NgTemplateOutlet, UioButton, UioCard],
  template: `
    @if (inCard()) {
      <div uioCard [padding]="'none'" class="block-settings-section__layout">
        <ng-container [ngTemplateOutlet]="content" />
      </div>
    } @else {
      <div class="block-settings-section__layout">
        <ng-container [ngTemplateOutlet]="content" />
      </div>
    }

    <ng-template #content>
      <div class="block-settings-section__header">
        <div class="block-settings-section__heading">
          @switch (headingLevel()) {
            @case (1) {
              <h1 [id]="titleId" [class]="titleClass">{{ title() }}</h1>
            }
            @case (3) {
              <h3 [id]="titleId" [class]="titleClass">{{ title() }}</h3>
            }
            @case (4) {
              <h4 [id]="titleId" [class]="titleClass">{{ title() }}</h4>
            }
            @case (5) {
              <h5 [id]="titleId" [class]="titleClass">{{ title() }}</h5>
            }
            @case (6) {
              <h6 [id]="titleId" [class]="titleClass">{{ title() }}</h6>
            }
            @default {
              <h2 [id]="titleId" [class]="titleClass">{{ title() }}</h2>
            }
          }
          @if (description() != null) {
            <p class="block-settings-section__description text-default-body-medium">
              {{ description() }}
            </p>
          }
        </div>
        @if (actions()) {
          <div class="block-settings-section__actions">
            <ng-content select="[uioSettingsSectionActions]" />
          </div>
        }
      </div>
      @if (form()) {
        <form class="block-settings-section__main" novalidate (submit)="submit($event)">
          <ng-container [ngTemplateOutlet]="main" />
        </form>
      } @else {
        <div class="block-settings-section__main">
          <ng-container [ngTemplateOutlet]="main" />
        </div>
      }
    </ng-template>

    <ng-template #main>
      @if (controls()) {
        <div class="block-settings-section__controls">
          <ng-content select="[uioSettingsSectionContent]" />
        </div>
      }
      @if (saves() || footer()) {
        <div class="block-settings-section__footer">
          <div class="block-settings-section__note">
            @if (footer()) {
              <div class="block-settings-section__footer-content text-default-body-small">
                <ng-content select="[uioSettingsSectionFooter]" />
              </div>
            }
            @if (saves()) {
              <!--
                Both are there from the start and empty until they have a line,
                so the line is announced when it arrives.
              -->
              <p
                class="block-settings-section__status text-default-body-small"
                role="status"
                [textContent]="lines().polite"
              ></p>
              <p
                class="block-settings-section__status block-settings-section__status--error text-default-body-small"
                role="alert"
                [textContent]="lines().assertive"
              ></p>
            }
          </div>
          @if (saves()) {
            <div class="block-settings-section__buttons">
              @if (resetLabel() != null) {
                <button
                  uioButton
                  [type]="'button'"
                  [intent]="'secondary'"
                  [disabled]="resetDisabled()"
                  (click)="settingsReset.emit()"
                >
                  {{ resetLabel() }}
                </button>
              }
              <button
                uioButton
                [type]="form() ? 'submit' : 'button'"
                [disabled]="saveDisabled()"
                [loading]="saving()"
                (click)="press()"
              >
                {{ saveLabel() }}
              </button>
            </div>
          }
        </div>
      }
    </ng-template>
  `,
  host: {
    "[class]": "hostClass()",
    "[attr.aria-labelledby]": "labelledBy()",
    "[attr.title]": "null",
  },
})
export class UioSettingsSection {
  /** The section's title, an `<h2>` unless `headingLevel` says otherwise. */
  readonly title = input.required<string>();
  /** A sentence or two under the title, saying what the settings do. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /**
   * `default` is a heading beside its controls, `card` the same inside a Card,
   * and `danger` a Card marked as destructive, which never has a save footer.
   * Defaults to `default`.
   */
  readonly variant = input<BlockSettingsVariant>("default");
  /**
   * `side` sets the heading beside the controls once the section is 45rem
   * wide; `stacked` keeps it above them. Defaults to `side`.
   */
  readonly layout = input<BlockSettingsLayout>("side");
  /**
   * Where the save is, which the page sets: `idle` (nothing to save), `dirty`,
   * `saving`, `saved` or `error`. Defaults to `idle`.
   */
  readonly status = input<BlockSettingsStatus>("idle");
  /** The save button's text. Without it there is no save footer. */
  readonly saveLabel = input<string | undefined>(undefined);
  /** The reset button's text. Without it there is no reset button. */
  readonly resetLabel = input<string | undefined>(undefined);
  /**
   * The footer's line for `dirty`, `saved` and `error`. There are no defaults:
   * a status without a message says nothing.
   */
  readonly statusMessages = input<BlockSettingsStatusMessagesData | undefined>(undefined);
  /**
   * Wraps the controls and the footer in a `<form novalidate>`, so Enter in a
   * field saves. Defaults to false.
   */
  readonly form = input(false, { transform: booleanAttribute });

  /** The save button was pressed, or the form submitted, with something to save. */
  readonly settingsSave = output<void>();
  /** The reset button was pressed. */
  readonly settingsReset = output<void>();

  protected readonly actions = contentChild(UioSettingsSectionActions);
  protected readonly controls = contentChild(UioSettingsSectionContent);
  protected readonly footer = contentChild(UioSettingsSectionFooter);

  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The title's id, which names the section. */
  protected readonly titleId = `block:${nextMachineId()}:title`;
  protected readonly titleClass = "block-settings-section__title text-strong-heading-small";

  protected readonly inCard = computed(() => settingsInCard(this.variant()));
  protected readonly saves = computed(() =>
    settingsHasSave(this.variant(), this.saveLabel() != null),
  );
  protected readonly lines = computed(() =>
    settingsStatusLines(this.status(), this.statusMessages()),
  );
  protected readonly resetDisabled = computed(() => settingsResetDisabled(this.status()));
  protected readonly saveDisabled = computed(() => settingsSaveDisabled(this.status()));
  protected readonly saving = computed(() => settingsSaving(this.status()));

  protected readonly hostClass = computed(() =>
    blockSettingsSectionStyles({ variant: this.variant(), layout: this.layout() }),
  );

  constructor() {
    // Reset disables itself once the caller has put the values back (`idle`),
    // with focus still on it: focus goes to the section's first control.
    blockFocusFallbackOnHost(settingsFocusFallback);
  }

  protected labelledBy(): string | null {
    return blockLabelledBy(this.hostElement, this.titleId);
  }

  private save(): void {
    if (settingsCanSave(this.status())) this.settingsSave.emit();
  }

  /** The save button: in a form its press submits, and the submit saves. */
  protected press(): void {
    if (!this.form()) this.save();
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.save();
  }
}
