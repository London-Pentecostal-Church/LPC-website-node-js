// Decorative gold-and-white curves used below heroes and above the footer.

const GOLD_CURVE = "M0 180C380 290 680 40 1060 65C1230 76 1350 109 1440 0V220H0Z";
const WHITE_CURVE = "M0 193C370 284 745 91 1090 100C1250 104 1370 114 1440 45V220H0Z";
const EDGE = "M0 193C370 284 745 91 1090 100C1250 104 1370 114 1440 45";

export function HeroSweep({ className = "page-sweep", goldClassName }) {
  return (
    <svg className={className} viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">
      <path className={goldClassName} d={GOLD_CURVE} fill="#efc45b" />
      <path d={WHITE_CURVE} fill="#fff" />
      <path className="swoosh-edge" d={EDGE} fill="none" />
    </svg>
  );
}

export function HeroOrbit() {
  return (
    <svg className="hero-orbit" viewBox="0 0 700 700" fill="none" aria-hidden="true">
      <path d="M35 650C620 730 805 31 420 45C250 49 150 177 212 288" stroke="#efc45b" strokeWidth="2" />
    </svg>
  );
}

export function FooterSwoosh() {
  const curve = "M0 86C300 12 460 8 720 8C1080 8 1290 22 1440 4";
  return (
    <svg className="footer-swoosh" viewBox="0 0 1440 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={`${curve}L1440 0H0Z`} fill="#fff" />
      <path d={curve} fill="none" stroke="#efc45b" strokeWidth="4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
