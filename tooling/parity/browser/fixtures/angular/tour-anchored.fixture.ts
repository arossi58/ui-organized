import { Component, signal } from "@angular/core";
import { UioTour } from "@ui-organized/angular";
import { ANGULAR_ROOT } from "./parity-props.js";
import { TOUR_ANCHORED_STEPS } from "../tourAnchored.js";

/** See `fixtures/tourAnchored.ts`. */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioTour],
  template: `
    <button id="start" (click)="stepId.set('first')">Start</button>
    <div id="tour-first" class="parity-tour-target">First</div>
    <div class="parity-tour-spacer"></div>
    <div id="tour-second" class="parity-tour-target">Second</div>
    <div class="parity-tour-spacer"></div>
    <uio-tour [steps]="steps" [(stepId)]="stepId" />
  `,
})
export class TourAnchoredFixture {
  protected readonly steps = TOUR_ANCHORED_STEPS;
  protected readonly stepId = signal<string | null>(null);
}
