import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import type { Readable, Writable } from "node:stream";

/**
 * Drives the Chrome that's already on the machine, with nothing to install.
 *
 * It talks over a pipe rather than a debugging port, so no other program can
 * reach the browser while it runs. The profile is new and temporary: none of the
 * person's cookies, sign-ins or extensions are in it.
 */
export function findBrowser(env = process.env, platform = process.platform): string | undefined {
  if (env.CHROME_PATH) return existsSync(env.CHROME_PATH) ? env.CHROME_PATH : undefined;
  const home = homedir();
  const paths: string[] = [];
  if (platform === "darwin") {
    for (const app of ["Google Chrome", "Chromium", "Microsoft Edge", "Brave Browser", "Google Chrome Canary"])
      for (const base of ["/Applications", join(home, "Applications")]) paths.push(`${base}/${app}.app/Contents/MacOS/${app}`);
  } else if (platform === "win32") {
    for (const base of [env.PROGRAMFILES, env["PROGRAMFILES(X86)"], env.LOCALAPPDATA])
      if (base) paths.push(join(base, "Google/Chrome/Application/chrome.exe"), join(base, "Microsoft/Edge/Application/msedge.exe"));
  } else {
    for (const dir of (env.PATH ?? "").split(":"))
      for (const name of ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "brave-browser"]) if (dir) paths.push(join(dir, name));
  }
  const found = paths.find((p) => existsSync(p));
  if (found) return found;
  // What Playwright downloaded, if the project tests with it.
  const cache = env.PLAYWRIGHT_BROWSERS_PATH ?? join(home, platform === "darwin" ? "Library/Caches" : platform === "win32" ? "AppData/Local" : ".cache", "ms-playwright");
  if (!existsSync(cache)) return undefined;
  for (const dir of readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse())
    for (const inner of ["chrome-linux/chrome", "chrome-linux64/chrome", "chrome-win/chrome.exe", "chrome-win64/chrome.exe", "chrome-mac/Chromium.app/Contents/MacOS/Chromium", "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"])
      if (existsSync(join(cache, dir, inner))) return join(cache, dir, inner);
  return undefined;
}

type Params = Record<string, unknown>;
type Listener = (params: Params) => void;

export class BrowserError extends Error {}

export class Browser {
  private next = 0;
  private waiting = new Map<number, { resolve: (value: never) => void; reject: (error: Error) => void }>();
  private listeners = new Map<string, Listener[]>();
  private stderr = "";
  private closed = false;

  private constructor(private process: ChildProcess, private dir: string) {
    const [input, output] = [process.stdio[3] as Writable, process.stdio[4] as Readable];
    input.on("error", () => {});
    let rest = "";
    output.setEncoding("utf8");
    output.on("data", (chunk: string) => {
      const parts = (rest + chunk).split("\0");
      rest = parts.pop()!;
      for (const part of parts) this.receive(JSON.parse(part) as { id?: number; result?: never; error?: { message: string }; method?: string; params?: Params; sessionId?: string });
    });
    process.stderr!.on("data", (d: Buffer) => (this.stderr = (this.stderr + d.toString()).slice(-2000)));
    const stop = (why: string): void => {
      this.closed = true;
      for (const { reject } of this.waiting.values()) reject(new BrowserError(why));
      this.waiting.clear();
    };
    process.on("error", (e) => stop(`The browser didn't start: ${e.message}`));
    process.on("exit", () => stop(`The browser closed. ${this.stderr.trim().split("\n").slice(-3).join("\n")}${/no-sandbox/.test(this.stderr) ? "\nIn a container running as root, set UI_DESIGNER_NO_SANDBOX=1, for pages you trust." : ""}`));
  }

