<!-- A sub-page beneath an expandable `NavItem`. -->
<script lang="ts">
  import { clsx } from "clsx";
  import { navSubItemStyles } from "@ui-organized/core";
  import Icon from "../Icon/Icon.svelte";
  import { useNavContext } from "./navContext.js";
  import type { NavSubItemProps } from "./Navigation.types.js";
  import "@ui-organized/core/components/Navigation/Navigation.css";

  const ICON_SIZE = 20;

  let {
    label,
    icon,
    selected = false,
    collapsed,
    disabled,
    class: className,
    href,
    target,
    rel,
    ...rest
  }: NavSubItemProps = $props();

  const nav = useNavContext();
  // `??`, not `||`: an explicit `false` overrides the rail rather than inheriting it.
  const isCollapsed = $derived(collapsed ?? nav.collapsed);
  const rowClass = $derived(
    clsx(
      "text-default-body-medium",
      navSubItemStyles({ selected }),
      isCollapsed && "nav-sub-item--collapsed",
      className,
    ),
  );
  const title = $derived(isCollapsed && typeof label === "string" ? label : undefined);
</script>

{#snippet content()}
  {#if icon}
    <Icon name={icon} size={ICON_SIZE} class="nav-sub-item__icon" />
  {/if}
  <span class="nav-sub-item__label">
    {#if typeof label === "string"}{label}{:else}{@render label()}{/if}
  </span>
{/snippet}

{#if href !== undefined}
  <!-- Disabled, the link keeps its role but loses its `href`, so it can't be
       followed, opened in a new tab or reached with Tab. -->
  <a
    class={rowClass}
    href={disabled ? undefined : href}
    {target}
    {rel}
    role={disabled ? "link" : undefined}
    aria-disabled={disabled ? "true" : undefined}
    aria-current={selected ? "page" : undefined}
    {title}
    {...rest as Record<string, unknown>}
  >
    {@render content()}
  </a>
{:else}
  <button
    type="button"
    class={rowClass}
    {disabled}
    aria-current={selected ? "page" : undefined}
    {title}
    {...rest}
  >
    {@render content()}
  </button>
{/if}
