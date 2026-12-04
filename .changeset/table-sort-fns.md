---
"@ui-organized/table-core": patch
---

Text columns sort as text. TanStack chooses "alphanumeric" or "text" for a column of strings and "datetime" for one of dates, but finds sort functions only by name, in a registry table-core left empty. So every string column fell back to a plain comparison (capitals first, "Plan 10" before "Plan 2") and logged "sortFn 'text' (auto) … is not registered" in development. TanStack's six built-ins are now registered in every table, in all four libraries: string columns ignore case and order the numbers in them by value, and a column can name one with `sortFn: "textCaseSensitive"` (the names are type-checked). The registry is exported as `TABLE_SORT_FNS`.
