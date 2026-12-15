import { Awards, type AwardItem } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.
// Made-up prizes with drawn badges, so no example shows a real award's mark.

function badge(shape: "circle" | "shield", color?: string) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={64}
      height={64}
      fill={color ?? "currentColor"}
      aria-hidden="true"
      focusable="false"
    >
      {shape === "circle" ? (
        <>
          <path d="m20 38-4 22 16-8 16 8-4-22z" />
          <circle cx="32" cy="26" r="20" />
        </>
      ) : (
        <path d="M32 4 56 12v18c0 15-10 26-24 30C18 56 8 45 8 30V12z" />
      )}
    </svg>
  );
}

const full: AwardItem[] = [
  { title: "Best developer tool", issuer: "Product Awards", year: "2025", logo: badge("circle") },
  { title: "Most accessible", issuer: "Open Web Fund", year: "2024", logo: badge("shield") },
];

const bare: AwardItem[] = [
  { title: "Best developer tool", logo: badge("circle") },
  { title: "Most accessible", logo: badge("shield") },
];

const loud: AwardItem[] = [
  {
    title: "Best developer tool",
    issuer: "Product Awards",
    year: "2025",
    logo: badge("circle", "var(--color-status-caution)"),
  },
  { title: "Most accessible", issuer: "Open Web Fund", year: "2024", logo: badge("shield") },
];

export const awardsExamples: UsageExampleSet = {
  issuer: {
    layout: "fullscreen",
    Do: () => <Awards padding="sm" headingLevel={3} title="Awards" items={full} />,
    // Titles alone: nothing says who gave the awards, or when.
    Dont: () => <Awards padding="sm" headingLevel={3} title="Awards" items={bare} />,
  },

  tone: {
    layout: "fullscreen",
    Do: () => <Awards padding="sm" headingLevel={3} title="Awards" items={full} />,
    // One bright badge beside a muted one: the eye goes to it, not to the set.
    Dont: () => <Awards padding="sm" headingLevel={3} title="Awards" items={loud} />,
  },
};
