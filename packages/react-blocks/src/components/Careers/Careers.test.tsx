// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import type { BlockCategoryData } from "@ui-organized/blocks-core";
import { Careers, type CareersJob } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// Ark's tabs and select find their parts by escaped id and measure them; jsdom
// has neither CSS.escape nor ResizeObserver.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

let host: HTMLElement;
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
});

async function render(ui: React.ReactElement) {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return {
    el: host,
    rerender: (next: React.ReactElement) => act(async () => root.render(next)),
  };
}

const tabs = (el: Element) => [...el.querySelectorAll<HTMLButtonElement>(".tabs__tab")];

/** Zag takes a click only on a focused trigger; a browser focuses it on press. */
async function pick(el: Element, label: string) {
  const tab = tabs(el).find((entry) => entry.textContent === label);
  if (!tab) throw new Error(`no tab "${label}"`);
  await act(async () => tab.focus());
  await act(async () => tab.click());
}

/** Choose a Select option through the native control Ark keeps in step with it. */
async function choose(el: Element, value: string) {
  const select = el.querySelector<HTMLSelectElement>(".block-careers__filter select")!;
  await act(async () => {
    select.value = value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

const DEPARTMENTS: BlockCategoryData[] = [
  { id: "design", label: "Design" },
  { id: "eng", label: "Engineering" },
  { id: "ops", label: "Operations" },
];

const JOBS: CareersJob[] = [
  {
    title: "Platform engineer",
    href: "#platform",
    department: "eng",
    location: "Remote, Europe",
    type: "Full-time",
    description: "Keep the build fast.",
    tags: ["New"],
  },
  {
    id: "designer",
    title: (
      <>
        Product <em>designer</em>
      </>
    ),
    href: "#designer",
    department: "design",
    location: "Lisbon",
  },
  { title: "Web engineer", department: "eng", type: "Contract" },
];

const titles = (el: Element) =>
  [...el.querySelectorAll(".block-careers__title")].map((title) => title.textContent);
const departments = (el: Element) =>
  [...el.querySelectorAll(".block-careers__department")].map((name) => name.textContent);
const status = (el: Element) => el.querySelector(".block-careers__status")!.textContent;

const base = { jobs: JOBS, departments: DEPARTMENTS, allLabel: "All", noJobs: "No openings" };

describe("Careers", () => {
  it("renders a titled section, with the openings in the chosen tab's panel", async () => {
    const { el } = await render(
      <Careers
        {...base}
        eyebrow="Careers"
        title="Open roles"
        description="Come and build it with us."
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-careers block-careers--filter-tabs block-careers--align-start",
    );
    const title = section.querySelector(".section-header__title")!;
    expect(title.tagName).toBe("H2");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);

    const body = section.querySelector(".block-careers__layout > .block-careers__body")!;
    expect([...body.children].map((child) => child.className.split(" ").pop())).toEqual([
      "block-careers__tabs",
      "block-careers__status",
    ]);
    expect(tabs(el).map((tab) => tab.textContent)).toEqual([
      "All",
      "Design",
      "Engineering",
      "Operations",
    ]);
    expect(tabs(el).map((tab) => tab.getAttribute("data-value"))).toEqual(["all", "0", "1", "2"]);
    expect(tabs(el)[0]!.getAttribute("aria-selected")).toBe("true");

    // One panel a tab; only the chosen one holds anything.
    const panels = [...body.querySelectorAll(".tabs__panel")];
    expect(panels).toHaveLength(4);
    expect(panels.map((panel) => panel.childElementCount)).toEqual([1, 0, 0, 0]);
    expect(panels[0]!.firstElementChild!.className).toBe("block-careers__groups");
    // Grouped in the departments' order; Operations has no opening, so no group.
    expect(departments(el)).toEqual(["Design", "Engineering"]);
    expect(titles(el)).toEqual(["Product designer", "Platform engineer", "Web engineer"]);
  });

  it("heads each group with its department and how many openings it has", async () => {
    const { el } = await render(<Careers {...base} title="Open roles" />);
    const group = el.querySelectorAll(".block-careers__group")[1]!;
    const header = group.querySelector(":scope > .block-careers__group-header")!;
    const name = header.querySelector("h3.block-careers__department")!;
    expect(name.textContent).toBe("Engineering");
    const count = header.querySelector(".block-careers__count")!;
    // The number is for the eye; the words beside it are what is read.
    const tag = count.querySelector(".tag")!;
    expect(tag.textContent).toBe("2");
    expect(tag.getAttribute("aria-hidden")).toBe("true");
    expect(count.querySelector(".block-careers__count-label")!.textContent).toBe("Openings: 2");
    expect(group.querySelectorAll(":scope > ul.block-careers__list > li")).toHaveLength(2);
  });

  it("draws a job as a row: a linked title, tags, a description and its facts", async () => {
    const { el } = await render(<Careers {...base} title="Open roles" />);
    const job = el.querySelectorAll("li.block-careers__job")[1]!;
    expect(job.className).toBe("block-careers__job block-careers__job--linked");
    expect([...job.children].map((child) => child.className.split(" ")[0])).toEqual([
      "block-careers__main",
      "block-careers__facts",
    ]);
    const title = job.querySelector(".block-careers__heading > h4.block-careers__title")!;
    const link = title.querySelector("a")!;
    expect(link.getAttribute("href")).toBe("#platform");
    expect(link.textContent).toBe("Platform engineer");
    expect(link.classList.contains("block-careers__link")).toBe(true);
    expect(link.classList.contains("btn--link-neutral")).toBe(true);
    // The row has one link, so one tab stop and one name.
    expect(job.querySelectorAll("a, button")).toHaveLength(1);
    expect(job.querySelector(".block-careers__tags > .tag")!.textContent).toBe("New");
    expect(job.querySelector("p.block-careers__description")!.textContent).toBe(
      "Keep the build fast.",
    );
    expect(
      [...job.querySelectorAll("ul.block-careers__facts > li")].map((fact) => [
        fact.className,
        fact.textContent,
      ]),
    ).toEqual([
      ["block-careers__fact block-careers__fact--location", "Remote, Europe"],
      ["block-careers__fact block-careers__fact--type", "Full-time"],
    ]);

    // No link: plain text, and no tags, description or location to draw.
    const plain = el.querySelectorAll("li.block-careers__job")[2]!;
    expect(plain.className).toBe("block-careers__job");
    expect(plain.querySelector("a")).toBeNull();
    expect(plain.querySelector(".block-careers__tags")).toBeNull();
    expect(plain.querySelector(".block-careers__description")).toBeNull();
    expect(plain.querySelectorAll(".block-careers__fact")).toHaveLength(1);
    // Neither fact: no list.
    const { el: bare } = await render(
      <Careers {...base} jobs={[{ title: "Writer", department: "design" }]} />,
    );
    expect(bare.querySelector(".block-careers__facts")).toBeNull();
  });

  it("narrows to one department from the tabs, and says how many are left", async () => {
    const onDepartmentChange = vi.fn();
    const { el } = await render(
      <Careers {...base} title="Open roles" onDepartmentChange={onDepartmentChange} />,
    );
    const live = el.querySelector(".block-careers__status")!;
    expect(live.getAttribute("role")).toBe("status");
    // Silent until something changes.
    expect(live.textContent).toBe("");

    await pick(el, "Engineering");
    expect(onDepartmentChange).toHaveBeenLastCalledWith("eng");
    expect(departments(el)).toEqual(["Engineering"]);
    expect(titles(el)).toEqual(["Platform engineer", "Web engineer"]);
    expect(status(el)).toBe("Results: 2");
    const panels = [...el.querySelectorAll(".tabs__panel")];
    expect(panels.map((panel) => panel.childElementCount)).toEqual([0, 0, 1, 0]);

    // A department with no opening shows noJobs in its panel.
    await pick(el, "Operations");
    expect(onDepartmentChange).toHaveBeenLastCalledWith("ops");
    expect(el.querySelector(".block-careers__groups")).toBeNull();
    expect(panels[3]!.querySelector(".block-careers__empty")!.textContent).toBe("No openings");
    expect(status(el)).toBe("Results: 0");

    await pick(el, "All");
    expect(onDepartmentChange).toHaveBeenLastCalledWith(null);
    expect(titles(el)).toHaveLength(3);
    expect(status(el)).toBe("Results: 3");
  });

  it("filters through a Select named by filterLabel, the openings under it", async () => {
    const onDepartmentChange = vi.fn();
    const { el } = await render(
      <Careers
        {...base}
        title="Open roles"
        filter="select"
        filterLabel="Team"
        resultsLabel="{count} roles"
        defaultDepartment="design"
        onDepartmentChange={onDepartmentChange}
      />,
    );
    expect(el.querySelector("section")!.classList.contains("block-careers--filter-select")).toBe(
      true,
    );
    const body = el.querySelector(".block-careers__body")!;
    expect([...body.children].map((child) => child.className)).toEqual([
      "block-careers__controls",
      "block-careers__status",
      "block-careers__groups",
    ]);
    expect(el.querySelector(".tabs")).toBeNull();
    const field = body.querySelector(".block-careers__controls > .block-careers__filter")!;
    expect(field.querySelector(".field__label")!.textContent).toBe("Team");
    expect(field.querySelector(".select-field__value")!.textContent).toBe("Design");
    const native = field.querySelector("select")!;
    expect([...native.options].map((option) => option.value)).toEqual(["all", "0", "1", "2"]);
    expect(titles(el)).toEqual(["Product designer"]);

    await choose(el, "1");
    expect(onDepartmentChange).toHaveBeenLastCalledWith("eng");
    expect(titles(el)).toEqual(["Platform engineer", "Web engineer"]);
    expect(status(el)).toBe("2 roles");
    await choose(el, "all");
    expect(onDepartmentChange).toHaveBeenLastCalledWith(null);
    expect(titles(el)).toHaveLength(3);
  });

  it("draws no filter for none, and then narrows nothing", async () => {
    const { el } = await render(
      <Careers
        jobs={JOBS}
        departments={DEPARTMENTS}
        filter="none"
        defaultDepartment="eng"
        noJobs="No openings"
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.classList.contains("block-careers--filter-none")).toBe(true);
    expect([...el.querySelector(".block-careers__body")!.children].map((c) => c.className)).toEqual(
      ["block-careers__groups"],
    );
    expect(titles(el)).toHaveLength(3);
    // No title: no header, and the departments take the section's own level.
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.querySelector(".block-careers__department")!.tagName).toBe("H2");
    expect(el.querySelector(".block-careers__title")!.tagName).toBe("H3");
  });

  it("shows noJobs with no filter when nothing is open", async () => {
    const { el } = await render(
      <Careers {...base} jobs={[]} title="Open roles" noJobs={<p>Nothing open right now.</p>} />,
    );
    expect(el.querySelector("section")!.classList.contains("block-careers--filter-none")).toBe(
      true,
    );
    const body = el.querySelector(".block-careers__body")!;
    expect([...body.children].map((child) => child.className)).toEqual(["block-careers__empty"]);
    expect(body.textContent).toBe("Nothing open right now.");
  });

  it("puts jobs of an unlisted department last, under otherLabel", async () => {
    const jobs: CareersJob[] = [{ title: "Writer", department: "words" }, ...JOBS];
    const { el, rerender } = await render(
      <Careers {...base} jobs={jobs} title="Open roles" otherLabel="Other" />,
    );
    expect(departments(el)).toEqual(["Design", "Engineering", "Other"]);
    expect(titles(el).at(-1)).toBe("Writer");
    // The filter lists departments only.
    expect(tabs(el)).toHaveLength(4);

    // Without the label the group has no heading, and its jobs keep the group's level.
    await rerender(<Careers {...base} jobs={jobs} title="Open roles" />);
    expect(departments(el)).toEqual(["Design", "Engineering"]);
    const last = [...el.querySelectorAll(".block-careers__group")].at(-1)!;
    expect(last.querySelector(".block-careers__group-header")).toBeNull();
    expect(last.querySelector(".block-careers__title")!.tagName).toBe("H3");
  });

  it("follows a controlled department, and only asks to change it", async () => {
    const onDepartmentChange = vi.fn();
    const props = { ...base, title: "Open roles", onDepartmentChange };
    const { el, rerender } = await render(<Careers {...props} department="design" />);
    expect(titles(el)).toEqual(["Product designer"]);
    await pick(el, "Engineering");
    expect(onDepartmentChange).toHaveBeenLastCalledWith("eng");
    expect(titles(el)).toEqual(["Product designer"]);

    await rerender(<Careers {...props} department="eng" />);
    expect(titles(el)).toEqual(["Platform engineer", "Web engineer"]);
    expect(status(el)).toBe("Results: 2");
    // A department the block doesn't list is all of them, in the filter and the list.
    await rerender(<Careers {...props} department="words" />);
    expect(titles(el)).toHaveLength(3);
    expect(el.querySelector(".tabs__tab[aria-selected='true']")!.textContent).toBe("All");
  });

  it("takes heading levels, custom labels, a footer and the header's slots", async () => {
    const { el } = await render(
      <Careers
        {...base}
        title="Open roles"
        headingLevel={5}
        openingsLabel="{count} open"
        actions={<button type="button">Refer a friend</button>}
        footer={<p>Don't see your role?</p>}
      />,
    );
    expect(el.querySelector(".section-header__title")!.tagName).toBe("H5");
    expect(el.querySelector(".block-careers__department")!.tagName).toBe("H6");
    // Headings stop at six.
    expect(el.querySelector(".block-careers__title")!.tagName).toBe("H6");
    expect(el.querySelector(".block-careers__count-label")!.textContent).toBe("1 open");
    expect(el.querySelector(".section-header button")!.textContent).toBe("Refer a friend");
    const footer = el.querySelector(".block-careers__layout > .block-careers__footer")!;
    expect(footer.textContent).toBe("Don't see your role?");
    expect(footer.previousElementSibling!.className).toBe("block-careers__body");
  });

  it("centres, and takes render, a ref, a tone, renderLink and a job's own render", async () => {
    const ref = createRef<HTMLElement>();
    const onClick = vi.fn();
    const renderLink = vi.fn(() => <button type="button" className="router" />);
    const jobs: CareersJob[] = [
      { title: "Writer", department: "design", href: "#writer" },
      {
        title: "Editor",
        department: "design",
        render: <button type="button" className="own" />,
        onClick,
      },
    ];
    const { el } = await render(
      <Careers
        {...base}
        ref={ref}
        render={<article />}
        tone="inverse"
        align="center"
        aria-label="Jobs"
        title="Open roles"
        jobs={jobs}
        renderLink={renderLink}
      />,
    );
    const article = el.querySelector("article")!;
    expect(ref.current).toBe(article);
    expect(article.getAttribute("data-tone")).toBe("inverse");
    expect(article.getAttribute("aria-label")).toBe("Jobs");
    expect(article.hasAttribute("aria-labelledby")).toBe(false);
    expect(article.classList.contains("block-careers--align-center")).toBe(true);
    expect(article.querySelector(".section-header")!.className).toContain("section-header--center");
    expect(renderLink).toHaveBeenCalledTimes(1);
    expect(el.querySelector("button.router.block-careers__link")!.textContent).toBe("Writer");
    const own = el.querySelector<HTMLElement>("button.own.block-careers__link")!;
    await act(async () => own.click());
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("stamps the page's direction on its filter, and nothing else changes", () => {
    for (const filter of ["tabs", "select"] as const) {
      const ui = <Careers {...base} filter={filter} title="Open roles" />;
      const ltr = renderToStaticMarkup(ui);
      const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
      expect(ltr).toContain('dir="ltr"');
      expect(rtl).not.toContain('dir="ltr"');
      expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
      const doc = new DOMParser().parseFromString(rtl, "text/html");
      const control = doc.querySelector(filter === "tabs" ? ".tabs" : ".select-field__trigger")!;
      expect(control.getAttribute("dir")).toBe("rtl");
    }
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const filter of ["tabs", "select", "none"] as const) {
      const ui = (
        <Careers
          {...base}
          filter={filter}
          title="Open roles"
          defaultDepartment="eng"
          otherLabel="Other"
          footer={<p>Don't see your role?</p>}
        />
      );
      host = document.createElement("div");
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      await act(async () => {
        const root = hydrateRoot(host, ui);
        unmount = () => root.unmount();
      });
      expect(errors).not.toHaveBeenCalled();
      errors.mockRestore();
      await act(async () => unmount!());
      unmount = undefined;
      host.remove();
    }
  });
});
