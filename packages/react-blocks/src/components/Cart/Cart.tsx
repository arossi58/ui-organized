import {
  createElement,
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ForwardedRef,
  type ReactNode,
} from "react";
import {
  Button,
  NumberField,
  SectionHeader,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
  internalGlyph as glyph,
} from "@ui-organized/react";
import {
  CART_LABELS,
  blockCartStyles,
  cartLineMax,
  cartQuantity,
  cx,
  formatCartLabel,
  nextCartFocus,
} from "@ui-organized/blocks-core";
import { blockLink } from "../../internal/link.js";
import { OrderSummary } from "../../internal/order.js";
import { ProductPrice } from "../../internal/product.js";
import type { RenderLink } from "../../types.js";
import { textOf } from "../Integrations/text.js";
import { Section } from "../Section/Section.js";
import type { CartLine, CartProps } from "./Cart.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/** What the empty state's first tab stop may be. */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** The line's title as plain text: its `titleText`, or the words in its `title`. */
const lineTitle = (line: CartLine) => line.titleText ?? textOf(line.title);

/**
 * A line's quantity. The field holds what is being typed, which may be empty
 * or out of range for a moment, and reports only a quantity the line may take.
 * It returns to the line's own quantity when that changes, and when focus
 * leaves it holding something that isn't one.
 */
function Quantity({
  line,
  label,
  onQuantityChange,
}: {
  line: CartLine;
  label: string;
  onQuantityChange: ((id: string, quantity: number) => void) | undefined;
}) {
  const max = cartLineMax(line);
  const [draft, setDraft] = useState<number | null>(line.quantity);
  const [seen, setSeen] = useState(line.quantity);
  if (seen !== line.quantity) {
    setSeen(line.quantity);
    setDraft(line.quantity);
  }

  return (
    // Not a control: it hears the field inside it lose focus.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className="block-cart__quantity"
      onBlur={() => {
        if (cartQuantity(draft, max) == null) setDraft(line.quantity);
      }}
    >
      <NumberField
        label={label}
        size="sm"
        min={1}
        max={max}
        value={draft}
        onValueChange={(value) => {
          setDraft(value);
          const quantity = cartQuantity(value, max);
          if (quantity != null && quantity !== line.quantity) {
            onQuantityChange?.(line.id, quantity);
          }
        }}
      />
    </div>
  );
}

/**
 * A cart: its lines, each with a quantity field and a remove button, over the
 * order's sums and the button that goes to pay. In a Sheet from the edge, or
 * as a section of a page.
 *
 * The block holds no cart and does no sums. Every amount arrives as the text
 * to show, and a change is reported by the line's id for the caller to make:
 * `onLineQuantityChange`, `onLineRemove`. Once a removed line is gone, focus
 * moves to the next line's remove button, or to the empty state.
 */
