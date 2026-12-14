import { Component } from "@angular/core";
import { BlockSection } from "./block-section";

/**
 * A full-width band with a surface and a centred column. Every block is one,
 * and anything a block doesn't cover goes in one.
 *
 * Its inner column is a Container, so a Grid or any block-aware layout inside
 * it responds to the section's width, not the window's.
 *
 * The selector is the bare attribute, so the band can be any element: React's
 * `render={<footer />}` is `<footer uioSection>` here. A caller's own `class`
 * stays beside the section's.
 *
 * ```html
 * <section uioSection tone="subtle" padding="lg">
 *   <h2>Features</h2>
 * </section>
 * ```
 */
@Component({
  selector: "[uioSection]",
  standalone: true,
  template: `<div [class]="innerClass()"><ng-content /></div>`,
})
export class UioSection extends BlockSection {}
