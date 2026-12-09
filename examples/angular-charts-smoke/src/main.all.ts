// Every chart, built the way the core app is (`ng build --configuration
// production,all`). The charts smoke checks each one drew
// (scripts/smoke-charts.expect.mjs); a new chart is added here and in the
// other three libraries' `all/` apps.
import { bootstrapApplication } from "@angular/platform-browser";
import { provideZonelessChangeDetection } from "@angular/core";
import { AllCharts } from "./app/all";

bootstrapApplication(AllCharts, { providers: [provideZonelessChangeDetection()] }).catch((err) =>
  console.error(err),
);
