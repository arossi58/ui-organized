// Test fixture for interactive.test.svelte.ts: server-renders the interactive
// blocks through Vite's `ssrLoadModule`, in Node, and prints each one's body as
// JSON. A jsdom suite can't load a server build that imports other `.svelte`
// files, or run Vite's esbuild under jsdom's globals, so the test runs this in
// a child process and hydrates the markup it prints.
//
//   node src/lib/ssr-render.fixture.mjs '<cases as JSON>'
//
// Each case is `{ block, props, snippets }`: `snippets` names props to pass as
// snippets, each `{ html }` for a slot or `{ field }` for a per-item one that
// renders `<i>{item[field]}</i>`. `calendarFormats: true` adds an
// EventCalendar's four format functions, which JSON can't carry; they are
// collab.test.svelte.ts's FORMATS, written again here.
import { createServer } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

const cases = JSON.parse(process.argv[2]);

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function weekdayOf(date) {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  const y = month < 3 ? year - 1 : year;
  const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4][month - 1];
  return (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + t + day) % 7;
}
const CALENDAR_FORMATS = {
  formatTitle: (range) =>
    range.view === "month" ? range.date.slice(0, 7) : `${range.start} to ${range.end}`,
  formatDay: (date) => `${WEEKDAYS[weekdayOf(date)]} ${date.slice(0, 10)}`,
  formatWeekday: (date, style) =>
    style === "short" ? WEEKDAYS[weekdayOf(date)].slice(0, 3) : WEEKDAYS[weekdayOf(date)],
  formatTime: (time) => time,
};
const server = await createServer({
  configFile: false,
  root: process.cwd(),
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true, include: [] },
  plugins: [svelte({ configFile: false, hot: false })],
  resolve: { conditions: ["svelte", "import", "node"] },
});
try {
  const { render } = await server.ssrLoadModule("svelte/server");
  const { createRawSnippet } = await server.ssrLoadModule("svelte");
  const blocks = await server.ssrLoadModule("/src/lib/index.ts");
  const bodies = cases.map(({ block, props, snippets = {}, calendarFormats }) => {
    const all = { ...props, ...(calendarFormats ? CALENDAR_FORMATS : {}) };
    for (const [name, spec] of Object.entries(snippets)) {
      all[name] = createRawSnippet((item) => ({
        render: () => ("html" in spec ? spec.html : `<i>${item()[spec.field]}</i>`),
      }));
    }
    return render(blocks[block], { props: all }).body;
  });
  process.stdout.write(JSON.stringify(bodies));
} finally {
  await server.close();
}
