import { Link } from "react-router";
import Icon from "./Icon.jsx";

/** Simple titled card. Pass several lines as an array to break them. */
export function ContentCard({ title, children }) {
  return (
    <article className="content-card">
      <h3>{title}</h3>
      <p>{children}</p>
    </article>
  );
}

export function InfoCard({ title, icon, children }) {
  return (
    <article className="info-card">
      <div className="info-card__icon">
        <Icon name={icon} />
      </div>
      <h3>{title}</h3>
      <p>{children}</p>
    </article>
  );
}

export function QuickItem({ icon, title, text, to = "/plan-your-visit" }) {
  return (
    <Link className="quick-item" to={to}>
      <div className="quick-item__icon">
        <Icon name={icon} />
      </div>
      <div>
        <h3 className="quick-item__title">{title}</h3>
        <p className="quick-item__text">{text}</p>
      </div>
    </Link>
  );
}

/** Renders text lines separated by <br>, as the service-time cards expect. */
export function Lines({ lines }) {
  return lines.map((line, index) => (
    <span key={line}>
      {index > 0 && <br />}
      {line}
    </span>
  ));
}
