export type Framework = "react" | "svelte" | "vue" | "angular";

/** One page of the hydration harness: what the server renders and the client hydrates. */
export interface HydrationCase {
  framework: Framework;
  component: string;
  props: Record<string, unknown>;
  dir: "ltr" | "rtl";
}

/** The page's URL for a case, `/ssr/<framework>?component=…`, read back by `caseFromParams`. */
export function hydrationUrl({ framework, component, props, dir }: HydrationCase): string {
  const params = new URLSearchParams({ component, props: JSON.stringify(props) });
  if (dir === "rtl") params.set("dir", "rtl");
  return `/ssr/${framework}?${params}`;
}

export function caseFromParams(framework: Framework, params: URLSearchParams): HydrationCase {
  const component = params.get("component");
  if (!component) throw new Error("hydration harness: ?component= is required");
  const raw = params.get("props");
  return {
    framework,
    component,
    props: raw ? JSON.parse(raw) : {},
    dir: params.get("dir") === "rtl" ? "rtl" : "ltr",
  };
}
