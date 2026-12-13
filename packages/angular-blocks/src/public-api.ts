/*
 * The blocks in Angular: `[uioSection]`, `[uioContainer]` and `[uioGrid]`, on
 * any host element (React's `render`: `<footer uioSection>`, `<ul uioGrid>`),
 * the same props and markup as `@ui-organized/react-blocks`.
 * Add `@ui-organized/angular-blocks/styles.css` to angular.json's `styles`,
 * after the component library's.
 */
export { UioSection } from "./lib/section";
export { UioContainer } from "./lib/container";
export { UioGrid } from "./lib/grid";
