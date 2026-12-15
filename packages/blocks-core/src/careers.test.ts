import { describe, expect, it } from "vitest";
import {
  blockCareersStyles,
  careersCount,
  careersFilter,
  careersJobKey,
  groupCareers,
} from "./careers.js";
import * as core from "./index.js";
import type { BlockCareersJobData, BlockCategoryData } from "./content.js";

const DEPARTMENTS: BlockCategoryData[] = [
  { id: "design", label: "Design" },
  { id: "eng", label: "Engineering" },
  { id: "ops", label: "Operations" },
];

const JOBS: BlockCareersJobData[] = [
  { title: "Platform engineer", department: "eng" },
  { title: "Product designer", department: "design" },
  { title: "Web engineer", department: "eng" },
  { title: "Writer", department: "words" },
];

const titles = (jobs: { title: string }[]) => jobs.map((job) => job.title);

describe("blockCareersStyles", () => {
  it("defaults to tabs, with the heading at the start", () => {
    expect(blockCareersStyles()).toBe(
      "block-careers block-careers--filter-tabs block-careers--align-start",
    );
  });

  it("names every filter and alignment", () => {
    expect(blockCareersStyles({ filter: "select", align: "center" })).toBe(
      "block-careers block-careers--filter-select block-careers--align-center",
    );
    expect(blockCareersStyles({ filter: "none" })).toBe(
      "block-careers block-careers--filter-none block-careers--align-start",
    );
  });

  it("is exported from the package with its helpers", () => {
    expect(core.blockCareersStyles).toBe(blockCareersStyles);
    expect(core.groupCareers).toBe(groupCareers);
    expect(core.careersCount).toBe(careersCount);
    expect(core.careersFilter).toBe(careersFilter);
    expect(core.careersJobKey).toBe(careersJobKey);
  });
});

describe("careersFilter", () => {
  it("is tabs unless told otherwise", () => {
    expect(careersFilter(undefined, DEPARTMENTS, 4)).toBe("tabs");
    expect(careersFilter("select", DEPARTMENTS, 4)).toBe("select");
    expect(careersFilter("none", DEPARTMENTS, 4)).toBe("none");
  });

  it("is none when there is nothing to narrow", () => {
    expect(careersFilter("tabs", [], 4)).toBe("none");
    expect(careersFilter("select", DEPARTMENTS, 0)).toBe("none");
  });
});

describe("groupCareers", () => {
  it("groups by department, in the departments' order, the jobs in their own", () => {
    const groups = groupCareers(JOBS, DEPARTMENTS);
    expect(groups.map((group) => [group.id, group.label, titles(group.jobs)])).toEqual([
      ["design", "Design", ["Product designer"]],
      ["eng", "Engineering", ["Platform engineer", "Web engineer"]],
      [null, null, ["Writer"]],
    ]);
  });

  it("draws no group for a department without an opening", () => {
    const groups = groupCareers(JOBS, DEPARTMENTS);
    expect(groups.some((group) => group.id === "ops")).toBe(false);
  });

  it("hands the jobs back as they went in", () => {
    const [design] = groupCareers(JOBS, DEPARTMENTS);
    expect(design!.jobs[0]).toBe(JOBS[1]);
  });

  it("leaves one group when a department is chosen, without the unlisted jobs", () => {
    const groups = groupCareers(JOBS, DEPARTMENTS, "eng");
    expect(groups).toHaveLength(1);
    expect(groups[0]!.id).toBe("eng");
    expect(titles(groups[0]!.jobs)).toEqual(["Platform engineer", "Web engineer"]);
  });

  it("leaves nothing when the chosen department has no opening", () => {
    expect(groupCareers(JOBS, DEPARTMENTS, "ops")).toEqual([]);
  });

  it("treats a department it doesn't list as every department", () => {
    expect(groupCareers(JOBS, DEPARTMENTS, "words")).toHaveLength(3);
    expect(groupCareers(JOBS, DEPARTMENTS, null)).toHaveLength(3);
  });

  it("puts every job in the last group when no department is listed", () => {
    const groups = groupCareers(JOBS, []);
    expect(groups).toEqual([{ id: null, label: null, jobs: JOBS }]);
  });

  it("draws a department listed twice once", () => {
    const twice = [...DEPARTMENTS, { id: "eng", label: "Engineering again" }];
    const groups = groupCareers(JOBS, twice);
    expect(groups.map((group) => group.label)).toEqual(["Design", "Engineering", null]);
  });

  it("is empty for no jobs", () => {
    expect(groupCareers([], DEPARTMENTS)).toEqual([]);
  });
});

describe("careersCount", () => {
  it("adds up the groups' openings", () => {
    expect(careersCount(groupCareers(JOBS, DEPARTMENTS))).toBe(4);
    expect(careersCount(groupCareers(JOBS, DEPARTMENTS, "eng"))).toBe(2);
    expect(careersCount([])).toBe(0);
  });
});

describe("careersJobKey", () => {
  it("is the id, then the href, then the title", () => {
    expect(careersJobKey({ id: "a", href: "/jobs/a", title: "Writer" })).toBe("a");
    expect(careersJobKey({ href: "/jobs/a", title: "Writer" })).toBe("/jobs/a");
    expect(careersJobKey({ title: "Writer" })).toBe("Writer");
    // A title that is markup has no text to key by.
    expect(careersJobKey({ title: { markup: true } })).toBe("");
  });
});
