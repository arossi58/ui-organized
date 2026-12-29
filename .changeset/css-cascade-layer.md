---
"@ui-organized/core": minor
"@ui-organized/tokens": minor
"@ui-organized/table-core": minor
"@ui-organized/charts-core": minor
"@ui-organized/blocks-core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

Every stylesheet the library ships now sits in one cascade layer, `ui-organized`, so your own CSS always beats it (#225). That covers the components, the table, charts and blocks, and `@ui-organized/tokens/variables.css`. CSS outside any layer outranks every layer, so your theme and your own rules win over the library's whatever their specificity and wherever they load. This includes a component stylesheet that Vue or Svelte loads later in a lazy route's CSS chunk, which used to override your styles. A theme now also beats `variables.css` if it's imported before it. Inside the layer the library's own rules cascade as before, so nothing renders differently.

**Check your page-wide resets.** A reset outside any layer now beats the components' own styles too: `a { color: inherit }` would take the colour off every link-styled component, and Tailwind 3's preflight would take off their borders and button styles. Put the reset in a layer ordered before the library's, and declare that order before any stylesheet loads:

```css
@layer reset, ui-organized;

@layer reset {
  *, *::before, *::after { box-sizing: border-box; }
}
```

With Tailwind 4, declare `@layer theme, base, ui-organized, components, utilities;` first, so its preflight sits below the library and its utilities above it.

Two internal `box-sizing: content-box` rules are now `!important`, because a layered `!important` still outranks an unlayered rule. The first is blocks' Container, whose column keeps its gutter outside its width. The second is Switch's track in forced-colors mode. A bare `* { box-sizing: border-box }` therefore changes nothing even outside a layer. Three chart rules are `!important` for the same reason, because Unovis injects its own CSS outside any layer: the Sankey's stepped-back and picked-out flows, and the outline of a series set back from its legend. Angular's `overlay.css` stays outside the layer, because its rule has to beat the CDK's own; keep it after `overlay-prebuilt.css`.