export const Cart = forwardRef<HTMLElement, CartProps>(function Cart(
  {
    variant = "drawer",
    lines,
    summary,
    title,
    eyebrow,
    description,
    actions,
    headingLevel = 2,
    open,
    defaultOpen = false,
    onOpenChange,
    trigger,
    onLineQuantityChange,
    onLineRemove,
    quantityLabel = CART_LABELS.quantity,
    removeLabel = CART_LABELS.remove,
    compareAtLabel = CART_LABELS.compareAt,
    priceLabel = CART_LABELS.price,
    checkoutLabel,
    checkoutHref,
    onCheckout,
    checkingOut = false,
    continueLabel,
    continueHref,
    onContinue,
    empty,
    note,
    footer,
    statusLabel,
    renderLink,
    render,
    tone,
    padding,
    width,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const drawer = variant === "drawer";
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;

  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = open ?? ownOpen;
  const changeOpen = (next: boolean) => {
    if (open === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };

  // Where focus goes once a removed line has left `lines`: decided when the
  // button is pressed, while the line's neighbours are still known.
  const main = useRef<HTMLDivElement>(null);
  const emptyRegion = useRef<HTMLDivElement>(null);
  const pending = useRef<{ removed: string; next: string | null } | null>(null);
  useEffect(() => {
    const move = pending.current;
    if (move == null || lines.some((line) => line.id === move.removed)) return;
    pending.current = null;
    const buttons = [
      ...(main.current?.querySelectorAll<HTMLElement>("[data-cart-line] .block-cart__remove") ??
        []),
    ];
    const target =
      buttons.find(
        (button) => button.closest<HTMLElement>("[data-cart-line]")?.dataset.cartLine === move.next,
      ) ?? buttons[0];
    if (target != null) {
      target.focus();
      return;
    }
    const region = emptyRegion.current;
    (region?.querySelector<HTMLElement>(FOCUSABLE) ?? region)?.focus();
  }, [lines]);

  const remove = (id: string) => {
    pending.current = { removed: id, next: nextCartFocus(lines, id) };
    onLineRemove?.(id);
  };

  // A drawer's lines sit under the Sheet's h2; a page's, a level below its heading.
  const lineLevel = (drawer ? 3 : Math.min(headingLevel + 1, 6)) as Level;
  const labels = { compareAtLabel, priceLabel };

  const body: ReactNode = (
    <>
      {lines.length > 0 ? (
        <>
          <div ref={main} className="block-cart__main">
            <ul className="block-cart__lines">
              {lines.map((line) => (
                <Line
                  key={line.id}
                  line={line}
                  level={lineLevel}
                  quantityLabel={quantityLabel}
                  removeLabel={removeLabel}
                  labels={labels}
                  renderLink={renderLink}
                  onQuantityChange={onLineQuantityChange}
                  onRemove={remove}
                />
              ))}
            </ul>
          </div>
          <div className="block-cart__aside">
            {note != null && <div className="block-cart__note-slot">{note}</div>}
            {summary != null && <OrderSummary summary={summary} />}
            <div className="block-cart__actions">
              {checkoutHref != null ? (
                blockLink(
                  { label: checkoutLabel, href: checkoutHref, onClick: onCheckout },
                  renderLink,
                  { intent: "primary", loading: checkingOut, className: "block-cart__checkout" },
                )
              ) : (
                <Button
                  className="block-cart__checkout"
                  loading={checkingOut}
                  onClick={() => onCheckout?.()}
                >
                  {checkoutLabel}
                </Button>
              )}
              {continueLabel != null &&
                (continueHref != null ? (
                  blockLink(
                    { label: continueLabel, href: continueHref, onClick: onContinue },
                    renderLink,
                    { intent: "secondary", className: "block-cart__continue" },
                  )
                ) : (
                  <Button
                    intent="secondary"
                    className="block-cart__continue"
                    onClick={() => {
                      if (drawer) changeOpen(false);
                      onContinue?.();
                    }}
                  >
                    {continueLabel}
                  </Button>
                ))}
            </div>
            {footer != null && <div className="block-cart__footer">{footer}</div>}
          </div>
        </>
      ) : (
        <div ref={emptyRegion} className="block-cart__empty" tabIndex={-1}>
          {empty}
        </div>
      )}
      <p className="block-cart__status" role="status">
        {statusLabel}
      </p>
    </>
  );

  if (drawer) {
    return (
      <Sheet open={isOpen} onOpenChange={changeOpen}>
        {trigger != null && <SheetTrigger render={trigger} />}
        {isOpen && (
          <SheetContent
            side="end"
            size="md"
            {...props}
            className={cx(blockCartStyles({ variant }), className)}
          >
            <div
              ref={(el) => assign(ref, el?.parentElement ?? null)}
              className="block-cart__header"
            >
              <SheetTitle>{title}</SheetTitle>
              {description != null && <SheetDescription>{description}</SheetDescription>}
            </div>
            {body}
          </SheetContent>
        )}
      </Sheet>
    );
  }

  return (
    <Section
      ref={ref}
      aria-labelledby={named ? undefined : titleId}
      {...props}
      tone={tone}
      padding={padding}
      width={width}
      render={render}
      className={cx(blockCartStyles({ variant }), className)}
    >
      <div className="block-cart__layout">
        <SectionHeader
          size="lg"
          eyebrow={eyebrow}
          title={<span id={titleId}>{title}</span>}
          description={description}
          actions={actions}
          headingLevel={headingLevel}
        />
        <div className="block-cart__body">{body}</div>
      </div>
    </Section>
  );
});

/** Hand the Sheet's popup to the caller's ref: SheetContent takes none of its own. */
function assign(ref: ForwardedRef<HTMLElement>, el: HTMLElement | null) {
  if (typeof ref === "function") ref(el);
  else if (ref != null) ref.current = el;
}

/** One line: the picture, the title and what was chosen, the money, and the two controls. */
function Line({
  line,
  level,
  quantityLabel,
  removeLabel,
  labels,
  renderLink,
  onQuantityChange,
  onRemove,
}: {
  line: CartLine;
  level: Level;
  quantityLabel: string;
  removeLabel: string;
  labels: { compareAtLabel: string; priceLabel: string };
  renderLink: RenderLink | undefined;
  onQuantityChange: ((id: string, quantity: number) => void) | undefined;
  onRemove: (id: string) => void;
}) {
  const text = lineTitle(line);
  return (
    <li className="block-cart__line" data-cart-line={line.id}>
      {line.image != null && (
        <div className="block-cart__media">
          <img
            className="block-cart__image"
            src={line.image.src}
            alt={line.image.alt}
            width={line.image.width}
            height={line.image.height}
            loading="lazy"
            decoding="async"
          />
        </div>
      )}
      <div className="block-cart__text">
        {createElement(
          `h${level}`,
          { className: "block-cart__title text-emphasis-body-medium" },
          line.href != null
            ? blockLink({ label: line.title, href: line.href }, renderLink, {
                className: "block-cart__link",
              })
            : line.title,
        )}
        {line.description != null && (
          <p className="block-cart__description text-default-body-small">{line.description}</p>
        )}
        {line.note != null && (
          <p className="block-cart__note text-default-body-small">{line.note}</p>
        )}
      </div>
      {line.total != null && (
        <ProductPrice
          price={line.price}
          size="sm"
          className="block-cart__unit text-default-body-medium"
          {...labels}
        />
      )}
      <div className="block-cart__controls">
        <Quantity
          line={line}
          label={formatCartLabel(quantityLabel, { title: text })}
          onQuantityChange={onQuantityChange}
        />
        <Button
          intent="ghost"
          size="sm"
          icon={glyph("trash")}
          aria-label={formatCartLabel(removeLabel, { title: text })}
          className="block-cart__remove"
          onClick={() => onRemove(line.id)}
        />
      </div>
      {line.total != null ? (
        <p className="block-cart__money text-emphasis-body-medium">{line.total}</p>
      ) : (
        <ProductPrice
          price={line.price}
          size="sm"
          className="block-cart__money text-emphasis-body-medium"
          {...labels}
        />
      )}
    </li>
  );
}
