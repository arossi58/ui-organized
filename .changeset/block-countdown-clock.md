---
"@ui-organized/blocks-core": patch
"@ui-organized/react-blocks": patch
"@ui-organized/vue-blocks": patch
"@ui-organized/svelte-blocks": patch
"@ui-organized/angular-blocks": patch
---

Banner's and DetailHeader's countdowns keep time in all four libraries. They run on a clock of their own in blocks-core, `startCountdown`, instead of the library Timer, and look the same: the Timer's markup and classes, without zag's ids. The clock reads the date on every tick, so a countdown is right again the moment a computer wakes from sleep, where it used to stay behind by the time asleep (#274). It shows whole seconds rounded up and reaches zero at `to` itself: `onCountdownComplete` fires then, not a second later, without a zero showing for the last second (#273), and the countdown is gone, as one already over when the page loads always was, rather than left at zero. Given a later end after it has ended, a Vue or Svelte countdown counts one second a second, where it ran two or three times as fast (#272). The standalone Timer is unchanged.
