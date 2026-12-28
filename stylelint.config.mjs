/**
 * Stylelint — the CSS half of token validation.
 *
 * The existing token contract (packages/core/src/contract.ts) answers
 * "does every token this CSS consumes actually exist?". It cannot answer the
 * opposite question: "is this CSS consuming tokens at all, or has someone typed
 * a hex code?" A literal colour is invisible to the contract precisely because
 * it never references a token — and it is exactly what breaks a theme, since no
 * theme can restyle a value that was hard-coded.
 *
 * Scope is `packages/core/src/**`, `packages/table-core/src/**`,
 * `packages/charts-core/src/**` and `packages/blocks-core/src/**` (see
 * scripts/quality/lint.mjs) — the published component styles, where the
 * theming contract has to hold. App CSS is not held to this: the marketing site
 * and builder legitimately have one-off chrome that is not part of the design
 * system's surface.
 */
export default {
  ignoreFiles: ["**/node_modules/**", "**/dist/**", "**/storybook-static/**"],

  plugins: ["./scripts/quality/stylelint-box-sizing.mjs"],

  rules: {
    // ── Colours must come from tokens ────────────────────────────────────────
    // A literal hex in a component stylesheet is a value no theme can reach.
    // Translucent overlays (`rgba(0 0 0 / .25)` in a shadow) stay legal: they
    // are compositing, not palette, and there is no token for "25% black".
    "color-no-hex": true,
    "color-named": "never",

    // ── Structural correctness ───────────────────────────────────────────────
    "declaration-block-no-duplicate-properties": [
      true,
      // Deliberate fallback stacks (`display: flex; display: grid`) are a real
      // technique; silently-repeated identical declarations are not.
      { ignore: ["consecutive-duplicates-with-different-values"] },
    ],
    "declaration-block-no-shorthand-property-overrides": true,
    "no-duplicate-selectors": true,
    "no-descending-specificity": null, // too noisy for state-heavy component CSS
    "block-no-empty": true,
    "no-invalid-double-slash-comments": true,
    "property-no-unknown": true,
    "unit-no-unknown": true,
    "selector-pseudo-class-no-unknown": true,
    "selector-pseudo-element-no-unknown": true,
    "at-rule-no-unknown": true,
    "function-no-unknown": true,

    // ── Right-to-left: logical properties only ───────────────────────────────
    // A physical side (`padding-left`, `right: 0`, `text-align: left`) stays
    // put when a page sets `dir="rtl"`, so the component comes out mirrored
    // wrong. Write the logical property (`padding-inline-start`,
    // `inset-inline-end`, `text-align: start`) and it follows the direction.
    // A rule that is genuinely physical (true centring with `left: 50%` and a
    // translate, a compass-point resize handle, a Sheet's `side="left"`) keeps
    // its property behind a `stylelint-disable-next-line` that says why.
    "property-disallowed-list": [
      [
        /^(margin|padding)-(left|right)$/,
        /^border-(left|right)(-|$)/,
        /^border-(top|bottom)-(left|right)-radius$/,
        "left",
        "right",
        "float",
        "clear",
      ],
      {
        message: (property) =>
          `"${property}" is a physical side: use its logical form (inline-start/inline-end, inset-inline-*) so it follows dir="rtl"`,
      },
    ],
    "declaration-property-value-disallowed-list": [
      { "text-align": ["left", "right"] },
      {
        message: (property, value) =>
          `"${property}: ${value}" does not follow dir="rtl": use start or end`,
      },
    ],
    // What a logical property can't flip (a mirrored glyph, a slide, a
    // gradient's angle, a shadow's offset) multiplies by `--direction-sign`,
    // which base.css sets from the nearest `dir` attribute. Not `:dir(rtl)`:
    // Lightning CSS, which Vite 8 minifies with, rewrites it in the app's build
    // into a list of `:lang()`s, and the rule then follows the page's language.
    "selector-pseudo-class-disallowed-list": [
      ["dir"],
      {
        message: () =>
          `":dir()" is rewritten into ":lang()" by Lightning CSS (Vite 8): multiply by var(--direction-sign, 1) instead`,
      },
    ],

    // ── `!important` ─────────────────────────────────────────────────────────
    // Warned, not banned. There is one legitimate use in the package
    // (base.css restoring `[hidden]`), and it is annotated; anything else should
    // have to justify itself in review rather than be silently normal.
    "declaration-no-important": [true, { severity: "warning" }],

    // ── Say which box a size measures ────────────────────────────────────────
    // A part with a width (or height) and a border or padding on that axis
    // declares `box-sizing`, or it is 2px too wide in any page without a
    // global reset (#230). See scripts/quality/stylelint-box-sizing.mjs.
    "ui-organized/box-sizing-explicit": true,
  },

  overrides: [
    {
      // base.css exists specifically to out-rank component CSS. See its header.
      // It lives in `core` now, not `react` — every library needs the rule, and
      // it reached React alone while it sat there. The glob followed it: left
      // pointing at the old path, the one deliberate `!important` in the repo
      // started emitting the warning this override exists to suppress.
      files: ["packages/core/src/base.css"],
      rules: { "declaration-no-important": null },
    },
  ],
};