  static async open(path: string): Promise<Browser> {
    const dir = mkdtempSync(join(tmpdir(), "ui-designer-"));
    const args = ["--headless=new", "--remote-debugging-pipe", `--user-data-dir=${dir}`, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--disable-sync", "--disable-breakpad", "--mute-audio", "--hide-scrollbars", "--force-color-profile=srgb"];
    // Chrome won't run as root with its sandbox, which is how many CI containers run. Turning it
    // off is the caller's decision, for pages they trust.
    if (process.env.UI_DESIGNER_NO_SANDBOX) args.push("--no-sandbox");
    args.push("about:blank");
    const browser = new Browser(spawn(path, args, { stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"] }), dir);
    try {
      await browser.send("Browser.getVersion");
    } catch (error) {
      await browser.close();
      throw error;
    }
    return browser;
  }

  private receive(message: { id?: number; result?: never; error?: { message: string }; method?: string; params?: Params; sessionId?: string }): void {
    if (message.id !== undefined) {
      const wait = this.waiting.get(message.id);
      this.waiting.delete(message.id);
      if (message.error) wait?.reject(new BrowserError(message.error.message));
      else wait?.resolve(message.result!);
    } else for (const listen of this.listeners.get(`${message.sessionId ?? ""}:${message.method}`) ?? []) listen(message.params ?? {});
  }

  send<T = Params>(method: string, params: Params = {}, sessionId?: string, timeout = 30_000): Promise<T> {
    if (this.closed) return Promise.reject(new BrowserError("The browser closed."));
    const id = ++this.next;
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.waiting.delete(id);
        reject(new BrowserError(`The page didn't answer (${method}).`));
      }, timeout);
      const settle = <V>(done: (v: V) => void) => (v: V): void => (clearTimeout(timer), done(v));
      this.waiting.set(id, { resolve: settle(resolve) as (value: never) => void, reject: settle(reject) });
      (this.process.stdio[3] as Writable).write(`${JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })}\0`);
    });
  }

  async page(): Promise<Page> {
    const { targetId } = await this.send<{ targetId: string }>("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await this.send<{ sessionId: string }>("Target.attachToTarget", { targetId, flatten: true });
    return new Page(this, sessionId, targetId, (event, listen) => {
      const key = `${sessionId}:${event}`;
      this.listeners.set(key, [...(this.listeners.get(key) ?? []), listen]);
    });
  }

  async close(): Promise<void> {
    if (!this.closed) {
      const gone = new Promise<void>((resolve) => this.process.once("exit", () => resolve()));
      await this.send("Browser.close", {}, undefined, 3000).catch(() => {});
      await Promise.race([gone, new Promise((r) => setTimeout(r, 3000).unref())]);
      if (!this.closed) this.process.kill("SIGKILL");
    }
    // Chrome's helpers can outlive it holding our ends of the pipes, which would keep Node running.
    for (const stream of this.process.stdio) stream?.destroy();
    rmSync(this.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}

export class Page {
  constructor(private browser: Browser, private session: string, private target: string, readonly on: (event: string, listen: Listener) => void) {}

  send<T = Params>(method: string, params: Params = {}): Promise<T> {
    return this.browser.send<T>(method, params, this.session);
  }

  /** Runs a self-contained function in the page. It can't close over anything here. */
  async run<A extends unknown[], R>(fn: (...args: A) => R, ...args: A): Promise<Awaited<R>> {
    const { result, exceptionDetails } = await this.send<{ result: { value: Awaited<R> }; exceptionDetails?: { text: string; exception?: { description?: string } } }>("Runtime.evaluate", {
      expression: `(${fn.toString()})(${args.map((a) => JSON.stringify(a)).join(",")})`,
      returnByValue: true,
      awaitPromise: true,
    });
    if (exceptionDetails) throw new BrowserError(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  }

  /**
   * `whole` reaches past the window, which briefly resizes the page: an app that
   * redraws on resize loses its focus. For something in view, leave it off.
   */
  async shot(clip: { x: number; y: number; width: number; height: number }, whole = false): Promise<string> {
    return (await this.send<{ data: string }>("Page.captureScreenshot", { format: "png", captureBeyondViewport: whole, clip: { ...clip, scale: 1 } })).data;
  }

  close(): Promise<unknown> {
    return this.browser.send("Target.closeTarget", { targetId: this.target }).catch(() => undefined);
  }
}
