<!-- Test fixture: the locale `useLocale` reads here, as text. -->
<script lang="ts">
  import { useLocale } from "./direction.js";

  const locale = useLocale();
</script>

<span data-testid="locale">{locale()}</span>
