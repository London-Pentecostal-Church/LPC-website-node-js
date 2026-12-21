import { usePlanner } from "../../hooks/usePlanner.js";
import { stamp } from "../../lib/planner/format.js";
import { Btn } from "./controls.jsx";

function AllocationChanges({ entry }) {
  const { model } = usePlanner();
  const changes = entry.after.slots.flatMap((slot) => {
    const old = entry.before.slots.find((x) => x.id === slot.id);
    return ["main", "backup"]
      .filter((position) => old?.[position] !== slot[position])
      .map((position) => ({ key: `${slot.id}-${position}`, text: `${slot.role} (${position}): ${model.name(old?.[position])} → ${model.name(slot[position])}` }));
  });
  return (
    <details>
      <summary>View allocation changes</summary>
      <ul>{changes.length ? changes.map((c) => <li key={c.key}>{c.text}</li>) : <li>No volunteer assignments changed.</li>}</ul>
    </details>
  );
}

/** Audit history with the retention settings (website admins manage them). */
export default function HistoryView() {
  const { model, actions } = usePlanner();
  const { state, actor } = model;
  const days = state.auditRetentionDays || 30;
  const entries = state.history.slice().reverse();
  return (
    <>
      <h2>Change history</h2>
      <section className="vs-card vs-audit-settings">
        <div>
          <strong>Keep the last {days} days</strong>
          <p>Older audit entries are deleted when changes are saved. Meetings, duties and volunteer records are kept.</p>
          {actor.admin && (
            <small>
              {state.expiredAuditCount || 0} older entries currently await cleanup. Download an archive before deletion if you need a copy.
            </small>
          )}
        </div>
        {actor.admin && (
          <div className="vs-actions">
            <Btn onClick={() => actions.openDialog("audit", { cleanup: false })} secondary>
              Retention settings
            </Btn>
            <Btn onClick={actions.downloadAuditArchive} secondary>
              Download archive
            </Btn>
            <Btn disabled={!state.expiredAuditCount} onClick={() => actions.openDialog("audit", { cleanup: true })} secondary>
              Delete expired history
            </Btn>
          </div>
        )}
      </section>
      {entries.length ? (
        entries.map((h, index) => {
          const session = h.sessionId ? state.sessions.find((s) => s.id === h.sessionId) : null;
          return (
            <section className="vs-card" key={h.id || `${h.at}-${index}`}>
              <strong>{h.action}</strong>
              <p>
                {h.by} · {stamp(h.at)}
              </p>
              {h.sessionId && (
                <p>
                  {session?.name} · {session?.date}
                </p>
              )}
              {h.comment && <blockquote>{h.comment}</blockquote>}
              {h.before?.slots && h.after?.slots && <AllocationChanges entry={h} />}
            </section>
          );
        })
      ) : (
        <div className="vs-empty">Changes will be recorded here automatically.</div>
      )}
    </>
  );
}
