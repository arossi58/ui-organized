# Choosing typefaces

Pick by what the voice has to do. All of these are free on Google Fonts. Use the project's own typefaces if it
has them, and check that a family covers the languages you need.

| Voice | Headings | Text |
| --- | --- | --- |
| Exact, engineered | IBM Plex Sans Condensed | IBM Plex Sans, with Plex Mono for data |
| Industrial, signage | Barlow Condensed | Barlow |
| Public, plain | Public Sans | Public Sans |
| Quiet product interface | Hanken Grotesk | Hanken Grotesk |
| Open, humane | Figtree | Figtree |
| Accessible, open shapes | Atkinson Hyperlegible Next | Atkinson Hyperlegible Next |
| Bookish, long reading | Newsreader | Newsreader, with Public Sans for controls |
| Literary, warm | Literata | Literata |
| Old print, crafted | Young Serif | Work Sans |
| Soft, characterful | Fraunces | Commissioner |
| Fashion, high contrast | Bodoni Moda | Jost |
| Museum, architecture | Instrument Sans | Instrument Sans |
| Editorial, newspaper | Libre Franklin at heavy weights | Source Serif 4 |
| Poster, loud | Anton or Archivo at its widest | Archivo |
| Playful, round | Baloo 2 | Nunito |
| Technical notebook | JetBrains Mono, sparingly | Inter Tight |
| Heritage, inscribed | Cormorant, large sizes only | Alegreya Sans |
| Expressive, contemporary | Bricolage Grotesque | Bricolage Grotesque |

- One family used well beats a weak pair. A second one needs a different job, not just a different look.
- Pairs work when they differ clearly or share a designer. Two similar sans families look like a mistake.
- Inter, Poppins, Space Grotesk and Playfair Display are fine typefaces that have come to mean "no one chose".
  Use them when there's a reason.
- Interfaces need clear `1 l I 0 O`, tabular figures and at least three weights. Test with real data.
- Letter-spacing: tighten large headings slightly (-0.02em), leave body alone, open small capitals up.
- Load only the weights used, as `woff2`, with `font-display: swap` and a fallback close in width. Two
  families and four files is plenty. If the page may run offline, bundle the files.
