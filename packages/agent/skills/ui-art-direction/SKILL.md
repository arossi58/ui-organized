---
name: ui-art-direction
description: Visual direction for new pages, landing pages and products, so they have character instead of looking generated. Use when starting from a blank page or when a design feels generic.
---

# Art direction

For work with room to have a point of view. Inside an established product, consistency wins: use
`ui-foundations` and `ui-layout`, and leave the character to the brand.

## 1. A brief, before any code

1. **Subject.** What is this, exactly, and who is it for? What does their world look like: its
   materials, tools, documents, light?
2. **One idea.** A sentence only this product could claim. The page makes that idea visible.
3. **Tone.** Two or three words that rule things out: "precise, dry, unhurried".
4. **The memorable part.** One. Everything else supports it.

Would this brief suit a competitor equally well? Then it isn't specific yet.
[references/by-product.md](references/by-product.md) says what each kind of product has to get right.
Given something to follow, such as a site or a picture they like, read [references/from-a-reference.md](references/from-a-reference.md).
Their own words about the look always win, even when they ask for something on the list of signs below.

## 2. A system, from the brief

If the project has a theme, work within it, and say where the direction would need a theme change.
Otherwise choose these from the subject, and say why each belongs:

- **Colour**: a brand colour and, if the idea needs one, a second. Then the page colour. White is a
  choice, not a default.
- **Type**: one or two families from [references/type.md](references/type.md).
- **Shape**: square, slightly eased or round. Dense or open.

```
{{design}} theme --brand "#7a4a21" --neutral "#f3ede2" --heading Fraunces --body "Public Sans" --radius 2 --out src/theme.css
```

That writes light and dark together with every pair checked, so spend your effort on the choices. In a
UI Organized project it writes a theme that `uiorg theme` applies.

Before building, read the plan back against that list and against the last thing you made. Change whatever you'd have
chosen for any brief.

## 3. The first screen

People decide here, so it gets half your effort. At 1280 by 800, and again at 375 by 812, it holds the memorable
part, whole and large, the headline, and the way in for each kind of visitor.

- **Compose it as one picture.** Words and image share a line, an edge or a colour that runs on into the
  page. A headline stacked on a drawing, or beside an empty half, is a document, not an opening.
- **The headline answers the visitor**, not "what we do". Write five about their worry or their wish. Use the
  one a competitor couldn't.
- Put the fact that settles the biggest doubt, such as a price, right there with it. If people come back for a live
  answer, such as open or closed, make it large and dated, and change every line and button near it to match.
- Keep stars, texture and lines out from behind the words.

## 4. The rest

- **Show the thing.** The real product, data or material beats an abstract illustration. With no
  photographs, draw as [references/drawing.md](references/drawing.md) says. Never leave a grey box, and never pass off a stand-in as real.
- **Turn facts into pictures of themselves**: a season as a bar across the year, a group as its places, a
  promise as a sample of what arrives. One per fact worth remembering.
- **Type does most of it.** A real jump between display and body, tight leading on large text, `text-wrap: balance`.
- **Colour with a ratio.** One dominant, one supporting, one rare. Let one own a whole band or section.
- **Rhythm.** No two neighbouring sections share a shape. Vary density and axis, let one thing be huge, and
  leave space on purpose. The same two columns four times is a leaflet, however tidy.
- **Detail.** Captions, tables and footnotes carry character when they carry information.
- **Motion** once, where it explains the idea.

Still true: real, specific copy (`ui-content`), visible focus, reduced motion, works at 320px, loads fast.
A page nobody can read isn't bold.

## Signs of a generated page

Each is fine only when the subject calls for it.

- A purple or blue gradient, a glow behind the hero, glass cards.
- Cream background with a serif headline and a rust accent. Near-black with one neon accent.
- A small capitals label above every heading. A pill badge above the headline. One gradient or italic word in it.
- Three equal cards, each with an icon in a tinted square. A row of three big numbers.
- Everything centred, rounded the same and the same height. Everything fading up on scroll.
- 01, 02, 03 on things with no order. Facts strung together with dots, an arrow after every link, small labels in a code font.
- Newspaper columns and hairlines for something that isn't news.
- Invented metrics, logos, awards or quotes. Never invent those.

## 5. Look, push, then cut

`{{design}} look <page>` measures it and saves pictures. Open them. The first version is a draft, usually a
correct and timid one. Go round at least twice:

1. **Push.** Would someone send this to a friend for how it looks? Rebuild the weakest of the first screen, the
   drawing and the rhythm. Rebuild, don't adjust.
2. **Cut.** Cover the logo: could it be anyone's? Remove what repeats, fills or decorates.
3. **Press everything.** If a real address isn't known yet, the button says so on the page. It never leads to an error.

## Agreeing a direction

With an open brief and someone to ask, offer two or three directions that differ in idea, not in accent colour, before
building any of them whole. A first screen each is enough. Say which you'd choose and why. Once one is chosen, stop offering others.

Then, with their yes, write it to `DESIGN.md` in under 30 lines, so later sessions keep to it: the idea, each
colour's job, type roles, shape, what never changes, and what was turned down and why. If one exists, follow it.
