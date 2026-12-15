<!--
  Test fixture: Wave 4's bindable state (ProductGrid's `sortValue`,
  ProductHeader's `selection` and `quantity`, CategoryFilters' `value`, Cart's
  `open` and Checkout's `values`), each bound to the caller's own state, which
  it writes out beside them.
-->
<script lang="ts">
  import { Button, type SheetPropsFn } from "@ui-organized/svelte";
  import Cart from "./components/Cart/Cart.svelte";
  import CategoryFilters from "./components/CategoryFilters/CategoryFilters.svelte";
  import Checkout from "./components/Checkout/Checkout.svelte";
  import ProductGrid from "./components/ProductGrid/ProductGrid.svelte";
  import ProductHeader from "./components/ProductHeader/ProductHeader.svelte";
  import type {
    CartLine,
    CategoryFiltersGroup,
    CategoryFiltersValue,
    CheckoutSection,
    Product,
    ProductGridSort,
    ProductHeaderOption,
  } from "./types.js";

  let {
    products,
    sort,
    options,
    groups,
    lines,
    sections,
  }: {
    products: Product[];
    sort: ProductGridSort;
    options: ProductHeaderOption[];
    groups: CategoryFiltersGroup[];
    lines: CartLine[];
    sections: CheckoutSection[];
  } = $props();

  let sortValue = $state("new");
  let selection = $state<Record<string, string>>({ size: "a2", frame: "oak" });
  let quantity = $state(2);
  let filters = $state<CategoryFiltersValue>({ topic: ["coast"] });
  let open = $state(false);
  let values = $state<Record<string, string>>({ email: "a@b.co" });
</script>

{#snippet opener(attrs: SheetPropsFn)}<Button {...attrs()}>Open cart</Button>{/snippet}

<ProductGrid title="Prints" {products} {sort} bind:sortValue />
<ProductHeader
  title="Coast print"
  price={{ amount: "$68.00" }}
  {options}
  quantityLabel="Quantity"
  addLabel="Add to cart"
  bind:selection
  bind:quantity
/>
<CategoryFilters
  variant="inline"
  title="Filters"
  {groups}
  clearLabel="Clear"
  bind:value={filters}
/>
<Cart title="Your cart" {lines} checkoutLabel="Checkout" trigger={opener} bind:open />
<Checkout
  {sections}
  summary={{ total: { label: "Total", value: "$10.00" } }}
  summaryTitle="Order"
  submitLabel="Pay"
  bind:values
/>
<output data-bound="sort">{sortValue}</output>
<output data-bound="selection">{JSON.stringify(selection)}</output>
<output data-bound="quantity">{quantity}</output>
<output data-bound="filters">{JSON.stringify(filters)}</output>
<output data-bound="open">{String(open)}</output>
<output data-bound="values">{JSON.stringify(values)}</output>
<button type="button" data-set="sort" onclick={() => (sortValue = "price")}>Price</button>
<button
  type="button"
  data-set="selection"
  onclick={() => (selection = { size: "a3", frame: "none" })}
>
  A3
</button>
<button type="button" data-set="quantity" onclick={() => (quantity = 5)}>Five</button>
<button type="button" data-set="filters" onclick={() => (filters = { topic: ["meadow"] })}>
  Meadow
</button>
<button type="button" data-set="open" onclick={() => (open = !open)}>Toggle</button>
<button type="button" data-set="values" onclick={() => (values = { email: "c@d.co" })}>
  Other
</button>
