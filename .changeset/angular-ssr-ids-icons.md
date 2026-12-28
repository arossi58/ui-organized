---
"@ui-organized/angular": minor
---

Two more fixes for Angular server rendering. Icons are in the server's HTML (#248): the server parsed each icon's SVG with a call its DOM doesn't support, so every icon arrived as an empty `<span>` and appeared only after the page's script ran. And generated ids now match between the server and the browser (#247). They came from one counter per module, which a server never resets between requests while each browser starts again at `a0`, so a section's `aria-labelledby` pointed at a heading id that hydration had changed, and every block named by its heading lost its name. Ids are now counted per application, so each request starts where the browser does. An app that sets its own `APP_ID` gets it in front of every id, which keeps two apps on one page apart.

`injectMachineIds()` is new, for a part that takes an id after it is constructed: call it from a field initializer and the function it returns at any time. `nextMachineId()` still works anywhere, and outside an injection context it now counts `m0` onwards, kept apart from the application's ids.
