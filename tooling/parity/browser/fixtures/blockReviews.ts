/**
 * The cases Reviews is compared in, shared by the SSR spec
 * (`src/cases/Reviews.tsx`) and the browser scenarios. Playwright loads the
 * scenarios without Vite, so this file imports types and nothing else: no
 * `.svelte` or `.vue` file, and no value from a package.
 *
 * Text is passed as strings. Avatars have no `avatar` URL, so each draws
 * initials and no capture waits on an image. The stars are RatingGroup's, whose
 * glyph the stub icon set leaves out, so every star renders empty in all four
 * frameworks: what is compared is the rating group's own attributes
 * (`data-highlighted`, `data-half`, `data-checked`).
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's (its top comment), restated for
 * Reviews:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    Reviews has four slots: `actions` (beside the heading), `action` (in the
 *    summary, under the distribution), `footer` (under the list) and
 *    `noReviews` (in place of an empty list).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots` passes nothing. `noReviews` is passed whenever
 *    the case names it, and the block shows it only when `reviews` is empty.
 *  - A review's `title` and `body` are plain strings here (React widens them
 *    to nodes), so Reviews has no per-item slot: a string body is one `<p>`.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * Every rating is `div.block-reviews__rating` holding
 * `span.block-reviews__stars[aria-hidden=true][inert]` around a RatingGroup
 * (`readOnly`, `allowHalf`, `count={max}`, `value={reviewStars(rating, max)}`,
 * size `lg` in the summary and `sm` in a review) and `span.block-reviews__sr`
 * with `reviewRatingLabel(...)`: the summary's from `formatReviewAverage`, a
 * review's from `reviewStars`. The distribution renders only when the summary
 * has one, one row per `reviewDistribution` entry: the label (`aria-hidden`), a
 * Meter (`size="sm"`, `value={row.percent}`, named by the label through
 * `aria-label`) and the count. `div.block-reviews__main` renders only when
 * there is a review, a `noReviews` or a `footer` to put in it.
 */
import type {
  BlockAlign,
  BlockReviewItemData,
  BlockReviewsLayout,
  BlockReviewSummaryData,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** Slots: `actions`, `action`, `footer`, `noReviews`. */
export type ReviewsCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  "aria-label"?: string;
  summary?: BlockReviewSummaryData;
  reviews: BlockReviewItemData[];
  layout?: BlockReviewsLayout;
  max?: number;
  summaryLabel?: string;
  ratingLabel?: string;
  distributionLabel?: string;
  align?: BlockAlign;
  tone?: BlockTone;
  slots?: ParitySlots;
};

/** Every field: an id, a described author, a title, both dates and a badge. */
const ROWAN: BlockReviewItemData = {
  id: "rowan",
  author: { name: "Rowan Hale", description: "Design lead" },
  rating: 5,
  title: "Fits our theme without a fight",
  body: "We changed the tokens once and every component followed.",
  date: "3 March 2026",
  dateTime: "2026-03-03",
  badge: "Verified",
};

/** A half rating, a date with no machine form, no title and no badge. */
const IRIS: BlockReviewItemData = {
  author: { name: "Iris Okafor" },
  rating: 3.5,
  body: "Good, with a few gaps.",
  date: "Last week",
};

/** No date at all, and a rating that rounds to a half (4.3 fills four and a half). */
const SAM: BlockReviewItemData = {
  author: { name: "Sam Whitby", description: "Founder" },
  rating: 4.3,
  title: "Does what it says",
  body: "Set up in an afternoon.",
};

export const REVIEWS: BlockReviewItemData[] = [ROWAN, IRIS, SAM];

const SUMMARY: BlockReviewSummaryData = {
  average: 4.6,
  count: 128,
  distribution: [86, 28, 9, 3, 2],
};

const HEADING = { eyebrow: "Reviews", title: "What customers say" };

export const REVIEWS_CASES: BlockCase<ReviewsCaseProps>[] = [
  {
    name: "default",
    props: {
      ...HEADING,
      summary: SUMMARY,
      summaryLabel: "Based on 128 reviews",
      reviews: REVIEWS,
    },
  },
  {
    name: "layout/split, action, footer",
    props: {
      title: "Rated by the people who use it",
      description: "Every review is from a customer.",
      layout: "split",
      align: "start",
      summary: SUMMARY,
      summaryLabel: "Based on 128 reviews",
      reviews: REVIEWS,
      slots: { actions: "See all", action: "Write a review", footer: "Show more" },
    },
  },
  // No distribution: the average, its stars and nothing under them.
  {
    name: "summary without a distribution",
    props: { title: "Reviews", summary: { average: 4, count: 2 }, reviews: REVIEWS },
  },
  // A short distribution counts none for the scores it doesn't reach.
  {
    name: "short distribution",
    props: {
      title: "Reviews",
      summary: { average: 4.75, count: 4, distribution: [3, 1] },
      summaryLabel: "Based on 4 reviews",
      reviews: [ROWAN],
    },
  },
  // No summary: the list alone.
  { name: "no summary", props: { title: "Recent reviews", reviews: REVIEWS } },
  // Nothing reviewed: empty bars, no stars lit, and the noReviews slot.
  {
    name: "no reviews",
    props: {
      title: "Reviews",
      summary: { average: 0, count: 0, distribution: [0, 0, 0, 0, 0] },
      summaryLabel: "No reviews yet",
      reviews: [],
      slots: { noReviews: "Be the first", action: "Write a review" },
    },
  },
  // An empty list with nothing to say: the main column isn't drawn at all.
  { name: "no reviews, nothing in their place", props: { title: "Reviews", reviews: [] } },
  // With reviews, noReviews is not shown.
  {
    name: "noReviews unused",
    props: { title: "Reviews", reviews: [ROWAN], slots: { noReviews: "Be the first" } },
  },
  // Another scale, other words, and a rating past the scale held to it.
  {
    name: "max/10, labels",
    props: {
      title: "Scores",
      max: 10,
      ratingLabel: "Rated {rating} of {max}",
      distributionLabel: "{stars} points",
      summary: { average: 8.26, count: 3, distribution: [1, 0, 2] },
      reviews: [{ author: { name: "Noor Haddad" }, rating: 12, body: "Top marks." }],
    },
  },
  // No title: no SectionHeader, the section is named by aria-label, and each
  // review's title takes the section's own heading level.
  { name: "no title", props: { "aria-label": "Reviews", summary: SUMMARY, reviews: REVIEWS } },
  { name: "headingLevel/3", props: { ...HEADING, headingLevel: 3, reviews: REVIEWS } },
  {
    name: "tone/inverse",
    props: {
      tone: "inverse",
      title: "Reviews",
      summary: SUMMARY,
      summaryLabel: "Based on 128 reviews",
      reviews: REVIEWS,
    },
  },
];
