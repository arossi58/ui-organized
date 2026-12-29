# Drawing without photographs

People judge the whole page by its main drawing, and a crude one costs more than none. Pick the kind you can do well:

| Kind | Good for | Finished when |
| --- | --- | --- |
| Scene | The first screen | It has a place, light and a horizon, not one object floating |
| Technical drawing | Things that are made or measured | Real proportions, two line weights, labels that teach something |
| Diagram of a fact | Dates, places, steps, prices | It's quicker than the sentence it replaces |
| The interface or document itself | Software, services | Real content, legible at the size shown |
| Pattern or type | When nothing suits a picture | It comes from the subject's own marks |

**To draw an object in SVG**
1. Write down what makes it recognisable: its proportions, its silhouette, two or three telling parts.
2. Build the silhouette from few points with long smooth curves (`C`, `S`). Lumpy outlines come from too many points.
3. Add the inner structure along the same curves. Offset or interpolate it with a small script, not by eye.
4. Three tones per material: light, base, shadow, from one light direction. Add a cast shadow, reflection or
   ground, so it sits somewhere.
5. Line weight carries depth: heavier outside, finer inside. No thick even outline round everything.
6. Finish with the parts only someone who knows it would include.
7. Render it alone at 1200px and look. Would a person who uses one every day recognise it, or wince? Fix the
   silhouette first. If it still looks like clip art, switch to a technical drawing or to type.

**Placing it**
- Let it cross a boundary, such as a section edge or the column line, so it belongs to the page.
- Use the page's own colours, plus the material's.
- Labels need 4px or more inside the `viewBox`, at a size that's still 12px on a phone. Give a phone its own crop or
  simpler drawing.
- `role="img"` with a `<title>` if it says something. `aria-hidden="true"` if it doesn't.
- Say it's a drawing or an example wherever someone could take it for the real thing.
