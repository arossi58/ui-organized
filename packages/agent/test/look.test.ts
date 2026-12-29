import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { BrowserError, findBrowser } from "../src/look/browser.js";
import { look, toUrl, type LookResult } from "../src/look/look.js";
import { buildProfile } from "../src/scan/profile.js";
import { tokenCheck } from "../src/scan/tokens.js";
import { project, THEME } from "./helpers.js";

const page = (css: string, body: string, head = '<title>T</title><meta name="viewport" content="width=device-width">'): string =>
  `<!doctype html><html lang="en"><head>${head}<style>body{margin:0;padding:16px;font:16px/1.5 sans-serif;color:#222;background:#fff}button{min-height:44px;min-width:44px}${css}</style></head><body>${body}</body></html>`;

describe("look, without a browser", () => {
  it("takes addresses and files, and nothing else", () => {
    const cwd = project({ "a.html": "x" });
    expect(toUrl("localhost:3000/x", cwd)).toBe("http://localhost:3000/x");
    expect(toUrl("a.html", cwd)).toMatch(/^file:.*a\.html$/);
    for (const bad of ["chrome://settings", "javascript:alert(1)", "data:text/html,x", "nope.html"]) expect(() => toUrl(bad, cwd), bad).toThrow(BrowserError);
  });
  it("uses CHROME_PATH, and doesn't quietly fall back when it's wrong", () => {
    expect(findBrowser({ CHROME_PATH: "/nowhere" })).toBeUndefined();
  });
});

// CI must have one, so this can't pass there by not running.
it.runIf(process.env.CI)("CI has a browser", () => expect(findBrowser()).toBeDefined());

