// Decorative glittering-gold and white curves used below heroes and above the
// footer. The gold band is an HTML layer cut to shape by a CSS mask, so its
// glitter keeps its grain at every width while the curve itself stretches.

const GOLD_CURVE = "M0 180C380 290 680 40 1060 65C1230 76 1350 109 1440 0V220H0Z";
const WHITE_CURVE = "M0 193C370 284 745 91 1090 100C1250 104 1370 114 1440 45V220H0Z";

/** `shape` is "sweep", "footer" or "frame" (a border around its parent). Sparkling gold surface with a reflection that travels along it. */
export function GoldGlitter({ shape }) {
  return <span aria-hidden="true" className={`gold-glitter gold-glitter--${shape}`} />;
}

export function HeroSweep({ className = "page-sweep" }) {
  return (
    <div aria-hidden="true" className={className}>
      <svg className="sweep-shape" preserveAspectRatio="none" viewBox="0 0 1440 220">
        <path d={GOLD_CURVE} fill="#efc45b" />
        <path d={WHITE_CURVE} fill="#fff" />
      </svg>
      <GoldGlitter shape="sweep" />
    </div>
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
  return (
    <div aria-hidden="true" className="footer-swoosh">
      <svg className="sweep-shape" preserveAspectRatio="none" viewBox="0 0 1440 100">
        <path d="M0 86C300 12 460 8 720 8C1080 8 1290 22 1440 4L1440 0H0Z" fill="#fff" />
      </svg>
      <GoldGlitter shape="footer" />
    </div>
  );
}
