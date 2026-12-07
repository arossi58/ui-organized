import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type * as React from "react";
import { clsx } from "clsx";
import {
  PROMPT_INPUT_DEFAULTS,
  canSubmitPrompt,
  isPromptBusy,
  isPromptSubmitKey,
  pressFocusesPrompt,
  promptInputStyles,
} from "@ui-organized/core";
import { autosize, type Autosize } from "@ui-organized/core/chat";
import { Button } from "../Button/Button.js";
import { glyph } from "../../icons/glyph.js";
import { forwardRefNamed } from "../../utils/forwardRefNamed.js";
import { useComposedRefs } from "../../utils/composeRefs.js";
import { useFocusModality } from "../../utils/useFocusModality.js";
import type { PromptInputProps } from "./PromptInput.types.js";
import "@ui-organized/core/components/PromptInput/PromptInput.css";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const SEND = /* @__PURE__ */ glyph("arrow-up");
const STOP = /* @__PURE__ */ glyph("stop");

/**
 * A chat composer. The textarea grows with its text; Enter sends and
 * Shift+Enter adds a line; while a reply is on its way the send button stops
 * it. `ref` reaches the `<textarea>`.
 */
export const PromptInput = /* @__PURE__ */ forwardRefNamed<HTMLTextAreaElement, PromptInputProps>(
  "PromptInput",
  function PromptInput(
    {
      value: valueProp,
      defaultValue = "",
      onValueChange,
      onSubmit,
      onStop,
      status = "ready",
      label = PROMPT_INPUT_DEFAULTS.label,
      placeholder,
      name,
      maxRows,
      submitLabel = PROMPT_INPUT_DEFAULTS.submitLabel,
      stopLabel = PROMPT_INPUT_DEFAULTS.stopLabel,
      disabled = false,
      attachments,
      tools,
      className,
      style,
      onMouseDown,
      ...props
    },
    ref,
  ) {
    useFocusModality();
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const textareaRefs = useComposedRefs(textareaRef, ref);
    const sizerRef = useRef<Autosize | null>(null);
    const [inner, setInner] = useState(defaultValue);
    const controlled = valueProp !== undefined;
    const value = controlled ? valueProp : inner;
    const busy = isPromptBusy(status);
    // Nothing to send: the button looks disabled, but with `aria-disabled` rather
    // than `disabled`, so a reader on Stop keeps their focus when the reply ends
    // and it turns back into an empty Send. `submit` ignores the press.
    const empty = !disabled && !busy && !canSubmitPrompt(value, status);

    const setValue = (next: string) => {
      if (!controlled) setInner(next);
      onValueChange?.(next);
    };

    useIsomorphicLayoutEffect(() => {
      const sizer = autosize(textareaRef.current!);
      sizerRef.current = sizer;
      return () => {
        sizer.destroy();
        sizerRef.current = null;
      };
    }, []);

    // A value set from code (cleared after sending, or controlled) fires no
    // `input` event: measure it before it's painted.
    useIsomorphicLayoutEffect(() => {
      sizerRef.current?.update();
    }, [value, maxRows]);

    const submit = () => {
      if (!canSubmitPrompt(value, status, disabled)) return;
      onSubmit?.(value);
      setValue("");
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (!isPromptSubmitKey(event.nativeEvent)) return;
      // Enter never adds a line here, even when there's nothing it can send.
      event.preventDefault();
      submit();
    };

    const handleMouseDown = (event: React.MouseEvent<HTMLFormElement>) => {
      onMouseDown?.(event);
      if (event.defaultPrevented || disabled || !pressFocusesPrompt(event.target)) return;
      event.preventDefault();
      textareaRef.current?.focus();
    };

    return (
      <form
        className={clsx(promptInputStyles(), className)}
        data-status={status}
        data-disabled={disabled || undefined}
        style={
          maxRows === undefined
            ? style
            : ({ ...style, "--prompt-input-max-rows": maxRows } as React.CSSProperties)
        }
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        onMouseDown={handleMouseDown}
        {...props}
      >
        {attachments != null && attachments !== false && (
          <div className="prompt-input__attachments">{attachments}</div>
        )}
        <textarea
          ref={textareaRefs}
          className="prompt-input__textarea"
          aria-label={label}
          placeholder={placeholder}
          name={name}
          rows={1}
          enterKeyHint="send"
          disabled={disabled}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <div className="prompt-input__footer">
          {tools != null && tools !== false && <div className="prompt-input__tools">{tools}</div>}
          {/* One button that changes role, so focus stays on it when sending turns it into Stop. */}
          <Button
            className="prompt-input__submit"
            type={busy ? "button" : "submit"}
            size="sm"
            icon={busy ? STOP : SEND}
            aria-label={busy ? stopLabel : submitLabel}
            disabled={disabled}
            aria-disabled={empty || undefined}
            data-disabled={empty || undefined}
            onClick={busy ? onStop : undefined}
          />
        </div>
      </form>
    );
  },
);
