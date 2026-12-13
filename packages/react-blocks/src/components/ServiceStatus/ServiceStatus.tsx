import {
  createElement,
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Icon, internalGlyph as glyph, SectionHeader, Tag, Tooltip } from "@ui-organized/react";
import {
  SERVICE_STATE_ICONS,
  SERVICE_STATE_TONES,
  blockServiceOverallStyles,
  blockServiceStatusStyles,
  blockServiceSwatchStyles,
  blockServiceTickStyles,
  cx,
  moveServiceTickFocus,
  serviceHeadingLevels,
  serviceLegendShown,
  serviceLegendStates,
  serviceTickIndex,
  serviceTickKey,
  serviceTickStop,
  type BlockServiceState,
  type BlockUptimeTickData,
} from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import type { ServiceStatusIncident, ServiceStatusProps } from "./ServiceStatus.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;
type StateLabels = Record<BlockServiceState, string>;

/** A state in words, in its colour, beside its icon: never the colour alone. */
function StateTag({ state, labels }: { state: BlockServiceState; labels: StateLabels }) {
  return (
    <Tag
      variant={SERVICE_STATE_TONES[state]}
      appearance="subtle"
      size="sm"
      icon={glyph(SERVICE_STATE_ICONS[state])}
    >
      {labels[state]}
    </Tag>
  );
}

/**
 * A service's history: a list of ticks, oldest first, each a button named by
 * its label with a Tooltip that says the same.
 *
 * The row is one tab stop, the newest tick, and the arrow keys, Home and End
 * move between the ticks it shows (a roving tabindex). The stop goes back to
 * the newest tick when focus leaves the row, so it is never one a narrower
 * row has hidden.
 *
 * A move leaves the tick it is on and arrives at the next a task later
 * (`moveServiceTickFocus`), so the Tooltip of the one arrived at opens. Focus
 * is on the page in between, which is not the row being left.
 */
function Ticks({ name, ticks }: { name: string; ticks: BlockUptimeTickData[] }) {
  const [active, setActive] = useState<number | null>(null);
  const stop = serviceTickStop(ticks.length, active);
  const moving = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => moving.current?.(), []);

  const move = (event: KeyboardEvent<HTMLOListElement>) => {
    const list = event.currentTarget;
    const view = list.ownerDocument.defaultView;
    if (!view) return;
    const items = Array.from(list.children);
    const first = items.findIndex((item) => view.getComputedStyle(item).display !== "none");
    const dir = view.getComputedStyle(list).direction === "rtl" ? "rtl" : "ltr";
    const next = serviceTickIndex(event, stop, ticks.length, dir, Math.max(first, 0));
    if (next == null) return;
    event.preventDefault();
    const to = items[next]?.querySelector<HTMLElement>("button");
    if (!to) return;
    setActive(next);
    moving.current?.();
    // Marked as moving before the blur, which the list hears at once.
    moving.current = () => {};
    moving.current = moveServiceTickFocus(
      list.ownerDocument.activeElement as HTMLElement | null,
      to,
    );
  };

  return (
    // The list hears the arrow keys its buttons let through.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <ol
      className="block-service-status__ticks"
      aria-label={name}
      onKeyDown={move}
      onBlur={(event) => {
        if (moving.current || event.currentTarget.contains(event.relatedTarget)) return;
        setActive(null);
      }}
    >
      {ticks.map((tick, index) => (
        <li key={serviceTickKey(tick, index)} className="block-service-status__tick-item">
          <Tooltip content={tick.label}>
            <button
              type="button"
              className={blockServiceTickStyles({ state: tick.state })}
              aria-label={tick.label}
              tabIndex={index === stop ? 0 : -1}
              onFocus={() => {
                moving.current = undefined;
                setActive(index);
              }}
            />
          </Tooltip>
        </li>
      ))}
    </ol>
  );
}

