---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

`Pricing`: a heading over a card per plan.

- **`tiers`** are typed: an `id`, a `name`, a `price` and the `action` at the card's foot (a `BlockLink` with an optional `intent`), plus an optional `description`, `features`, `badge` and `highlighted`.
- **Amounts arrive formatted.** A `price` is `{ amount, unit?, note? }`, or a record of them keyed by period. The block does no currency maths; blocks-core's `resolveTierPrice()` picks the one a tier shows, and a tier with no price for the chosen period shows none rather than another period's.
- **`periods`**: with two or more, a SegmentedControl above the plans switches every price at once and shows the chosen period's `badge`. The period is controlled (`period`, `onPeriodChange`) or not (`defaultPeriod`); `periodLabel` names the switch, "Billing period" by default.
- **`onTierSelect(tierId, period)`** reports which plan was chosen, and in which period, after the action's own `onClick`.
- **The highlighted plan** is a raised Card with a brand edge, and its button is primary; the others' are secondary.
- **One column per plan**, up to four. One to three plans stay in a single column, at most 32rem wide, until they all fit side by side; four go two by two first. A row of plans shares one height, with the buttons level at the foot.
- blocks-core adds `blockPricingStyles`, `pricingColumns()` and `resolveTierPrice()`.
