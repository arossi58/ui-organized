// Builds one chart component in the Figma library from extract.mjs's output.
// The body of `async (figma, DATA) => {...}`, run by use_figma. DATA is
// prepare.mjs's output for one component: its page, name, description, Figma
// variant properties and, per variant, the frame upload_assets imported its
// SVG into plus the frame's HTML parts (caption, legend, scale, readout).
//
// Each variant is laid out as C1's charts are: a 560 px column of caption,
// controls (legend or scale legend, and the Table toggle) and the plot. The
// plot is the SVG's own layers: each is named by the tokens it was painted with,
// so its paint is bound to that variable and its text set in the matching text
// style. Gridlines go in a `grid` group, the readout in a `hover` group, and
// both, with the caption parts, are shown and hidden by boolean properties.
//
// Each variant has a `textSize`, as the code's prop does: the plot's own text
// comes styled from the SVG, and the legend, scale legend and Table toggle are
// set here to that size's styles. The caption and the readout keep theirs.
// The variants form a grid, a row per story and a column per size, md first.
//
// The caption is an instance of the shared _Chart/Caption, exposed on the set,
// so each variant keeps its own label and description and a designer edits
// them from the chart's properties. (A text property on the set would give
// every variant the default variant's caption.) A donut's centre value and
// label are the set's text properties: every variant shows the same ones.
// Anything else in the section (the shared _Chart parts on the Line Chart
// page) stays where it is, and the set goes below it.

const PARTS = {
  legend: "2686:14",
  tooltip: "2686:37",
  scale: "2901:195",
  caption: "2923:422",
  sectionRef: "2690:2",
};
const DOC_FILL = "VariableID:335:1215";
const SET_STROKE = { type: "SOLID", color: { r: 0x8a / 255, g: 0x38 / 255, b: 0xf5 / 255 } };
const WIDTH = 560;

const page = await figma.getNodeByIdAsync(DATA.pageId);
await figma.setCurrentPageAsync(page);
const report = {
  bound: 0,
  unbound: [],
  styled: 0,
  unstyled: [],
  opacityMoved: 0,
  opacitySplit: 0,
  ungrouped: 0,
  restyled: 0,
  variants: [],
};

// Variables and styles.
const colorVars = await figma.variables.getLocalVariablesAsync("COLOR");
const byWeb = new Map(colorVars.filter((v) => v.codeSyntax.WEB).map((v) => [v.codeSyntax.WEB, v]));
const byName = new Map(colorVars.map((v) => [v.name, v]));
const variableFor = (css) =>
  byWeb.get(`var(${css})`) ?? byName.get(css.replace(/^--color-/, "").replace("-", "/"));
