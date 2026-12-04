import type { Finding } from "./checks.js";

/** Terminal styling and the findings report, shared by every command. */

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
export const bold = (s: string): string => (useColor ? `\u001b[1m${s}\u001b[0m` : s);
export const dim = (s: string): string => (useColor ? `\u001b[2m${s}\u001b[0m` : s);
export const red = (s: string): string => (useColor ? `\u001b[31m${s}\u001b[0m` : s);
export const yellow = (s: string): string => (useColor ? `\u001b[33m${s}\u001b[0m` : s);
export const green = (s: string): string => (useColor ? `\u001b[32m${s}\u001b[0m` : s);

const MARKS: Record<Finding["severity"], string> = {
  error: red("✗"),
  warning: yellow("!"),
  pass: green("✓"),
  // Context, not a result: only a check that ran and passed wears a tick.
  info: dim("·"),
};

export function report(findings: Finding[]): void {
  for (const finding of findings) {
    process.stdout.write(`${MARKS[finding.severity]} ${finding.title}\n`);
    if (finding.detail) {
      for (const line of finding.detail.split("\n")) {
        process.stdout.write(line ? `    ${dim(line)}\n` : "\n");
      }
    }
  }
  if (findings.length > 0) process.stdout.write("\n");
}
