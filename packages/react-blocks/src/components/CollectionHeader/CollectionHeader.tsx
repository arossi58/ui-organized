import { forwardRef, useId, useState } from "react";
import { SearchInput, SectionHeader, Tabs } from "@ui-organized/react";
import {
  COLLECTION_HEADER_ALL,
  blockCollectionHeaderStyles,
  collectionCategoryTab,
  collectionTabCategory,
  cx,
  resolveCollectionCategory,
} from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import type { CollectionHeaderProps } from "./CollectionHeader.types.js";

/**
 * The top of a listing page: its heading, one featured entry, and the
 * controls that narrow the list, a tab per category and a search box.
 *
 * It owns no list. The page puts its own under it and shares the state:
 * `category` and `query` in, `onCategoryChange` and `onQueryChange` out. So it
 * does no matching and draws no live region; the list block under it says how
 * many entries a change left.
 */
export const CollectionHeader = forwardRef<HTMLElement, CollectionHeaderProps>(
  function CollectionHeader(
    {
      eyebrow,
      title,
      description,
      actions,
      headingLevel = 1,
      align = "start",
      categories,
      allLabel,
      category,
      defaultCategory = null,
      onCategoryChange,
      search,
      query,
      defaultQuery = "",
      onQueryChange,
      featured,
      filterLabel = "Category",
      className,
      ...props
    },
    ref,
  ) {
    const titleId = useId();
    const hasTitle = title != null;
    const named = props["aria-label"] != null || props["aria-labelledby"] != null;

    const [ownCategory, setOwnCategory] = useState<string | null>(defaultCategory);
    const [ownQuery, setOwnQuery] = useState(defaultQuery);
    const chosen = categories
      ? resolveCollectionCategory(categories, category !== undefined ? category : ownCategory)
      : null;
    const searched = query ?? ownQuery;

    const chooseCategory = (next: string | null) => {
      if (next === chosen) return;
      if (category === undefined) setOwnCategory(next);
      onCategoryChange?.(next);
    };
    const changeQuery = (next: string) => {
      if (query === undefined) setOwnQuery(next);
      onQueryChange?.(next);
    };

    const controls = categories != null || search != null;

    return (
      <Section
        ref={ref}
        aria-labelledby={hasTitle && !named ? titleId : undefined}
        {...props}
        className={cx(blockCollectionHeaderStyles({ align }), className)}
      >
        <div className="block-collection-header__layout">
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
          {featured != null && <div className="block-collection-header__featured">{featured}</div>}
          {controls && (
            <div className="block-collection-header__controls">
              {categories != null && (
                <div
                  className="block-collection-header__filter"
                  role="group"
                  aria-label={filterLabel}
                >
                  <Tabs
                    tabs={[
                      { value: COLLECTION_HEADER_ALL, label: allLabel, content: null },
                      ...categories.map((entry, index) => ({
                        value: String(index),
                        label: entry.label,
                        content: null,
                      })),
                    ]}
                    value={collectionCategoryTab(categories, chosen)}
                    onValueChange={(next) =>
                      chooseCategory(collectionTabCategory(categories, next))
                    }
                  />
                </div>
              )}
              {search != null && (
                <div className="block-collection-header__search">
                  <SearchInput
                    aria-label={search.label ?? "Search"}
                    placeholder={search.placeholder}
                    value={searched}
                    onChange={(event) => changeQuery(event.target.value)}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </Section>
    );
  },
);
