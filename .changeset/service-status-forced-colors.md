---
"@ui-organized/blocks-core": patch
"@ui-organized/react-blocks": patch
"@ui-organized/vue-blocks": patch
"@ui-organized/svelte-blocks": patch
"@ui-organized/angular-blocks": patch
---

ServiceStatus's history tells its states apart in Windows high contrast mode (#381). High contrast has only two colours to give, so every tick and every legend swatch was the same solid bar, and an outage looked just like a normal day. Each state is now its own shape there, a bar that drops as availability does: operational fills the tick, degraded fills two thirds of it from the bottom, a partial outage one third, a major outage is an empty outline and maintenance a dashed one. No data stays a full bar in the grey high contrast gives disabled text. The legend draws each state the same way, and a tick keeps its full height to point at and focus. Outside high contrast nothing changes.
