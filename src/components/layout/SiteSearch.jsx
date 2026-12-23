import { useEffect, useMemo, useRef, useState } from "react";
import { useVisitor } from "../../context/visitorContext.js";
import { useCalendarEvents } from "../../hooks/useCalendarEvents.js";
import { useSiteData } from "../../hooks/useSiteData.js";
import { eventSearchEntries, highlightParts, publicSearchEntries, searchSite, searchTerms } from "../../lib/search.js";
import ModalDialog from "../common/ModalDialog.jsx";

const ICONS = {
  event: "M4 8a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 8v9.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5zM4 10h16M8.5 3.5v4M15.5 3.5v4",
  action: "M13 3 5 13.5h6L10.5 21 19 10.5h-6L13 3Z",
  church: "M12 3v5M9.5 5.5h5M5 21v-9l7-4 7 4v9M10 21v-4.5a2 2 0 0 1 4 0V21",
  page: "M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0m-5-3.5-2 5-5 2 2-5 5-2Z",
  person: "M15.5 8.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5",
};

function entryIcon(entry) {
  if (entry.event) return ICONS.event;
  if (entry.group.startsWith("Quick action")) return ICONS.action;
  if (entry.group === "Church") return ICONS.church;
  return entry.group === "Explore" ? ICONS.page : ICONS.person;
}

function SearchDialog({ onClose, onOpenEvent }) {
  const { branchCards, branchConfig, pastors } = useSiteData();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const { events } = useCalendarEvents();
  const { church } = useVisitor();
  const listRef = useRef(null);

  const pages = useMemo(() => publicSearchEntries(branchCards, pastors), [branchCards, pastors]);
  const eventEntries = useMemo(() => eventSearchEntries(events, branchConfig.branches), [events, branchConfig.branches]);
  const terms = searchTerms(query);
  const results = searchSite(query, pages, eventEntries, church);
  const selected = Math.min(active, results.length - 1);

  function move(step) {
    if (!results.length) return;
    const next = (selected + step + results.length) % results.length;
    setActive(next);
    listRef.current.children[next]?.scrollIntoView({ block: "nearest" });
  }

  function onKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      move(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Enter" && results.length) {
      event.preventDefault();
      listRef.current.children[selected].click();
    }
  }

  let count = `Popular destinations${eventEntries.length ? " and what’s next" : ""}`;
  if (terms.length) count = `${results.length} ${results.length === 1 ? "result" : "results"}`;

  return (
    <ModalDialog className="site-search-dialog" labelledBy="site-search-title" onClose={onClose}>
      <header>
        <h2 id="site-search-title">Find at LPC</h2>
        <button className="btn btn--outline" onClick={onClose} type="button">
          Close
        </button>
      </header>
      <label htmlFor="site-search-query">Search churches, ministers, events or topics</label>
      <input
        aria-activedescendant={results.length ? `site-search-option-${selected}` : undefined}
        aria-autocomplete="list"
        aria-controls="site-search-results"
        aria-expanded="true"
        autoComplete="off"
        data-autofocus
        id="site-search-query"
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        placeholder="Try Chelmsford, Sam, youth or Sunday"
        role="combobox"
        type="search"
        value={query}
      />
      <p aria-live="polite" data-search-count role="status">
        {count}
      </p>
      <nav aria-label="Search results" data-search-results id="site-search-results" ref={listRef} role="listbox">
        {results.map((entry, index) => (
          <a
            aria-selected={index === selected}
            className={index === selected ? "is-active" : undefined}
            href={entry.href}
            id={`site-search-option-${index}`}
            key={`${entry.group}-${entry.title}`}
            onClick={(event) => {
              if (entry.event) {
                event.preventDefault();
                onOpenEvent(entry.event);
              } else onClose();
            }}
            {...(entry.external ? { rel: "noopener noreferrer", target: "_blank" } : {})}
            onPointerMove={() => index !== selected && setActive(index)}
            role="option"
          >
            <span aria-hidden="true" className="site-search-icon">
              <svg fill="none" height="18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="18">
                <path d={entryIcon(entry)} />
              </svg>
            </span>
            <span>
              <strong>{highlightParts(entry.title, terms).map(([part, match], i) => (match ? <mark key={i}>{part}</mark> : part))}</strong>
              <small>{entry.group}</small>
            </span>
            <span aria-hidden="true">→</span>
          </a>
        ))}
        {!results.length && <p>No matches. Try a church name, minister, event or a topic such as youth.</p>}
      </nav>
      <p aria-hidden="true" className="site-search-hint">
        <kbd>↑</kbd>
        <kbd>↓</kbd> move <kbd>Enter</kbd> open <kbd>Esc</kbd> close
      </p>
    </ModalDialog>
  );
}

const isTyping = (target) => /^(?:INPUT|TEXTAREA|SELECT)$/.test(target?.tagName || "") || target?.isContentEditable;

/** Header search button and its dialog. Ctrl+K or "/" opens it from any page. */
export default function SiteSearch({ onOpen }) {
  const [open, setOpen] = useState(false);
  const { openEvent } = useVisitor();

  function openSearch() {
    onOpen?.();
    setOpen(true);
  }
  const openRef = useRef(openSearch);
  openRef.current = openSearch;

  useEffect(() => {
    function onKeyDown(key) {
      if (document.querySelector("dialog[open]")) return;
      const shortcut = (key.ctrlKey || key.metaKey) && key.key.toLowerCase() === "k";
      const slash = key.key === "/" && !key.ctrlKey && !key.metaKey && !key.altKey && !isTyping(key.target);
      if (!shortcut && !slash) return;
      key.preventDefault();
      openRef.current();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <button aria-label="Find at LPC" className="site-search-trigger" id="site-search-open" onClick={openSearch} type="button">
        <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
          <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="m16 16 5 5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
        </svg>
        <span>Search</span>
      </button>
      {open && (
        <SearchDialog
          onClose={() => setOpen(false)}
          onOpenEvent={(chosen) => {
            setOpen(false);
            openEvent(chosen);
          }}
        />
      )}
    </>
  );
}
