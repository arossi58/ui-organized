import { Component } from "@angular/core";
import { UioTrace, UioTraceStep, UioTraceStepDetails } from "@ui-organized/angular";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/** `steps` is plain data; see cases/Trace.tsx. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioTrace, UioTraceStep, UioTraceStepDetails],
  template: `
    <ol uioTrace [attr.aria-label]="p['label'] ?? null">
      @for (step of p["steps"] ?? []; track $index) {
        <li
          uioTraceStep
          [title]="step.title"
          [status]="step.status ?? 'done'"
          [description]="step.description"
          [icon]="step.icon"
          [statusLabel]="step.statusLabel"
          [defaultOpen]="!!step.defaultOpen"
        >
          @if (step.details) {
            <ng-template uioTraceStepDetails>{{ step.details }}</ng-template>
          }
        </li>
      }
    </ol>
  `,
})
export class TraceFixture {
  protected readonly p = parityProps();
}