const firstVar = (value) => value?.match(/var\((--[\w-]+)/)?.[1] ?? null;
const paint = (css) => {
  const v = variableFor(css);
  if (!v) throw new Error(`no variable for ${css}`);
  return figma.variables.setBoundVariableForPaint(
    { type: "SOLID", color: { r: 0, g: 0, b: 0 } },
    "color",
    v,
  );
};
const styles = new Map((await figma.getLocalTextStylesAsync()).map((s) => [s.name, s]));
const style = (name) => {
  const s = styles.get(name);
  if (!s) throw new Error(`no text style ${name}`);
  return s;
};
// The text styles each size sets: the legend's, the Table toggle's and the
// scale legend's label (--chart-text-legend), and the scale's ends
// (--chart-text-plot), as charts-core's chart.css maps them.
const LEGEND_STYLE = {
  sm: "default/body-small",
  md: "default/body-medium",
  lg: "default/body-large",
};
const PLOT_STYLE = { sm: "default/caption", md: "default/body-small", lg: "default/body-medium" };
for (const s of new Set([
  "strong/body-medium",
  "default/body-small",
  "strong/body-small",
  "default/caption",
  "emphasis/caption",
  ...Object.values(LEGEND_STYLE),
  ...Object.values(PLOT_STYLE),
])) {
  await figma.loadFontAsync(style(s).fontName);
}
// A part's text set to a size's style, unless its main component already has it.
const restyle = async (node, styleName) => {
  if (!node) return;
  const s = style(styleName);
  if (node.textStyleId === s.id) return;
  await node.setTextStyleIdAsync(s.id);
  report.restyled++;
};
const text = (name, chars, styleName, fill) => {
  const t = figma.createText();
  t.name = name;
  t.fontName = style(styleName).fontName;
  t.characters = chars;
  t.textStyleId = style(styleName).id;
  t.fills = [paint(fill)];
  return t;
};
const autoFrame = (name, mode, gap = 0) => {
  const f = figma.createFrame();
  f.name = name;
  f.fills = [];
  f.layoutMode = mode;
  f.itemSpacing = gap;
  f.primaryAxisSizingMode = "AUTO";
  f.counterAxisSizingMode = "AUTO";
  f.clipsContent = false;
  return f;
};

// The parts every chart shares.
const legendSet = await figma.getNodeByIdAsync(PARTS.legend);
const tooltipSet = await figma.getNodeByIdAsync(PARTS.tooltip);
const scaleSet = await figma.getNodeByIdAsync(PARTS.scale);
const captionMain = await figma.getNodeByIdAsync(PARTS.caption);
const propKey = (set, prefix) =>
  Object.keys(set.componentPropertyDefinitions).find((k) => k.startsWith(`${prefix}#`));
for (const set of [legendSet, tooltipSet, scaleSet, captionMain]) {
  for (const t of set.findAll((n) => n.type === "TEXT")) await figma.loadFontAsync(t.fontName);
}

// Token names → text style groups, as charts-core's serializer writes them.
const GROUP = {
  "--type-weight-body-default": "default",
  "--type-weight-body-emphasis": "emphasis",
  "--type-weight-body-strong": "strong",
  400: "default",
  500: "default",
  600: "emphasis",
  700: "strong",
  800: "heavy",
};
const SIZE = {
  "--type-size-caption": "caption",
  "--type-size-body-small": "body-small",
  "--type-size-body-medium": "body-medium",
  "--type-size-body-large": "body-large",
};
const parse = (name) =>
  Object.fromEntries(
    name
      .split(" ")
      .map((p) => p.split(":"))
      .filter((p) => p.length === 2 && p[0] && p[1]),
  );

// A paint's own opacity on a bound colour doesn't reach instances: move it to the layer.
const bindPaints = (paints, token) => {
  const v = variableFor(token);
  if (!v || !paints.length || paints[0].type !== "SOLID") {
    report.unbound.push(token);
    return { paints, opacity: 1 };
  }
  report.bound++;
  const opacity = paints[0].opacity ?? 1;
  const bound = figma.variables.setBoundVariableForPaint({ ...paints[0], opacity: 1 }, "color", v);
  return { paints: [bound, ...paints.slice(1)], opacity };
};

async function bindMarks(marks) {
  // Flatten the SVG's plain <g> groups; keep any group holding a mask (a clip path).
  for (const g of marks.findAll((n) => n.type === "GROUP" && n.name === "Group")) {
    if (g.removed || g.children.some((c) => c.isMask)) continue;
    figma.ungroup(g);
    report.ungrouped++;
  }
  const grid = [];
  for (const node of marks.findAll()) {
    const t = parse(node.name);
    if (!Object.keys(t).length) continue;
    // A token for a paint the SVG never drew (a zero-width stroke) has nothing to bind.
    if (t.stroke && !node.strokes?.length) delete t.stroke;
    if (t.fill && Array.isArray(node.fills) && !node.fills.length) delete t.fill;
    if (
      "fills" in node &&
      !t.fill &&
      node.type !== "TEXT" &&
      Array.isArray(node.fills) &&
      node.fills.length
    )
      node.fills = [];
    let fillOpacity = 1;
    let strokeOpacity = 1;
    if (t.fill) ({ paints: node.fills, opacity: fillOpacity } = bindPaints(node.fills, t.fill));
    if (t.stroke)
      ({ paints: node.strokes, opacity: strokeOpacity } = bindPaints(node.strokes, t.stroke));
    if (fillOpacity < 1 || strokeOpacity < 1) {
      if (!t.stroke || !t.fill || fillOpacity === strokeOpacity) {
        node.opacity = (node.opacity ?? 1) * Math.min(fillOpacity, strokeOpacity);
        report.opacityMoved++;
      } else {
        // A translucent fill under an opaque outline (a box plot's box): one layer each.
        const outline = node.clone();
        node.parent.insertChild(node.parent.children.indexOf(node) + 1, outline);
        node.strokes = [];
        node.opacity = (node.opacity ?? 1) * fillOpacity;
        outline.fills = [];
        outline.opacity = (outline.opacity ?? 1) * strokeOpacity;
        outline.name = variableFor(t.stroke)?.name ?? t.stroke;
        report.opacitySplit++;
      }
    }
    if (node.type === "TEXT") {
      const before = {
        x: node.x,
        y: node.y,
        w: node.width,
        h: node.height,
        align: node.textAlignHorizontal,
      };
      await figma.loadFontAsync(node.fontName);
      const group = GROUP[t["font-weight"]];
      const size =
        SIZE[t["font-size"]] ??
        {
          10: "caption",
          12: "body-small",
          14: "body-medium",
          16: "body-large",
          20: "heading-small",
          24: "heading-medium",
        }[node.fontSize];
      const s = group && size && styles.get(`${group}/${size}`);
      if (s) {
        await figma.loadFontAsync(s.fontName);
        await node.setTextStyleIdAsync(s.id);
        report.styled++;
      } else {
        report.unstyled.push(`${node.characters}:${t["font-weight"]}/${t["font-size"]}`);
      }
      node.y = before.y + (before.h - node.height) / 2;
      if (before.align === "RIGHT") node.x = before.x + before.w - node.width;
      else if (before.align === "CENTER") node.x = before.x + (before.w - node.width) / 2;
      node.autoRename = true;
      // A label's halo: SVG paints its stroke under the fill (paint-order), Figma over it,
      // so an outside stroke of half the width draws the same halo without covering the text.
      if (t.stroke && node.strokes.length) {
        node.strokeAlign = "OUTSIDE";
        node.strokeWeight = node.strokeWeight / 2;
        node.strokeJoin = "ROUND";
      }
    } else {
      node.name = [t.fill, t.stroke]
        .filter(Boolean)
        .map((c) => variableFor(c)?.name ?? c)
        .join(" · ");
      if (t.stroke === "--color-chart-grid" && !t.fill && node.parent === marks) grid.push(node);
    }
  }
  if (grid.length) {
    const g = figma.group(grid, marks, 0);
    g.name = "grid";
    return g;
  }
  return null;
}

// The section, styled as every component page is (see the Progress page).
page.backgrounds = [{ type: "SOLID", color: { r: 0x2e / 255, g: 0x2e / 255, b: 0x2e / 255 } }];
const ref = await figma.getNodeByIdAsync(PARTS.sectionRef);
let section = page.children.find((n) => n.type === "SECTION");
if (!section) {
  section = figma.createSection();
  page.appendChild(section);
}
section.name = DATA.title;
section.x = 0;
section.y = 0;
section.fills = ref.fills;
section.strokes = ref.strokes;
section.strokeWeight = ref.strokeWeight;
section.strokeAlign = ref.strokeAlign;
for (const corner of ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"]) {
  const b = ref.boundVariables?.[corner];
  if (b) section.setBoundVariable(corner, await figma.variables.getVariableByIdAsync(b.id));
  else section[corner] = ref[corner];
}
for (const old of section.children.filter(
  (n) => n.name === DATA.name || n.name === "Documentation",
))
  old.remove();

// One component per variant.
const comps = [];
const captions = [];
const toBind = {
  centerValue: [],
  centerLabel: [],
  captionVisible: [],
  legend: [],
  tableToggle: [],
  tooltip: [],
  grid: [],
};
for (const v of DATA.variants) {
  const size = v.variant.textSize ?? "md";
  const svgFrame = page.children.find((n) => n.type === "FRAME" && n.name === v.frame);
  if (!svgFrame) throw new Error(`no imported frame ${v.frame}`);
  const c = figma.createComponent();
  section.appendChild(c);
  c.name = DATA.props?.length
    ? DATA.props.map((p) => `${p}=${v.variant[p]}`).join(", ")
    : DATA.name;
  c.layoutMode = "VERTICAL";
  c.itemSpacing = 12;
  c.primaryAxisSizingMode = "AUTO";
  c.counterAxisSizingMode = "FIXED";
  c.resize(WIDTH, c.height);
  c.fills = [];
  c.clipsContent = false;

  const caption = captionMain.createInstance();
  c.appendChild(caption);
  caption.name = "caption";
  caption.layoutSizingHorizontal = "FILL";
  caption.setProperties({
    [propKey(captionMain, "label")]: v.label ?? DATA.name,
    [propKey(captionMain, "description")]: !!v.description,
    ...(v.description && { [propKey(captionMain, "description-text")]: v.description }),
  });
  captions.push(caption);
  toBind.captionVisible.push(caption);

  if (v.legend.length || v.scale || v.tableToggle) {
    const controls = autoFrame("controls", "HORIZONTAL", 16);
    c.appendChild(controls);
    controls.layoutSizingHorizontal = "FILL";
    controls.counterAxisAlignItems = "CENTER";
    if (v.scale) {
      const s = scaleSet.children.find((k) => k.name === `kind=${v.scale.kind}`).createInstance();
      controls.appendChild(s);
      s.setProperties({
        [propKey(scaleSet, "label")]: v.scale.label ?? "",
        [propKey(scaleSet, "low")]: v.scale.low ?? "",
        [propKey(scaleSet, "high")]: v.scale.high ?? "",
        ...(v.scale.middle != null ? { [propKey(scaleSet, "middle")]: v.scale.middle } : {}),
      });
      for (const t of s.findAll((n) => n.type === "TEXT"))
        await restyle(t, t.name === "label" ? LEGEND_STYLE[size] : PLOT_STYLE[size]);
      toBind.legend.push(s);
    }
    if (v.legend.length) {
      const legend = autoFrame("legend", "HORIZONTAL", 8);
      controls.appendChild(legend);
      legend.layoutWrap = "WRAP";
      legend.counterAxisSpacing = 4;
      legend.layoutSizingHorizontal = "FILL";
      for (const item of v.legend) {
        const main = legendSet.children.find(
          (k) => k.name === `shape=${item.shape}, pressed=${item.pressed}`,
        );
        const inst = main.createInstance();
        legend.appendChild(inst);
        inst.setProperties({ [propKey(legendSet, "label")]: item.label });
        await restyle(
          inst.findOne((n) => n.type === "TEXT" && n.name === "legend-label"),
          LEGEND_STYLE[size],
        );
        const color = firstVar(item.color);
        const key = inst.findOne((n) => n.name === "key");
        if (item.pressed && color) {
          if (item.shape === "hollow") key.strokes = [paint(color)];
          else key.fills = [paint(color)];
        }
      }
      toBind.legend.push(legend);
    }
    if (v.tableToggle) {
      const toggle = autoFrame("view-toggle", "HORIZONTAL");
      toggle.paddingTop = toggle.paddingBottom = 2;
      toggle.paddingLeft = toggle.paddingRight = 8;
      toggle.appendChild(
        text("view-toggle-label", "Table", LEGEND_STYLE[size], "--color-content-secondary"),
      );
      controls.appendChild(toggle);
      toBind.tableToggle.push(toggle);
    }
    // Without a legend to fill the row, a scale legend and the toggle sit at its ends.
    if (!v.legend.length)
      controls.primaryAxisAlignItems = controls.children.length > 1 ? "SPACE_BETWEEN" : "MAX";
  }

  const plot = figma.createFrame();
  plot.name = "plot";
  plot.fills = [];
  plot.clipsContent = false;
  c.appendChild(plot);
  plot.resize(WIDTH, Math.round(v.plot.h));
  plot.appendChild(svgFrame);
  svgFrame.name = "marks";
  svgFrame.fills = [];
  svgFrame.clipsContent = false;
  svgFrame.x = v.viewBox?.[0] ?? 0;
  svgFrame.y = v.viewBox?.[1] ?? 0;
  const grid = await bindMarks(svgFrame);
  if (grid) toBind.grid.push(grid);
  if (v.center) {
    const texts = svgFrame.findAll((n) => n.type === "TEXT");
    const at = (chars) => chars && texts.find((t) => t.characters.trim() === chars);
    const value = at(v.center.value);
    const centerLabel = at(v.center.label);
    if (value) toBind.centerValue.push(value);
    if (centerLabel) toBind.centerLabel.push(centerLabel);
  }

  if (v.readout) {
    const r = v.readout;
    const shape = r.rows.find((row) => row.shape)?.shape ?? "rect";
    const main =
      tooltipSet.children.find((k) => k.name === `shape=${shape}`) ??
      tooltipSet.children.find((k) => k.name === "shape=rect");
    const tip = main.createInstance();
    const hover = figma.group([tip], plot);
    hover.name = "hover";
    tip.name = "tooltip";
    tip.x = Math.round(r.box.x);
    tip.y = Math.round(r.box.y);
    tip.setProperties({ [propKey(tooltipSet, "title")]: r.title ?? "" });
    if (!r.title) tip.findOne((n) => n.name === "title").visible = false;
    const rows = tip.findOne((n) => n.name === "rows").children;
    rows.forEach((row, i) => {
      const d = r.rows[i];
      row.visible = Boolean(d);
      if (!d) return;
      const key = row.findOne((n) => n.name === "key");
      const color = firstVar(d.color);
      if (!d.shape) key.visible = false;
      else if (color) {
        if (d.shape === "hollow") key.strokes = [paint(color)];
        else key.fills = [paint(color)];
      }
      row.findOne((n) => n.name === "value").characters = d.value;
      row.findOne((n) => n.name === "label").characters = d.label;
    });
    tip.resize(Math.round(r.box.w), tip.height);
    tip.primaryAxisSizingMode = "AUTO";
    toBind.tooltip.push(hover);
  }
  comps.push(c);
  report.variants.push({ id: c.id, name: c.name, h: Math.round(c.height) });
}

// A set when there are variants, laid out in a grid with 24 px padding and gaps.
let node;
if (comps.length > 1) {
  node = figma.combineAsVariants(comps, section);
  // A row per story and a column per text size; md, the default, top left.
  const sized = DATA.props.includes("textSize");
  const cols = sized ? 3 : comps.length <= 2 ? comps.length : comps.length <= 4 ? 2 : 3;
  let y = 24;
  for (let i = 0; i < comps.length; i += cols) {
    const row = comps.slice(i, i + cols);
    row.forEach((c, j) => {
      c.x = 24 + j * (WIDTH + 24);
      c.y = y;
    });
    y += Math.max(...row.map((c) => c.height)) + 24;
  }
  node.resize(24 + cols * (WIDTH + 24), y);
  node.fills = [];
  node.strokes = [SET_STROKE];
  node.strokeWeight = 1;
  node.strokeAlign = "INSIDE";
  node.dashPattern = [10, 5];
  node.cornerRadius = 5;
} else {
  node = comps[0];
}
node.name = DATA.name;
node.description = DATA.description;
// Below anything else the section holds, 48 px clear.
const others = section.children.filter((n) => n !== node);
node.x = 100;
node.y = others.length ? Math.max(...others.map((n) => n.y + n.height)) + 48 : 100;

// The caption's own properties (label, description, description-text) show on
// the chart through its exposed instance.
for (const caption of captions) caption.isExposedInstance = true;

// Boolean properties, as C1's charts have them, and a donut's centre text. A
// text property's default is the default variant's text, which every variant
// then shows.
const first = DATA.variants[0];
const PROPS = [
  ["captionVisible", "BOOLEAN", true, "captionVisible"],
  ["legend", "BOOLEAN", true, "legend"],
  ["tableToggle", "BOOLEAN", true, "tableToggle"],
  ["tooltip", "BOOLEAN", false, "tooltip"],
  ["grid", "BOOLEAN", true, "grid"],
  ["centerLabel", "TEXT", first.center?.label ?? "", "centerLabel"],
  ["centerValue", "TEXT", first.center?.value ?? "", "centerValue"],
];
for (const [prop, type, def, nodes] of PROPS) {
  if (!toBind[nodes].length || (type === "TEXT" && !def)) continue;
  // A chart whose code always draws its gridlines gets no switch for them.
  if (prop === "grid" && DATA.gridToggle === false) continue;
  const key = node.addComponentProperty(prop, type, def);
  const field = type === "TEXT" ? "characters" : "visible";
  for (const n of toBind[nodes])
    n.componentPropertyReferences = { ...n.componentPropertyReferences, [field]: key };
}

// The docs link, 21 px below the set.
const doc = text("Documentation", "Documentation", "strong/body-medium", "--color-content-primary");
section.appendChild(doc);
doc.fills = [
  figma.variables.setBoundVariableForPaint(
    { type: "SOLID", color: { r: 0, g: 0, b: 0 } },
    "color",
    await figma.variables.getVariableByIdAsync(DOC_FILL),
  ),
];
doc.textDecoration = "UNDERLINE";
doc.hyperlink = { type: "URL", value: `https://uiorganized.com/docs/${DATA.slug}` };
doc.x = 100;
doc.y = node.y + node.height + 21;
section.resizeWithoutConstraints(
  Math.max(...section.children.map((n) => n.x + n.width)) + 100,
  Math.max(...section.children.map((n) => n.y + n.height)) + 100,
);

report.node = node.id;
report.section = section.id;
report.unbound = [...new Set(report.unbound)];
report.size = [Math.round(node.width), Math.round(node.height)];
return report;
