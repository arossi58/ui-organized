import { createElement, forwardRef, useId, useState } from "react";
import { Card, DescriptionList, DescriptionListItem, SectionHeader } from "@ui-organized/react";
import {
  blockGridStyles,
  blockLocationsStyles,
  cx,
  locationKey,
  locationsColumns,
  locationsGridded,
  resolveLocation,
} from "@ui-organized/blocks-core";
import { blockLink } from "../../internal/link.js";
import { Section } from "../Section/Section.js";
import type { LocationsProps } from "./Locations.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * The places a business can be found: a card each, with its address, its
 * details and a link, beside or under a map the caller supplies.
 *
 * The places are a list, each named by a heading one level below the
 * section's, with its address in an `<address>`. The map's frame is a group
 * named by `mapLabel`. When `selectable`, each name is a toggle button
 * (`aria-pressed`) that says which place the map should show; the block marks
 * that place and leaves moving the map to the caller.
 */
export const Locations = forwardRef<HTMLElement, LocationsProps>(function Locations(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    locations,
    layout = "split",
    mapPosition = "end",
    map,
    selectable = false,
    selected,
    defaultSelected = null,
    onLocationActivate,
    mapLabel = "Map",
    align = "start",
    renderLink,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const nameLevel = (hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel) as Level;
  const hasMap = map != null;
  const mapFirst = layout === "stacked" || mapPosition === "start";

  const [ownSelected, setOwnSelected] = useState<string | null>(defaultSelected);
  const chosen = selectable
    ? resolveLocation(locations, selected !== undefined ? selected : ownSelected)
    : null;
  const activate = (id: string) => {
    if (selected === undefined) setOwnSelected(id);
    onLocationActivate?.(id);
  };

  const frame = hasMap && (
    <div className="block-locations__map" role="group" aria-label={mapLabel}>
      {map}
    </div>
  );

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockLocationsStyles({ layout, mapPosition, align, map: hasMap }), className)}
    >
      <div className="block-locations__layout">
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
        <div className="block-locations__body">
          {mapFirst && frame}
          <ul
            className={cx(
              locationsGridded(layout, hasMap) &&
                blockGridStyles({ columns: locationsColumns(locations.length), gap: "md" }),
              "block-locations__list",
            )}
          >
            {locations.map((location) => {
              const id = locationKey(location);
              const isSelected = chosen === id;
              return (
                <li
                  key={id}
                  className={cx("block-location", isSelected && "block-location--selected")}
                >
                  <Card padding="none" className="block-location__card">
                    <div className="block-location__body">
                      {createElement(
                        `h${nameLevel}`,
                        { className: "block-location__name text-strong-heading-small" },
                        selectable ? (
                          <button
                            type="button"
                            className="block-location__select"
                            aria-pressed={isSelected}
                            onClick={() => activate(id)}
                          >
                            {location.name}
                          </button>
                        ) : (
                          location.name
                        ),
                      )}
                      {location.address != null && location.address.length > 0 && (
                        <address className="block-location__address text-default-body-medium">
                          {location.address.map((line, index) => (
                            <span key={index} className="block-location__line">
                              {line}
                            </span>
                          ))}
                        </address>
                      )}
                      {location.details != null && location.details.length > 0 && (
                        <DescriptionList size="sm" className="block-location__details">
                          {location.details.map((detail, index) => (
                            <DescriptionListItem key={index} term={detail.label}>
                              {detail.href != null ? (
                                <a className="block-location__detail-link" href={detail.href}>
                                  {detail.value}
                                </a>
                              ) : (
                                detail.value
                              )}
                            </DescriptionListItem>
                          ))}
                        </DescriptionList>
                      )}
                      {location.action != null && (
                        <div className="block-location__action">
                          {blockLink(location.action, renderLink, { intent: "link" })}
                        </div>
                      )}
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
          {!mapFirst && frame}
        </div>
      </div>
    </Section>
  );
});
