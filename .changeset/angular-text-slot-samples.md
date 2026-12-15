---
"@ui-organized/mcp": patch
---

An Angular sample puts text in a slot when the component takes that content only as a slot. KanbanBoard's `emptyColumn="No cards"` became no sample at all ("needs props Angular hasn't got"), though `UioKanbanBoard` takes it as an `ng-template[uioKanbanBoardEmptyColumn]`. Text still stays a prop wherever the component has an input of that name. An `href` on a directive written on the caller's own `<a>` (TagGroup) is kept too, as the anchor's own attribute, instead of costing the sample.
