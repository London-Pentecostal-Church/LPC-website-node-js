import { Link } from "react-router";
import { videoType } from "../../lib/heroes.js";
import { ResponsiveImage } from "../media/HeroMedia.jsx";

function TileVideo({ src, poster }) {
  return (
    <video autoPlay loop muted playsInline poster={poster} preload="metadata">
      <source src={src} type={videoType(src)} />
    </video>
  );
}

/** Admin preview of the home hero, linking to its editor. */
export function HomeHeroPreviewTile({ config, large = false }) {
  return (
    <Link className={`admin-hero-tile${large ? " admin-hero-tile--large" : ""}`} data-admin-preview="home" to="/lpcadmin/hero/home">
      <span className="admin-hero-tile__media" style={{ "--tile-scale": config.scale || "1", "--tile-fit": config.fit || "cover" }}>
        {config.video ? <TileVideo key={config.video} poster={config.poster} src={config.video} /> : <img src={config.poster} alt="Home hero poster" />}
      </span>
      <span className="admin-hero-tile__body">
        <strong>Home</strong>
        <span>{config.video ? "Video hero" : "Image fallback"}</span>
      </span>
    </Link>
  );
}

/** Admin preview of a page or branch hero, linking to its editor. */
export function HeroPreviewTile({ heroKey, label, config, large = false }) {
  const mode = config.video ? "Video hero" : config.mobileImage ? "Desktop + mobile images" : "Image hero";
  const style = { "--tile-focal": config.desktopFocal, "--tile-scale": config.desktopScale, "--tile-fit": config.desktopFit };
  return (
    <Link className={`admin-hero-tile${large ? " admin-hero-tile--large" : ""}`} data-admin-preview={heroKey} to={`/lpcadmin/hero/${heroKey}`}>
      <span className="admin-hero-tile__media" style={style}>
        {config.video ? (
          <TileVideo key={config.video} poster={config.desktopImage} src={config.video} />
        ) : (
          <ResponsiveImage alt={`${label} hero`} desktopImage={config.desktopImage} mobileImage={config.mobileImage} />
        )}
      </span>
      <span className="admin-hero-tile__body">
        <strong>{label}</strong>
        <span>{mode}</span>
      </span>
    </Link>
  );
}
