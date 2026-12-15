// src/app/extras/charts-demo.ts
import { Component } from '@angular/core'
import { UioBarChart, UioDonutChart } from '@ui-organized/angular-charts'

@Component({
  selector: 'app-charts-demo',
  imports: [UioBarChart, UioDonutChart],
  host: { class: 'site-charts' },
  template: `
    <figure uioBarChart label="Signups and upgrades" [data]="months" index="month" [series]="series"></figure>
    <figure uioDonutChart label="Visits by channel" [data]="channels" index="channel" value="visits"></figure>
  `,
})
export class ChartsDemo {
  protected readonly months = [
    { month: 'Jan', signups: 120, upgrades: 32 },
    { month: 'Feb', signups: 140, upgrades: 41 },
    { month: 'Mar', signups: 135, upgrades: 38 },
    { month: 'Apr', signups: 160, upgrades: 52 },
    { month: 'May', signups: 175, upgrades: 57 },
    { month: 'Jun', signups: 190, upgrades: 66 },
  ]

  protected readonly series = [
    { key: 'signups', label: 'Signups' },
    { key: 'upgrades', label: 'Upgrades' },
  ]

  protected readonly channels = [
    { channel: 'Search', visits: 52 },
    { channel: 'Direct', visits: 27 },
    { channel: 'Referral', visits: 21 },
  ]
}
