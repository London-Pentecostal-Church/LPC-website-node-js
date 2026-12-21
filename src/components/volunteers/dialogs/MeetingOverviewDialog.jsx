import { usePlanner } from "../../../hooks/usePlanner.js";
import { longDate, meetingTitle } from "../../../lib/planner/format.js";
import { readiness } from "../../../lib/planner/rules.js";
import { Badge, Btn } from "../controls.jsx";
import { CoverageSummary } from "../Coverage.jsx";
import { EditMeetingButton } from "../MeetingTile.jsx";
import PlannerDialog from "./PlannerDialog.jsx";

/** A shared church meeting: coverage, and a way into each planner's team. */
export default function MeetingOverviewDialog({ sessionId }) {
  const { model, actions } = usePlanner();
  const s = model.state.sessions.find((x) => x.id === sessionId);
  if (!s) return null;
  return (
    <PlannerDialog
      footer={(cancel) => (
        <Btn onClick={cancel} secondary>
          Done
        </Btn>
      )}
      title={meetingTitle(s.name)}
    >
      <p className="wp-detail-meta">
        <strong>{s.branch}</strong> · {s.team}
        <br />
        {longDate(s.date)} · {s.time} (London time)
      </p>
      <Badge>{readiness(s).label}</Badge>
      <CoverageSummary session={s} />
      <p>Choose the team you want to view.</p>
      <div className="wp-my-actions">
        {model.related(s).map((x) => (
          <Btn key={x.id} onClick={() => actions.openLane(x.id, x.kind)} secondary>
            {x.kind === "ministry" ? "Pastoral assignments" : "Choir & media team"}
          </Btn>
        ))}
      </div>
      <EditMeetingButton session={s} />
      {model.canMeetings() && (
        <Btn onClick={() => actions.openDialog("occurrence", { sessionId: s.id })} secondary>
          Change date / cancel meeting
        </Btn>
      )}
    </PlannerDialog>
  );
}
