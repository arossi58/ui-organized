import { useRef } from "react";
import { SignaturePad as ArkSignaturePad, useSignaturePadContext } from "@ark-ui/react";
import { clsx } from "clsx";
import { Button } from "../Button/index.js";
import { FieldError } from "../FieldError/index.js";
import { OMIT_ARIA, signaturePadStyles } from "@ui-organized/core";
import type { SignaturePadProps } from "./SignaturePad.types.js";
import "@ui-organized/core/components/SignaturePad/SignaturePad.css";
import { glyph } from "../../icons/glyph.js";
import { MachineReset } from "../../utils/useFormReset.js";
import { reportableInput } from "../../utils/reportableInput.js";

const noop = () => {};

const DEFAULT_STROKE_WIDTH = 2;

export function SignaturePad({
  label,
  helperText,
  error,
  paths,
  defaultPaths,
  onDraw,
  onDrawEnd,
  strokeWidth = DEFAULT_STROKE_WIDTH,
  showGuide = true,
  showClear = true,
  clearLabel = "Clear",
  size = "md",
  variant,
  required,
  disabled,
  readOnly,
  name,
  className,
}: SignaturePadProps) {
  const isInvalid = !!error;
  const errorMessage = typeof error === "string" ? error : undefined;

  const rootRef = useRef<HTMLDivElement>(null);

  return (
    <ArkSignaturePad.Root
      ref={rootRef}
      className={clsx(signaturePadStyles({ size, variant }), className)}
      paths={paths}
      defaultPaths={defaultPaths}
      onDraw={onDraw && ((details) => onDraw(details.paths))}
      onDrawEnd={onDrawEnd && ((details) => onDrawEnd(details.paths, details.getDataUrl))}
      /* The ink is a canvas stroke in device pixels, so its width is a prop
         rather than CSS. Its color is themed — see SignaturePad.css. */
      drawing={{ size: strokeWidth }}
      required={required}
      disabled={disabled}
      readOnly={readOnly}
      name={name}
    >
      {label && (
        <ArkSignaturePad.Label className="field__label">
          {label}
          {required && <span className="field__required" aria-hidden="true" />}
        </ArkSignaturePad.Label>
      )}

      <ArkSignaturePad.Control className="signature-pad__control">
        {/* Ark's `Segment` renders the whole signature: it maps the machine's
            `paths` itself and appends the in-progress `currentPath`. So it is
            rendered ONCE.

            It used to be mapped over `api.paths`, which produced one `<svg>` per
            stroke, each drawing every stroke — N copies stacked exactly on top of
            one another — and the `path` prop Ark does not read was spread onto the
            `<svg>` as a stray attribute. It looked right, because the topmost copy
            is the correct one. */}
        <ArkSignaturePad.Segment className="signature-pad__segment" />
        {showGuide && <ArkSignaturePad.Guide className="signature-pad__guide" />}
      </ArkSignaturePad.Control>

      {showClear && (
        /* Named by its label. zag's "clear signature" replaced it, which failed
           WCAG 2.5.3 (label in name) once `clearLabel` was anything but "Clear".
           An empty label leaves the icon alone, and zag's name with it. */
        <ArkSignaturePad.ClearTrigger asChild aria-label={clearLabel ? OMIT_ARIA : undefined}>
          <Button intent="ghost" size={size} type="button" icon={glyph("refresh")}>
            {clearLabel}
          </Button>
        </ArkSignaturePad.ClearTrigger>
      )}

      {helperText && !isInvalid && <span className="field__description">{helperText}</span>}
      {isInvalid && errorMessage && <FieldError>{errorMessage}</FieldError>}
      {/* The hidden input requires an explicit value, and the machine offers two
          forms: the stroke paths, and a rasterised data URL from
          `getDataUrl` — which is async and so cannot feed a render-time prop.
          The paths are submitted instead: they are lossless, resolution
          independent, and deterministic. Reach for the PNG via `onDrawEnd`,
          whose details carry `getDataUrl`, when a raster is what the server
          wants. */}
      <ArkSignaturePad.Context>
        {/* Ark makes it read-only, which takes it out of validation, so
            `required` never blocked an empty pad; and `hidden`, which would
            block it with no message. Visually hidden and writable instead,
            with focus moving on to the pad. */}
        {(api) => (
          <ArkSignaturePad.HiddenInput
            value={api.paths.join(" ")}
            readOnly={false}
            onChange={noop}
            {...reportableInput("signature-pad", '[data-part="control"]')}
          />
        )}
      </ArkSignaturePad.Context>
      {/* A form reset clears the drawing, and the hidden input with it. */}
      <MachineReset
        useApi={useSignaturePadContext}
        root={rootRef}
        onReset={(api) => {
          if (!api.empty) api.clear();
        }}
      />
    </ArkSignaturePad.Root>
  );
}
