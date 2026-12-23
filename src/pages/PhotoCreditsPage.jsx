import Page from "../components/layout/Page.jsx";
import { BRANCH_CARD_PHOTOS } from "../config/branchCardPhotos.js";

const CREDITS = Object.values(BRANCH_CARD_PHOTOS)
  .map((photo) => photo.credit)
  .filter(Boolean);

/** Credits the photo licences require. Linked from the footer. */
export default function PhotoCreditsPage() {
  return (
    <Page>
      <section className="section">
        <div className="container">
          <div className="photo-credits">
            <h1 className="section-title">Photo credits</h1>
            <p>Thank you to the photographers whose work appears on our branch cards.</p>
            <ul>
              {CREDITS.map(({ title, author, url, license }) => (
                <li key={url}>
                  <a href={url}>{title}</a> by {author}, <a href={license.url}>{license.name}</a>
                </li>
              ))}
            </ul>
            <p>Photos cropped and colour adjusted. Edited versions are shared under the same licences.</p>
          </div>
        </div>
      </section>
    </Page>
  );
}
