---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`CandlestickChart` is new, in React, Svelte, Vue and Angular (`figure[uioCandlestickChart]`). It shows how a price moved in each period: a share, a currency or a commodity, by day, week or month.

- **Candles:** each row of `data` is a period, in order, with its `open`, `high`, `low` and `close` (rename the fields with the props of those names). A body runs from the open to the close and a wick from the low to the high. Candles sit evenly in the data's order, so closed days leave no gaps, and a row missing a value has no candle.
- **Rises and falls:** a candle that closed at or above its open is hollow, in palette slot 1; one that closed below is filled, in slot 2. The legend keys them `Up` and `Down` (`upLabel`, `downLabel`) with an outlined and a filled key, and hides either.
- **The value axis** starts where the prices do, not at 0, and whole ticks drop a currency's cents. `yDomain` fixes either end, and `references` draws targets and ranges as on the other XY charts.
- **Readouts:** the pointer reads the candle in its column, with its change and its four prices (`openLabel`, `highLabel`, `lowLabel`, `closeLabel` rename them). A click pins the readout, and the keyboard steps through the candles.
- **The table** lists every period's four prices.

charts-core exports `candlestickChartModel`, `candlestickRenderer`, and the `CandlestickChartInput`, `CandlestickChartSpec` and `ChartCandlestickKind` types. Legend and readout keys gain a `hollow` shape.
