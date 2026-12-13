/**
 * The cases Section, Container and Grid are compared in, shared by the SSR
 * specs (`src/cases`) and the browser scenarios, which Playwright loads without
 * Vite and so can't import a spec that imports a `.svelte` or `.vue` fixture.
 *
 * `as` stands for React's `render`: Svelte and Vue take the tag as `as`, and
 * Angular puts the block's attribute on another host.
 */
export const SECTION_CASES = [
  { name: "default" },
  ...(["subtle", "inverse", "none"] as const).map((tone) => ({
    name: `tone/${tone}`,
    props: { tone },
  })),
  ...(["none", "sm", "lg"] as const).map((padding) => ({
    name: `padding/${padding}`,
    props: { padding },
  })),
  ...(["sm", "md", "full"] as const).map((width) => ({ name: `width/${width}`, props: { width } })),
  { name: "as footer", props: { as: "footer" } },
];

export const CONTAINER_CASES = [
  { name: "default" },
  ...(["sm", "md", "full"] as const).map((width) => ({ name: `width/${width}`, props: { width } })),
  { name: "as section", props: { as: "section" } },
];

/**
 * Four cells, so every column count shows a full first row; `as: "ul"` makes
 * the cells list items, the way a caller's `render={<ul />}` would need.
 */
export const GRID_CASES = [
  { name: "default" },
  ...([1, 2, 4] as const).map((columns) => ({ name: `columns/${columns}`, props: { columns } })),
  { name: "gap/lg", props: { gap: "lg" } },
  { name: "as list", props: { as: "ul" } },
];

export const GRID_CELLS = ["Cell 1", "Cell 2", "Cell 3", "Cell 4"];
