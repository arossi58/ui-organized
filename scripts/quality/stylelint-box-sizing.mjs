/**
 * Stylelint rule `ui-organized/box-sizing-explicit`: a part that gives itself
 * a width and a border or padding across it must say which box the width
 * measures.
 *
 * `box-sizing` is not inherited, and its initial value is `content-box`, so a
 * `width: 100%` with a 1px border is 2px wider than its container unless the
 * page happens to reset `*, *::before, *::after { box-sizing: border-box }`.
 * The docs site does; Storybook and plenty of consumer apps do not. Bordered
 * Accordion, SignaturePad, Calendar's card panel and FloatingPanel all shipped
 * overflowing that way (#230), because every check that looked at them ran
 * under a reset.
 *
 * The parts are matched by their BEM base rather than rule by rule, because a
 * size and a border usually arrive from different rules on one element:
 * `.accordion { width: 100% }` and `.accordion--bordered { border: 1px … }` are
 * the same box. A rule's subject is the last compound of each selector; each
 * class in it stands for its block or element (`accordion--bordered` →
 * `accordion`, `floating-panel__content--sm` → `floating-panel__content`), and
 * a pseudo-element (`::after`) is its own box. A subject with no class is
 * matched only against the very same selector. Within one file, a part with a
 * width (`width`, `inline-size` and their min/max forms, set to a length) and a
 * non-zero inline border or padding needs a `box-sizing` declaration in some
 * rule for that part, unless the rule giving the width also clears it
 * (`padding: 0`). Buttons, tables and some inputs are border-box in the UA
 * stylesheet already; the rule cannot see the element, so they declare it too.
 *
 * `box-sizing: border-box` is almost always the answer. `content-box` is the
 * explicit opt-out, for a size that is meant to measure the content with the
 * padding added on (blocks' Container). Anything else takes a
 * `stylelint-disable-next-line` that says why, like the other rules here.
 *
 * Not covered: a width and a border set on one element from two different
 * files (stylelint sees one file at a time), sizing that never names the
 * element (`flex-basis`, grid tracks, an inline style), and heights (below).
 */
import stylelint from "stylelint";

const {
  createPlugin,
  utils: { report, ruleMessages, validateOptions },
} = stylelint;

const ruleName = "ui-organized/box-sizing-explicit";

const messages = ruleMessages(ruleName, {
  rejected: (part, sizing, adds) =>
    `"${part}" sets ${sizing} and ${adds} without box-sizing: under content-box (the default ` +
    `in any page without a reset) the ${adds.startsWith("border") ? "border" : "padding"} is added ` +
    `on top of the size. Declare box-sizing: border-box, or content-box if that is the intent`,
});

/**
 * Sizing properties, by the axis they size. Widths only, for now: a width that
 * outgrows its container is the failure that breaks layouts (#230). Heights
 * mis-size the same way, but a border on a fixed height is a design call per
 * part rather than an overflow, so they are not held to this yet.
 */
const SIZING = new Map([
  ["width", "inline"],
  ["min-width", "inline"],
  ["max-width", "inline"],
  ["inline-size", "inline"],
  ["min-inline-size", "inline"],
  ["max-inline-size", "inline"],
]);

/** Values that size nothing, or size the box from its contents. */
const INTRINSIC =
  /^(auto|none|0|0px|0%|initial|inherit|unset|revert|revert-layer|stretch|-webkit-fill-available|fit-content|min-content|max-content|fit-content\(.*\))$/i;

/**
 * What a padding or border declaration does to the box: the axes it adds to,
 * and the axes it clears on both sides (`padding: 0`, `border: none`), which
 * is how a rule takes back what another gave (`.skip:not(:focus)`). Unknown
 * values, a `var()` or a `calc()`, count as adding.
 */
function boxEffect(prop, value) {
  const v = value.trim().toLowerCase();
  const p = prop.toLowerCase();
  const none = { kind: null, adds: [], clears: [] };

  if (p === "padding" || p === "border-width") {
    const zero = splitSpaces(v).map(isZero);
    const [t, r = t, b = t, l = r] = zero;
    const adds = [];
    const clears = [];
    (t && b ? clears : adds).push("block");
    (r && l ? clears : adds).push("inline");
    return { kind: p === "padding" ? "padding" : "border", adds, clears };
  }
  const padding = /^padding-(inline|block|left|right|top|bottom)(-(start|end))?$/.exec(p);
  if (padding) {
    const axis = /^(inline|left|right)$/.test(padding[1]) ? "inline" : "block";
    const zero = splitSpaces(v).every(isZero);
    // Only `padding-inline` / `padding-block` cover both sides of the axis.
    const both = !/^(left|right|top|bottom)$/.test(padding[1]) && !padding[2];
    return { kind: "padding", adds: zero ? [] : [axis], clears: zero && both ? [axis] : [] };
  }

  // Borders: the shorthand, its per-side forms and their `-width` longhands.
  // `border-color`, `-style`, `-radius`, `-collapse`, `-spacing` and
  // `-image` change no size.
  const border = /^border(-(inline|block|left|right|top|bottom)(-(start|end))?)?(-width)?$/.exec(p);
  if (!border) return none;
  const side = border[2];
  const axes = !side
    ? ["inline", "block"]
    : /^(inline|left|right)$/.test(side)
      ? ["inline"]
      : ["block"];
  const zero = borderAddsNothing(v, Boolean(border[5]));
  const both = !side || ((side === "inline" || side === "block") && !border[3]);
  return { kind: "border", adds: zero ? [] : axes, clears: zero && both ? axes : [] };
}

