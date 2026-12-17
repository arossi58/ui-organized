// src/app/app.ts
import { Component, signal } from '@angular/core'
import { UioButton, UioCard, UioInput } from '@ui-organized/angular'
import { currentMode, toggleMode } from './mode'

@Component({
  selector: 'app-root',
  imports: [
    UioButton,
    UioCard,
    UioInput,
  ],
  templateUrl: './app.html',
})
export class App {
  protected readonly mode = signal(currentMode())

  protected toggleMode() {
    this.mode.set(toggleMode())
  }
}
