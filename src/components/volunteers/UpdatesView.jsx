import { usePlanner } from "../../hooks/usePlanner.js";
import { longDate, stamp } from "../../lib/planner/format.js";
import { Badge, Btn } from "./controls.jsx";

function SwapCard({ swap }) {
  const { model, actions } = usePlanner();
  const sessions = model.state.sessions;
  const session = sessions.find((s) => s.id === swap.sessionId);
  const exchange = sessions.find((s) => s.id === swap.exchangeSessionId);
  const respond = (response) => actions.save({ action: "swap-response", swapId: swap.id, response });
  const pending = swap.status === "pending";
  return (
    <section className="vs-card">
      <div className="vs-header">
        <h3>
          {session?.name} · {session ? longDate(session.date) : ""}
        </h3>
        <Badge className={swap.status === "accepted" ? "vs-green" : ""}>
          {pending ? "Awaiting acceptance" : swap.status[0].toUpperCase() + swap.status.slice(1)}
        </Badge>
      </div>
      <p>
        <strong>
          {model.name(swap.from)} → {model.name(swap.to)}
        </strong>{" "}
        · {session?.slots.find((x) => x.id === swap.slotId)?.role} · {swap.position === "main" ? "Main" : "Backup"}
      </p>
      {exchange && (
        <p>
          Exchange with {exchange.name} · {longDate(exchange.date)} · {exchange.branch}
        </p>
      )}
      <blockquote>{swap.comment}</blockquote>
      <small>Requested {stamp(swap.createdAt)}</small>
      <div className="vs-actions">
        {pending && swap.to === model.actor.id && (
          <>
            <Btn onClick={() => respond("accept")}>Accept swap</Btn>
            <Btn onClick={() => respond("decline")} secondary>
              Decline
            </Btn>
          </>
        )}
        {pending && (swap.from === model.actor.id || model.canEdit(session)) && (
          <Btn onClick={() => respond("cancel")} secondary>
            Cancel request
          </Btn>
        )}
      </div>
    </section>
  );
}

/** Notifications and cover requests for the signed-in person. */
export default function UpdatesView() {
  const { model, actions } = usePlanner();
  const swaps = model.visibleSwaps().slice().reverse();
  const notifications = model.state.notifications.slice().reverse();
  return (
    <>
      <div className="wp-section-heading">
        <div>
          <h2>Updates &amp; cover requests</h2>
          <p>Changes that concern you, and requests waiting for a reply.</p>
        </div>
        <Btn onClick={() => actions.save({ action: "read-notifications" })} secondary>
          Mark updates as read
        </Btn>
      </div>
      <h3>Cover requests</h3>
      <p>Discuss cover together, record the agreement here, and the replacement accepts. The scheduler is notified automatically.</p>
      {swaps.length ? swaps.map((swap) => <SwapCard key={swap.id} swap={swap} />) : <div className="vs-empty">No swap requests yet.</div>}
      {notifications.length ? (
        notifications.map((n, index) => (
          <section className={`vs-card ${!n.read ? "vs-unread" : ""}`} key={n.id || `${n.at}-${index}`}>
            <p>{n.message}</p>
            <small>{stamp(n.at)}</small>{" "}
            {model.state.sessions.some((s) => s.id === n.sessionId) && (
              <Btn onClick={() => actions.openDetail(n.sessionId)} secondary>
                View meeting
              </Btn>
            )}
          </section>
        ))
      ) : (
        <p>No new updates.</p>
      )}
    </>
  );
}
