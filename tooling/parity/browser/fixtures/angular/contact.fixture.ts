import { Component, signal } from "@angular/core";
import { UioButton } from "@ui-organized/angular";
import {
  UioContact,
  UioContactActions,
  UioContactCaptcha,
  UioContactDialog,
  UioContactDialogTrigger,
  UioContactErrorMessage,
  UioContactMedia,
  UioContactNote,
  UioContactSuccessMessage,
} from "@ui-organized/angular-blocks";
// The methods' icons are names, resolved through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * Contact and ContactDialog. `slots` (`actions`, `media`, `captcha`, `note`,
 * `successMessage`, `errorMessage`): see block-slots.ts. Three props are the
 * fixture's (blockContact.ts): `dialog` picks ContactDialog, `trigger` is the
 * text of the library Button that opens it, wired the way the library's
 * Dialog trigger is, and `respond` plays the caller, setting `status` when
 * the block emits `contactSubmit`. `topic` and `open` are bound one way where
 * a case sets them. `aria-label` goes on the host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [
    UioButton,
    UioContact,
    UioContactActions,
    UioContactCaptcha,
    UioContactDialog,
    UioContactDialogTrigger,
    UioContactErrorMessage,
    UioContactMedia,
    UioContactNote,
    UioContactSuccessMessage,
  ],
  template: `
    @if (p["dialog"]) {
      @if (p["trigger"] != null) {
        <button uioButton [intent]="'secondary'" [uioContactDialogTrigger]="contact">
          {{ p["trigger"] }}
        </button>
      }
      <uio-contact-dialog
        #contact="uioContactDialog"
        [open]="p['open']"
        [defaultOpen]="p['defaultOpen'] ?? false"
        [title]="p['title']"
        [description]="p['description']"
        [fields]="p['fields']"
        [topics]="p['topics']"
        [topic]="p['topic']"
        [defaultTopic]="p['defaultTopic']"
        [submitLabel]="p['submitLabel']"
        [status]="status()"
        [successTitle]="p['successTitle']"
        [errorTitle]="p['errorTitle']"
        [errors]="p['errors']"
        [messages]="p['messages']"
        [honeypot]="p['honeypot']"
        (contactSubmit)="respond()"
      >
        @if (s["captcha"] != null) {
          <div uioContactCaptcha class="parity-slot" data-slot="captcha">{{ s["captcha"] }}</div>
        }
        @if (s["note"] != null) {
          <div uioContactNote class="parity-slot" data-slot="note">{{ s["note"] }}</div>
        }
        @if (s["successMessage"] != null) {
          <div uioContactSuccessMessage class="parity-slot" data-slot="successMessage">
            {{ s["successMessage"] }}
          </div>
        }
        @if (s["errorMessage"] != null) {
          <div uioContactErrorMessage class="parity-slot" data-slot="errorMessage">
            {{ s["errorMessage"] }}
          </div>
        }
      </uio-contact-dialog>
    } @else {
      <section
        uioContact
        [attr.aria-label]="p['aria-label']"
        [eyebrow]="p['eyebrow']"
        [title]="p['title']"
        [description]="p['description']"
        [headingLevel]="p['headingLevel'] ?? 2"
        [layout]="p['layout'] ?? 'split'"
        [align]="p['align']"
        [fields]="p['fields']"
        [topics]="p['topics']"
        [topic]="p['topic']"
        [defaultTopic]="p['defaultTopic']"
        [methods]="p['methods']"
        [submitLabel]="p['submitLabel']"
        [status]="status()"
        [successTitle]="p['successTitle']"
        [errorTitle]="p['errorTitle']"
        [errors]="p['errors']"
        [messages]="p['messages']"
        [honeypot]="p['honeypot']"
        [tone]="p['tone'] ?? 'default'"
        (contactSubmit)="respond()"
      >
        @if (s["actions"] != null) {
          <div uioContactActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
        }
        @if (s["media"] != null) {
          <div uioContactMedia class="parity-slot" data-slot="media">{{ s["media"] }}</div>
        }
        @if (s["captcha"] != null) {
          <div uioContactCaptcha class="parity-slot" data-slot="captcha">{{ s["captcha"] }}</div>
        }
        @if (s["note"] != null) {
          <div uioContactNote class="parity-slot" data-slot="note">{{ s["note"] }}</div>
        }
        @if (s["successMessage"] != null) {
          <div uioContactSuccessMessage class="parity-slot" data-slot="successMessage">
            {{ s["successMessage"] }}
          </div>
        }
        @if (s["errorMessage"] != null) {
          <div uioContactErrorMessage class="parity-slot" data-slot="errorMessage">
            {{ s["errorMessage"] }}
          </div>
        }
      </section>
    }
  `,
})
export class ContactFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
  /** The case's `status`, until the fixture answers a submission. */
  protected readonly status = signal(this.p["status"] ?? "idle");

  protected respond(): void {
    if (this.p["respond"] != null) this.status.set(this.p["respond"]);
  }
}
