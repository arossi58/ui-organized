/**
 * Careers: a company's open roles, grouped by department, with a filter to
 * narrow them to one.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter,
 * so a department groups and narrows the same openings in all four frameworks.
 * Which department is chosen, the filter's values and the count labels are
 * the shared filter's (`filter.ts`).
 * The markup each adapter renders is written out at the top of
 * `styles/careers.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockCareersFilter, BlockCareersJobData, BlockCategoryData } from "./content.js";
import { resolveFilterId } from "./filter.js";
import type { BlockAlign } from "./layout.js";

/**
 * A Careers block's root, on top of the section classes: how its openings are
 * narrowed, and whether the heading (and a Select filter) centre or start at
 * the edge.
 */
export const blockCareersStyles = cva("block-careers", {
  variants: {
    filter: {
      tabs: "block-careers--filter-tabs",
      select: "block-careers--filter-select",
      none: "block-careers--filter-none",
    } satisfies Record<BlockCareersFilter, string>,
    align: {
      start: "block-careers--align-start",
      center: "block-careers--align-center",
    } satisfies Record<BlockAlign, string>,
  },
  defaultVariants: { filter: "tabs", align: "start" },
});

export type BlockCareersVariants = VariantProps<typeof blockCareersStyles>;

/**
 * The filter an adapter draws: `filter`, or `none` when there is nothing to
 * narrow, because no department is listed or no job is open. The root's class
 * and the controls then agree.
 */
export function careersFilter(
  filter: BlockCareersFilter | undefined,
  departments: readonly BlockCategoryData[],
  jobCount: number,
): BlockCareersFilter {
  return departments.length === 0 || jobCount === 0 ? "none" : (filter ?? "tabs");
}

/** One department's openings. */
export interface CareersGroup<Job> {
  /** The department's id, or `null` for the jobs whose department isn't listed. */
  id: string | null;
  /** The department's name, or `null` for that last group, which the block heads with `otherLabel`. */
  label: string | null;
  /** Its jobs, in the order they were given. */
  jobs: Job[];
}

/**
 * The openings as the block shows them: a group for each department that has
 * any, in the order of `departments`, then one last group (`id: null`) for the
 * jobs whose department isn't listed. With a `department` chosen, only that
 * group is left, or nothing when it has no opening.
 *
 * The jobs come back as they went in, so an adapter groups its own richer
 * jobs by their department.
 */
export function groupCareers<Job extends Pick<BlockCareersJobData, "department">>(
  jobs: readonly Job[],
  departments: readonly BlockCategoryData[],
  department?: string | null,
): CareersGroup<Job>[] {
  const chosen = resolveFilterId(departments, department);
  const groups: CareersGroup<Job>[] = [];
  const listed = new Set<string>();
  for (const entry of departments) {
    // A department listed twice is drawn once, where it is first named.
    if (listed.has(entry.id)) continue;
    listed.add(entry.id);
    if (chosen != null && entry.id !== chosen) continue;
    const own = jobs.filter((job) => job.department === entry.id);
    if (own.length > 0) groups.push({ id: entry.id, label: entry.label, jobs: own });
  }
  if (chosen == null) {
    const other = jobs.filter((job) => !listed.has(job.department));
    if (other.length > 0) groups.push({ id: null, label: null, jobs: other });
  }
  return groups;
}

/** How many openings the groups hold between them. */
export function careersCount(groups: readonly { jobs: readonly unknown[] }[]): number {
  return groups.reduce((total, group) => total + group.jobs.length, 0);
}

/** A job's key in a list: its `id`, then its `href`, then its title. */
export function careersJobKey(job: { id?: string; href?: string; title?: unknown }): string {
  return job.id ?? job.href ?? (typeof job.title === "string" ? job.title : "");
}
