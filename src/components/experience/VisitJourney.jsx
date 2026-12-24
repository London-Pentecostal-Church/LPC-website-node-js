import { useEffect, useRef, useState } from "react";
import { useVisitor } from "../../context/visitorContext.js";
import { useCalendarEvents } from "../../hooks/useCalendarEvents.js";
import { useSiteData } from "../../hooks/useSiteData.js";
import { downloadBlob, locationProblem, mapsUrl } from "../../lib/browser.js";
import { calendarEventFile } from "../../lib/calendar.js";
import { filterEvents, relativeTime } from "../../lib/gatherings.js";
import { milesLabel, rankChurches } from "../../lib/nearby.js";
import { drawVisitPass, partyLabel, visitDate, visitTime, visitTimeline } from "../../lib/visitPlan.js";
import ModalDialog from "../common/ModalDialog.jsx";
import Glyph from "./Glyph.jsx";

const STEPS = ["Where", "When", "Who", "Your plan"];
const MAX_PEOPLE = 12;
const shortDay = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short" });
const shortDate = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short" });
const color = (branch) => branch.color || "#8f0f14";

function WhereStep({ slug, onChoose }) {
  const { branchCards } = useSiteData();
  const { here, locate } = useVisitor();
  const [status, setStatus] = useState("");
  const ranked = here ? rankChurches(here, branchCards) : [];

  async function findNearest() {
    setStatus("Finding the church nearest to you…");
    try {
      const [nearest] = rankChurches(await locate(), branchCards);
      if (!nearest) {
        setStatus("We could not work out distances. Choose a church from the list.");
        return;
      }
      onChoose(nearest.branch.slug);
      setStatus(`Nearest to you: ${nearest.branch.name}. Your location stayed on this device.`);
    } catch (error) {
      setStatus(`${locationProblem(error)} Choose a church from the list.`);
    }
  }

  return (
    <>
      <h3>Which church would you like to visit?</h3>
      <button className="journey-locate" onClick={findNearest} type="button">
        <Glyph name="pin" size={18} />
        <span>Find my nearest church</span>
      </button>
      <p className="journey-hint" role="status">
        {status}
      </p>
      <div aria-label="Church" className="journey-cards" role="radiogroup">
        {branchCards.map((branch) => {
          const distance = ranked.find((item) => item.branch.slug === branch.slug)?.miles;
          return (
            <button
              aria-checked={branch.slug === slug}
              key={branch.slug}
              onClick={() => onChoose(branch.slug)}
              role="radio"
              style={{ "--pin": color(branch) }}
              type="button"
            >
              {branch.logo ? <img alt="" src={branch.logo} /> : <i />}
              <span>
                <strong>{branch.name}</strong>
                <small>{String(branch.address || "").trim() || branch.subtitle || "Pentecostal Church"}</small>
              </span>
              {distance != null && <em>{milesLabel(distance)}</em>}
            </button>
          );
        })}
      </div>
    </>
  );
}

