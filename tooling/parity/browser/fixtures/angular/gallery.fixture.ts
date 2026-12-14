import { Component } from "@angular/core";
import { UioGallery, UioGalleryActions } from "@ui-organized/angular-blocks";
// The carousel's buttons and the lightbox's close button are glyphs, drawn from the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions` only): see block-slots.ts. Captions are strings.
 * `aria-label` goes on the host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioGallery, UioGalleryActions],
  template: `
    <section
      uioGallery
      [attr.aria-label]="p['aria-label']"
      [eyebrow]="p['eyebrow']"
      [title]="p['title']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [images]="p['images']"
      [variant]="p['variant'] ?? 'grid'"
      [columns]="p['columns'] ?? 3"
      [aspectRatio]="p['aspectRatio'] ?? 'landscape'"
      [align]="p['align'] ?? 'center'"
      [lightbox]="p['lightbox'] ?? false"
      [lightboxLabel]="p['lightboxLabel'] ?? 'Image viewer'"
      [label]="p['label'] ?? 'Gallery'"
      [tone]="p['tone'] ?? 'default'"
      [padding]="p['padding'] ?? 'md'"
      [width]="p['width'] ?? 'lg'"
    >
      @if (s["actions"] != null) {
        <div uioGalleryActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
    </section>
  `,
})
export class GalleryFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
}
