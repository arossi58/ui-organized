<!--
  Test fixture: Wave 4's bindable state held by a caller that doesn't move it,
  which is a binding whose setter ignores what is written (React's controlled
  prop with no handler).
-->
<script lang="ts">
  import Checkout from "./components/Checkout/Checkout.svelte";
  import CategoryFilters from "./components/CategoryFilters/CategoryFilters.svelte";
  import ProductGrid from "./components/ProductGrid/ProductGrid.svelte";
  import ProductHeader from "./components/ProductHeader/ProductHeader.svelte";
  import type {
    CategoryFiltersGroup,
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
    sections,
    onChange,
  }: {
    products: Product[];
    sort: ProductGridSort;
    options: ProductHeaderOption[];
    groups: CategoryFiltersGroup[];
    sections: CheckoutSection[];
    onChange: (what: string, next: unknown) => void;
  } = $props();
</script>

<ProductGrid
  title="Prints"
  {products}
  {sort}
  bind:sortValue={() => "new", () => {}}
  onSortChange={(next) => onChange("sort", next)}
/>
<ProductHeader
  title="Coast print"
  price={{ amount: "$68.00" }}
  {options}
  quantityLabel="Quantity"
  addLabel="Add to cart"
  bind:selection={() => ({ size: "a2", frame: "oak", colour: "sand" }), () => {}}
  bind:quantity={() => 2, () => {}}
  onSelectionChange={(next) => onChange("selection", next)}
  onQuantityChange={(next) => onChange("quantity", next)}
/>
<CategoryFilters
  variant="inline"
  title="Filters"
  {groups}
  clearLabel="Clear"
  bind:value={() => ({ topic: ["coast"] }), () => {}}
  onFiltersChange={(next) => onChange("filters", next)}
/>
<Checkout
  {sections}
  summary={{ total: { label: "Total", value: "$10.00" } }}
  summaryTitle="Order"
  submitLabel="Pay"
  bind:values={() => ({ email: "a@b.co" }), () => {}}
  onValuesChange={(next) => onChange("values", next)}
/>
