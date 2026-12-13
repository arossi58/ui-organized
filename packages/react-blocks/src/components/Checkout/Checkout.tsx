import { createElement, forwardRef, useId, useRef, useState, type FormEvent } from "react";
import { Alert, Button, RadioCardGroup, SectionHeader } from "@ui-organized/react";
import {
  CART_LABELS,
  CHECKOUT_LABELS,
  blockCheckoutStyles,
  checkoutChoiceLabel,
  checkoutInitialValues,
  checkoutSectionFields,
  checkoutSubmission,
  cx,
  filterCountLabel,
  firstInvalidCheckoutField,
  validateCheckout,
} from "@ui-organized/blocks-core";
import { useFieldErrors } from "../../internal/errors.js";
import { blockField } from "../../internal/field.js";
import { blockLink } from "../../internal/link.js";
import { OrderSummary } from "../../internal/order.js";
import { ProductPrice } from "../../internal/product.js";
import { Section } from "../Section/Section.js";
import type { CheckoutProps, CheckoutSection } from "./Checkout.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * A checkout: a form in titled groups, and the order it pays for beside or
 * over it.
 *
 * Each group is a fieldset of Contact's fields, of radio cards, or of the
 * caller's own content, which is where a payment provider's element goes: the
 * block draws no card field and takes no payment. It holds the values and
 * validates them when the form submits: each error shows under its control,
 * and focus moves to the first. It hands the caller the values only when every
 * control is valid, and the caller sets `status` as its request goes.
 */
