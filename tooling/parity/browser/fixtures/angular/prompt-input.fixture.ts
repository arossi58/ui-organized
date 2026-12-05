import { Component } from "@angular/core";
import {
  UioPromptInput,
  UioPromptInputAttachments,
  UioPromptInputTools,
} from "@ui-organized/angular";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/** `tools` and `attachments` stand for projected content; see cases/PromptInput.tsx. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioPromptInput, UioPromptInputAttachments, UioPromptInputTools],
  template: `
    <form
      uioPromptInput
      [value]="p['value'] ?? ''"
      [status]="p['status'] ?? 'ready'"
      [label]="p['label'] ?? 'Message'"
      [placeholder]="p['placeholder']"
      [name]="p['name']"
      [maxRows]="p['maxRows']"
      [submitLabel]="p['submitLabel'] ?? 'Send'"
      [stopLabel]="p['stopLabel'] ?? 'Stop'"
      [disabled]="!!p['disabled']"
    >
      @if (p["attachments"]) {
        <div uioPromptInputAttachments><span>report.pdf</span></div>
      }
      @if (p["tools"]) {
        <div uioPromptInputTools><button type="button">Attach</button></div>
      }
    </form>
  `,
})
export class PromptInputFixture {
  protected readonly p = parityProps();
}
