import { useState } from "react";
import { usePlanner } from "../../hooks/usePlanner.js";
import { addDays, longDate, meetingPatternLabel, monday, plural, shortDate, today, weekdayLabel } from "../../lib/planner/format.js";
import { plannerWorklists } from "../../lib/planner/rules.js";
import { Badge, Btn, Field, Options } from "./controls.jsx";
import { MeetingCard, PersonalMeetingCard } from "./MeetingTile.jsx";

const TITLES = {
  "my-week": ["My Week", "Your duties and lineups across all teams."],
  pastoral: ["Pastoral Planner", "Arrange pastors and resolve pastoral gaps."],
  choir: ["Choir & Media Planner", "Arrange worship, music and the technical team."],
  meetings: ["Church Meetings", "The common meeting calendar used by both planners."],
};

/** Week navigation, with the planner filters beside it when given as children. */
export function WeekControls({ children }) {
  const { model, actions, busy } = usePlanner();
  const { weekStart } = model;
  const end = addDays(weekStart, 6);
  return (
    <div className={`wp-weekbar${children ? " wp-weekbar--filtered" : ""}`}>
      <div className="wp-week-nav">
        <Btn aria-label="Previous week" onClick={() => actions.showWeek(addDays(weekStart, -7))} secondary>
          <span aria-hidden="true">←</span>
          <span className="wp-week-word"> Previous week</span>
        </Btn>
        <div aria-live="polite">
          <strong>
            {shortDate(weekStart)} – {shortDate(end)}
          </strong>
          <small>{end.slice(0, 4)}</small>
        </div>
        <Btn aria-label="Next week" onClick={() => actions.showWeek(addDays(weekStart, 7))} secondary>
          <span className="wp-week-word">Next week </span>
          <span aria-hidden="true">→</span>
        </Btn>
      </div>
      <div className="wp-date-tools">
        <Btn onClick={() => actions.showWeek(monday(today()))} secondary>
          This week
        </Btn>
        <details className="wp-date-picker">
          <summary>Go to date</summary>
          <Field label="Choose date">
            <input
              aria-label="Go to date"
              onChange={(event) => {
                if (!busy && event.target.value) actions.showWeek(monday(event.target.value));
              }}
              type="date"
              value={weekStart}
            />
          </Field>
        </details>
      </div>
      {children}
    </div>
  );
}

/** Seven-day strip plus the meetings of each day. */
export function WeekAgenda({ list, title }) {
  const { model } = usePlanner();
  const now = today();
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(model.weekStart, i);
    return { date, meetings: list.filter((s) => s.date === date), label: weekdayLabel(date) };
  });
  const jump = (date) => {
    const heading = document.getElementById(`wp-heading-${date}`);
    heading?.scrollIntoView({ behavior: "auto", block: "start" });
    heading?.focus({ preventScroll: true });
  };
  return (
    <>
      <div aria-label="Week at a glance" className="wp-week-strip">
        {days.map((day) => {
          const content = (
            <>
              <strong>{day.label}</strong>
              <span>{shortDate(day.date)}</span>
              <small>{day.meetings.length ? plural(day.meetings.length, "meeting") : "No meetings"}</small>
            </>
          );
          const className = `wp-week-day ${day.date === now ? "wp-is-today" : ""} ${day.meetings.length ? "wp-has-meetings" : ""}`;
          const current = day.date === now ? "date" : undefined;
          return day.meetings.length ? (
            <button
              aria-current={current}
              aria-label={`Show ${day.label} ${shortDate(day.date)}, ${day.meetings.length} meetings`}
              className={className}
              key={day.date}
              onClick={() => jump(day.date)}
              type="button"
            >
              {content}
            </button>
          ) : (
            <div aria-current={current} className={className} key={day.date}>
              {content}
            </div>
          );
        })}
      </div>
      <div aria-label={`Weekly ${title}`} className="wp-agenda">
        {days.some((day) => day.meetings.length) ? (
          days
            .filter((day) => day.meetings.length)
            .map((day) => (
              <section
                aria-labelledby={`wp-heading-${day.date}`}
                className={`wp-event-day ${day.date === now ? "wp-is-today" : ""}`}
                id={`wp-date-${day.date}`}
                key={day.date}
              >
                <header>
                  <h3 id={`wp-heading-${day.date}`} tabIndex={-1}>
                    {longDate(day.date)}
                  </h3>
                  {day.date === now && <Badge className="vs-green">Today</Badge>}
                  <span className="wp-day-count">{plural(day.meetings.length, "meeting")}</span>
                </header>
                <div className="wp-event-grid">
                  {day.meetings.map((s) => (
                    <MeetingCard key={s.id} session={s} />
                  ))}
                </div>
              </section>
            ))
        ) : (
          <div className="wp-empty">
            <h3>No meetings this week</h3>
            <p>Try another week or change the branch and team filters.</p>
          </div>
        )}
      </div>
      <p className="vs-help">{plural(list.length, "meeting")} this week · Times shown in London time.</p>
    </>
  );
}

