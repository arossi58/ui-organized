// src/main.ts
import { bootstrapApplication } from '@angular/platform-browser'
import { appConfig } from './app/app.config'
import { App } from './app/app'

import '@ui-organized/angular/icons/lucide'   // registers your icon set
import { registerIcons } from '@ui-organized/angular/icons/lucide'
import { lucideMoon, lucideSun } from '@ng-icons/lucide'

registerIcons({ lucideMoon, lucideSun })

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err))
