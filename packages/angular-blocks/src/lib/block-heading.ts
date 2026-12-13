import { Component, input } from "@angular/core";
import { UioSectionHeader } from "@ui-organized/angular";

/**
 * The library's SectionHeader with its title wrapped in `<span [id]>`, the id
 * a block's `aria-labelledby` names. Internal: not exported.
 *
 * React's blocks pass SectionHeader `title={<span id={titleId}>…</span>}`.
 * Angular's takes the title as a string, so it can't carry the span; this
 * extends it instead, keeping its inputs, host bindings and recipes, and
 * repeats its template with the span added. The parity cases compare the two,
 * so a change to SectionHeader's markup that isn't made here fails them.
 */
@Component({
  selector: "div[uioBlockHeading]",
  standalone: true,
  template: `
    <div class="section-header__heading">
      @if (eyebrow(); as text) {
        <p [class]="eyebrowClass()">{{ text }}</p>
      }
      @switch (headingLevel()) {
        @case (1) {
          <h1 [class]="titleClass()">
            <span [id]="titleId()">{{ title() }}</span>
          </h1>
        }
        @case (3) {
          <h3 [class]="titleClass()">
            <span [id]="titleId()">{{ title() }}</span>
          </h3>
        }
        @case (4) {
          <h4 [class]="titleClass()">
            <span [id]="titleId()">{{ title() }}</span>
          </h4>
        }
        @case (5) {
          <h5 [class]="titleClass()">
            <span [id]="titleId()">{{ title() }}</span>
          </h5>
        }
        @case (6) {
          <h6 [class]="titleClass()">
            <span [id]="titleId()">{{ title() }}</span>
          </h6>
        }
        @default {
          <h2 [class]="titleClass()">
            <span [id]="titleId()">{{ title() }}</span>
          </h2>
        }
      }
      @if (description(); as text) {
        <p [class]="descriptionClass()">{{ text }}</p>
      }
    </div>
    <ng-content select="[uioSectionHeaderActions]" />
  `,
})
export class BlockHeading extends UioSectionHeader {
  /** The id on the span around the title. */
  readonly titleId = input.required<string>();
}