describe.runIf(findBrowser())("look", { timeout: 60_000 }, () => {
  let bad: LookResult;
  let good: LookResult;
  const at = (r: LookResult, rule: string): string[] => r.findings.filter((f) => f.rule === rule).map((f) => `${f.where} [${f.at.join(", ")}]`);

  beforeAll(async () => {
    if (process.getuid?.() === 0) process.env.UI_DESIGNER_NO_SANDBOX = "1";
    const cwd = project({
      "bad.html": page(
        `[data-theme=dark] body{background:#111;color:#333}.over{background:linear-gradient(#000,#fff);color:#fff;padding:20px 0 60px}.over p{margin:60px 0 0}
         .wide{width:700px}.none:focus{outline:0}.grid{display:grid;grid-template-columns:60px 1fr}.off{position:absolute;left:-999px}.loop{animation:s 1s infinite}@keyframes s{to{transform:rotate(1turn)}}.btn{background:#eee}.btn:hover{background:#ddd}.btn--danger{background:#a00;color:#fff}.small{min-width:0;min-height:0;width:16px;height:16px;padding:0}`,
        `<main><h1>Title</h1><h3>Skipped</h3><div class="over"><p>Over the pale end</p></div><div class="wide">Wide</div><button class="none">No ring</button><button>Ring</button><button class="btn btn--danger">Remove</button>
         <button class="small"><svg width="8" height="8"></svg></button><a class="off" href="#x">Hidden</a><div class="loop">o</div><div class="grid"><b>01632960114</b><span>Sunday</span></div><svg width="60" height="20"><text x="30" y="14">Next plank</text></svg><img src="gone.png" alt="Gone"></main>`,
      ),
      "good.html": page(
        `button:focus-visible{outline:2px solid #1448c8;outline-offset:2px}@media(prefers-color-scheme:dark){body{background:#111;color:#eee}a{color:#9db8ff}button:focus-visible{outline-color:#9db8ff}}
         .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.scroll{overflow-x:auto}.scroll div{width:900px}@media(prefers-reduced-motion:no-preference){.loop{animation:s 1s infinite}}@keyframes s{to{transform:rotate(1turn)}}
         .fade{color:#fff;background:linear-gradient(90deg,#000,#333)}`,
        `<main><h1>Title</h1><h2>Next</h2><p>Words with <a href="#a">a link</a> inside.</p><p class="fade">Dark all the way</p><span class="sr" style="color:#fff">For screen readers</span><div class="scroll" tabindex="0" role="region" aria-label="Wide table"><div>Scrolls by itself</div></div><div class="loop">o</div><button>Save</button><button disabled style="color:#ccc">Later</button></main>`,
      ),
    });
    [bad, good] = await Promise.all(["bad", "good"].map((n) => look({ url: toUrl(`${n}.html`, cwd), widths: [320, 1280], shots: join(cwd, n), wait: "50" }))) as [LookResult, LookResult];
    expect(good.shots.length).toBeGreaterThan(2);
    expect(good.shots.every((s) => existsSync(s))).toBe(true);
  }, 60_000);

  it("finds nothing wrong with a sound page", () => expect(good.findings).toEqual([]));
  it("finds a dark theme behind a setting or an attribute", () => expect([good.modes, bad.modes]).toEqual([["light", "dark"], ["light", "dark"]]));
  it("reads contrast from the pixels behind the text", () => expect(at(bad, "text-contrast").join()).toMatch(/Over the pale end/));
  it("says which mode fails", () => expect(at(bad, "text-contrast").find((f) => f.startsWith("h1"))).toBe('h1 "Title" [320 dark, 1280 dark]'));
  it("finds what's too wide, only where it is", () => expect(at(bad, "page-overflow")).toEqual(['div.wide "Wide" [320, 320 dark]']));
  it("presses Tab and sees what isn't there", () => {
    expect(at(bad, "focus-invisible").join()).toMatch(/No ring/);
    expect(at(bad, "focus-invisible").join()).not.toMatch(/"Ring"/);
    expect(at(bad, "focus-lost").join()).toMatch(/Hidden/);
  });
  it("reads a stylesheet in its own file, which the page itself can't", async () => {
    const cwd = project({ "s.css": "body{background:#fff}[data-theme=dark] body{background:#111;color:#333}", "p.html": page("", "<main><h1>Title</h1></main>", '<title>T</title><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="s.css">').replace(";color:#222;background:#fff", "") });
    const result = await look({ url: toUrl("p.html", cwd), widths: [1280], shots: join(cwd, "s"), wait: "50" });
    expect(result.modes).toEqual(["light", "dark"]);
    expect(at(result, "text-contrast")).toEqual(['h1 "Title" [1280 dark]']);
  });
  it("finds a label cut off by its drawing", () => expect(at(bad, "clipped-text").join()).toMatch(/Next plank/));
  it("doesn't mistake a dark section, a highlight, hidden words or nested headings for faults", async () => {
    const css = `.dark{background:#123c2e;color:#f4f6f1}.dark b{color:#ffd23f}h1,h2,h3{line-height:1.6}
      .hi{background:linear-gradient(transparent 14%,#ffe45c 14% 88%,transparent 88%);color:#14211d}
      li{position:relative;color:#465470;border:1px dashed #b9c4d2;padding:12px;list-style:none}
      .rest{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`;
    const cwd = project({ "p.html": page(css, `<main><div class="dark"><h1>Cover it <span class="hi">tonight</span></h1><b>Now</b></div><section><div><div><h2>First</h2></div></div><h3>Under it</h3></section><ul><li><span aria-hidden="true">May</span><span class="rest">May: closed</span></li></ul></main>`) });
    const result = await look({ url: toUrl("p.html", cwd), widths: [1280], shots: join(cwd, "s"), wait: "50" });
    expect([result.modes, result.findings]).toEqual([["light"], []]);
  });
  it("still finds a theme kept in a class that a preview on the page also uses", async () => {
    const css = `:root{--bg:#fff;--ink:#111}.dark{--bg:#111;--ink:#eee}body,.dark{background:var(--bg);color:var(--ink)}`;
    const cwd = project({ "p.html": page(css, `<main><h1>T</h1><p class="dark">Preview</p></main>`) });
    expect((await look({ url: toUrl("p.html", cwd), widths: [1280], shots: join(cwd, "s"), wait: "50" })).modes).toEqual(["light", "dark"]);
  });
  it("says what changed since earlier pictures, and marks it", async () => {
    const make = (label: string, colour: string): string => page(".r{height:80px;width:80px}", `<main><h1>T</h1><div class="r" style="background:${colour}"></div><p>${label}</p></main>`);
    const cwd = project({ "a.html": make("One", "#fff") , "b.html": make("One", "#d00") });
    const shot = (file: string, shots: string, compare?: string): Promise<LookResult> => look({ url: toUrl(file, cwd), widths: [1280], shots: join(cwd, shots), compare: compare && join(cwd, compare), wait: "50" });
    await shot("a.html", "s1");
    expect((await shot("a.html", "s2", "s1")).changes).toEqual([]);
    const { changes } = await shot("b.html", "s3", "s1");
    expect(changes).toHaveLength(1);
    expect(changes![0]!.detail).toMatch(/inside 80×80px at 16, /);
    expect(existsSync(changes![0]!.marked!)).toBe(true);
  });
  it("finds words that wider spacing cuts off, and leaves a box that grows alone", async () => {
    const cwd = project({ "p.html": page(".fixed{width:130px;height:24px;overflow:hidden}.grows{width:130px;overflow:hidden}", `<main><h1>T</h1><div class="fixed">Saved on Friday</div><div class="grows">Saved on Friday</div></main>`) });
    const result = await look({ url: toUrl("p.html", cwd), widths: [1280], shots: join(cwd, "s"), wait: "50" });
    expect(result.findings.map((f) => `${f.rule} ${f.where}`)).toEqual(['text-spacing div.fixed "Saved on Friday"']);
  });
  it("finds a colour the tokens don't have, only on a page that wears them", async () => {
    const wears = `${THEME}[data-theme="light"] body{background:var(--color-surface-base);color:var(--color-content-primary)}h1{font-size:24px}`;
    const html = (css: string): string => page(css, `<main><h1>T</h1><p>a</p><p>b</p><p>c</p><p>d</p><p>e</p><p style="color:#7a1fa2">Odd</p></main>`).replace("<html", '<html data-theme="light"');
    const cwd = project({ "theme.css": THEME, "p.html": html(wears), "q.html": html("body{color:#345}") });
    const known = tokenCheck(buildProfile(cwd).tokens);
    const odd = async (file: string): Promise<string[]> => (await look({ url: toUrl(file, cwd), widths: [1280], shots: join(cwd, "s"), wait: "50", known })).findings.filter((f) => f.rule === "off-token").map((f) => f.where);
    expect(await odd("p.html")).toEqual(["text rgb(122, 31, 162)"]);
    expect(await odd("q.html")).toEqual([]);
  });
  it("keeps its place in an app that redraws when the window changes", async () => {
    const cwd = project({ "p.html": page("button:focus-visible{outline:2px solid #1448c8;outline-offset:2px}", `<main><h1>T</h1><div id="r"></div></main><script>const draw=()=>r.innerHTML="<button>One</button> <button>Two</button> <button>Three</button>";draw();addEventListener("resize",draw)</script>`) });
    const result = await look({ url: toUrl("p.html", cwd), widths: [1280], shots: join(cwd, "s"), wait: "50" });
    expect([result.stops, result.findings]).toEqual([3, []]);
  });
  it("starts Tab at the top, or at the top of an open dialog, wherever focus was", async () => {
    const ring = "button:focus-visible{outline:2px solid #1448c8;outline-offset:2px}";
    const cwd = project({
      "auto.html": page(ring, "<main><h1>T</h1><button>One</button> <button>Two</button> <button autofocus>Three</button></main>"),
      "dialog.html": page(ring, '<main><h1>T</h1><button>Behind</button></main><dialog aria-label="Move"><button>One</button> <button autofocus>Two</button></dialog><script>document.querySelector("dialog").showModal()</script>'),
    });
    const [auto, dialog] = await Promise.all(["auto", "dialog"].map((n) => look({ url: toUrl(`${n}.html`, cwd), widths: [1280], shots: join(cwd, n), wait: "50" })));
    expect([auto!.stops, dialog!.stops]).toEqual([3, 2]);
  });
  it("finds what a short window can't reach, what's covered, and what traps the scroll", async () => {
    const rows = (n: number): string => Array.from({ length: n }, (_, i) => `<p>Row ${i + 1}</p>`).join("");
    const cwd = project({
      "locked.html": page("body{padding:0;overflow:hidden;height:100vh}.pane{height:100vh;overflow:hidden}", `<main class="pane"><h1>Title</h1>${rows(6)}<div style="height:200px"></div><button>Save the visit</button></main>`),
      "bars.html": page(".top{position:sticky;top:0;height:150px;background:#fff}.end{position:fixed;inset:auto 0 0;height:90px;background:#eee}", `<header class="top">Orders</header><main><h1>Title</h1>${rows(60)}</main><footer class="end">2 selected</footer>`),
      "trap.html": page(".list{height:85vh;overflow-y:auto}", `<main><h1>Title</h1><div class="list" tabindex="0" role="region" aria-label="Orders">${rows(60)}</div>${rows(30)}<label>Name <input style="width:1200px"></label></main>`),
      // The same three arrangements, done properly.
      "sound.html": page(`body{padding:0}.nav{position:sticky;top:0;height:100dvh;overflow-y:auto}.app{display:grid;grid-template-columns:220px minmax(0,1fr)}.end{position:fixed;inset:auto 0 0;height:56px;background:#eee}main{padding-bottom:80px}@media(max-width:600px){.app{display:block}.nav{display:none}}`, `<a href="#m" style="position:absolute;top:-60px">Skip</a><div class="app"><nav class="nav" aria-label="Main">${rows(40)}</nav><main><h1>Title</h1>${rows(60)}<button aria-expanded="false" style="width:100%">Details</button></main></div><footer class="end">2 selected</footer>`),
      "panes.html": page("body{padding:0;height:100dvh;display:flex}body>*{flex:1;overflow-y:auto;min-height:0}", `<nav aria-label="Orders" tabindex="0">${rows(50)}</nav><main tabindex="0"><h1>Title</h1>${rows(50)}</main>`),
    });
    const [locked, bars, trap, sound, panes] = (await Promise.all(["locked", "bars", "trap", "sound", "panes"].map((n) => look({ url: toUrl(`${n}.html`, cwd), widths: [375, 1440], shots: join(cwd, n), wait: "50" })))) as [LookResult, LookResult, LookResult, LookResult, LookResult];
    expect(at(locked, "cut-off").join()).toMatch(/Save the visit.*1440×500/);
    expect(at(bars, "end-covered").join()).toMatch(/Row (59|60)/);
    expect(at(bars, "pinned-space")).toHaveLength(1);
    expect(at(bars, "pinned-space")[0]).toMatch(/\[812×375, 1440×500\]/);
    expect(at(trap, "scroll-trap").join()).toMatch(/div\.list/);
    expect(at(trap, "stretched").join()).toMatch(/input \[1440/);
    expect(at(sound, "small-target").concat(at(sound, "tight-target")).join()).not.toMatch(/Skip/);
    const layout = ["cut-off", "end-covered", "pinned-space", "scroll-trap", "stretched"];
    expect([sound, panes].flatMap((r) => layout.flatMap((rule) => at(r, rule)))).toEqual([]);
  });
  it("doesn't measure words against a pinned bar they happen to be under", async () => {
    const cwd = project({ "p.html": page(".end{position:fixed;inset:auto 0 0;height:120px;background:#222;color:#fff}main{padding-bottom:140px}.pale{color:#ccc}", `<main><h1>Title</h1>${"<p>Row</p>".repeat(60)}<p class="pale">Pale</p></main><footer class="end">Total<p style="color:#444">Dim</p></footer>`) });
    const result = await look({ url: toUrl("p.html", cwd), widths: [375], shots: join(cwd, "s"), wait: "50" });
    expect(at(result, "text-contrast")).toEqual(['p.pale "Pale" [375]', 'p "Dim" [375]']);
  });
  it("doesn't measure words scrolled out of sight in a pane against what's below it", async () => {
    const cwd = project({ "p.html": page(".pane{height:200px;overflow-y:auto}.end{background:#222;color:#fff;height:400px}.pale{color:#ccc}", `<main><h1>Title</h1><div class="pane" tabindex="0"><p class="pale">Pale</p>${"<p>Row</p>".repeat(30)}</div><div class="end">Total</div></main>`) });
    const result = await look({ url: toUrl("p.html", cwd), widths: [1280], shots: join(cwd, "s"), wait: "50" });
    expect(at(result, "text-contrast")).toEqual(['p.pale "Pale" [1280]']);
  });
  it("the app frame in the layout guide works as written", async () => {
    const css = /```css\n([\s\S]*?)```/.exec(readFileSync(join(import.meta.dirname, "../skills/ui-layout/references/app-frame.md"), "utf8"))![1]!;
    const links = Array.from({ length: 40 }, (_, i) => `<p>Order ${i + 1}</p>`).join("");
    const app = (open: boolean): string => page(`body{padding:0}h1,p{margin:0;padding:8px}.app-bar,.app-nav{background:#fff}${css}`, `<div class="app"><header class="app-bar">Depot</header><nav class="app-nav" aria-label="Main">${links}</nav><main class="app-page"><div class="panes" data-open="${open}"><section tabindex="0" aria-label="Orders"><h1>Orders</h1>${links}</section><section tabindex="0" aria-label="Order"><h2>Order 7</h2>${links}</section></div></main></div>`);
    const cwd = project({ "list.html": app(false), "open.html": app(true) });
    const results = await Promise.all(["list", "open"].map((n) => look({ url: toUrl(`${n}.html`, cwd), widths: [320, 768, 1440], shots: join(cwd, n), wait: "50" })));
    // With a record open on a phone, the list and its h1 are away, which is a matter for the page.
    for (const r of results) expect(r.findings.filter((f) => !["headings", "focus-invisible", "focus-faint"].includes(f.rule))).toEqual([]);
  });
  it("points at things", () => expect(at(bad, "hover-contrast").join()).toMatch(/btn--danger "Remove"/));
  it.each(["no-name", "headings", "motion-not-reduced", "broken-image", "small-target", "text-overlap"])("finds %s", (rule) => expect(at(bad, rule)).toHaveLength(1));
  it("finds what reduced motion loses, and what goes on moving anyway", async () => {
    const css = `.reveal{opacity:0}@media(prefers-reduced-motion:no-preference){.reveal.in{opacity:1}}section{min-height:700px}`;
    const js = `const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&e.target.classList.add("in")));document.querySelectorAll(".reveal").forEach(e=>io.observe(e));
      let x=0;setInterval(()=>{x+=2;tick.style.transform="translateX("+x+"px)"},16);
      addEventListener("scroll",()=>{far.style.transform="translateY("+scrollY*.4+"px)"})`;
    const cwd = project({ "p.html": page(css, `<main><h1>T</h1><section><p class="reveal">Our prices</p></section><section><p id="tick" class="tick">News</p></section><section><p id="far" class="far">Far away</p></section></main><script>${js}</script>`) });
    const result = await look({ url: toUrl("p.html", cwd), widths: [1280], shots: join(cwd, "s"), wait: "50" });
    expect(at(result, "lost-without-motion")).toEqual(['p.reveal.in "Our prices" [1280]']);
    expect(result.findings.filter((f) => f.rule === "motion-not-reduced").map((f) => `${f.where}: ${f.detail}`)).toEqual([
      'p.tick "News": a script keeps moving it with reduced motion on',
      'p.far "Far away": drifts as the page scrolls, with reduced motion on',
    ]);
  });
  it("leaves alone what reduced motion is meant to change, and what follows the scroll", async () => {
    const css = `section{min-height:700px}.slides{position:relative;height:40px}.slides p{position:absolute;inset:0;margin:0;opacity:0}.slides .on{opacity:1}@media(prefers-reduced-motion:reduce){.pause{display:none}}
      .bar{height:4px;background:#222;transform-origin:0 0}.rows{position:absolute;top:0;left:900px}
      @media(prefers-reduced-motion:no-preference){@supports(animation-timeline:view()){.rise{animation:rise linear both;animation-timeline:view();animation-range:entry}}}@keyframes rise{from{opacity:0;translate:0 40px}}`;
    const js = `const calm=matchMedia("(prefers-reduced-motion:reduce)").matches;const ps=[...document.querySelectorAll(".slides p")];let i=0;ps[0].className="on";if(!calm)setInterval(()=>{ps[i].className="";i=(i+1)%2;ps[i].className="on"},300);
      let n=0;setInterval(()=>{n+=9;count.style.transform="translateY(-"+n+"px)"},450);addEventListener("scroll",()=>{bar.style.transform="scaleX("+scrollY/2000+")";rows.style.transform="translateY("+scrollY+"px)"})`;
    const cwd = project({ "p.html": page(css, `<main style="position:relative"><h1>T</h1><div id="bar" class="bar"></div><div id="rows" class="rows">Row 40</div><b id="count" style="display:inline-block">5</b><button class="pause">Pause the slides</button><div class="slides"><p>First slide</p><p>Second slide</p></div><section><p>One</p></section><section><p class="rise">Rises as you scroll</p></section><section><p>Three</p></section></main><script>${js}</script>`) });
    expect((await look({ url: toUrl("p.html", cwd), widths: [1280], shots: join(cwd, "s"), wait: "50" })).findings).toEqual([]);
  });
  it("the arrival in the scrolling guide works as written, and rests visible", async () => {
    const css = /```css\n([\s\S]*?)```/.exec(readFileSync(join(import.meta.dirname, "../skills/ui-motion/references/scroll.md"), "utf8"))![1]!;
    const cwd = project({ "p.html": page(`section{min-height:900px}${css}`, `<main><h1>T</h1><section></section><p class="arrive">Far down the page</p><section></section></main><script>addEventListener("load",()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const o=()=>+getComputedStyle(document.querySelector(".arrive")).opacity;const before=o();document.querySelector(".arrive").scrollIntoView({block:"center",behavior:"instant"});requestAnimationFrame(()=>requestAnimationFrame(()=>{const calm=matchMedia("(prefers-reduced-motion:reduce)").matches;if(o()!==1||before!==(calm?1:0))throw Error("opacity "+before+" then "+o());scrollTo(0,0)}))})))</script>`) });
    expect((await look({ url: toUrl("p.html", cwd), widths: [1280], shots: join(cwd, "s"), wait: "50" })).findings).toEqual([]);
  });
  it("finds a phone or email link that doesn't go to what it shows", async () => {
    const link = (href: string, text: string): string => `<p><a href="${href}" style="display:inline-block;padding:12px">${text}</a></p>`;
    const bad = link("tel:+441394555182", "Call 01394 555 0182") + link("mailto:helo@tidewater.example", "hello@tidewater.example");
    const good = link("tel:+4413945550182", "01394 555 0182") + link("tel:01394-555-0182", "+44 (0)1394 555 0182") + link("tel:+15550100200;ext=5", "(555) 010-0200 ext 5") + link("tel:112", "Call 112") + link("tel:+4413945550182", "Call the shed, open 10 to 3") + link("mailto:Hello@tidewater.example?subject=Hi", "hello@tidewater.example");
    const cwd = project({ "p.html": page("", `<main><h1>T</h1>${bad}${good}</main>`) });
    const result = await look({ url: toUrl("p.html", cwd), widths: [1280], shots: join(cwd, "s"), wait: "50" });
    expect(result.findings.map((f) => `${f.rule} ${f.where}`)).toEqual(['link-mismatch a "Call 01394 555 0182"', 'link-mismatch a "hello@tidewater.example"']);
  });
  it("notices a starter's title and a share image nobody else can open", async () => {
    const cwd = project({ "p.html": page("", "<main><h1>T</h1></main>", '<title>Vite + React + TS</title><meta name="viewport" content="width=device-width"><meta property="og:image" content="/share.png">') });
    const result = await look({ url: toUrl("p.html", cwd), widths: [1280], shots: join(cwd, "s"), wait: "50" });
    expect(result.findings.map((f) => `${f.rule}: ${f.detail}`)).toEqual(['page-head: the title is still "Vite + React + TS", og:image is "/share.png", which other sites can\'t open']);
  });
});