function WhenStep({ branch, services, loaded, chosen, onChoose }) {
  let hint = "Times are London time, from the church calendar.";
  if (!loaded) hint = "Loading the church calendar…";
  else if (!services.length)
    hint = `No dated services are published for ${branch.name} yet. You can still build a plan, and the church office can confirm the time.`;
  return (
    <>
      <h3>When would you like to come to {branch.name}?</h3>
      <p className="journey-hint">{hint}</p>
      {services.length > 0 && (
        <div aria-label="Service" className="journey-cards journey-cards--times" role="radiogroup">
          {services.map((event) => (
            <button
              aria-checked={event === chosen}
              key={`${event.start}-${event.title}`}
              onClick={() => onChoose(event)}
              role="radio"
              type="button"
            >
              <b>
                {shortDay.format(new Date(event.start))}
                <i>{shortDate.format(new Date(event.start))}</i>
              </b>
              <span>
                <strong>{event.title}</strong>
                <small>
                  {visitTime(event.start)} – {visitTime(event.end)} · {relativeTime(Date.parse(event.start), Date.now())}
                </small>
              </span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function Stepper({ label, hint, min, value, onChange }) {
  return (
    <div className="journey-stepper">
      <span>
        <strong>{label}</strong>
        <small>{hint}</small>
      </span>
      <div>
        <button aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)} type="button">
          −
        </button>
        <output aria-live="polite">{value}</output>
        <button aria-label={`More ${label.toLowerCase()}`} disabled={value >= MAX_PEOPLE} onClick={() => onChange(value + 1)} type="button">
          +
        </button>
      </div>
    </div>
  );
}

function WhoStep({ party, onChange }) {
  return (
    <>
      <h3>Who is coming?</h3>
      <Stepper hint="Including you" label="Adults" min={1} onChange={(adults) => onChange({ adults })} value={party.adults} />
      <Stepper hint="Sunday School and youth are available" label="Children" min={0} onChange={(children) => onChange({ children })} value={party.children} />
      <label className="journey-field">
        Your first name <small>Optional · shown on your visit pass only</small>
        <input autoComplete="given-name" maxLength={30} onChange={(event) => onChange({ name: event.target.value })} type="text" value={party.name} />
      </label>
      <label className="journey-check">
        <input checked={party.first} onChange={(event) => onChange({ first: event.target.checked })} type="checkbox" />
        <span>This is my first visit to LPC</span>
      </label>
    </>
  );
}

function visitEmail(plan, branch) {
  const service = plan.start ? ` for ${plan.title} on ${visitDate(plan.start)} at ${visitTime(plan.start)}` : "";
  const body = [
    "Hello,",
    "",
    `I am planning to visit ${branch.churchName || branch.name}${service}.`,
    `Coming: ${partyLabel(plan.adults, plan.children)}.`,
    ...(plan.first ? ["This will be my first visit to LPC."] : []),
    "",
    `Thank you${plan.name ? "," : "."}`,
    ...(plan.name ? [plan.name] : []),
  ].join("\n");
  const subject = `lpc-website contact - Planning a visit to ${branch.name}`;
  return `mailto:office@londonpentecostalchurch.org?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function PlanStep({ plan, branch, onClear }) {
  const canvasRef = useRef(null);
  const [status, setStatus] = useState("Saved on this device. The home page now counts down to your visit.");
  const address = String(branch.address || "").trim();

  useEffect(() => {
    let active = true;
    const logo = new Image();
    const draw = () => active && drawVisitPass(canvasRef.current, plan, branch, logo);
    logo.addEventListener("load", draw);
    logo.src = "./assets/images/brand/lpc-logo.png";
    draw();
    document.fonts?.load("800 64px Inter").then(draw).catch(() => {});
    return () => {
      active = false;
    };
  }, [plan, branch]);

  function saveToCalendar() {
    const event = { title: plan.title, start: plan.start, end: plan.end, location: plan.location, allDay: false };
    downloadBlob(new Blob([calendarEventFile(event)], { type: "text/calendar;charset=utf-8" }), `lpc-visit-${plan.start.slice(0, 10)}.ics`);
    setStatus("Calendar file downloaded. Open it to add the service to your calendar.");
  }

  function savePass() {
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, "lpc-visit-pass.png");
      setStatus(blob ? "Visit pass saved to your device." : "The pass could not be created in this browser.");
    }, "image/png");
  }

  return (
    <div className="journey-plan">
      <div className="journey-plan__summary" style={{ "--pin": color(branch) }}>
        <p className="section-label">{plan.name ? `Welcome, ${plan.name}` : "Your visit"}</p>
        <h3>{branch.churchName || branch.name}</h3>
        <p>
          {plan.start ? `${visitDate(plan.start)} · ${visitTime(plan.start)}` : "Time to be confirmed"}
          <br />
          {partyLabel(plan.adults, plan.children)}
          {address && (
            <>
              <br />
              {address}
            </>
          )}
        </p>
        <canvas aria-label="Your visit pass" height="1350" ref={canvasRef} role="img" width="1080" />
      </div>
      <div>
        <ol className="journey-timeline">
          {visitTimeline(plan).map((item) => (
            <li key={item.title}>
              <time>{item.time}</time>
              <div>
                <strong>{item.title}</strong>
                <p>{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="journey-actions">
          {plan.start && (
            <button className="btn btn--gold" onClick={saveToCalendar} type="button">
              Add to my calendar
            </button>
          )}
          {address && (
            <a className="btn btn--outline" href={mapsUrl(address)} rel="noopener noreferrer" target="_blank">
              Directions ↗
            </a>
          )}
          <button className="btn btn--outline" onClick={savePass} type="button">
            Save my visit pass
          </button>
          <a className="btn btn--outline" href={visitEmail(plan, branch)}>
            Tell the church we’re coming ↗
          </a>
        </div>
        <p className="journey-hint" role="status">
          {status}
        </p>
        <button className="journey-clear" onClick={onClear} type="button">
          Clear my plan
        </button>
      </div>
    </div>
  );
}

/** Four steps to a personal visit plan. A saved plan reopens at the last step. */
export default function VisitJourney({ slug: preset, onClose }) {
  const { branchCards } = useSiteData();
  const { church, visit, matchBranch, saveVisit, setChurch } = useVisitor();
  const { events, loaded } = useCalendarEvents();
  const bodyRef = useRef(null);
  const [saved] = useState(visit);
  const resume = Boolean(saved && (!preset || preset === saved.slug));
  const [step, setStep] = useState(resume ? 3 : 0);
  const [slug, setSlug] = useState(preset || saved?.slug || church?.slug || branchCards[0]?.slug);
  const [start, setStart] = useState(resume ? saved.start : "");
  const [plan, setPlan] = useState(resume ? saved : null);
  const [party, setParty] = useState({
    adults: saved?.adults || 1,
    children: saved?.children || 0,
    name: saved?.name || "",
    first: saved?.first ?? true,
  });

  const branch = branchCards.find((item) => item.slug === slug) || branchCards[0];
  if (!branch) return null;
  const services = filterEvents(events, { now: Date.now(), slug: branch.slug }, matchBranch)
    .filter((event) => !event.allDay)
    .slice(0, 8);
  const chosen = services.find((event) => event.start === start) || services[0];

  function goTo(next) {
    if (next === 3) {
      const built = {
        slug: branch.slug,
        title: chosen?.title || "",
        start: chosen?.start || "",
        end: chosen?.end || "",
        location: chosen?.location || "",
        ...party,
        name: party.name.trim(),
      };
      setPlan(built);
      saveVisit(built);
      setChurch(branch.slug);
    }
    setStep(next);
    bodyRef.current.focus();
  }

  return (
    <ModalDialog className="journey-dialog" labelledBy="journey-title" onClose={onClose}>
      <header>
        <div>
          <p className="section-label">Your visit</p>
          <h2 id="journey-title">Build my visit plan</h2>
        </div>
        <button className="btn btn--outline" onClick={onClose} type="button">
          Close
        </button>
      </header>
      <ol aria-label="Progress" className="journey-steps">
        {STEPS.map((label, index) => (
          <li
            aria-current={index === step ? "step" : undefined}
            className={index < step ? "is-done" : index === step ? "is-current" : undefined}
            key={label}
          >
            <span>{index + 1}</span>
            {label}
          </li>
        ))}
      </ol>
      <div className="journey-body" ref={bodyRef} tabIndex={-1}>
        {step === 0 && <WhereStep onChoose={setSlug} slug={branch.slug} />}
        {step === 1 && (
          <WhenStep branch={branch} chosen={chosen} loaded={loaded} onChoose={(event) => setStart(event.start)} services={services} />
        )}
        {step === 2 && <WhoStep onChange={(changes) => setParty((current) => ({ ...current, ...changes }))} party={party} />}
        {step === 3 && (
          <PlanStep
            branch={branch}
            onClear={() => {
              saveVisit(null);
              onClose();
            }}
            plan={plan}
          />
        )}
      </div>
      <footer>
        {step > 0 && (
          <button className="btn btn--outline" onClick={() => goTo(step - 1)} type="button">
            Back
          </button>
        )}
        <button
          className="btn btn--gold"
          data-autofocus
          disabled={step === 1 && !loaded}
          onClick={() => (step === 3 ? onClose() : goTo(step + 1))}
          type="button"
        >
          {step === 3 ? "Done" : step === 2 ? "Build my plan" : "Next"}
        </button>
      </footer>
    </ModalDialog>
  );
}

/** Opens the visit planner, or the plan already saved on this device. */
export function VisitJourneyEntry() {
  const { branchCards } = useSiteData();
  const { visit, openJourney } = useVisitor();
  const branch = visit && branchCards.find((item) => item.slug === visit.slug);
  return (
    <div className="journey-entry">
      <p className="section-label">{branch ? "Your saved visit" : "Ready in under a minute"}</p>
      <strong>
        {branch
          ? `${branch.name}${visit.start ? ` · ${visitDate(visit.start)}, ${visitTime(visit.start)}` : ""}`
          : "Get a personal plan: your church, your service, when to arrive and a visit pass."}
      </strong>
      <button className="btn btn--gold" onClick={() => openJourney()} type="button">
        <Glyph name="route" size={18} />
        <span>{branch ? "Open my visit plan" : "Build my visit plan"}</span>
      </button>
    </div>
  );
}