function borderAddsNothing(value, widthOnly) {
  const parts = splitSpaces(value);
  if (widthOnly) return parts.every(isZero);
  if (parts.some((part) => part === "none" || part === "hidden")) return true;
  return parts.length === 1 && isZero(parts[0]);
}

const isZero = (part) => /^[-+]?0+(\.0+)?([a-z%]+)?$/.test(part);

/** Split on top-level whitespace, keeping `var(…)` and `calc(…)` whole. */
function splitSpaces(value) {
  const parts = [];
  let depth = 0;
  let current = "";
  for (const ch of value) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (/\s/.test(ch) && depth === 0) {
      if (current) parts.push(current);
      current = "";
    } else current += ch;
  }
  if (current) parts.push(current);
  return parts;
}

/** Split a selector list at its top-level commas. */
function splitSelectors(selector) {
  const out = [];
  let depth = 0;
  let quote = null;
  let current = "";
  for (const ch of selector) {
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    else if (ch === "," && depth === 0) {
      out.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  if (current.trim()) out.push(current.trim());
  return out;
}

/** The last compound selector: the box the rule styles. */
function subjectOf(selector) {
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    else if (depth === 0 && /[\s>+~]/.test(ch)) start = i + 1;
  }
  return selector.slice(start);
}

/** Drop everything in parentheses and brackets: `:not(.x)`, `[data-x]`. */
function topLevel(compound) {
  let depth = 0;
  let out = "";
  for (const ch of compound) {
    if (ch === "(" || ch === "[") depth++;
    if (depth === 0) out += ch;
    if (ch === ")" || ch === "]") depth--;
  }
  return out;
}

/** The parts a selector list styles, by BEM base. */
function partsOf(selectorList) {
  const parts = new Set();
  for (const selector of splitSelectors(selectorList)) {
    const compound = topLevel(subjectOf(selector));
    // A pseudo-element is a box of its own: `.x::after`, `.x::-webkit-scrollbar`.
    const pseudo = /::([\w-]+)|:(before|after|first-line|first-letter)\b/i.exec(compound);
    const suffix = pseudo ? `::${(pseudo[1] ?? pseudo[2]).toLowerCase()}` : "";
    const classes = [...compound.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]);
    if (classes.length) {
      for (const name of classes) parts.add(`.${name.split("--")[0]}${suffix}`);
    } else {
      // No class to hang it on (`.block-prose > :where(table)`): match only
      // the identical selector, so unrelated subjects in a file stay apart.
      parts.add(selector.replace(/\s+/g, " "));
    }
  }
  return parts;
}

const rule = (primary) => (root, result) => {
  if (!validateOptions(result, ruleName, { actual: primary, possible: [true] })) return;

  /**
   * part → its sizing declarations (with what their own rule clears), what
   * adds to each axis, and whether any rule says `box-sizing`.
   */
  const byPart = new Map();
  const entry = (part) => {
    let e = byPart.get(part);
    if (!e) byPart.set(part, (e = { sizing: [], adds: [], boxSizing: false }));
    return e;
  };

  root.walkRules((node) => {
    // Keyframe selectors (`from`, `50%`) are not boxes.
    if (node.parent?.type === "atrule" && /keyframes$/i.test(node.parent.name)) return;
    const parts = partsOf(node.selector);
    const sizing = [];
    const clears = new Set();
    node.each((decl) => {
      if (decl.type !== "decl") return;
      const prop = decl.prop.toLowerCase();
      if (prop === "box-sizing") {
        for (const part of parts) entry(part).boxSizing = true;
        return;
      }
      const axis = SIZING.get(prop);
      if (axis) {
        if (!INTRINSIC.test(decl.value.trim())) sizing.push({ decl, axis });
        return;
      }
      const effect = boxEffect(prop, decl.value);
      for (const cleared of effect.clears) clears.add(`${effect.kind}:${cleared}`);
      for (const added of effect.adds) {
        for (const part of parts) entry(part).adds.push({ decl, axis: added, kind: effect.kind });
      }
    });
    for (const size of sizing) {
      for (const part of parts) entry(part).sizing.push({ ...size, clears });
    }
  });

  const reported = new Set();
  for (const [part, { sizing, adds, boxSizing }] of byPart) {
    if (boxSizing) continue;
    for (const { decl, axis, clears } of sizing) {
      if (reported.has(decl)) continue;
      const adder = adds.find((a) => a.axis === axis && !clears.has(`${a.kind}:${axis}`));
      if (!adder) continue;
      reported.add(decl);
      report({
        result,
        ruleName,
        node: decl,
        message: messages.rejected(
          part,
          `${decl.prop}: ${decl.value}`,
          `${adder.decl.prop}: ${adder.decl.value}`,
        ),
      });
    }
  }
};

rule.ruleName = ruleName;
rule.messages = messages;

export default createPlugin(ruleName, rule);
