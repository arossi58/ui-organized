/**
 * Proof that the React 19 run is running React 19, and only 19.
 *
 * Without it, a resolver that stopped matching, or a new dependency that imports
 * React and is not inlined, would quietly run some or all of the suite on 18
 * again and still pass. See vitest.react19.config.ts.
 */
import { createRequire } from "node:module";
import { version } from "react";
import { version as domVersion } from "react-dom";
import { afterAll } from "vitest";

if (!version.startsWith("19.") || domVersion !== version) {
  throw new Error(`The React 19 run loaded react ${version} and react-dom ${domVersion}`);
}

afterAll(() => {
  // Node's module cache: whatever was required or imported outside vite,
  // keyed by real path, so pnpm's store directory names the version.
  const stray = Object.keys(createRequire(import.meta.url).cache).filter((path) =>
    /[\\/]\.pnpm[\\/]react(-dom)?@(?!19\.)/.test(path),
  );
  if (stray.length) {
    throw new Error(
      `React 19 run: another React was loaded beside ${version} (inline whatever imported it):\n` +
        stray.join("\n"),
    );
  }
});
