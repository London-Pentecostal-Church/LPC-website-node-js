import { Link } from "react-router";
import { usesPastorPortraits, videoType } from "../../lib/heroes.js";
import PastorCollage from "../media/PastorCollage.jsx";

function TileVideo({ src, poster }) {
  return (
    <video autoPlay loop muted playsInline poster={poster} preload="metadata">
      <source src={src} type={videoType(src)} />
    </video>
  );
}

/** A link to the hero's editor, or a plain box for the large preview inside it. */
function Tile({ heroKey, large, focal, scale, fit, title, mode, children }) {
  const props = { className: `admin-hero-tile${large ? " admin-hero-tile--large" : ""}`, "data-admin-preview": heroKey };
  const content = (
    <>
      <span className="admin-hero-tile__media" style={{ "--tile-focal": focal || "center", "--tile-scale": scale || "1", "--tile-fit": fit || "cover" }}>
        {children}
      </span>
      <span className="admin-hero-tile__body">
        <strong>{title}</strong>
        <span>{mode}</span>
      </span>
    </>
  );
  return large ? <div {...props}>{content}</div> : <Link {...props} to={`/lpcadmin/hero/${heroKey}`}>{content}</Link>;
}

/** Admin preview of the home hero. The large one shows the chosen device. */
export function HomeHeroPreviewTile({ config, large = false, device = "desktop" }) {
  const phone = large && device === "phone";
  return (
    <Tile
      fit={(phone && config.mobileFit) || config.fit}
      focal={(phone && config.mobileFocal) || config.focal}
      heroKey="home"
      large={large}
      mode={config.video ? "Video" : "Photo"}
      scale={(phone && config.mobileScale) || config.scale}
      title="Home"
    >
      {config.video ? <TileVideo key={config.video} poster={config.poster} src={config.video} /> : <img alt="Home banner photo" src={config.poster} />}
    </Tile>
  );
}

/** Admin preview of a page or branch hero. The large one shows the chosen device. */
export function HeroPreviewTile({ heroKey, label, config, large = false, device = "desktop" }) {
  const phone = large && device === "phone";
  const portraits = usesPastorPortraits(heroKey, config);
  const image = (phone && config.mobileImage) || config.desktopImage;
  const mode = portraits ? "Portraits from the pastors list" : config.video ? "Video" : config.mobileImage ? "Photos for computer and phone" : "Photo";
  return (
    <Tile
      fit={phone ? config.mobileFit : config.desktopFit}
      focal={phone ? config.mobileFocal : config.desktopFocal}
      heroKey={heroKey}
      large={large}
      mode={mode}
      scale={phone ? config.mobileScale : config.desktopScale}
      title={label}
    >
      {portraits ? (
        <PastorCollage />
      ) : config.video ? (
        <TileVideo key={config.video} poster={image} src={config.video} />
      ) : (
        <img alt={`${label} banner`} src={image} />
      )}
    </Tile>
  );
}
