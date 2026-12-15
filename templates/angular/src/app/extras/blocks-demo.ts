// src/app/extras/blocks-demo.ts
import { Component } from '@angular/core'
import { UioButton } from '@ui-organized/angular'
import { UioFeatureGrid, UioHero, UioHeroActions } from '@ui-organized/angular-blocks'

@Component({
  selector: 'app-blocks-demo',
  imports: [UioButton, UioFeatureGrid, UioHero, UioHeroActions],
  // The two sections sit in the page's column as its own children, with its gap
  // between them, as React's fragment does.
  host: { style: 'display: contents' },
  template: `
    <section
      uioHero
      [headingLevel]="2"
      padding="md"
      title="Pages from UI Organized blocks"
      description="Hero and FeatureGrid are two of the page sections in @ui-organized/angular-blocks."
    >
      <button uioButton uioHeroActions intent="primary">Get started</button>
      <button uioButton uioHeroActions intent="secondary">See every block</button>
    </section>
    <section
      uioFeatureGrid
      padding="md"
      variant="cards"
      title="What every block brings"
      [items]="features"
    ></section>
  `,
})
export class BlocksDemo {
  protected readonly features = [
    {
      title: 'Your theme',
      description:
        "Blocks are built from the library's own components, so a new theme restyles them too.",
    },
    {
      title: 'Any width',
      description:
        'Each section lays out against its container, not the window, so it fits a sidebar as well as a full page.',
    },
    {
      title: 'Plain markup',
      description:
        'Headings, lists and links in reading order, so a screen reader meets the page as written.',
    },
  ]
}
