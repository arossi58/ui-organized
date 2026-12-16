#!/usr/bin/env node
/**
 * Compiles a small app against the built package the way `ng new` sets one up:
 * `strict`, `strictTemplates` and `strictInputAccessModifiers`. Run it after
 * `pnpm build`.
 *
 * Built without strict null checks, the published types dropped every `| null`
 * and `| undefined`: `zoomRange` was `ModelSignal<ChartZoomRange>`, so
 * `[(zoomRange)]` bound to a `signal<ChartZoomRange | null>` failed with TS2322.
 * The app below binds exactly that, plus nullable inputs on a chart and an
 * aliased input on a library control.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const types = join(root, "dist/types/ui-organized-angular-charts.d.ts");
if (!existsSync(types)) {
  console.error("check-strict-consumer: build the package first (no dist/types).");
  process.exit(1);
}

// ngc comes with ng-packagr's compiler, as the build's does.
const require = createRequire(join(root, "package.json"));
const fromPackagr = createRequire(require.resolve("ng-packagr/package.json"));
const ngc = join(
  dirname(fromPackagr.resolve("@angular/compiler-cli/package.json")),
  "bundles/src/bin/ngc.js",
);

const dir = join(root, "node_modules/.cache/strict-consumer");
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });

writeFileSync(
  join(dir, "tsconfig.json"),
  JSON.stringify(
    {
      compilerOptions: {
        strict: true,
        noImplicitOverride: true,
        skipLibCheck: true,
        experimentalDecorators: true,
        target: "ES2022",
        module: "preserve",
        moduleResolution: "bundler",
        noEmit: true,
        paths: { "@ui-organized/angular-charts": [types] },
      },
      angularCompilerOptions: {
        strictInjectionParameters: true,
        strictInputAccessModifiers: true,
        strictTemplates: true,
      },
      files: ["app.ts"],
    },
    null,
    2,
  ),
);

writeFileSync(
  join(dir, "app.ts"),
  `import { Component, signal } from "@angular/core";
import { UioLineChart } from "@ui-organized/angular-charts";
import { UioSwitch } from "@ui-organized/angular";
import type { ChartZoomRange } from "@ui-organized/charts-core";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [UioLineChart, UioSwitch],
  template: \`
    <figure
      uioLineChart
      label="Visits"
      [description]="description()"
      [syncId]="syncId()"
      [data]="data"
      index="day"
      [series]="series"
      zoom
      [(zoomRange)]="range"
    ></figure>
    <label uioSwitch [disabled]="off()">Off</label>
  \`,
})
export class App {
  readonly range = signal<ChartZoomRange | null>(null);
  readonly description = signal<string | undefined>(undefined);
  readonly syncId = signal<string | undefined>(undefined);
  readonly off = signal(false);
  readonly data = [{ day: "Mon", visits: 1 }];
  readonly series = [{ key: "visits", label: "Visits" }];
}
`,
);

const result = spawnSync(process.execPath, [ngc, "-p", join(dir, "tsconfig.json")], {
  cwd: dir,
  stdio: "inherit",
});
if (result.status !== 0) {
  console.error("check-strict-consumer: a strict app does not compile against the built types.");
  process.exit(result.status ?? 1);
}
console.log("check-strict-consumer: a strict app compiles against the built types.");
