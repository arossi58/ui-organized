---
"@ui-organized/pack-ui-organized": minor
---

The pack's config and generator input schemas are Zod 4 schemas, to match `@ui-organized/schema` 4. This clears the high-severity zod advisory (GHSA-mrhx-c7xc-m3w5) from installs. `UiOrganizedConfigSchema` still fills in every default from just `brand` and `neutral`.
