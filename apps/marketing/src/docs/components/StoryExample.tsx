/**
 * One story rendered live, above the snippet that produces it.
 *
 * In React the snippet is the story's own hand-curated
 * `parameters.docs.source.code` — the same string Storybook's Code panel shows —
 * so the copyable code is real usage rather than a serialization of the demo
 * layout wrappers around it. In the other frameworks there is no such string, so
 * a snippet appears only where one can be derived from the args and be the whole
 * example; see `frameworks/sample.ts`.
 */
import { useHref } from "react-router-dom";
import { exampleSnippet, useDocsFramework } from "../frameworks";
import { isBlockCategory, previewPath, type DocsComponent, type DocsStory } from "../registry";
import { CodeBlock } from "./CodeBlock";
import { PreviewSurface } from "./PreviewSurface";
import styles from "./preview.module.css";

export function StoryExample({
  component,
  story,
  heading = true,
}: {
  component: DocsComponent;
  story: DocsStory;
  heading?: boolean;
}) {
  const { framework } = useDocsFramework();
  const snippet = exampleSnippet(component, story, framework);
  const block = isBlockCategory(component.category);
  // Through `useHref` so the link carries the deploy base (BASE_URL), which a
  // plain `href` opened in a new tab would not get from the router.
  const fullScreenHref = useHref(previewPath(component, story));

  return (
    <div className={styles.example}>
      {heading && <h3 className={styles.exampleTitle}>{story.name}</h3>}
      <PreviewSurface
        layout={story.layout}
        label={story.name}
        containOverlays={story.containOverlays}
        resizable={block}
        fullScreenHref={block ? fullScreenHref : undefined}
      >
        <story.Story args={story.args} />
      </PreviewSurface>
      {snippet && (
        <div className={styles.exampleCode}>
          <CodeBlock code={snippet.code} language={snippet.language} />
        </div>
      )}
    </div>
  );
}
