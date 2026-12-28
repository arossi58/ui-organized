import { Component, signal } from "@angular/core";
import {
  UioAuthForm,
  UioAuthFormErrorMessage,
  UioAuthFormLogo,
  UioAuthFormMedia,
  UioAuthFormProviders,
  UioAuthFormSuccessMessage,
  UioAuthFormTerms,
} from "@ui-organized/angular-blocks";
import { AUTH_LABELS, type BlockAuthStatus } from "@ui-organized/blocks-core";
// The PasswordInput's, the Alert's and the FieldError's glyphs resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`logo`, `media`, `providers`, `terms`, `errorMessage`,
 * `successMessage`): see block-slots.ts. `respond` and `resend` are the
 * fixture's (blockAuthForm.ts): `respond` plays the caller, setting `status`
 * when the block emits `authSubmit`; `resend` is the block's data, and its
 * `(resend)` does nothing. `values` is bound one way where a case sets it.
 * `aria-label` goes on the host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [
    UioAuthForm,
    UioAuthFormErrorMessage,
    UioAuthFormLogo,
    UioAuthFormMedia,
    UioAuthFormProviders,
    UioAuthFormSuccessMessage,
    UioAuthFormTerms,
  ],
  template: `
    <section
      uioAuthForm
      [attr.aria-label]="p['aria-label']"
      [mode]="p['mode']"
      [layout]="p['layout'] ?? 'centered'"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 1"
      [fields]="p['fields']"
      [labels]="p['labels']"
      [values]="p['values']"
      [defaultValues]="p['defaultValues']"
      [errors]="p['errors']"
      [messages]="p['messages']"
      [remember]="p['remember']"
      [fieldLink]="p['fieldLink']"
      [footerLink]="p['footerLink']"
      [providersLabel]="p['providersLabel']"
      [passwordStrength]="p['passwordStrength']"
      [strengthLabel]="p['strengthLabel'] ?? labels.strength"
      [submitLabel]="p['submitLabel']"
      [status]="status()"
      [autoSubmit]="p['autoSubmit'] ?? true"
      [resend]="p['resend']"
      [mediaPosition]="p['mediaPosition'] ?? 'end'"
      [fill]="p['fill'] ?? false"
      [tone]="p['tone'] ?? 'default'"
      (authSubmit)="respond()"
    >
      @if (s["logo"] != null) {
        <div uioAuthFormLogo class="parity-slot" data-slot="logo">{{ s["logo"] }}</div>
      }
      @if (s["media"] != null) {
        <div uioAuthFormMedia class="parity-slot" data-slot="media">{{ s["media"] }}</div>
      }
      @if (s["providers"] != null) {
        <div uioAuthFormProviders class="parity-slot" data-slot="providers">
          {{ s["providers"] }}
        </div>
      }
      @if (s["terms"] != null) {
        <div uioAuthFormTerms class="parity-slot" data-slot="terms">{{ s["terms"] }}</div>
      }
      @if (s["errorMessage"] != null) {
        <div uioAuthFormErrorMessage class="parity-slot" data-slot="errorMessage">
          {{ s["errorMessage"] }}
        </div>
      }
      @if (s["successMessage"] != null) {
        <div uioAuthFormSuccessMessage class="parity-slot" data-slot="successMessage">
          {{ s["successMessage"] }}
        </div>
      }
    </section>
  `,
})
export class AuthFormFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
  protected readonly labels = AUTH_LABELS;

  /** The status `respond` answered a submit with, which wins over the case's from then on. */
  private readonly answered = signal<BlockAuthStatus | undefined>(undefined);

  /** Read at every render, so a case's `status` handed over later is followed, as in React. */
  protected status(): BlockAuthStatus {
    return this.answered() ?? this.p["status"] ?? "idle";
  }

  protected respond(): void {
    const answer = this.p["respond"];
    if (answer) this.answered.set(answer);
  }
}
