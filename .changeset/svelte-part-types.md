---
"@ui-organized/svelte": patch
---

`CardHeader`, `CardBody`, `CardFooter`, `DialogTrigger`, `DialogClose`, `MenuGroup` and `MenuGroupLabel` ship with type declarations again. Up to 6.2.0 they were published without a `.svelte.d.ts`, so TypeScript saw them as untyped and checked none of their props. Their props types (`CardHeaderProps`, `DialogTriggerProps`, `MenuGroupProps` and the rest) are now interfaces rather than aliases, with the same members as before.
