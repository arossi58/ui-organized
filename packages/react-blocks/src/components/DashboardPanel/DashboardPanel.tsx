import { createElement, forwardRef, useId, useState, type ReactNode } from "react";
import { Card, SegmentedControl, Select, Skeleton, Stat } from "@ui-organized/react";
import {
  DASHBOARD_PANEL_SKELETON_HEIGHT,
  blockDashboardPanelStyles,
  cx,
  dashboardPanelBody,
  dashboardPanelChangeLabel,
  dashboardPanelRange,
  dashboardPanelStatKey,
} from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import type { DashboardPanelProps } from "./DashboardPanel.types.js";

/**
 * One card of a dashboard: a title, a control that picks the period, the
 * page's actions, a few headline figures, and a body that is the page's own
 * chart, table or list.
 *
 * It loads nothing. `state` says what the body shows: the children, a
 * skeleton while `loading` (when the body is also marked busy and the children
 * are not rendered at all), or the page's own `empty` or `error` content.
 * Picking a range is reported through `onRangeChange`; fetching is the page's.
 *
 * A figure's change takes its colour from whether it is good news, not from
 * its direction, and never says so by colour alone: an arrow and a hidden
 * word say which way it moved.
 */
export const DashboardPanel = forwardRef<HTMLElement, DashboardPanelProps>(function DashboardPanel(
  {
    title,
    description,
    headingLevel = 3,
    actions,
    stats,
    changeLabels,
    range,
    rangeValue,
    defaultRangeValue,
    onRangeChange,
    rangeControl = "segmented",
    children,
    state = "ready",
    loading,
    empty,
    error,
    skeletonHeight = DASHBOARD_PANEL_SKELETON_HEIGHT,
    footer,
    padding = "md",
    render,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;

  const [ownRange, setOwnRange] = useState(defaultRangeValue);
  // A range with nothing to choose from is no control.
  const hasRange = range != null && range.options.length > 0;
  const chosen = range ? dashboardPanelRange(range.options, rangeValue ?? ownRange) : undefined;
  const chooseRange = (next: string) => {
    if (next === chosen) return;
    if (rangeValue === undefined) setOwnRange(next);
    onRangeChange?.(next);
  };

  const body: Record<ReturnType<typeof dashboardPanelBody>, ReactNode> = {
    children,
    loading: loading ?? <Skeleton variant="rounded" height={skeletonHeight} />,
    empty,
    error,
  };

  return renderHost(
    "section",
    render,
    {
      "aria-labelledby": named ? undefined : titleId,
      ...props,
      className: cx(blockDashboardPanelStyles({ state, padding }), className),
      ref: ref as never,
    },
    <Card padding="none" className="block-dashboard-panel__card">
      <div className="block-dashboard-panel__header">
        <div className="block-dashboard-panel__heading">
          {createElement(
            `h${headingLevel}`,
            { id: titleId, className: "block-dashboard-panel__title text-strong-body-large" },
            title,
          )}
          {description != null && (
            <p className="block-dashboard-panel__description text-default-body-small">
              {description}
            </p>
          )}
        </div>
        {(hasRange || actions != null) && (
          <div className="block-dashboard-panel__controls">
            {hasRange && range != null && (
              <div className="block-dashboard-panel__range">
                {rangeControl === "select" ? (
                  <Select
                    variant="ghost"
                    size="sm"
                    label={range.label}
                    options={range.options}
                    value={chosen}
                    onValueChange={chooseRange}
                  />
                ) : (
                  <SegmentedControl
                    size="sm"
                    aria-label={range.label}
                    items={range.options}
                    value={chosen}
                    onValueChange={chooseRange}
                  />
                )}
              </div>
            )}
            {actions != null && <div className="block-dashboard-panel__actions">{actions}</div>}
          </div>
        )}
      </div>
      {stats != null && stats.length > 0 && (
        <ul className="block-dashboard-panel__stats">
          {stats.map((stat) => (
            <li key={dashboardPanelStatKey(stat)} className="block-dashboard-panel__stat">
              <Stat
                variant="plain"
                size="sm"
                label={stat.label}
                value={stat.value}
                delta={stat.change}
                trend={stat.trend}
                sentiment={stat.sentiment}
                trendLabel={
                  stat.trend ? dashboardPanelChangeLabel(stat.trend, changeLabels) : undefined
                }
              />
            </li>
          ))}
        </ul>
      )}
      <div className="block-dashboard-panel__body" aria-busy={state === "loading" || undefined}>
        {body[dashboardPanelBody(state)]}
      </div>
      {footer != null && <div className="block-dashboard-panel__footer">{footer}</div>}
    </Card>,
  );
});
