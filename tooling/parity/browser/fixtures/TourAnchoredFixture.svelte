<script lang="ts">
  import { Tour } from "@ui-organized/svelte";
  import { TOUR_ANCHORED_STEPS } from "./tourAnchored.js";

  let stepId = $state<string | null>(null);
</script>

<button id="start" onclick={() => (stepId = "first")}>Start</button>
<div id="tour-first" class="parity-tour-target">First</div>
<div class="parity-tour-spacer"></div>
<div id="tour-second" class="parity-tour-target">Second</div>
<div class="parity-tour-spacer"></div>
<Tour steps={TOUR_ANCHORED_STEPS} {stepId} onStepChange={(id) => (stepId = id)} />
