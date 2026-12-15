import { Component, signal } from "@angular/core";
import {
  UioSettingsSection,
  UioSettingsSectionActions,
  UioSettingsSectionContent,
  UioSettingsSectionFooter,
} from "@ui-organized/angular-blocks";
import type { BlockSettingsStatus } from "@ui-organized/blocks-core";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `children`, `footer`): see block-slots.ts. `children` is
 * the content slot. `respond` and `input` are the fixture's
 * (blockSettingsSection.ts): `respond` plays the caller, setting `status` on
 * `settingsSave` and back to `idle` on `settingsReset`; `input` is a plain
 * text field as the content. `aria-label` goes on the host, where the block
 * reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [
    UioSettingsSection,
    UioSettingsSectionActions,
    UioSettingsSectionContent,
    UioSettingsSectionFooter,
  ],
  template: `
    <section
      uioSettingsSection
      [attr.aria-label]="p['aria-label']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [variant]="p['variant'] ?? 'default'"
      [layout]="p['layout'] ?? 'side'"
      [status]="status()"
      [saveLabel]="p['saveLabel']"
      [resetLabel]="p['resetLabel']"
      [statusMessages]="p['statusMessages']"
      [form]="p['form'] ?? false"
      (settingsSave)="save()"
      (settingsReset)="reset()"
    >
      @if (s["actions"] != null) {
        <div uioSettingsSectionActions class="parity-slot" data-slot="actions">
          {{ s["actions"] }}
        </div>
      }
      @if (p["input"] != null) {
        <input uioSettingsSectionContent class="parity-input" [attr.aria-label]="p['input']" />
      } @else if (s["children"] != null) {
        <div uioSettingsSectionContent class="parity-slot" data-slot="children">
          {{ s["children"] }}
        </div>
      }
      @if (s["footer"] != null) {
        <div uioSettingsSectionFooter class="parity-slot" data-slot="footer">
          {{ s["footer"] }}
        </div>
      }
    </section>
  `,
})
export class SettingsSectionFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);

  protected readonly status = signal<BlockSettingsStatus>(this.p["status"] ?? "idle");

  protected save(): void {
    const answer = this.p["respond"];
    if (answer) this.status.set(answer);
  }

  protected reset(): void {
    if (this.p["respond"]) this.status.set("idle");
  }
}
