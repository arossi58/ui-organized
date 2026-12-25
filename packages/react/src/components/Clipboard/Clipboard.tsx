import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { clsx } from "clsx";
import { Button } from "../Button/index.js";
import { Icon } from "../Icon/Icon.js";
import {
  CONTROL_ICON_SIZE,
  clipboardStyles,
  clipboardTriggerLabel,
  type ControlSize,
} from "@ui-organized/core";
import {
  createCopyStatus,
  type CopyCallbacks,
  type CopyStatus,
} from "@ui-organized/core/clipboard";
import type { ClipboardProps } from "./Clipboard.types.js";
import "@ui-organized/core/components/Clipboard/Clipboard.css";
import { glyph } from "../../icons/glyph.js";

/** zag's `data-*` spelling: present and empty when true, absent when false. */
const flag = (on: boolean) => (on ? "" : undefined);

/**
 * The copy is this component's own, not Ark's Clipboard machine: that machine
 * enters its copied state on every press without waiting for the write, so a
 * refused copy read "Copied" and its rejection went unhandled. See
 * `@ui-organized/core/clipboard`.
 *
 * The markup is still Ark's, part for part: the same `data-scope`/`data-part`,
 * ids, `data-copied` on every part but the indicators, and the read-only input
 * zag renders, so the stylesheet and the other three libraries see no change.
 */
export function Clipboard({
  value,
  label,
  helperText,
  variant = "input",
  size = "md",
  copyLabel = "Copy",
  copiedLabel = "Copied",
  timeout,
  onStatusChange,
  onCopyError,
  className,
}: ClipboardProps) {
  const iconSize = CONTROL_ICON_SIZE[size as ControlSize];
  const id = `clip:${useId()}`;
  const [copied, setCopied] = useState(false);

  // Made in the effect, not during render, so StrictMode's second mount gets a
  // live one rather than the one its first unmount destroyed.
  const status = useRef<CopyStatus | null>(null);
  useEffect(() => {
    const created = createCopyStatus(setCopied);
    status.current = created;
    return () => created.destroy();
  }, []);

  const callbacks: CopyCallbacks = { timeout, onStatusChange, onCopyError };
  // Started from the press itself: the clipboard needs its user activation.
  const copy = (event: MouseEvent<HTMLElement>) =>
    void status.current?.copy(value, callbacks, event.currentTarget.ownerDocument);
  const state = { "data-scope": "clipboard", "data-copied": flag(copied) } as const;

  return (
    <div
      {...state}
      data-part="root"
      id={id}
      className={clsx(clipboardStyles({ size, variant }), className)}
    >
      {label && (
        <label
          {...state}
          data-part="label"
          htmlFor={`${id}:input`}
          id={`${id}:label`}
          className="field__label"
        >
          {label}
        </label>
      )}
      <div {...state} data-part="control" className="clipboard__control">
        {variant === "input" && (
          <input
            {...state}
            data-part="input"
            readOnly
            data-readonly="true"
            id={`${id}:input`}
            className="clipboard__input"
            value={value}
            // Focusing the value box selects it, so a keyboard user can copy it.
            onFocus={(event) => event.currentTarget.select()}
            onCopy={() => status.current?.copied(callbacks)}
          />
        )}
        {/* The trigger *is* the library Button, so it inherits every interactive token. */}
        <Button
          intent="secondary"
          size={size}
          type="button"
          {...state}
          data-part="trigger"
          // The accessible name is the visible label. See `clipboardTriggerLabel`.
          aria-label={clipboardTriggerLabel(copied, copyLabel, copiedLabel)}
          onClick={copy}
        >
          {/* Both the glyph and the word swap, each in its own indicator, as Ark
              renders them; `.clipboard__indicator` selects the glyph alone. */}
          <div data-scope="clipboard" data-part="indicator" className="clipboard__indicator">
            <Icon name={glyph(copied ? "check" : "copy")} size={iconSize} />
          </div>
          <div data-scope="clipboard" data-part="indicator">
            {copied ? copiedLabel : copyLabel}
          </div>
        </Button>
      </div>
      {helperText && <span className="field__description">{helperText}</span>}
    </div>
  );
}
