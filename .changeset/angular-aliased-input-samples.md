---
"@ui-organized/mcp": patch
---

An Angular sample follows an input's alias. Tooltip declares `content` with the alias `uioTooltip`, so the React example's `content="Copy to clipboard"` matched no input and the docs showed no Angular sample. It is now `<button uioTooltip="Copy to clipboard">`: an input aliased to the directive's own attribute carries its value there, and any other alias is written as an attribute of its own.
