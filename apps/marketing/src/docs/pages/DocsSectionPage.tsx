/**
 * One sidebar section as a page: its heading, a one-line lede, and a card per
 * page in it, each a live preview of the component. The Introduction's section
 * cards and the sidebar's section headings land here; each card goes on to that
 * component's docs.
 */
import { useParams } from "react-router-dom";
import { DocsPageHeader } from "../components";
import { PreviewCardGrid } from "../sections/SectionCards";
import { getDocsSection } from "../sections/sections";
import { DocsNotFound } from "./DocsNotFound";

export function DocsSectionPage() {
  const { section: slug } = useParams();
  const section = getDocsSection(slug);
  if (!section) return <DocsNotFound />;

  return (
    <>
      <DocsPageHeader title={section.name} lede={section.lede} />
      <PreviewCardGrid links={section.links} label={`${section.name} pages`} />
    </>
  );
}
