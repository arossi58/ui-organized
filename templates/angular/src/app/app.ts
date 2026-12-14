// src/app/app.ts
import { Component, signal } from '@angular/core'
import { UioButton, UioCard, UioInput } from '@ui-organized/angular'
import { currentMode, toggleMode } from './mode'
// uiorg:with table
import { TableDemo } from './extras/table-demo'
// uiorg:end
// uiorg:with charts
import { ChartsDemo } from './extras/charts-demo'
// uiorg:end
// uiorg:with blocks
import { BlocksDemo } from './extras/blocks-demo'
// uiorg:end

@Component({
  selector: 'app-root',
  imports: [
    UioButton,
    UioCard,
    UioInput,
    // uiorg:with table
    TableDemo,
    // uiorg:end
    // uiorg:with charts
    ChartsDemo,
    // uiorg:end
    // uiorg:with blocks
    BlocksDemo,
    // uiorg:end
  ],
  templateUrl: './app.html',
})
export class App {
  protected readonly mode = signal(currentMode())

  protected toggleMode() {
    this.mode.set(toggleMode())
  }
}