/** Incidents, or maintenance windows: a titled list, or the words for none. */
function Incidents({
  kind,
  title,
  items,
  none,
  labels,
  groupLevel,
  itemLevel,
}: {
  kind: "incidents" | "maintenance";
  title: ReactNode;
  items: ServiceStatusIncident[] | undefined;
  none?: ReactNode;
  labels: StateLabels;
  groupLevel: Level;
  itemLevel: Level;
}) {
  const any = items != null && items.length > 0;
  if (!any && none == null) return null;
  return (
    <div className={`block-service-status__group block-service-status__group--${kind}`}>
      {title != null &&
        createElement(
          `h${groupLevel}`,
          { className: "block-service-status__group-title text-strong-heading-small" },
          title,
        )}
      {any ? (
        <ul className="block-service-status__incidents">
          {items.map((incident) => (
            <li key={incident.id}>
              <article className="block-service-status__incident">
                <div className="block-service-status__incident-head">
                  {createElement(
                    `h${itemLevel}`,
                    { className: "block-service-status__incident-title text-strong-body-large" },
                    incident.title,
                  )}
                  <div className="block-service-status__incident-tags">
                    <StateTag state={incident.state} labels={labels} />
                    {incident.status != null && (
                      <Tag variant="neutral" appearance="outline" size="sm">
                        {incident.status}
                      </Tag>
                    )}
                  </div>
                </div>
                {incident.services != null && incident.services.length > 0 && (
                  <p className="block-service-status__incident-services text-default-body-small">
                    {incident.services.join(", ")}
                  </p>
                )}
                {incident.updates.length > 0 && (
                  // Timeline's entries: its list, marker and body.
                  <ol className="block-timeline__list">
                    {incident.updates.map((update, index) => (
                      <li key={index} className="block-timeline__entry">
                        <div className="block-timeline__marker">
                          <span className="block-timeline__dot" />
                        </div>
                        <div className="block-timeline__body">
                          <time
                            className="block-timeline__date text-emphasis-body-small"
                            dateTime={update.dateTime}
                          >
                            {update.date}
                          </time>
                          <p className="block-timeline__title text-strong-body-medium">
                            {update.status}
                          </p>
                          <p className="block-timeline__description text-default-body-medium">
                            {update.text}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <div className="block-service-status__empty text-default-body-medium">{none}</div>
      )}
    </div>
  );
}

/**
 * The body of a public status page: an overall banner, each service with its
 * state and its history as a row of ticks, then incidents and planned
 * maintenance.
 *
 * A state is never shown by colour alone. Each service says its state in the
 * page's own words (`stateLabels`) in a Tag with an icon, each tick is named
 * by its label and says it again in a tooltip, and the legend puts a word
 * beside every tick colour. A row of ticks is one stop in the tab order, with
 * the arrow keys between its ticks. The block fetches nothing and works
 * nothing out: every state, figure and date arrives as data.
 */
export const ServiceStatus = forwardRef<HTMLElement, ServiceStatusProps>(function ServiceStatus(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    overall,
    services,
    servicesTitle,
    stateLabels,
    noDataLabel,
    incidents,
    incidentsTitle,
    noIncidents,
    maintenance,
    maintenanceTitle,
    legend,
    footer,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const levels = serviceHeadingLevels(headingLevel, hasTitle);

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockServiceStatusStyles(), className)}
    >
      <div className="block-service-status__layout">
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
        {overall != null && (
          <div className={blockServiceOverallStyles({ tone: SERVICE_STATE_TONES[overall.state] })}>
            <span className="block-service-status__overall-icon">
              <Icon name={glyph(SERVICE_STATE_ICONS[overall.state])} size={24} />
            </span>
            <div className="block-service-status__overall-text">
              <p className="block-service-status__overall-title text-strong-heading-small">
                {overall.title}
              </p>
              {overall.description != null && (
                <p className="block-service-status__overall-description text-default-body-medium">
                  {overall.description}
                </p>
              )}
            </div>
            {overall.updated != null && (
              <p className="block-service-status__updated text-default-body-small">
                <time dateTime={overall.updatedDateTime}>{overall.updated}</time>
              </p>
            )}
          </div>
        )}
        <div className="block-service-status__group block-service-status__group--services">
          {servicesTitle != null &&
            createElement(
              `h${levels.group}`,
              { className: "block-service-status__group-title text-strong-heading-small" },
              servicesTitle,
            )}
          <ul className="block-service-status__services">
            {services.map((service) => (
              <li key={service.id} className="block-service-status__service">
                <div className="block-service-status__service-head">
                  <div className="block-service-status__service-text">
                    <p className="block-service-status__service-name text-strong-body-large">
                      {service.name}
                    </p>
                    {service.description != null && (
                      <p className="block-service-status__service-description text-default-body-small">
                        {service.description}
                      </p>
                    )}
                  </div>
                  <StateTag state={service.state} labels={stateLabels} />
                </div>
                {service.ticks != null && service.ticks.length > 0 && (
                  <Ticks name={service.name} ticks={service.ticks} />
                )}
                {service.uptime != null && (
                  <p className="block-service-status__uptime text-default-body-small">
                    {service.uptime}
                  </p>
                )}
              </li>
            ))}
          </ul>
          {serviceLegendShown(legend, services) && (
            <ul className="block-service-status__legend text-default-body-small">
              {serviceLegendStates(services, noDataLabel != null).map((state) => (
                <li key={state} className="block-service-status__legend-item">
                  <span className={blockServiceSwatchStyles({ state })} aria-hidden="true" />
                  {state === "no-data" ? noDataLabel : stateLabels[state]}
                </li>
              ))}
            </ul>
          )}
        </div>
        <Incidents
          kind="incidents"
          title={incidentsTitle}
          items={incidents}
          none={noIncidents}
          labels={stateLabels}
          groupLevel={levels.group}
          itemLevel={levels.incident(incidentsTitle != null)}
        />
        <Incidents
          kind="maintenance"
          title={maintenanceTitle}
          items={maintenance}
          labels={stateLabels}
          groupLevel={levels.group}
          itemLevel={levels.incident(maintenanceTitle != null)}
        />
        {footer != null && <div className="block-service-status__footer">{footer}</div>}
      </div>
    </Section>
  );
});
