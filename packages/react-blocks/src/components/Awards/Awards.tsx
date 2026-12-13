import { forwardRef, useId } from "react";
import { SectionHeader } from "@ui-organized/react";
import { awardsColumns, blockAwardsStyles, cx } from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import { blockLink } from "../../internal/link.js";
import type { AwardItem, AwardsProps } from "./Awards.types.js";

const key = (item: AwardItem, index: number) =>
  item.id ?? (typeof item.title === "string" ? item.title : String(index));

/**
 * A heading over the prizes and recognition a product has won: badges in a
 * grid, or a row each.
 *
 * The awards are a list. A badge is decoration beside the title and issuer
 * that say what it shows. An award with a link is one link, its title,
 * stretched over the whole award, so a click anywhere on it follows the link
 * and a screen reader hears the title as its name.
 */
export const Awards = forwardRef<HTMLElement, AwardsProps>(function Awards(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    variant = "grid",
    align = "center",
    columns,
    renderLink,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockAwardsStyles({ variant, align }), className)}
    >
      <div className="block-awards__layout">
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
        <ul
          className={cx(
            "block-awards__list",
            variant === "grid" &&
              `block-awards__list--cols-${columns ?? awardsColumns(items.length)}`,
          )}
        >
          {items.map((item, index) => {
            const linked = item.href != null || item.render != null;
            return (
              <li
                key={key(item, index)}
                className={cx("block-awards__item", linked && "block-awards__item--linked")}
              >
                {item.logo != null && (
                  <div className="block-awards__logo block-logo-cloud__logo" aria-hidden="true">
                    {item.logo}
                  </div>
                )}
                <div className="block-awards__text">
                  <p className="block-awards__title text-strong-body-large">
                    {linked
                      ? blockLink(
                          {
                            id: item.id,
                            label: item.title,
                            href: item.href,
                            render: item.render,
                            onClick: item.onClick,
                          },
                          renderLink,
                          { className: "block-awards__link" },
                        )
                      : item.title}
                  </p>
                  {item.issuer != null && (
                    <p className="block-awards__issuer text-default-body-medium">{item.issuer}</p>
                  )}
                </div>
                {item.year != null && (
                  <p className="block-awards__year text-default-body-medium">{item.year}</p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
});
