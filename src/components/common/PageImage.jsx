import { useLocation } from "react-router";
import { useSiteData } from "../../hooks/useSiteData.js";

/**
 * An image inside a page body that admins can replace from
 * "Images within pages". List it in PAGE_IMAGES (config/site.js) so the editor
 * shows it.
 */
export default function PageImage({ src, alt, ...props }) {
  const { pageImages } = useSiteData();
  const { pathname } = useLocation();
  return <img {...props} src={pageImages[pathname]?.[src] || src} alt={alt} />;
}
