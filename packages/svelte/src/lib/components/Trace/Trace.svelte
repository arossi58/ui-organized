<!-- The steps an assistant took on its way to a reply. React's Trace renders the same markup. -->
<script lang="ts">
  import { clsx } from "clsx";
  import { traceStyles } from "@ui-organized/core";
  import type { TraceProps } from "./Trace.types.js";
  import "@ui-organized/core/components/Trace/Trace.css";

  let { children, class: className, ...rest }: TraceProps = $props();
</script>

<ol class={clsx(traceStyles(), className)} {...rest}>{@render children?.()}</ol>
