import { useState } from "react";
import { usePlanner } from "../../../hooks/usePlanner.js";
import { longDate, roleLabel, today } from "../../../lib/planner/format.js";
import { canServe } from "../../../lib/planner/rules.js";
import { Field, Options } from "../controls.jsx";
import PlannerDialog from "./PlannerDialog.jsx";

/** Asks a qualified, available colleague to cover a duty, optionally as an exchange. */
export function SwapDialog({ sessionId, slotId, position }) {
  const { model, actions } = usePlanner();
  const { actor, state } = model;
  const [target, setTarget] = useState("");
  const s = state.sessions.find((x) => x.id === sessionId);
  const slot = s?.slots.find((x) => x.id === slotId);
  if (!s || !slot) return null;
  const opposite = slot[position === "main" ? "backup" : "main"];
  const possible = state.members.filter(
    (m) => m.id !== actor.id && canServe(m, s, slot.role) && m.availability?.[s.id] !== "unavailable" && opposite !== m.id,
  );
  // Duties the chosen person holds that the requester could take in return.
  const exchanges = [];
  if (target)
    for (const other of state.sessions.filter((x) => x.kind === s.kind && x.id !== s.id && !x.cancelled && x.date >= today()))
      for (const theirs of other.slots)
        for (const p of ["main", "backup"])
          if (
            theirs[p] === target &&
            canServe(actor, other, theirs.role) &&
            actor.availability?.[other.id] !== "unavailable" &&
            theirs[p === "main" ? "backup" : "main"] !== actor.id
          )
            exchanges.push([`${other.id}|${theirs.id}|${p}`, `${longDate(other.date)} · ${other.time} · ${other.branch} · ${theirs.role} (${p})`]);

  return (
    <PlannerDialog
      onSubmit={(f) => {
        const exchange = f.get("exchange")?.split("|");
        actions.save({
          action: "swap",
          sessionId: s.id,
          slotId,
          position,
          targetId: f.get("targetId"),
          comment: f.get("comment"),
          ...(exchange?.length === 3
            ? { exchangeSessionId: exchange[0], exchangeSlotId: exchange[1], exchangePosition: exchange[2] }
            : {}),
        });
      }}
      submitLabel="Send request"
      title="Request cover"
    >
      <p>
        <strong>{s.name}</strong> · {longDate(s.date)} · {s.time}
        <br />
        {s.branch} · {slot.role} ({position})
      </p>
      <Field label="Who can cover?">
        <select name="targetId" onChange={(event) => setTarget(event.target.value)} required value={target}>
          <Options empty="Choose replacement" values={possible.map((m) => [m.id, m.name])} />
        </select>
      </Field>
      <Field label="Exchange for one of their duties (optional)">
        <select defaultValue="" key={target} name="exchange">
          <Options empty="Cover only · no return duty" values={exchanges} />
        </select>
      </Field>
      <Field label="Comment · what have you agreed?">
        <textarea maxLength={1000} name="comment" placeholder="e.g. Agreed with Joseph to exchange duties as I am away." required />
      </Field>
      <p className="vs-callout">Your original duty stays in place until the other volunteer accepts. The scheduler will then be notified.</p>
    </PlannerDialog>
  );
}

/** Picks which duty needs cover when the person holds several at one meeting. */
export function ChooseCoverDialog({ sessionId }) {
  const { model, actions } = usePlanner();
  const session = model.state.sessions.find((s) => s.id === sessionId);
  if (!session) return null;
  const position = (duty) => (duty.main === model.actor.id ? "main" : "backup");
  const duties = model.ownDuties(session).filter((duty) => !duty.emergency);
  if (duties.length === 1) return <SwapDialog position={position(duties[0])} sessionId={sessionId} slotId={duties[0].id} />;
  return (
    <PlannerDialog
      onSubmit={(f) => {
        const duty = duties.find((d) => d.id === f.get("coverDuty"));
        if (duty) actions.openDialog("swap", { sessionId, slotId: duty.id, position: position(duty) });
      }}
      submitLabel="Continue"
      title="Which duty needs cover?"
    >
      <Field label="Duty">
        <select defaultValue="" name="coverDuty" required>
          <Options
            empty="Choose a duty"
            values={duties.map((duty) => [duty.id, `${roleLabel(duty.role)} · ${duty.main === model.actor.id ? "Main" : "Reserve"}`])}
          />
        </select>
      </Field>
    </PlannerDialog>
  );
}
