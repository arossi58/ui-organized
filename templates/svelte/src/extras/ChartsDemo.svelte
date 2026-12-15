<!-- src/extras/ChartsDemo.svelte -->
<script lang="ts">
  import { BarChart, DonutChart } from '@ui-organized/svelte-charts'

  const MONTHS = [
    { month: 'Jan', signups: 120, upgrades: 32 },
    { month: 'Feb', signups: 140, upgrades: 41 },
    { month: 'Mar', signups: 135, upgrades: 38 },
    { month: 'Apr', signups: 160, upgrades: 52 },
    { month: 'May', signups: 175, upgrades: 57 },
    { month: 'Jun', signups: 190, upgrades: 66 },
  ]

  const SERIES = [
    { key: 'signups', label: 'Signups' },
    { key: 'upgrades', label: 'Upgrades' },
  ]

  const CHANNELS = [
    { channel: 'Search', visits: 52 },
    { channel: 'Direct', visits: 27 },
    { channel: 'Referral', visits: 21 },
  ]
</script>

<div class="site-charts">
  <BarChart label="Signups and upgrades" data={MONTHS} index="month" series={SERIES} />
  <DonutChart label="Visits by channel" data={CHANNELS} index="channel" value="visits" />
</div>
