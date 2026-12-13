import {
  createElement,
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Card,
  FeaturedIcon,
  SearchInput,
  SectionHeader,
  SegmentedControl,
} from "@ui-organized/react";
import {
  blockGridStyles,
  blockIntegrationsStyles,
  cx,
  integrationMatches,
  integrationsColumns,
  integrationsResultsLabel,
  resolveIntegrationsCategory,
} from "@ui-organized/blocks-core";
import { blockLink } from "../../internal/link.js";
import { Section } from "../Section/Section.js";
import { textOf } from "./text.js";
import type { IntegrationItem, IntegrationsProps } from "./Integrations.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/** The filter's first option, which shows every category. Categories go by position. */
const ALL = "all";

const key = (item: IntegrationItem, index: number) =>
  item.id ?? (typeof item.name === "string" ? item.name : String(index));

/** The logo, or the icon in a FeaturedIcon. Decorative: the name beside it names it. */
function Mark({ item }: { item: IntegrationItem }): ReactNode {
  if (item.logo == null && item.icon == null) return null;
  return (
    <span className="block-integration__logo" aria-hidden="true">
      {item.logo ?? <FeaturedIcon icon={item.icon!} size="lg" />}
    </span>
  );
}

/**
 * The products something connects to, in tiles or cards, with a category
 * filter and a search box to narrow them.
 *
 * The integrations are a list. In `grid`, a tile with an action is one link
 * named by the integration's name; in `cards`, each name is a heading one level
 * below the section's, and the action is the card's link. After the filter or
 * the search changes, a polite live region says how many are left.
 */
export const Integrations = forwardRef<HTMLElement, IntegrationsProps>(function Integrations(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    variant = "grid",
    columns,
    align = "start",
    filter,
    search,
    noResults,
    category,
    defaultCategory = null,
    onCategoryChange,
    query,
    defaultQuery = "",
    onQueryChange,
    resultsLabel = "{count} results",
    filterLabel = "Category",
    renderLink,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const itemLevel = (hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel) as Level;
  const cols = integrationsColumns(variant, columns);
  const categories = filter?.categories ?? [];

  const [ownCategory, setOwnCategory] = useState<string | null>(defaultCategory);
  const [ownQuery, setOwnQuery] = useState(defaultQuery);
  // Each narrows the list only while its control is shown.
  const chosen = filter
    ? resolveIntegrationsCategory(categories, category !== undefined ? category : ownCategory)
    : null;
  const searched = search ? (query ?? ownQuery) : "";

  const shown = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) =>
      integrationMatches(
        {
          name: textOf(item.name),
          description: textOf(item.description),
          categories: item.categories,
        },
        { category: chosen, query: searched },
        categories,
      ),
    );

  const chooseCategory = (next: string | null) => {
    if (next === chosen) return;
    if (category === undefined) setOwnCategory(next);
    onCategoryChange?.(next);
  };
  const changeQuery = (next: string) => {
    if (query === undefined) setOwnQuery(next);
    onQueryChange?.(next);
  };

  // Said after a change, never on the first render: the region starts empty,
  // so a server render and the first client render agree.
  const [announcement, setAnnouncement] = useState("");
  const narrowedBy = `${chosen ?? ""}\n${searched}`;
  const lastNarrowedBy = useRef(narrowedBy);
  useEffect(() => {
    if (lastNarrowedBy.current === narrowedBy) return;
    lastNarrowedBy.current = narrowedBy;
    setAnnouncement(integrationsResultsLabel(resultsLabel, shown.length));
  }, [narrowedBy, resultsLabel, shown.length]);

  const controls = filter != null || search != null;

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockIntegrationsStyles({ variant, align }), className)}
    >
      <div className="block-integrations__layout">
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
        <div className="block-integrations__body">
          {controls && (
            <div className="block-integrations__controls">
              {filter != null && (
                <div className="block-integrations__filter">
                  <SegmentedControl
                    aria-label={filterLabel}
                    items={[
                      { value: ALL, label: filter.allLabel },
                      ...categories.map((entry, index) => ({
                        value: String(index),
                        label: entry.label,
                      })),
                    ]}
                    value={
                      chosen == null
                        ? ALL
                        : String(categories.findIndex((entry) => entry.id === chosen))
                    }
                    onValueChange={(next) =>
                      chooseCategory(next === ALL ? null : (categories[Number(next)]?.id ?? null))
                    }
                  />
                </div>
              )}
              {search != null && (
                <div className="block-integrations__search">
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
          {controls && (
            <p className="block-integrations__status" role="status">
              {announcement}
            </p>
          )}
          {shown.length > 0 ? (
            <ul
              className={
                variant === "cards"
                  ? cx(blockGridStyles({ columns: cols, gap: "md" }), "block-integrations__list")
                  : cx("block-integrations__list", `block-integrations__list--cols-${cols}`)
              }
            >
              {shown.map(({ item, index }) => (
                <li key={key(item, index)} className="block-integration">
                  {variant === "cards" ? (
                    <IntegrationCard item={item} level={itemLevel} renderLink={renderLink} />
                  ) : (
                    <IntegrationTile item={item} renderLink={renderLink} />
                  )}
                </li>
              ))}
            </ul>
          ) : (
            noResults != null && <div className="block-integrations__empty">{noResults}</div>
          )}
        </div>
      </div>
    </Section>
  );
});

/** A tile: the logo over the name, and the whole tile the action's link when there is one. */
function IntegrationTile({
  item,
  renderLink,
}: {
  item: IntegrationItem;
  renderLink: IntegrationsProps["renderLink"];
}): ReactNode {
  const content = (
    <>
      <Mark item={item} />
      <span className="block-integration__name text-emphasis-body-medium">{item.name}</span>
    </>
  );
  return item.action != null ? (
    blockLink({ ...item.action, label: content }, renderLink, {
      className: "block-integration__tile",
    })
  ) : (
    <div className="block-integration__tile">{content}</div>
  );
}

/** A card: the logo and name, the description, then the action as a link. */
function IntegrationCard({
  item,
  level,
  renderLink,
}: {
  item: IntegrationItem;
  level: Level;
  renderLink: IntegrationsProps["renderLink"];
}): ReactNode {
  return (
    <Card padding="none" className="block-integration__card">
      <div className="block-integration__header">
        <Mark item={item} />
        {createElement(
          `h${level}`,
          { className: "block-integration__name text-strong-heading-small" },
          item.name,
        )}
      </div>
      {item.description != null && (
        <p className="block-integration__description text-default-body-medium">
          {item.description}
        </p>
      )}
      {item.action != null && (
        <div className="block-integration__action">
          {blockLink(item.action, renderLink, { intent: "link" })}
        </div>
      )}
    </Card>
  );
}
