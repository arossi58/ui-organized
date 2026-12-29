import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

const script = join(import.meta.dirname, "../skills/ui-platforms/scripts/shots.sh");

/** Only a Mac with Xcode can build iOS views. The command line tools alone have no iOS half. */
const canBuild = ((): boolean => {
  if (process.platform !== "darwin") return false;
  try {
    const sdk = execFileSync("xcrun", ["--sdk", "macosx", "--show-sdk-path"], { encoding: "utf8", stdio: "pipe" }).trim();
    return existsSync(join(sdk, "System/iOSSupport")) && Number(/\d+/.exec(execFileSync("sw_vers", ["-productVersion"], { encoding: "utf8" }))?.[0]) >= 26;
  } catch {
    return false;
  }
})();

/** How much a picture holds: a bitmap's bytes that aren't the most common one. Text three times larger covers far more. */
const inked = (png: string): number => {
  execFileSync("sips", ["-s", "format", "bmp", png, "--out", `${png}.bmp`], { stdio: "pipe" });
  const bytes = readFileSync(`${png}.bmp`).subarray(200);
  return bytes.reduce((n, b) => (b < 128 ? n + 1 : n), 0);
};

it.skipIf(!canBuild)("shots.sh draws an app's view and leaves the app alone", { timeout: 90_000 }, () => {
  const dir = mkdtempSync(join(tmpdir(), "shots-"));
  try {
    const app = `import SwiftUI\n@main\nstruct Demo: App { var body: some Scene { WindowGroup { Hello() } } }\nstruct Hello: View { @Environment(\\.scenePhase) var phase; var body: some View { Text("Hello").overlay { if phase != .active { Color.white } } } }\n`;
    mkdirSync(join(dir, "app"));
    writeFileSync(join(dir, "app/Demo.swift"), app);
    writeFileSync(join(dir, "shots.swift"), `import SwiftUI\n@MainActor func shots() async -> [Shot] { Shot.every("hello") { Hello() } }\n`);
    execFileSync("zsh", [script, join(dir, "app"), join(dir, "shots.swift"), join(dir, "out")], { stdio: "pipe" });
    const png = readFileSync(join(dir, "out/hello.png"));
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([393, 852]);
    expect(readdirSync(join(dir, "out")).sort()).toEqual(["hello-dark", "hello-ipad", "hello-largest-text", "hello-small", "hello"].map((n) => `${n}.png`).sort());
    expect(inked(join(dir, "out/hello-largest-text.png"))).toBeGreaterThan(inked(join(dir, "out/hello.png")) * 4);
    expect(readFileSync(join(dir, "app/Demo.swift"), "utf8")).toBe(app);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
