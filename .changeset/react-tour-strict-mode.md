---
"@ui-organized/react": patch
---

A `Tour` opened with a `stepId` at mount now opens under React 19's StrictMode in development. StrictMode mounts each component twice, and the second mount stopped the tour's machine while the tour still counted its step as applied, so it never started again and the first step stayed hidden. Production builds and React 18 were not affected (#211).
