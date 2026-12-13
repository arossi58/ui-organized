import type { ReactElement, ReactNode } from "react";
import type {
  BlockCareersFilter,
  BlockCareersJobData,
  BlockCategoryData,
} from "@ui-organized/blocks-core";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/** One opening. */
export interface CareersJob
  extends
    Omit<BlockCareersJobData, "title" | "description">,
    Pick<BlockLink, "render" | "onClick"> {
  /** A stable key. Defaults to the href, then the title when that is a string. */
  id?: string;
  /** The role, such as "Product designer". With a link, it is the link's name. */
  title: ReactNode;
  /** A sentence on the role. */
  description?: ReactNode;
  /**
   * Where the posting lives. Makes the whole row one link, named by the
   * title. Ignored when `render` is set; give the element its own.
   */
  href?: string;
}

interface CareersBaseProps extends BlockSectionProps, BlockHeadingProps {
  /** The openings, in the order to show them within each department. */
  jobs: CareersJob[];
  /**
   * The departments, which name the groups, order them and fill the filter. A
   * department with no opening draws no group, though the filter still lists
   * it. A job whose `department` isn't here goes in a last group, headed by
   * `otherLabel`.
   */
  departments: BlockCategoryData[];
  /**
   * The heading of the last group, which holds the jobs whose department isn't
   * in `departments`, such as "Other". Needed only when there can be such
   * jobs: without it that group has no heading and no count.
   */
  otherLabel?: ReactNode;
  /** Whether the heading, the filter and the footer centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** The chosen department's id, or `null` for all of them, controlled. */
  department?: string | null;
  /** The department chosen at first. Defaults to `null`, all of them. */
  defaultDepartment?: string | null;
  /** Runs with a department's id, or `null` for all, whenever the filter changes. */
  onDepartmentChange?: (department: string | null) => void;
  /** The filter's accessible name. Defaults to "Department". */
  filterLabel?: string;
  /**
   * What a screen reader hears after the filter changes, with `{count}` in
   * place of the number of openings left. The default is "Results: {count}".
   */
  resultsLabel?: string;
  /**
   * What a screen reader hears for the number beside a department's name,
   * with `{count}` in its place. The default is "Openings: {count}".
   */
  openingsLabel?: string;
  /**
   * Shown in place of the openings when there are none: no job is open, or
   * the chosen department has none. A line, or an EmptyState.
   */
  noJobs: ReactNode;
  /** Under the openings, such as a line for readers who don't see their role. */
  footer?: ReactNode;
  /** Renders a job's link when it has no `render` of its own, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}

/** A filter, and its first option's text. */
interface CareersWithFilter {
  /**
   * How readers narrow the openings to one department: a row of `tabs`, or a
   * `select`, which holds any number of departments in one line. Defaults to
   * `tabs`. The filter is drawn only while there is something to narrow: a
   * department listed and a job open.
   */
  filter?: Exclude<BlockCareersFilter, "none">;
  /** The filter's first option, which shows every department, such as "All". */
  allLabel: string;
}

/** No filter: every department's openings, always. */
interface CareersWithoutFilter {
  /** `none` draws no filter, and `department` then narrows nothing. */
  filter: "none";
  allLabel?: string;
}

export type CareersProps = CareersBaseProps & (CareersWithFilter | CareersWithoutFilter);
