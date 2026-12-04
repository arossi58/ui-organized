---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
---

`Testimonials`: what customers say about a product, each quote with the person who said it and their rating if there is one.

- **`items`** are `{ id?, quote, author: { name, description?, avatar? }, rating?, logo? }`. Each quote is a figure: its words a blockquote and its author the caption, drawn as an AvatarLabel whose name and role wrap rather than trail off. A string `quote` is set as one paragraph.
- **`rating`** is drawn as stars out of `ratingMax` (5 by default), rounded to a whole star. The stars are hidden from screen readers and the rating is written out instead, as "Rated 4 out of 5"; `ratingLabel(rating, max)` changes the words.
- **`variant`**: `grid` (the default) sets the quotes in cards, one column, then two from 45rem, then three from 60rem when there are three or more (or as `columns` says). `carousel` shows `perSlide` at a time through the library's Carousel, named by `label`: one to a slide is set large with no card, two or three are cards side by side. `marquee` scrolls the cards in one row through the library's Marquee, with a button that pauses it (`pauseLabel`, `playLabel`) and a pause while hovered; for readers who prefer less motion it does not move at all, and its quotes wrap into rows. `featured` sets each quote large with no card, under its `logo` if it has one.
- **`align`**: `center` (the default) centres the heading and a featured quote. Quotes in cards always start at the edge.
- **`footer`** holds anything under the quotes, such as a link to every review.
- **`title`** is optional. With one, it names the section; without one, give the section an `aria-label`.
- blocks-core adds `blockTestimonialsStyles`, `testimonialsColumns`, `testimonialStars`, `testimonialRating` and the `BlockTestimonialsVariant` and `BlockTestimonialsColumns` types. Its token contract gains `--color-interactive-inactive-02` and `--spacing-space-01`, which core already supplies. Its stylesheet now has one media query, `prefers-reduced-motion: reduce`, for the marquee; every layout rule is still a container query.
