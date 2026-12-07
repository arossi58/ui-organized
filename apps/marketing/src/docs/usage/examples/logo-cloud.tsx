import { LogoCloud, type LogoCloudItem } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

/** A drawn mark with a made-up name: no real company's logo. */
function mark(name: string, shape: "circle" | "square" | "triangle", color?: string) {
  return (
    <svg
      viewBox="0 0 120 32"
      width={120}
      height={32}
      fill={color ?? "currentColor"}
      aria-hidden="true"
    >
      {shape === "circle" && <circle cx="12" cy="16" r="10" />}
      {shape === "square" && <rect x="2" y="6" width="20" height="20" rx="4" />}
      {shape === "triangle" && <path d="M12 4 23 27H1z" />}
      <text
        x="30"
        y="22"
        fontSize="17"
        fontWeight="600"
        style={{ fontFamily: "var(--type-font-body)" }}
      >
        {name}
      </text>
    </svg>
  );
}

const quiet: LogoCloudItem[] = [
  { name: "Ottermill", logo: mark("Ottermill", "circle") },
  { name: "Quillworks", logo: mark("Quillworks", "square") },
  { name: "Brightfern", logo: mark("Brightfern", "triangle") },
];

const loud: LogoCloudItem[] = [
  { name: "Ottermill", logo: mark("Ottermill", "circle", "var(--color-status-error)") },
  { name: "Quillworks", logo: mark("Quillworks", "square") },
  {
    name: "Brightfern",
    logo: mark("Brightfern", "triangle", "var(--color-interactive-primary-default)"),
  },
];

export const logoCloudExamples: UsageExampleSet = {
  tone: {
    layout: "fullscreen",
    Do: () => (
      <LogoCloud padding="sm" headingLevel={3} title="Trusted by 4,000 teams" logos={quiet} />
    ),
    // Two colours in a row of grey: the eye goes to them, not to the row.
    Dont: () => (
      <LogoCloud padding="sm" headingLevel={3} title="Trusted by 4,000 teams" logos={loud} />
    ),
  },

  say: {
    layout: "fullscreen",
    Do: () => (
      <LogoCloud padding="sm" headingLevel={3} title="Trusted by 4,000 teams" logos={quiet} />
    ),
    // With no line, the reader can't tell what the logos mean.
    Dont: () => <LogoCloud padding="sm" aria-label="Logos" logos={quiet} />,
  },
};
