import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useVisitor } from "../../context/visitorContext.js";
import { useSiteData } from "../../hooks/useSiteData.js";
import { visitDate, visitTime } from "../../lib/visitPlan.js";
import { conciergeReply } from "../../lib/concierge.js";
import { locationProblem } from "../../lib/browser.js";
import { filterEvents } from "../../lib/gatherings.js";
import { milesLabel, rankChurches } from "../../lib/nearby.js";
import { fetchCalendarEvents } from "../../services/api.js";
import Glyph from "./Glyph.jsx";

const NOTE = "Not a live chat. For anything personal, please contact the church office.";
const CALENDAR_WAIT_MS = 1500;
const MAP_LINK = { label: "Open the church map", href: "#/branches" };
const lines = (value) => [].concat(value);

function speak(text) {
  window.speechSynthesis.cancel();
  const voice = new SpeechSynthesisUtterance(text);
  voice.lang = "en-GB";
  window.speechSynthesis.speak(voice);
}

function nearestReply(here, branches, events, matchBranch) {
  const [first, ...others] = rankChurches(here, branches);
  if (!first)
    return { text: "I could not work out distances to our churches. The church map lists them all.", actions: [MAP_LINK] };
  const { branch, miles } = first;
  const next = filterEvents(events, { now: Date.now(), slug: branch.slug }, matchBranch).find((event) => !event.allDay);
  const closest = others.slice(0, 2).map((item) => `${item.branch.name} (${milesLabel(item.miles)})`);
  return {
    church: branch,
    text: [
      `Your nearest church is ${branch.name}, about ${milesLabel(miles)} away (straight-line).`,
      ...(closest.length ? [`Next closest: ${closest.join(", ")}.`] : []),
      ...(next ? [`Next there: ${next.title} · ${visitDate(next.start)}, ${visitTime(next.start)}.`] : []),
      "I have remembered it as your church on this device.",
    ],
    actions: [
      { label: `Explore ${branch.name}`, href: `#/branches/${encodeURIComponent(branch.slug)}` },
      { label: "Build my visit plan", run: "journey", slug: branch.slug },
    ],
  };
}

