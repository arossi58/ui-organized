---
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

An icon name nobody registered now warns in production too, once a name, in one line that says how to register it. It renders nothing, as before, but used to say so only in development, so an app upgraded from 5.x, still using the design system's old names (`settings`, `alert-triangle`), shipped blank icons with an empty console. Development keeps the longer message that lists the names registered.

React's README now lists each of the 60 icon names from 5.x as Lucide, Tabler and Heroicons spell them, which is also the name to register each under. The Vue, Svelte and Angular READMEs link to it.
