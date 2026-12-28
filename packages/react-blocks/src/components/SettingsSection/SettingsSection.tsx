import { createElement, forwardRef, useId, useRef, type FormEvent, type ReactNode } from "react";
import { Button, Card } from "@ui-organized/react";
import {
  blockSettingsSectionStyles,
  cx,
  settingsCanSave,
  settingsFocusFallback,
  settingsHasSave,
  settingsInCard,
  settingsResetDisabled,
  settingsSaveDisabled,
  settingsSaving,
  settingsStatusLines,
} from "@ui-organized/blocks-core";
import { useFocusFallback } from "../../internal/focus.js";
import { renderHost, useHostRef } from "../../internal/host.js";
import type { SettingsSectionProps } from "./SettingsSection.types.js";

/**
 * One titled group of settings: a heading and a line of context beside or
 * above the caller's controls, and a footer that knows whether there are
 * unsaved changes.
 *
 * The block draws no fields and saves nothing. The caller says where the save
 * is with `status`, and hears a press of save through `onSettingsSave`.
 *
 * Not a section band: it has no tone, padding or width of its own, and sits
 * in whatever column the page gives it.
 */
export const SettingsSection = forwardRef<HTMLElement, SettingsSectionProps>(
  function SettingsSection(
    {
      title,
      description,
      headingLevel = 2,
      actions,
      variant = "default",
      layout = "side",
      children,
      status = "idle",
      saveLabel,
      onSettingsSave,
      resetLabel,
      onSettingsReset,
      statusMessages,
      form = false,
      footer,
      render,
      className,
      ...props
    },
    ref,
  ) {
    const titleId = useId();
    const named = props["aria-label"] != null || props["aria-labelledby"] != null;
    const saves = settingsHasSave(variant, saveLabel != null);
    const lines = settingsStatusLines(status, statusMessages);
    const root = useRef<HTMLElement | null>(null);
    const setRoot = useHostRef(root, ref);
    // Reset disables itself once the caller has put the values back (`idle`),
    // with focus still on it: focus goes to the section's first control.
    useFocusFallback(root, settingsFocusFallback);

    const save = () => {
      if (settingsCanSave(status)) onSettingsSave?.();
    };
    const submit = (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      save();
    };

    const main: ReactNode = (
      <>
        {children != null && <div className="block-settings-section__controls">{children}</div>}
        {(saves || footer != null) && (
          <div className="block-settings-section__footer">
            <div className="block-settings-section__note">
              {footer != null && (
                <div className="block-settings-section__footer-content text-default-body-small">
                  {footer}
                </div>
              )}
              {saves && (
                <>
                  {/* Both are there from the start and empty until they have a
                      line, so the line is announced when it arrives. */}
                  <p
                    className="block-settings-section__status text-default-body-small"
                    role="status"
                  >
                    {lines.polite}
                  </p>
                  <p
                    className="block-settings-section__status block-settings-section__status--error text-default-body-small"
                    role="alert"
                  >
                    {lines.assertive}
                  </p>
                </>
              )}
            </div>
            {saves && (
              <div className="block-settings-section__buttons">
                {resetLabel != null && (
                  <Button
                    type="button"
                    intent="secondary"
                    disabled={settingsResetDisabled(status)}
                    onClick={() => onSettingsReset?.()}
                  >
                    {resetLabel}
                  </Button>
                )}
                <Button
                  type={form ? "submit" : "button"}
                  disabled={settingsSaveDisabled(status)}
                  loading={settingsSaving(status)}
                  onClick={form ? undefined : save}
                >
                  {saveLabel}
                </Button>
              </div>
            )}
          </div>
        )}
      </>
    );

    const content = (
      <>
        <div className="block-settings-section__header">
          <div className="block-settings-section__heading">
            {createElement(
              `h${headingLevel}`,
              { id: titleId, className: "block-settings-section__title text-strong-heading-small" },
              title,
            )}
            {description != null && (
              <p className="block-settings-section__description text-default-body-medium">
                {description}
              </p>
            )}
          </div>
          {actions != null && <div className="block-settings-section__actions">{actions}</div>}
        </div>
        {form ? (
          <form className="block-settings-section__main" noValidate onSubmit={submit}>
            {main}
          </form>
        ) : (
          <div className="block-settings-section__main">{main}</div>
        )}
      </>
    );

    return renderHost(
      "section",
      render,
      {
        "aria-labelledby": named ? undefined : titleId,
        ...props,
        className: cx(blockSettingsSectionStyles({ variant, layout }), className),
        ref: setRoot as never,
      },
      settingsInCard(variant) ? (
        <Card padding="none" className="block-settings-section__layout">
          {content}
        </Card>
      ) : (
        <div className="block-settings-section__layout">{content}</div>
      ),
    );
  },
);