function Bubble({ message, onRun, onFollow }) {
  return (
    <div className={`ask-bubble ask-bubble--${message.who}`}>
      {message.text.map((line, index) => (
        <p key={index}>{line}</p>
      ))}
      {message.actions?.length > 0 && (
        <div className="ask-actions">
          {message.actions.map((action) =>
            action.href ? (
              <a
                href={action.href}
                key={action.label}
                onClick={() => onFollow(action)}
                {...(action.external ? { rel: "noopener noreferrer", target: "_blank" } : {})}
              >
                {action.label}
                {action.external && " ↗"}
              </a>
            ) : (
              <button key={action.label} onClick={() => onRun(action)} type="button">
                {action.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}

function AskDialog({ onClose }) {
  const { branchCards, pastors } = useSiteData();
  const visitor = useVisitor();
  const { church, matchBranch } = visitor;
  const eventsRef = useRef([]);
  const logRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const [question, setQuestion] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState(NOTE);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  const answer = (text) =>
    conciergeReply(text, {
      branches: branchCards,
      events: eventsRef.current,
      pastors: pastors.filter((person) => person.id),
      now: Date.now(),
      mine: church,
      matchBranch,
    });
  const [{ messages, chips }, setChat] = useState(() => {
    const welcome = answer("");
    return { messages: [{ who: "lpc", text: welcome.text, actions: welcome.actions }], chips: welcome.chips };
  });

  const openRef = useRef(true);
  useEffect(() => {
    openRef.current = true;
    fetchCalendarEvents().then((events) => (eventsRef.current = events), () => {});
    inputRef.current.focus({ preventScroll: true });
    return () => {
      openRef.current = false;
      recognitionRef.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);
  useEffect(() => {
    logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages]);

  function say(reply) {
    if (!openRef.current) return;
    const message = { who: "lpc", text: lines(reply.text), actions: reply.actions };
    setChat((chat) => ({ messages: [...chat.messages, message], chips: reply.chips || chat.chips }));
    if (speaking) speak(message.text.join(" "));
  }

  async function ask(value) {
    const text = String(value || "").trim().slice(0, 160);
    if (!text) return;
    setQuestion("");
    setChat((chat) => ({ ...chat, messages: [...chat.messages, { who: "you", text: [text] }] }));
    // Wait briefly for the calendar so a first question is not answered without it.
    await Promise.race([
      fetchCalendarEvents().then((events) => (eventsRef.current = events), () => {}),
      new Promise((resolve) => setTimeout(resolve, CALENDAR_WAIT_MS)),
    ]);
    say(answer(text));
  }

  async function run(action) {
    if (action.run === "event") visitor.openEvent(action.event);
    else if (action.run === "tour" || action.run === "journey" || action.run === "search") {
      onClose();
      if (action.run === "tour") visitor.openTour();
      else if (action.run === "journey") visitor.openJourney(action.slug);
      else document.getElementById("site-search-open")?.click();
    } else if (action.run === "play") {
      const started = await visitor.playLatest();
      say(
        started
          ? { text: "The latest service is now playing in the corner. It will stay with you as you browse." }
          : {
              text: "I could not load the latest service just now. The Watch page has every channel.",
              actions: [{ label: "Open the Watch page", href: "#/watch" }],
            },
      );
    } else if (action.run === "locate") {
      try {
        const reply = nearestReply(await visitor.locate(), branchCards, eventsRef.current, matchBranch);
        if (reply.church) visitor.setChurch(reply.church.slug);
        say(reply);
      } catch (error) {
        say({ text: `${locationProblem(error)} You can choose a church on the map instead.`, actions: [MAP_LINK] });
      }
    }
  }

  function listen() {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }
    const recognition = new Recognition();
    recognition.lang = "en-GB";
    const finish = () => {
      recognitionRef.current = null;
      setListening(false);
    };
    recognition.onresult = (event) => ask(event.results[0][0].transcript);
    recognition.onerror = () => {
      finish();
      setNote("I could not hear that. Please type your question.");
    };
    recognition.onend = () => {
      finish();
      setNote((current) => (current.startsWith("Listening") ? NOTE : current));
    };
    recognitionRef.current = recognition;
    setListening(true);
    setNote("Listening… Voice uses your browser’s speech service.");
    try {
      recognition.start();
    } catch {
      finish();
    }
  }

  return (
    <section
      aria-label="Ask LPC"
      className="ask-panel"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !event.currentTarget.contains(event.target)) return;
        event.preventDefault();
        onClose();
      }}
      role="dialog"
    >
      <header>
        <div>
          <strong>Ask LPC</strong>
          <small>Guided answers from this website</small>
        </div>
        {window.speechSynthesis && (
          <button
            aria-label="Read answers aloud"
            aria-pressed={speaking}
            onClick={() => {
              if (speaking) window.speechSynthesis.cancel();
              setSpeaking(!speaking);
            }}
            type="button"
          >
            <Glyph name="speaker" size={18} />
          </button>
        )}
        <button aria-label="Close Ask LPC" onClick={onClose} type="button">
          <Glyph name="close" size={18} />
        </button>
      </header>
      <div aria-live="polite" className="ask-log" ref={logRef} role="log" tabIndex={0}>
        {messages.map((message, index) => (
          <Bubble
            key={index}
            message={message}
            onFollow={(action) => {
              if (action.href.startsWith("#") && window.matchMedia("(max-width: 700px)").matches) onClose();
            }}
            onRun={run}
          />
        ))}
      </div>
      <div className="ask-chips">
        {chips.map((chip) => (
          <button key={chip} onClick={() => ask(chip)} type="button">
            {chip}
          </button>
        ))}
      </div>
      <form
        className="ask-form"
        onSubmit={(event) => {
          event.preventDefault();
          ask(question);
        }}
      >
        <label className="sr-only" htmlFor="ask-input">
          Ask a question
        </label>
        <input
          autoComplete="off"
          id="ask-input"
          maxLength={160}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask about services, visiting, churches…"
          ref={inputRef}
          type="text"
          value={question}
        />
        {Recognition && (
          <button aria-label="Ask by voice" aria-pressed={listening} data-ask-mic="" onClick={listen} type="button">
            <Glyph name="mic" size={18} />
          </button>
        )}
        <button aria-label="Send question" type="submit">
          <Glyph name="send" size={18} />
        </button>
      </form>
      <p className="ask-note">{note}</p>
    </section>
  );
}

/** The Ask LPC button in the corner, and its panel. */
export default function AskPanel({ open, onOpenChange }) {
  const launchRef = useRef(null);
  function close() {
    onOpenChange(false);
    launchRef.current?.focus({ preventScroll: true });
  }
  return createPortal(
    <>
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Ask LPC"
        className="ask-launch"
        onClick={() => (open ? close() : onOpenChange(true))}
        ref={launchRef}
        type="button"
      >
        <Glyph name="chat" size={22} />
        <span>Ask LPC</span>
      </button>
      {open && <AskDialog onClose={close} />}
    </>,
    document.body,
  );
}
