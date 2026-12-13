/**
 * One story alone, full screen: `/docs/<component>/preview/<story>`.
 *
 * The docs' preview stage is as wide as its column, and a block's widest layout
 * starts at 60rem, which the column often hasn't got. Here the story is the
 * whole page, so it lays out against the window the way it would in an app,
 * media queries and `vw` included, and a reader resizes the window to watch it
 * step. No docs chrome or site nav: just the example, in the reader's theme,
 * which `ThemeProvider` keeps on `<html>` for every route.
 */
import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { PreviewContent } from "../components/PreviewSurface";
import { getDocsComponent, getDocsStory } from "../registry";
import styles from "../components/preview.module.css";

export function ComponentPreviewPage() {
  const { slug, story: storyParam } = useParams();
  const component = getDocsComponent(slug);
  const story = component ? getDocsStory(component, storyParam) : undefined;

  // The tab's title, since this view is opened in a tab of its own.
  const title = component && story ? `${story.name}: ${component.name}` : undefined;
  useEffect(() => {
    if (!title) return;
    const previous = document.title;
    document.title = `${title} · UI Organized`;
    return () => {
      document.title = previous;
    };
  }, [title]);

  if (!component || !story) {
    return (
      <main className={styles.fullScreenMissing}>
        <h1>Not found</h1>
        <p>
          There's no example at this address. It may have been renamed: pick it again from the{" "}
          {component ? (
            <Link to={`/docs/${component.slug}`}>{component.name} docs</Link>
          ) : (
            <Link to="/docs">docs</Link>
          )}
          .
        </p>
      </main>
    );
  }

  return (
    <main className={styles.fullScreen} data-layout={story.layout}>
      {/* Named for the tab and for assistive technology. Hidden: the example
          is the page, and the block brings its own headings. */}
      <h1 className={styles.visuallyHidden}>{title}</h1>
      <div className={styles.fullScreenInner} data-preview-stage>
        {/* Never contained: the page is the window here, so an overlay that
            covers it is doing what it would in an app. */}
        <PreviewContent label={story.name} containOverlays={false}>
          <story.Story args={story.args} />
        </PreviewContent>
      </div>
    </main>
  );
}
