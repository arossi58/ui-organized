import { Link } from "react-router-dom";
import { Footer } from "@ui-organized/react-blocks";
import { BrandMark } from "./BrandMark";
import "./site-footer.css";

/**
 * The site's footer: the blocks' inline Footer, with the brand, the legal links
 * and the licence note on one row.
 */
export function SiteFooter() {
  return (
    <Footer
      variant="inline"
      tone="none"
      padding="none"
      width="full"
      className="site-footer"
      brand={
        <Link className="site-footer__brand" to="/" aria-label="UI Organized — home">
          <BrandMark />
        </Link>
      }
      navLabel="Legal"
      links={[
        { label: "Privacy", render: <Link to="/privacy" /> },
        { label: "Terms", render: <Link to="/terms" /> },
        { label: "Cookies", render: <Link to="/cookies" /> },
      ]}
      legal="Open source · Apache-2.0"
    />
  );
}