/** Website admins link their own volunteer profile, or view someone else's week. */
export function PersonalProfileControl() {
  const { model, actions } = usePlanner();
  const [linking, setLinking] = useState(false);
  if (!model.actor.admin) return null;
  const own = model.member(model.ownMemberId());
  const viewing = model.member(model.personalId());
  const choices = model.state.members.filter((m) => m.active).map((m) => [m.id, m.name]);
  const link = async (event) => {
    setLinking(true);
    await actions.linkProfile(event.target.value);
    setLinking(false);
  };
  const profileSelect = (current) => (
    <Field label="My name">
      <select data-personal-profile disabled={linking} onChange={link} value={current}>
        <Options empty="Choose my name…" values={choices} />
      </select>
    </Field>
  );
  return (
    <div className="wp-personal-controls">
      {model.viewedMemberId ? (
        <p role="status">
          <strong>Viewing {viewing?.name || "volunteer"}'s week</strong>{" "}
          <Btn onClick={() => actions.viewMember(null)} secondary>
            Back to My Week
          </Btn>
        </p>
      ) : (
        own && (
          <p>
            My Week · <strong>{own.name}</strong>
          </p>
        )
      )}
      <details open={!own || undefined}>
        <summary>{own ? "View someone else’s week" : "Set my volunteer profile"}</summary>
        {!own ? (
          <>
            <p>Choose your own volunteer profile once. It will open automatically when you return.</p>
            {profileSelect("")}
          </>
        ) : (
          <Field label="View volunteer">
            <select data-view-volunteer onChange={(event) => actions.viewMember(event.target.value)} value={model.viewedMemberId || ""}>
              <Options empty="My Week" values={choices} />
            </select>
          </Field>
        )}
        {own && !model.state.personalIdentityFromLogin && (
          <details>
            <summary>Correct my linked profile</summary>
            {profileSelect(model.ownMemberId())}
          </details>
        )}
      </details>
    </div>
  );
}

