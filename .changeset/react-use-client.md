---
"@ui-organized/react": patch
"@ui-organized/react-blocks": patch
"@ui-organized/react-charts": patch
"@ui-organized/react-table": patch
---

The four React packages can be imported from a React Server Component (#244). None of them marked itself as client code, so in the Next.js App Router a page that rendered even a `Button` failed: `next dev` answered 500 with "createContext only works in Client Components", and `next build` stopped on "createContext is not a function". Every JavaScript file they ship, CommonJS and shared chunks included, now starts with `"use client"`, so a Server Component can render the components directly, with no wrapper file of its own.

In a Server Component, only the components work. Every other export is a client reference there: calling a function such as `registerIcons`, `toNativeName` or react-table's `exportRowsToCsv` throws, and a constant such as `DEFAULT_PAGE_SIZE` or `BLOCK_WIDTHS` arrives as a reference, not its value. Props that are functions, such as event handlers, `getRowId` or a column's `cell`, can't be passed from a Server Component either. Use those in a Client Component. Register icons in a Client Component that renders around your app: an icon-set import in a Server Component layout never runs where the components render. Each package's README has a Server Components section. Apps that don't use Server Components see no change.
