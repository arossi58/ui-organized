import { forwardRef, useEffect, useId, useRef, useState } from "react";
import { SectionHeader, Tabs } from "@ui-organized/react";
import {
  blockPortfolioListStyles,
  blockPortfolioStyles,
  cx,
  filterPortfolio,
  integrationsResultsLabel,
  portfolioKey,
  resolveIntegrationsCategory,
} from "@ui-organized/blocks-core";
import { Entry } from "../BlogPosts/Entry.js";
import { Section } from "../Section/Section.js";
import type { PortfolioProps } from "./Portfolio.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/** The filter's first tab, which shows every category. Categories go by position. */
const ALL = "all";

/**
 * A heading over projects, in equal cells or a masonry, with a category
 * filter to narrow them.
 *
 * The projects are a list, and each is an article whose title is a heading
 * one level below the section's. A project with a link is one link, its
 * title, stretched over the whole card. The filter is a row of tabs, and the
 * chosen tab's panel holds the list; after it changes, a polite live region
 * says how many projects are left.
 */
export const Portfolio = forwardRef<HTMLElement, PortfolioProps>(function Portfolio(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    variant = "grid",
    columns = 3,
    aspectRatio = "landscape",
    align = "start",
    filter,
    noResults,
    category,
    defaultCategory = null,
    onCategoryChange,
    filterLabel = "Category",
    resultsLabel = "{count} results",
    renderLink,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  // One level under the section's title, or the section's own level without one.
  const itemLevel = (hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel) as Level;
  const categories = filter?.categories ?? [];

  const [ownCategory, setOwnCategory] = useState<string | null>(defaultCategory);
  // A category narrows the list only while the filter is shown.
  const chosen = filter
    ? resolveIntegrationsCategory(categories, category !== undefined ? category : ownCategory)
    : null;
  const shown = filterPortfolio(items, chosen);

  const chooseCategory = (next: string | null) => {
    if (next === chosen) return;
    if (category === undefined) setOwnCategory(next);
    onCategoryChange?.(next);
  };

  // Said after a change, never on the first render: the region starts empty,
  // so a server render and the first client render agree.
  const [announcement, setAnnouncement] = useState("");
  const lastChosen = useRef(chosen);
  useEffect(() => {
    if (lastChosen.current === chosen) return;
    lastChosen.current = chosen;
    setAnnouncement(integrationsResultsLabel(resultsLabel, shown.length));
  }, [chosen, resultsLabel, shown.length]);

  const list =
    shown.length > 0 ? (
      <ul className={blockPortfolioListStyles({ variant, columns })}>
        {shown.map((item) => (
          <li key={portfolioKey(item, items.indexOf(item))} className="block-portfolio__item">
            <Entry
              layout="stacked"
              level={itemLevel}
              image={item.image}
              tags={item.tags}
              tagsFirst={false}
              title={item.title}
              text={item.description}
              link={item}
              renderLink={renderLink}
            />
          </li>
        ))}
      </ul>
    ) : (
      noResults != null && <div className="block-portfolio__empty">{noResults}</div>
    );

  const selected =
    chosen == null ? ALL : String(categories.findIndex((entry) => entry.id === chosen));

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockPortfolioStyles({ variant, align, aspectRatio }), className)}
    >
      <div className="block-portfolio__layout">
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
        <div className="block-portfolio__body">
          {filter != null ? (
            <>
              <div className="block-portfolio__filter" role="group" aria-label={filterLabel}>
                <Tabs
                  className="block-portfolio__tabs"
                  value={selected}
                  onValueChange={(next) =>
                    chooseCategory(next === ALL ? null : (categories[Number(next)]?.id ?? null))
                  }
                  // Only the chosen tab's panel holds the list: the others are
                  // hidden, and stay empty.
                  tabs={[
                    { value: ALL, label: filter.allLabel },
                    ...categories.map((entry, index) => ({
                      value: String(index),
                      label: entry.label,
                    })),
                  ].map((tab) => ({ ...tab, content: tab.value === selected ? list : null }))}
                />
              </div>
              <p className="block-portfolio__status" role="status">
                {announcement}
              </p>
            </>
          ) : (
            list
          )}
        </div>
      </div>
    </Section>
  );
});
