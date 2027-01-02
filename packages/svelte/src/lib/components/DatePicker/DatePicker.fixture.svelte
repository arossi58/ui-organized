<!--
  A DatePicker with no locale of its own, inside Ark's LocaleProvider.
-->
<script lang="ts">
  import { LocaleProvider } from "@ark-ui/svelte";
  import DatePicker from "./DatePicker.svelte";

  let { locale, ...props }: { locale: string } & Record<string, unknown> = $props();
</script>

<LocaleProvider {locale}>
  <DatePicker {...props} />
</LocaleProvider>
