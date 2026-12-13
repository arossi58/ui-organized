import { Component } from "@angular/core";
import { UioTeam, UioTeamActions, UioTeamInvite } from "@ui-organized/angular-blocks";
// The links' icons are names, resolved through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/** `slots` (`invite`): see block-slots.ts. `aria-label` goes on the host, where the block reads it. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioTeam, UioTeamActions, UioTeamInvite],
  template: `
    <section
      uioTeam
      [attr.aria-label]="p['aria-label']"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [members]="p['members']"
      [variant]="p['variant'] ?? 'grid'"
      [align]="p['align'] ?? 'center'"
      [columns]="p['columns']"
      [tone]="p['tone'] ?? 'default'"
    >
      @if (s["actions"] != null) {
        <div uioTeamActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["invite"] != null) {
        <div uioTeamInvite class="parity-slot" data-slot="invite">{{ s["invite"] }}</div>
      }
    </section>
  `,
})
export class TeamFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