/** Search and edit every weekly pattern, one-off date and daily series. */
export function MeetingCatalog() {
  const { model, actions } = usePlanner();
  const [query, setQuery] = useState("");
  const [pattern, setPattern] = useState("");
  const meetings = model.state.meetings || [];
  const search = query.trim().toLowerCase();
  const matches = meetings.filter(
    (m) => [m.name, m.branch, m.team].join(" ").toLowerCase().includes(search) && (!pattern || (m.recurrence || "weekly") === pattern),
  );
  const filtering = search || pattern;
  return (
    <details className="wp-meeting-catalog">
      <summary>
        Find &amp; edit a meeting <small>{meetings.length} patterns &amp; special dates</small>
      </summary>
      <div className="wp-catalog-tools">
        <Field label="Find meeting">
          <input data-meeting-search onChange={(event) => setQuery(event.target.value)} placeholder="Name, branch or team" type="search" value={query} />
        </Field>
        <Field label="Meeting pattern">
          <select data-meeting-pattern-filter onChange={(event) => setPattern(event.target.value)} value={pattern}>
            <Options
              empty="All patterns"
              values={[
                ["weekly", "Weekly"],
                ["once", "One-off"],
                ["daily", "Daily series"],
              ]}
            />
          </select>
        </Field>
      </div>
      <p data-meeting-catalog-count role="status">
        {!filtering
          ? `${meetings.length} meetings`
          : matches.length
            ? `${matches.length} matching ${matches.length === 1 ? "meeting" : "meetings"}`
            : "No matching meetings. Try another name or pattern."}
      </p>
      <div className="wp-catalog-results">
        {matches.map((m) => (
          <div className="wp-regular-row" data-catalog-meeting key={m.id}>
            <div>
              <strong>{m.name}</strong>
              <small>
                {m.branch} · {meetingPatternLabel(m)} · {m.team}
              </small>
            </div>
            <div>
              {model.canMeetings() && (
                <>
                  <Btn onClick={() => actions.openDialog("church-meeting", { meetingId: m.id })} secondary>
                    Edit meeting
                  </Btn>
                  <Btn onClick={() => actions.openDialog("delete-series", { meetingId: m.id })} secondary>
                    Delete series
                  </Btn>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}

/** Tiles that count this week's gaps and filter the agenda below. */
export function PlannerActionBoard({ lists, view, focus }) {
  const { actions } = usePlanner();
  const choices = [
    ["all", "All meetings", "all"],
    ["pastor", "Pastor needed", "critical"],
    view === "pastoral" ? ["covered", "Pastor assigned", "covered"] : ["team", "Arrange team locally", "local"],
  ];
  return (
    <section aria-label="Planner action board" className="wp-action-board">
      <div className="wp-action-board-heading">
        <h3>This week’s focus</h3>
        <span>Tap a tile to filter</span>
      </div>
      <div className="wp-action-tiles">
        {choices.map(([key, label, tone]) => (
          <button
            aria-controls="wp-focus-agenda"
            aria-pressed={focus === key}
            className={`wp-action-tile wp-action-tile--${tone}`}
            data-focus={key}
            key={key}
            onClick={() => actions.setFocus(key)}
            type="button"
          >
            <span className="wp-action-count">{lists[key].length}</span>
            <span>{label}</span>
            <span aria-hidden="true" className="wp-action-arrow">
              ↗
            </span>
          </button>
        ))}
      </div>
      {view === "choir" && <p className="wp-action-note">Pastor assignment is critical. Choir and media gaps can be arranged locally.</p>}
    </section>
  );
}

const FOCUS_CLEAR = {
  pastor: "No meetings need a pastor.",
  team: "No choir or media gaps to arrange.",
  covered: "No pastors assigned in this selection yet.",
};

function FocusClear({ focus }) {
  return (
    <div className="wp-focus-clear" role="status">
      <span aria-hidden="true">✓</span>
      <h3>{FOCUS_CLEAR[focus]}</h3>
      <p>For the selected week, branch and team. Choose All meetings to see the full schedule.</p>
    </div>
  );
}

function ArchivedSeries() {
  const { model, actions } = usePlanner();
  if (!model.actor.admin || !model.state.archivedSeries?.length) return null;
  return (
    <details className="wp-recurring">
      <summary>Ended series · preserved history</summary>
      <p>Past meetings are kept for review. Permanently remove a series here only for an explicit test-data cleansing request.</p>
      {model.state.archivedSeries.map((m) => (
        <div className="wp-regular-row" key={m.id}>
          <div>
            <strong>{m.name}</strong>
            <small>
              {m.branch} · {m.team} · {m.pastDates} past dates
            </small>
          </div>
          <Btn onClick={() => actions.openDialog("cleanse-series", { meetingId: m.id })} secondary>
            Cleanse past test data
          </Btn>
        </div>
      ))}
    </details>
  );
}

/** My Week, the two planners and Church Meetings for the shown week. */
export default function WeeklyView() {
  const { model, actions } = usePlanner();
  const { tab } = model;
  let list = model.selectedSessions();
  if (tab === "my-week") list = model.personalMeetings(list);
  else if (tab === "meetings") {
    const seen = new Set();
    list = list.filter((s) => {
      const key = s.occurrenceId || s.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  } else list = list.filter((s) => s.kind === model.kind);
  const planner = tab === "pastoral" || tab === "choir";
  const focused = planner && model.manager();
  const lists = focused ? plannerWorklists(list, tab, model.state.members) : null;
  const focus = focused && ["all", "pastor", tab === "pastoral" ? "covered" : "team"].includes(model.focus) ? model.focus : "all";
  const visible = lists ? lists[focus] : list;
  const [title, description] = TITLES[tab] || TITLES["my-week"];
  const needsProfile = model.actor.admin && !model.personalId();
  return (
    <>
      <div className="wp-section-heading">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        {focused && (
          <Btn onClick={actions.openParticipation} secondary>
            Participation &amp; Excel
          </Btn>
        )}
        {tab === "meetings" && model.canMeetings() && <Btn onClick={() => actions.openDialog("church-meeting", {})}>+ Add meeting</Btn>}
      </div>
      {tab === "meetings" && model.isCoordinator() && <MeetingCatalog />}
      {tab === "my-week" ? (
        <>
          <WeekControls />
          <PersonalProfileControl />
        </>
      ) : (
        <WeekControls>
          <div className="wp-filters">
            <Field label="Branch">
              <select onChange={(event) => actions.setFilter("branch", event.target.value)} value={model.branch}>
                <Options empty="All branches" values={model.branches} />
              </select>
            </Field>
            <Field label="Language / team">
              <select onChange={(event) => actions.setFilter("team", event.target.value)} value={model.team}>
                <Options empty="All teams" values={model.teams()} />
              </select>
            </Field>
          </div>
        </WeekControls>
      )}
      {focused && <PlannerActionBoard focus={focus} lists={lists} view={tab} />}
      {tab === "my-week" ? (
        <div className="wp-personal">
          {list.length ? (
            list.map((s) => <PersonalMeetingCard key={s.id} session={s} />)
          ) : (
            <div className="wp-empty">
              <h3>{needsProfile ? "Choose your volunteer profile above" : "No duties assigned this week"}</h3>
              <p>
                {needsProfile
                  ? "Your website admin account is separate from the person on the rota. Choose your name once to see your weekly duties."
                  : "This includes every branch and service team. Use Previous week or Next week to browse other weeks."}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div id="wp-focus-agenda">
          {focus !== "all" && !visible.length ? <FocusClear focus={focus} /> : <WeekAgenda list={visible} title={title} />}
        </div>
      )}
      {tab === "meetings" && <ArchivedSeries />}
    </>
  );
}
