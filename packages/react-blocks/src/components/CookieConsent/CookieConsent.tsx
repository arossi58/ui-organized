import { forwardRef, useEffect, useRef, useState, type ReactNode } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  Switch,
} from "@ui-organized/react";
import {
  blockCookieConsentStyles,
  consentAll,
  consentDefaults,
  consentEquals,
  consentToggle,
  cx,
  hasOptionalConsent,
  returnGalleryFocus,
} from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import type { Consent, ConsentSource, CookieConsentProps } from "./CookieConsent.types.js";

/**
 * Asks a visitor which cookies a site may set: a strip that doesn't block the
 * page, with the switches behind its customize button, or a modal dialog with
 * the switches in it.
 *
 * Reject and accept are the same Button at the same size, in two equal
 * columns, so refusing is never harder than agreeing. A required category's
 * switch is on and disabled. The block holds the switches' state, hands every
 * choice to `onConsentSave` and then closes itself; it sets no cookie and
 * stores nothing, which is the caller's. Closed, it renders nothing. An open
 * banner's server markup is the banner itself; the `dialog` variant renders
 * once the page has loaded.
 */
export const CookieConsent = forwardRef<HTMLElement, CookieConsentProps>(function CookieConsent(
  {
    variant = "banner",
    open,
    defaultOpen = true,
    onOpenChange,
    title,
    message,
    categories,
    consent,
    defaultConsent,
    onConsentChange,
    onConsentSave,
    acceptLabel,
    rejectLabel,
    customizeLabel,
    saveLabel,
    preferencesTitle,
    regionLabel = "Cookie consent",
    render,
    className,
    ...props
  },
  ref,
) {
  const [openState, setOpenState] = useState(defaultOpen);
  const [consentState, setConsentState] = useState<Consent | undefined>(defaultConsent);
  // The banner's preferences dialog: whether it is open, its customize button,
  // and what had focus when it opened (the button, or in Safari, which never
  // focuses a clicked button, whatever had it before).
  const [customizing, setCustomizing] = useState(false);
  const customize = useRef<HTMLButtonElement>(null);
  const focused = useRef<Element | null>(null);
  const cancelFocus = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => cancelFocus.current?.(), []);
  // The `dialog` variant waits for the page: a modal dialog can't trap focus
  // or hide the page behind it in server markup, so the server renders none.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!(open ?? openState)) return null;
  if (variant === "dialog" && !mounted) return null;

  const current = consentDefaults(categories, consent ?? consentState);
  const optional = hasOptionalConsent(categories);
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;

  const change = (next: Consent) => {
    if (consent === undefined) setConsentState(next);
    onConsentChange?.(next);
  };

  const save = (source: ConsentSource) => {
    const next = source === "save" ? current : consentAll(categories, source === "accept");
    if (!consentEquals(categories, next, current)) change(next);
    onConsentSave?.(next, source);
    cancelFocus.current?.();
    setCustomizing(false);
    if (open === undefined) setOpenState(false);
    onOpenChange?.(false);
  };

  const openPreferences = (button: HTMLButtonElement) => {
    cancelFocus.current?.();
    focused.current = button.ownerDocument.activeElement;
    setCustomizing(true);
  };

  // Closed without saving: back to the banner, focus on the customize button.
  const closePreferences = () => {
    setCustomizing(false);
    const target = customize.current;
    if (target) cancelFocus.current = returnGalleryFocus(target, [target, focused.current]);
  };

  const list = categories.length > 0 && (
    <ul className="block-cookie-consent__categories">
      {categories.map((category) => (
        <li key={category.id} className="block-cookie-consent__category">
          <Switch
            label={category.label}
            checked={current[category.id] === true}
            disabled={category.required === true}
            onCheckedChange={(allowed) =>
              change(consentToggle(categories, current, category.id, allowed))
            }
          />
          {category.description != null && (
            <p className="block-cookie-consent__category-description text-default-body-small">
              {category.description}
            </p>
          )}
        </li>
      ))}
    </ul>
  );

  // The same Button twice, in two equal columns.
  const choices = (
    <div className="block-cookie-consent__choices">
      <Button intent="primary" onClick={() => save("reject")}>
        {rejectLabel}
      </Button>
      <Button intent="primary" onClick={() => save("accept")}>
        {acceptLabel}
      </Button>
    </div>
  );

  if (variant === "dialog") {
    const hasTitle = title != null;
    return (
      // Controlled and never told to close: Escape and a click outside ask,
      // and nothing answers. Only a choice closes it.
      <Dialog open>
        <DialogContent
          showClose={false}
          className="block-cookie-consent__dialog"
          aria-label={hasTitle ? undefined : regionLabel}
        >
          {renderHost(
            "div",
            render,
            {
              ...props,
              className: cx(blockCookieConsentStyles({ variant }), className),
              ref: ref as never,
            },
            <>
              <div className="block-cookie-consent__text">
                {hasTitle && (
                  <DialogTitle className="block-cookie-consent__title">{title}</DialogTitle>
                )}
                <DialogDescription className="block-cookie-consent__message">
                  {message}
                </DialogDescription>
              </div>
              {list}
              <DialogFooter className="block-cookie-consent__actions">
                {optional && saveLabel != null && (
                  <Button
                    intent="tertiary"
                    className="block-cookie-consent__more"
                    onClick={() => save("save")}
                  >
                    {saveLabel}
                  </Button>
                )}
                {choices}
              </DialogFooter>
            </>,
          )}
        </DialogContent>
      </Dialog>
    );
  }

  const preferences: ReactNode = customizing && optional && (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) closePreferences();
      }}
    >
      <DialogContent
        className="block-cookie-consent__dialog block-cookie-consent__preferences"
        aria-label={preferencesTitle != null ? undefined : regionLabel}
      >
        {preferencesTitle != null && <DialogTitle>{preferencesTitle}</DialogTitle>}
        {list}
        <DialogFooter className="block-cookie-consent__actions">
          <Button intent="primary" onClick={() => save("save")}>
            {saveLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  return renderHost(
    "div",
    render,
    {
      ...props,
      role: "region",
      "aria-label": named ? props["aria-label"] : regionLabel,
      className: cx(blockCookieConsentStyles({ variant }), className),
      ref: ref as never,
    },
    <>
      <div className="block-cookie-consent__panel">
        <div className="block-cookie-consent__layout">
          <div className="block-cookie-consent__text">
            {title != null && (
              <p className="block-cookie-consent__title text-strong-body-large">{title}</p>
            )}
            <div className="block-cookie-consent__message text-default-body-medium">{message}</div>
          </div>
          <div className="block-cookie-consent__actions">
            {optional && customizeLabel != null && (
              <Button
                ref={customize}
                intent="tertiary"
                className="block-cookie-consent__more"
                aria-haspopup="dialog"
                onClick={(event) => openPreferences(event.currentTarget)}
              >
                {customizeLabel}
              </Button>
            )}
            {choices}
          </div>
        </div>
      </div>
      {preferences}
    </>,
  );
});
