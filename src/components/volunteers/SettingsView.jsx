import { usePlanner } from "../../hooks/usePlanner.js";
import { meetingTitle, roleLabel } from "../../lib/planner/format.js";
import { Btn } from "./controls.jsx";

/** Choir & media team setup: lead and required places per meeting. */
export default function SettingsView() {
  const { model, actions } = usePlanner();
  const { kind } = model;
  const services = model.state.services.filter((s) => s.kind === kind);
  return (
    <>
      <div className="wp-section-heading">
        <div>
          <h2>{kind === "ministry" ? "Pastoral team setup" : "Choir & media team setup"}</h2>
          <p>Choose the lead and required roles. Meeting dates and times are managed once under Church Meetings.</p>
        </div>
      </div>
      {services.length ? (
        services.map((s) => (
          <section className="vs-card" key={s.id}>
            <div className="vs-header">
              <div>
                <h3>{meetingTitle(s.name)}</h3>
                <p>
                  {s.branch} · {s.team}
                </p>
                <p>
                  {kind === "ministry" ? "Scheduler" : "Team lead"}: {s.leadId ? model.name(s.leadId) : "Not set"}
                </p>
                <p>{s.roles.map((r) => `${roleLabel(r.role)} × ${r.count}`).join(" · ")}</p>
              </div>
              <Btn
                onClick={() => (s.kind === "ministry" ? actions.setTab("pastoral") : actions.openDialog("team-setup", { serviceId: s.id }))}
                secondary
              >
                Edit team setup
              </Btn>
            </div>
          </section>
        ))
      ) : (
        <div className="wp-empty">Create the church meeting first. It will then appear in both planners.</div>
      )}
    </>
  );
}
