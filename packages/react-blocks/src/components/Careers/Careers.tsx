import {
  createElement,
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { SectionHeader, Select, Tabs, Tag } from "@ui-organized/react";
import {
  CAREERS_ALL,
  blockCareersStyles,
  careersCount,
  careersCountLabel,
  careersFilter,
  careersFilterDepartment,
  careersFilterValue,
  careersJobKey,
  cx,
  groupCareers,
  resolveCareersDepartment,
  type CareersGroup,
} from "@ui-organized/blocks-core";
import { blockLink } from "../../internal/link.js";
import { Section } from "../Section/Section.js";
import type { CareersJob, CareersProps } from "./Careers.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

const below = (level: Level) => Math.min(level + 1, 6) as Level;

/**
 * A company's open roles, grouped by department, with a filter to narrow them
 * to one.
 *
 * Each department with an opening is a group: its name is a heading one level
 * below the section's, with the number of openings beside it, over a list of
 * jobs. A job's title is a heading one level below that; with a link, the
 * title is the link, stretched over the whole row. After the filter changes,
 * a polite live region says how many openings are left.
 */
export const Careers = forwardRef<HTMLElement, CareersProps>(function Careers(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    jobs,
    departments,
    otherLabel,
    align = "start",
    filter: filterProp = "tabs",
    allLabel,
    department,
    defaultDepartment = null,
    onDepartmentChange,
    filterLabel = "Department",
    resultsLabel = "{count} results",
    openingsLabel = "{count} openings",
    noJobs,
    footer,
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
  const groupLevel = (hasTitle ? below(headingLevel) : headingLevel) as Level;

  // Drawn only while there is something to narrow, and narrowing only while drawn.
  const filter = careersFilter(filterProp, departments, jobs.length);
  const [ownDepartment, setOwnDepartment] = useState<string | null>(defaultDepartment);
  const chosen =
    filter === "none"
      ? null
      : resolveCareersDepartment(
          departments,
          department !== undefined ? department : ownDepartment,
        );
  const groups = groupCareers(jobs, departments, chosen);
  const count = careersCount(groups);

  const choose = (value: string | number) => {
    const next = careersFilterDepartment(departments, value);
    if (next === chosen) return;
    if (department === undefined) setOwnDepartment(next);
    onDepartmentChange?.(next);
  };

  // Said after a change, never on the first render: the region starts empty,
  // so a server render and the first client render agree.
  const [announcement, setAnnouncement] = useState("");
  const lastChosen = useRef(chosen);
  useEffect(() => {
    if (lastChosen.current === chosen) return;
    lastChosen.current = chosen;
    setAnnouncement(careersCountLabel(resultsLabel, count));
  }, [chosen, resultsLabel, count]);

  const openings =
    count > 0 ? (
      <div className="block-careers__groups">
        {groups.map((group) => (
          <Group
            key={group.id ?? "\u0000other"}
            group={group}
            label={group.id == null ? otherLabel : group.label}
            level={groupLevel}
            openingsLabel={openingsLabel}
            renderLink={renderLink}
          />
        ))}
      </div>
    ) : (
      <div className="block-careers__empty">{noJobs}</div>
    );

  const value = careersFilterValue(departments, chosen);
  const options = [
    { value: CAREERS_ALL, label: allLabel ?? "" },
    ...departments.map((entry, index) => ({ value: String(index), label: entry.label })),
  ];

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockCareersStyles({ filter, align }), className)}
    >
      <div className="block-careers__layout">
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
        <div className="block-careers__body">
          {filter === "tabs" && (
            // The chosen tab's panel holds the openings; the others are empty
            // and hidden, so a job is in the page once.
            <Tabs
              className="block-careers__tabs"
              value={value}
              onValueChange={choose}
              tabs={options.map((option) => ({
                ...option,
                content: option.value === value ? openings : null,
              }))}
            />
          )}
          {filter === "select" && (
            <div className="block-careers__controls">
              <div className="block-careers__filter">
                <Select
                  label={filterLabel}
                  options={options}
                  value={value}
                  onValueChange={choose}
                />
              </div>
            </div>
          )}
          {filter !== "none" && (
            <p className="block-careers__status" role="status">
              {announcement}
            </p>
          )}
          {filter !== "tabs" && openings}
        </div>
        {footer != null && <div className="block-careers__footer">{footer}</div>}
      </div>
    </Section>
  );
});

/** A department: its name and how many openings it has, over its jobs. */
function Group({
  group,
  label,
  level,
  openingsLabel,
  renderLink,
}: {
  group: CareersGroup<CareersJob>;
  label: ReactNode;
  level: Level;
  openingsLabel: string;
  renderLink: CareersProps["renderLink"];
}): ReactNode {
  const headed = label != null;
  // One level under the department's name, or at its level when it has none.
  const jobLevel = headed ? below(level) : level;
  return (
    <div className="block-careers__group">
      {headed && (
        <div className="block-careers__group-header">
          {createElement(
            `h${level}`,
            { className: "block-careers__department text-strong-heading-small" },
            label,
          )}
          <span className="block-careers__count">
            <Tag variant="neutral" appearance="subtle" shape="pill" size="sm" aria-hidden="true">
              {group.jobs.length}
            </Tag>
            <span className="block-careers__count-label">
              {careersCountLabel(openingsLabel, group.jobs.length)}
            </span>
          </span>
        </div>
      )}
      <ul className="block-careers__list">
        {group.jobs.map((job, index) => (
          <Job
            key={careersJobKey(job) || String(index)}
            job={job}
            level={jobLevel}
            renderLink={renderLink}
          />
        ))}
      </ul>
    </div>
  );
}

/** A job's row: the title, tags and description, then where and how. */
function Job({
  job,
  level,
  renderLink,
}: {
  job: CareersJob;
  level: Level;
  renderLink: CareersProps["renderLink"];
}): ReactNode {
  const linked = job.href != null || job.render != null;
  return (
    <li className={cx("block-careers__job", linked && "block-careers__job--linked")}>
      <div className="block-careers__main">
        <div className="block-careers__heading">
          {createElement(
            `h${level}`,
            { className: "block-careers__title text-strong-body-large" },
            linked
              ? blockLink(
                  {
                    id: job.id,
                    label: job.title,
                    href: job.href,
                    render: job.render,
                    onClick: job.onClick,
                  },
                  renderLink,
                  { className: "block-careers__link" },
                )
              : job.title,
          )}
          {job.tags != null && job.tags.length > 0 && (
            <div className="block-careers__tags">
              {job.tags.map((tag, index) => (
                <Tag key={index} variant="brand" appearance="subtle" shape="pill" size="sm">
                  {tag}
                </Tag>
              ))}
            </div>
          )}
        </div>
        {job.description != null && (
          <p className="block-careers__description text-default-body-medium">{job.description}</p>
        )}
      </div>
      {(job.location != null || job.type != null) && (
        <ul className="block-careers__facts text-default-body-medium">
          {job.location != null && (
            <li className="block-careers__fact block-careers__fact--location">{job.location}</li>
          )}
          {job.type != null && (
            <li className="block-careers__fact block-careers__fact--type">{job.type}</li>
          )}
        </ul>
      )}
    </li>
  );
}
