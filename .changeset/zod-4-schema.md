---
"@ui-organized/schema": major
---

The schemas move to Zod 4, which clears the high-severity zod advisory (GHSA-mrhx-c7xc-m3w5) from every install of the UI libraries. Zod 3 has no fixed release, so `npm audit fix` could not help.

- **What changes for you:** the exported schemas (`DtcgDocumentSchema`, `ProjectDocumentSchema` and the rest) are Zod 4 schemas, so their TypeScript types and the `ZodError` they report come from Zod 4. Read failures from `error.issues`; Zod 4 has no `error.errors`. Default error messages are worded differently.
- **What doesn't:** the inferred types (`ProjectDocument`, `ThemeConfig`, `GeneratorRecipe` and the rest) keep exactly the shape they had, and every document that validated before still validates.