export const Checkout = forwardRef<HTMLElement, CheckoutProps>(function Checkout(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 1,
    layout = "split",
    sections,
    values,
    defaultValues,
    onValuesChange,
    errors,
    messages,
    lines,
    summary,
    summaryTitle,
    summaryNote,
    submitLabel,
    status = "idle",
    errorMessage,
    onCheckoutSubmit,
    terms,
    lineQuantityLabel = CHECKOUT_LABELS.lineQuantity,
    choiceLabel = CHECKOUT_LABELS.choice,
    compareAtLabel = CART_LABELS.compareAt,
    priceLabel = CART_LABELS.price,
    renderLink,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const summaryId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const summaryLevel = (hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel) as Level;
  const busy = status === "submitting";
  const labels = { compareAtLabel, priceLabel };

  const [ownValues, setOwnValues] = useState(() => checkoutInitialValues(sections, defaultValues));
  // Every control has a value, whatever the caller's record holds.
  const current = checkoutInitialValues(sections, values ?? ownValues);

  const { shown, setOwn: setOwnErrors, answer } = useFieldErrors(errors);

  const change = (name: string, value: string) => {
    const next = { ...current, [name]: value };
    if (values === undefined) setOwnValues(next);
    onValuesChange?.(next);
    answer(name);
  };

  const form = useRef<HTMLFormElement>(null);
  const focusControl = (name: string) => {
    const cell = [
      ...(form.current?.querySelectorAll<HTMLElement>("[data-checkout-field]") ?? []),
    ].find((el) => el.dataset.checkoutField === name);
    cell
      ?.querySelector<HTMLElement>(
        '.field__control, .select-field__trigger, input[type="radio"]:not(:disabled)',
      )
      ?.focus();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const found = validateCheckout(sections, current, messages);
    setOwnErrors(found);
    const first = firstInvalidCheckoutField(sections, found);
    if (first != null) {
      focusControl(first);
      return;
    }
    onCheckoutSubmit?.(checkoutSubmission(sections, current));
  };

  const group = (section: CheckoutSection, index: number) => {
    if (section.fields != null) {
      return (
        <div className="block-checkout__fields">
          {checkoutSectionFields(sections, index).map((field) => (
            <div
              key={field.name}
              className={cx(
                "block-checkout__field",
                `block-checkout__field--${field.width === "half" ? "half" : "full"}`,
              )}
              data-checkout-field={field.name}
            >
              {blockField(field, {
                value: current[field.name] ?? "",
                error: shown[field.name],
                onValueChange: (value) => change(field.name, value),
              })}
            </div>
          ))}
        </div>
      );
    }
    if (section.choices != null) {
      const name = section.name;
      return (
        <div className="block-checkout__choices" data-checkout-field={name}>
          <RadioCardGroup
            name={name}
            options={section.choices.map((choice) => ({
              value: choice.value,
              label: checkoutChoiceLabel(choice, choiceLabel),
              description: choice.description,
              disabled: choice.disabled,
            }))}
            value={current[name] ?? ""}
            onValueChange={(value) => change(name, value)}
            error={shown[name]}
          />
        </div>
      );
    }
    return <div className="block-checkout__content">{section.content}</div>;
  };

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockCheckoutStyles({ layout }), className)}
    >
      <div className="block-checkout__layout">
        {hasTitle && (
          <SectionHeader
            size="lg"
            eyebrow={eyebrow}
            title={<span id={titleId}>{title}</span>}
            description={description}
            actions={actions}
            headingLevel={headingLevel}
          />
        )}
        <div className="block-checkout__body">
          <div className="block-checkout__summary" role="group" aria-labelledby={summaryId}>
            {createElement(
              `h${summaryLevel}`,
              {
                id: summaryId,
                className: "block-checkout__summary-title text-strong-heading-small",
              },
              summaryTitle,
            )}
            {lines != null && lines.length > 0 && (
              <ul className="block-checkout__lines">
                {lines.map((line) => (
                  <li key={line.id} className="block-checkout__line">
                    {line.image != null && (
                      <div className="block-checkout__media">
                        <img
                          className="block-checkout__image"
                          src={line.image.src}
                          alt={line.image.alt}
                          width={line.image.width}
                          height={line.image.height}
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    )}
                    <div className="block-checkout__text">
                      <p className="block-checkout__line-title text-emphasis-body-medium">
                        {line.href != null
                          ? blockLink({ label: line.title, href: line.href }, renderLink, {
                              className: "block-checkout__link",
                            })
                          : line.title}
                      </p>
                      {line.description != null && (
                        <p className="block-checkout__line-description text-default-body-small">
                          {line.description}
                        </p>
                      )}
                      <p className="block-checkout__line-quantity text-default-body-small">
                        {filterCountLabel(lineQuantityLabel, line.quantity)}
                      </p>
                      {line.note != null && (
                        <p className="block-checkout__line-note text-default-body-small">
                          {line.note}
                        </p>
                      )}
                    </div>
                    {line.total != null ? (
                      <p className="block-checkout__money text-emphasis-body-medium">
                        {line.total}
                      </p>
                    ) : (
                      <ProductPrice
                        price={line.price}
                        size="sm"
                        className="block-checkout__money text-emphasis-body-medium"
                        {...labels}
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}
            {summaryNote != null && (
              <div className="block-checkout__summary-note">{summaryNote}</div>
            )}
            <OrderSummary summary={summary} />
          </div>
          <form ref={form} className="block-checkout__form" noValidate onSubmit={submit}>
            {sections.map((section, index) => (
              <fieldset
                key={section.id}
                className="block-checkout__section"
                data-checkout-section={section.id}
              >
                <legend className="block-checkout__legend text-strong-heading-small">
                  {section.title}
                </legend>
                {section.description != null && (
                  <p className="block-checkout__section-description text-default-body-medium">
                    {section.description}
                  </p>
                )}
                {group(section, index)}
              </fieldset>
            ))}
            {terms != null && <div className="block-checkout__terms">{terms}</div>}
            {status === "error" && errorMessage != null && (
              <div className="block-checkout__alert">
                <Alert variant="error">{errorMessage}</Alert>
              </div>
            )}
            <div className="block-checkout__submit">
              <Button type="submit" size="lg" loading={busy}>
                {submitLabel}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </Section>
  );
});
