import { createElement, forwardRef, useId, type ReactNode } from "react";
import { Card, FeaturedIcon, SectionHeader } from "@ui-organized/react";
import { blockContactStyles, contactAlign, contactMethodKey, cx } from "@ui-organized/blocks-core";
import { blockLink } from "../../internal/link.js";
import type { RenderLink } from "../../types.js";
import { Section } from "../Section/Section.js";
import { ContactForm } from "./ContactForm.js";
import type { ContactMethod, ContactProps } from "./Contact.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/** One way to get in touch: its icon, what it is, a line about it, and the link itself. */
function Method({
  method,
  level,
  card,
  renderLink,
}: {
  method: ContactMethod;
  level: Level;
  card: boolean;
  renderLink: RenderLink | undefined;
}) {
  const parts = (
    <>
      {method.icon != null && (
        <FeaturedIcon
          className="block-contact__method-icon"
          icon={method.icon}
          size={card ? "lg" : "md"}
        />
      )}
      <div className="block-contact__method-text">
        {createElement(
          `h${level}`,
          { className: "block-contact__method-title text-strong-body-large" },
          method.title,
        )}
        {method.description != null && (
          <p className="block-contact__method-description text-default-body-medium">
            {method.description}
          </p>
        )}
        {method.action != null && (
          <div className="block-contact__method-action">
            {blockLink(method.action, renderLink, { intent: "link" })}
          </div>
        )}
      </div>
    </>
  );
  return (
    <li className="block-contact__method">
      {card ? (
        <Card padding="none" className="block-contact__card">
          {parts}
        </Card>
      ) : (
        parts
      )}
    </li>
  );
}

/**
 * A contact form with the other ways to get in touch: beside it, under it, or
 * as a row of cards over it.
 *
 * The block holds the form's values and validates them when it submits: each
 * error shows under its field, and focus moves to the first. It hands the
 * caller a submission only when every field is valid, and sends nothing
 * itself: the caller does, and sets `status` as it goes.
 */
export const Contact = forwardRef<HTMLElement, ContactProps>(function Contact(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    layout = "split",
    align: alignProp,
    fields,
    topics,
    topic,
    defaultTopic,
    onTopicChange,
    methods,
    submitLabel,
    status = "idle",
    successTitle,
    successMessage,
    errorTitle,
    errorMessage,
    onContactSubmit,
    errors,
    messages,
    honeypot,
    captcha,
    note,
    media,
    renderLink,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const align = contactAlign(layout, alignProp);
  const methodLevel = (hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel) as Level;

  const split = layout === "split";
  const list: ReactNode = methods != null && methods.length > 0 && (
    <ul className="block-contact__methods">
      {methods.map((method) => (
        <Method
          key={contactMethodKey(method)}
          method={method}
          level={methodLevel}
          card={layout === "cards"}
          renderLink={renderLink}
        />
      ))}
    </ul>
  );
  const sideMedia = split && media != null;

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockContactStyles({ layout, align }), className)}
    >
      <div className="block-contact__layout">
        {(hasTitle || (split && (list || sideMedia))) && (
          <div className="block-contact__intro">
            {hasTitle && (
              <SectionHeader
                size="lg"
                align={align}
                eyebrow={eyebrow}
                title={<span id={titleId}>{title}</span>}
                description={description}
                actions={actions}
                headingLevel={headingLevel}
              />
            )}
            {split && list}
            {sideMedia && <div className="block-contact__media">{media}</div>}
          </div>
        )}
        {layout === "cards" && list}
        {fields.length > 0 && (
          <div className="block-contact__panel">
            <ContactForm
              fields={fields}
              topics={topics}
              topic={topic}
              defaultTopic={defaultTopic}
              onTopicChange={onTopicChange}
              status={status}
              successTitle={successTitle}
              successMessage={successMessage}
              errorTitle={errorTitle}
              errorMessage={errorMessage}
              onContactSubmit={onContactSubmit}
              errors={errors}
              messages={messages}
              honeypot={honeypot}
              captcha={captcha}
              note={note}
              submitLabel={submitLabel}
            />
          </div>
        )}
        {layout === "stacked" && list}
      </div>
    </Section>
  );
});
