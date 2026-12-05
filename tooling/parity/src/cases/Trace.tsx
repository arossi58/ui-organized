import type { ComponentType } from "react";
import { Trace as RTrace, TraceStep as RTraceStep } from "@ui-organized/react";
import TraceFixture from "../fixtures/TraceFixture.svelte";
import VueTraceFixture from "../fixtures/vue/TraceFixture.vue";
import type { ParitySpec } from "./spec.js";

/**
 * `steps` is plain data, the same in every library: each step's props, and
 * `details`, text for the panel its title opens. `label` names the list.
 */
type StepSpec = Record<string, unknown> & { details?: string };

const spec: ParitySpec = {
  component: "Trace",
  react: ({ label, steps = [] }) => (
    <RTrace aria-label={label}>
      {(steps as StepSpec[]).map(({ details, ...step }, i) => (
        <RTraceStep key={i} {...(step as any)}>
          {details}
        </RTraceStep>
      ))}
    </RTrace>
  ),
  svelte: TraceFixture as unknown as ComponentType<any>,
  vue: VueTraceFixture as unknown as ComponentType<any>,
  stylesheets: ["Collapsible/Collapsible.css", "Trace/Trace.css"],
  cases: [
    { name: "one step", props: { steps: [{ title: "Looked up order #10471" }] } },
    {
      name: "every status",
      props: {
        label: "How Jordan checked",
        steps: [
          { title: "Looked up order #10471", description: "Shipped Monday" },
          { title: "Checked delivery", status: "running" },
          { title: "Booked a redelivery", status: "error", description: "No slots this week" },
          { title: "Email a receipt", status: "pending" },
        ],
      },
    },
    {
      name: "icon and status label",
      props: {
        steps: [
          { title: "Searched the catalogue", icon: "search", statusLabel: "Fait" },
          { title: "Ranked the results", icon: "sort", status: "pending" },
        ],
      },
    },
    {
      name: "details, closed",
      props: { steps: [{ title: "Looked up order #10471", details: "Shipped Monday by UPS." }] },
    },
    {
      name: "details, open to start",
      props: {
        steps: [
          { title: "Looked up order #10471", defaultOpen: true, details: "Shipped Monday by UPS." },
        ],
      },
    },
    {
      name: "running with details opens",
      props: {
        steps: [{ title: "Checked delivery", status: "running", details: "Asking the carrier." }],
      },
    },
  ],
};

export default spec;
