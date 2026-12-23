import { useSiteData } from "../../hooks/useSiteData.js";
import PastorsHero from "./PastorsHero.jsx";
import { usesPastorPortraits } from "../../lib/heroes.js";
import { BackgroundVideo, ResponsiveImage } from "../media/HeroMedia.jsx";
import { HeroSweep } from "../common/Sweeps.jsx";

/** Hash-route links keep working when an action href is saved as "#/page". */
function HeroAction({ text, href, kind }) {
  const external = href.startsWith("https://") && { rel: "noopener", target: "_blank" };
  return (
    <a className={`btn ${kind}`} href={href.startsWith("/") ? `#${href}` : href} {...external}>
      {text}
    </a>
  );
}

/**
 * Inner-page hero. Its image or video comes from the admin hero editor for
 * `pageKey`, falling back to `image`.
 */
export default function SubHero({ pageKey, label, title, copy, image, actions = [] }) {
  const { getHero } = useSiteData();
  const hero = getHero(pageKey, image);
  const mediaStyle = {
    "--subhero-focal": hero.desktopFocal,
    "--subhero-mobile-focal": hero.mobileFocal,
    "--subhero-scale": hero.desktopScale,
    "--subhero-mobile-scale": hero.mobileScale,
    "--subhero-fit": hero.desktopFit,
    "--subhero-mobile-fit": hero.mobileFit,
  };
  const labelText = typeof label === "string" ? label : undefined;

  const buttons = actions.length > 0 && (
    <div className="subhero__actions">
      {actions.map(([text, href, kind]) => (
        <HeroAction href={href} key={`${text}-${href}`} kind={kind} text={text} />
      ))}
    </div>
  );

  if (usesPastorPortraits(pageKey, hero))
    return (
      <PastorsHero copy={copy} label={label} title={title}>
        {buttons}
      </PastorsHero>
    );

  return (
    <section className="subhero">
      <div className="container subhero__inner">
        <div>
          <p className="eyebrow">{label}</p>
          <h1 className="subhero__title">{title}</h1>
          <p className="subhero__copy">{copy}</p>
          {buttons}
        </div>
        <div className="subhero__media" style={mediaStyle}>
          {hero.video ? (
            <BackgroundVideo key={hero.video} className="subhero__video" label={labelText} poster={hero.desktopImage} src={hero.video} />
          ) : (
            <ResponsiveImage alt={labelText} desktopImage={hero.desktopImage} mobileImage={hero.mobileImage} />
          )}
        </div>
      </div>
      <HeroSweep />
    </section>
  );
}
