import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, EmptyState } from "@ui-organized/react";
import { Careers, type CareersJob } from "@ui-organized/react-blocks";

const DEPARTMENTS = [
  { id: "design", label: "Design" },
  { id: "engineering", label: "Engineering" },
  { id: "support", label: "Support" },
  { id: "operations", label: "Operations" },
];

const JOBS: CareersJob[] = [
  {
    title: "Product designer",
    href: "#product-designer",
    department: "design",
    location: "Lisbon",
    type: "Full-time",
    description: "Shape the flows people use every day, from first sketch to shipped.",
    tags: ["New"],
  },
  {
    title: "Design systems engineer",
    href: "#design-systems-engineer",
    department: "engineering",
    location: "Remote, Europe",
    type: "Full-time",
    description: "Build the components every team builds with.",
  },
  {
    title: "Platform engineer",
    href: "#platform-engineer",
    department: "engineering",
    location: "Remote, Europe",
    type: "Full-time",
    description: "Keep builds fast and releases dull.",
    tags: ["New"],
  },
  {
    title: "Technical writer",
    href: "#technical-writer",
    department: "engineering",
    location: "Lisbon",
    type: "Contract",
    description: "Turn what we ship into guides people finish.",
  },
  {
    title: "Support specialist",
    href: "#support-specialist",
    department: "support",
    location: "Remote, Americas",
    type: "Part-time",
    description: "Answer the questions the docs did not.",
  },
];

const noJobs = (
  <EmptyState
    size="sm"
    headingLevel={3}
    icon="search"
    title="No openings here right now"
    description="New roles are posted on the first Monday of each month."
  />
);

const footer = (
  <>
    <p className="text-default-body-large">Don't see your role? Tell us what you would do here.</p>
    <Button intent="secondary">Send an open application</Button>
  </>
);

const meta: Meta<typeof Careers> = {
  title: "Components/Blocks/Careers",
  component: Careers,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "Open roles grouped by department, with a filter to narrow them to one.",
      },
    },
  },
  argTypes: {
    filter: { control: "inline-radio", options: ["tabs", "select", "none"] },
    align: { control: "inline-radio", options: ["start", "center"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Careers>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    filter: "tabs",
    align: "start",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Careers",
    title: "Open roles",
    description: "Small teams, long weekends, and work you can point to.",
    jobs: JOBS,
    departments: DEPARTMENTS,
    allLabel: "All",
    noJobs,
    footer,
  },
};

/** Every department's openings under a row of tabs, one tab a department. */
export const Default: Story = {
  render: () => (
    <Careers
      data-testid="careers"
      eyebrow="Careers"
      title="Open roles"
      description="Small teams, long weekends, and work you can point to."
      jobs={JOBS}
      departments={DEPARTMENTS}
      allLabel="All"
      noJobs={noJobs}
      footer={footer}
    />
  ),
};

/** A Select in place of the tabs, for more departments than fit in a row, on a subtle band. */
export const SelectFilter: Story = {
  render: () => (
    <Careers
      data-testid="careers-select"
      tone="subtle"
      filter="select"
      title="Open roles"
      jobs={JOBS}
      departments={DEPARTMENTS}
      allLabel="All departments"
      defaultDepartment="engineering"
      noJobs={noJobs}
    />
  ),
};

/** No filter under a centred heading: a short list needs none. */
export const NoFilter: Story = {
  render: () => (
    <Careers
      data-testid="careers-none"
      filter="none"
      align="center"
      title="Join the team"
      description="Two roles open this season."
      jobs={[JOBS[0]!, JOBS[4]!]}
      departments={DEPARTMENTS}
      noJobs={noJobs}
      footer={footer}
    />
  ),
};

/** What a department with nothing open shows: the `noJobs` slot, here an EmptyState. */
export const NoJobs: Story = {
  render: () => (
    <Careers
      data-testid="careers-empty"
      title="Open roles"
      jobs={JOBS}
      departments={DEPARTMENTS}
      allLabel="All"
      defaultDepartment="operations"
      noJobs={noJobs}
    />
  ),
};

/** An inverse band: the tabs, tags, links and rules follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <Careers
      data-testid="careers-inverse"
      tone="inverse"
      title="Open roles"
      jobs={JOBS.slice(0, 3)}
      departments={DEPARTMENTS.slice(0, 2)}
      allLabel="All"
      noJobs={noJobs}
    />
  ),
};
