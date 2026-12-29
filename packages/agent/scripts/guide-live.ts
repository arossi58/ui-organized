/**
 * Whether every page `guide` can be asked for is still there. Apple and Google rename pages
 * now and then, and nothing in the repo would notice. Run it before a release:
 *   pnpm --filter @ui-organized/agent guide:live
 */
import { pages, topics } from "../src/guide/guide.js";

const get = (url: string): Promise<Response> => fetch(url, { signal: AbortSignal.timeout(20_000) });
const sitemap = await (await get("https://m3.material.io/sitemap.xml")).text();
const urls = [...new Set([...topics("ios").flatMap((t) => pages("ios", t)), ...topics("android").flatMap((t) => pages("android", t))])];

const opens = async (url: string): Promise<boolean> => {
  // Material's site answers 200 for anything, so its own list decides.
  if (url.startsWith("https://m3.material.io")) return sitemap.includes(`${url}<`);
  if (url.startsWith("https://developer.apple.com")) return (await get(`${url.replace(".com/", ".com/tutorials/data/")}.json`)).ok;
  return (await get(`${url}.md.txt`)).ok;
};

const gone: string[] = [];
const queue = [...urls];
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let url = queue.shift(); url; url = queue.shift()) if (!(await opens(url).catch(() => false))) gone.push(url);
  }),
);
console.log(gone.length ? `Gone or unreachable:\n${gone.join("\n")}` : `All ${urls.length} pages open.`);
process.exitCode = gone.length ? 1 : 0;
