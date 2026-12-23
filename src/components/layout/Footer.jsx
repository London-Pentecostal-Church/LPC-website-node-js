import { Link, useLocation } from "react-router";
import { DEFAULT_THEME, MEDIA_SOURCES } from "../../config/site.js";
import { useSiteData } from "../../hooks/useSiteData.js";
import { findBranchForRoute, parseServiceLines } from "../../lib/branches.js";
import SocialIcon from "../common/SocialIcon.jsx";
import { FooterSwoosh } from "../common/Sweeps.jsx";

const QUICK_LINKS = [
  ["About Us", "/about"],
  ["Pastors", "/pastors"],
  ["Ministries", "/ministries"],
  ["Youth", "/youth"],
  ["Branches", "/branches"],
  ["Watch", "/watch"],
  ["Contact", "/contact"],
];

const MAIN_SERVICES = [
  ["Sunday Service", ["8:00 AM — Hindi", "9:30 AM — English", "11:00 AM — Malayalam", "4:30 PM — Branches"]],
  ["Cell Prayers", ["7:30 PM · Monday – Friday"]],
  ["Sunday School", ["10:30 AM"]],
  ["Youth Meetings", ["12:00 PM · Last Sunday of the month"]],
];

function LineBreaks({ text }) {
  return text.split("\n").map((line, index) => (
    <span key={index}>
      {index > 0 && <br />}
      {line}
    </span>
  ));
}

function PhoneIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.58 2.8.7A2 2 0 0 1 22 16.92Z" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

/** Site footer. On a branch page it shows that branch's address and service times. */
export default function Footer() {
  const { branchCards } = useSiteData();
  const { pathname } = useLocation();
  const branch = findBranchForRoute(branchCards, pathname);

  return (
    <footer className="footer">
      <FooterSwoosh />
      <div className="container">
        <div className="footer__inner">
          <section className="footer__brand">
            <div className="footer__brandmark">
              <img src={branch?.logo || DEFAULT_THEME.logo} alt={`${branch?.churchName || "LPC"} logo`} />
              <div>
                <strong>{branch?.churchName || "London Pentecostal Church"}</strong>
                <p style={{ margin: "6px 0 0" }}>Part of Alpha International Ministries</p>
              </div>
            </div>
            <p>Building a spiritual house for spiritual sacrifices</p>
            <div className="footer__socials">
              {MEDIA_SOURCES.home.socials.map(([name, href]) => (
                <a aria-label={name} href={href} key={name} rel="noopener" target="_blank">
                  <SocialIcon name={name} />
                </a>
              ))}
            </div>
          </section>

          <section className="footer__column">
            <h4>Quick Links</h4>
            <ul>
              {QUICK_LINKS.map(([label, to]) => (
                <li key={to}>
                  <Link to={to}>{label}</Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="footer__column">
            <h4>Contact Us</h4>
            <p className="footer__address">
              {branch ? (
                <LineBreaks text={branch.address || "Branch address to be confirmed."} />
              ) : (
                <>
                  Oasis Centre, Essex Rd, <br /> Romford RM6 4JA
                </>
              )}
            </p>
            <div className="footer__contact-item">
              <PhoneIcon />
              <a href="tel:+442086900701">+44 20 8690 0701</a>
            </div>
            <div className="footer__contact-item">
              <MailIcon />
              <a href="mailto:info@lpc.org.uk">info@lpc.org.uk</a>
            </div>
          </section>

          <section className="footer__column">
            <h4>Service Times</h4>
            <ul className="footer__services">
              {branch
                ? parseServiceLines(branch.services).map(({ service, time }, index) => (
                    <li key={index}>
                      <span className="service__name">{service}</span>
                      {time && <span className="service__time">{time}</span>}
                    </li>
                  ))
                : MAIN_SERVICES.map(([service, times]) => (
                    <li key={service}>
                      <span className="service__name">{service}</span>
                      <span className="service__time">
                        <LineBreaks text={times.join("\n")} />
                      </span>
                    </li>
                  ))}
            </ul>
          </section>
        </div>
        <div className="footer__bottom">
          <span className="footer__bottom-links">
            <Link to="/volunteers">Team access</Link>
            <Link to="/photo-credits">Photo credits</Link>
          </span>
          <span>© 2026 London Pentecostal Church | Part of Alpha International Ministries | Charity No : 1126140 | All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
