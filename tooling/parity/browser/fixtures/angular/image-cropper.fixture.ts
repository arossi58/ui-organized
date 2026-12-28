import { Component } from "@angular/core";
import { UioImageCropper, type ImageCropperAreaChange } from "@ui-organized/angular";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `zoom` and `defaultZoom` are one input: a `model()` is uncontrolled until
 * something binds it, so the controlled/uncontrolled fork React implements by
 * hand does not arise.
 *
 * `initialCrop` and `aspectRatio` are passed through `undefined` and all — both
 * mean "let the machine decide", and defaulting either here would replace a
 * derivation with a decision the scenario never made.
 *
 * `zoomChange` is handed to an `onZoomChange` prop when the scenario passes one,
 * which is how the other three are told what the zoom became; `areaChange` to
 * `onAreaChange`, as the other three call it, with the area and the function.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioImageCropper],
  template: `
    <div
      uioImageCropper
      [src]="p['src'] ?? ''"
      [alt]="p['alt'] ?? ''"
      [label]="p['label']"
      [helperText]="p['helperText']"
      [initialCrop]="p['initialCrop']"
      [aspectRatio]="p['aspectRatio']"
      [cropShape]="p['cropShape'] ?? 'rectangle'"
      [zoom]="p['zoom'] ?? p['defaultZoom'] ?? 1"
      [minZoom]="p['minZoom']"
      [maxZoom]="p['maxZoom']"
      [showGrid]="p['showGrid'] ?? true"
      [fixedCropArea]="!!p['fixedCropArea']"
      [size]="p['size'] ?? 'md'"
      [class]="p['class'] ?? ''"
      (zoomChange)="zoomed($event)"
      (areaChange)="areaChanged($event)"
    ></div>
  `,
})
export class ImageCropperFixture {
  protected readonly p = parityProps();

  protected zoomed(zoom: number): void {
    (this.p["onZoomChange"] as ((zoom: number) => void) | undefined)?.(zoom);
  }

  protected areaChanged({ area, getCroppedImage }: ImageCropperAreaChange): void {
    type OnAreaChange = (area: unknown, getCroppedImage: unknown) => void;
    (this.p["onAreaChange"] as OnAreaChange | undefined)?.(area, getCroppedImage);
  }
}
