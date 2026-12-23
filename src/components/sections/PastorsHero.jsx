import { HeroSweep } from "../common/Sweeps.jsx";
import PastorCollage from "../media/PastorCollage.jsx";

/** Pastors page banner: a bright welcome from the whole team. */
export default function PastorsHero({ label, title, copy, children }) {
  return (
    <section className="subhero pastors-hero">
      <div className="container subhero__inner pastors-hero__inner">
        <div className="pastors-hero__copy">
          <p className="eyebrow">{label}</p>
          <h1 className="subhero__title">{title}</h1>
          <p className="subhero__copy">{copy}</p>
          {children}
        </div>
        <PastorCollage linked />
      </div>
      <HeroSweep />
    </section>
  );
}
