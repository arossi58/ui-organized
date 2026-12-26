---
"@ui-organized/angular": patch
---

Angular's Tooltip now behaves as zag's does in React, Vue and Svelte:

- **Delays** (#296): it opens 400ms after the pointer arrives and closes 150ms after it leaves. It used to take 1000ms and 500ms. `provideTooltipDelays` and a tooltip's own `delay` and `closeDelay` still override them.
- **Pressing the trigger closes it, and it stays closed** (#294) until the pointer leaves and comes back. Focus opens it only when the focus is visible, so the focus a mouse press gives no longer brings it straight back over the result. Clicking the trigger, or pressing Enter or Space on it, also closes it.
- **No tooltip on touch** (#294). A tap no longer opens one.
- **`disabled` follows changes** (#295). A tooltip enabled after it was created attaches and opens as normal. One disabled while showing closes and detaches, and the trigger loses its `aria-describedby`.
- **Moving between triggers is instant** (#296). With a tooltip showing, the next trigger the pointer reaches opens at once and the previous one closes at once, and only one tooltip shows at a time. Both contents carry `data-instant` during the switch, as Ark's do.
- **Scrolling closes it** (#296), when the page or anything that contains the trigger scrolls. In WebKit it used to stay open until the pointer moved.
