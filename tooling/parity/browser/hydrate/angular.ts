import "@angular/compiler";
import { provideZonelessChangeDetection } from "@angular/core";
import { bootstrapApplication, provideClientHydration } from "@angular/platform-browser";
import "@ui-organized/tokens/variables.css";
import "../harness.css";
import "@angular/cdk/overlay-prebuilt.css";
import "@ui-organized/angular/styles.css";
import "@ui-organized/angular/overlay.css";
import "@ui-organized/angular-table/styles";
import "@ui-organized/angular-charts/styles";
import "@ui-organized/angular-blocks/styles";
import { PARITY_PROPS } from "../fixtures/angular/parity-props.js";
import { angularFixtureFor } from "../fixtures/angular/index.js";
import { registerSettle, signalReady } from "../harness.js";
import { caseFromParams } from "./shared.js";

const { component, props } = caseFromParams("angular", new URLSearchParams(location.search));
// The same providers as the server's, less provideServerRendering: hydration
// reuses the server's DOM, and in development reports what it could not reuse.
bootstrapApplication(angularFixtureFor(component), {
  providers: [
    provideZonelessChangeDetection(),
    provideClientHydration(),
    { provide: PARITY_PROPS, useValue: props },
  ],
})
  .then((app) => {
    registerSettle(() => app.whenStable());
    return app.whenStable();
  })
  .then(signalReady)
  .catch((error) => console.error(`[hydration] Angular failed to bootstrap ${component}`, error));
