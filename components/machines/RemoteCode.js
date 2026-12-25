"use client";

import { useEffect, useRef, useState } from "react";

const COMMANDS = [
  ["npm test", "42 passed"],
  ["git status", "nothing to commit"],
  ["npm run build", "compiled"],
  ["tail -f api.log", "GET /health 200"],
];

// Input is numbered on the phone and only ever replayed in that order.
export default function RemoteCode() {
  const [online, setOnline] = useState(true);
  const [shared, setShared] = useState(true);
  const [items, setItems] = useState([]);
  const id = useRef(0);
  const log = useRef(null);
  const waiting = items.filter((m) => m.state === "waiting");
  const flying = items.find((m) => m.state === "flying");

  useEffect(() => {
    if (!online || !shared || flying || !waiting.length) return;
    const next = waiting[0].id;
    setItems((all) => all.map((m) => (m.id === next ? { ...m, state: "flying" } : m)));
  }, [online, shared, flying, waiting]);

  const flight = flying?.id;
  useEffect(() => {
    if (!flight) return;
    const land = setTimeout(
      () => setItems((all) => all.map((m) => (m.id === flight ? { ...m, state: "ran" } : m))),
      650,
    );
    return () => clearTimeout(land);
  }, [flight]);

  // Losing the network mid-flight puts the command back at the head of the queue.
  function cut() {
    if (online) setItems((all) => all.map((m) => (m.state === "flying" ? { ...m, state: "waiting" } : m)));
    setOnline(!online);
  }
  function send(index) {
    id.current += 1;
    const item = { id: id.current, command: index, state: "waiting" };
    setItems((all) => [...all.slice(-30), item]);
  }
  const ran = items.filter((m) => m.state === "ran");
  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight;
  }, [ran.length]);

  return (
    <div className="rc" data-online={online}>
      <div className="rc-phone">
        <p className="ad-machine-label">Your phone</p>
        {shared ? (
          <div className="rc-keys">
            {COMMANDS.map(([command], i) => (
              <button key={command} type="button" onClick={() => send(i)}>
                {command}
              </button>
            ))}
          </div>
        ) : (
          <p className="rc-private">The terminal isn’t shared, so there is nothing here to control.</p>
        )}
        <div className="rc-queue" aria-live="polite">
          {waiting.length ? (
            <>
              <span>{waiting.length} waiting</span>
              {waiting.slice(0, 8).map((m) => (
                <i key={m.id}>{m.id}</i>
              ))}
            </>
          ) : (
            <span>Nothing waiting</span>
          )}
        </div>
      </div>

      <div className="rc-wire">
        <div className="rc-thread" aria-hidden="true">
          {flying && <i key={flying.id}>{flying.id}</i>}
        </div>
        <button className="ad-button" type="button" onClick={cut} aria-pressed={!online}>
          {online ? "Cut the network" : "Reconnect"}
        </button>
      </div>

      <div className="rc-desk">
        <div className="rc-bar">
          <p className="ad-machine-label">Your workstation</p>
          <label>
            <input type="checkbox" checked={shared} onChange={() => setShared(!shared)} />
            Share this terminal
          </label>
        </div>
        <ol className="rc-log" ref={log} tabIndex="0" aria-label="Terminal output">
          {!ran.length && <li className="rc-empty">Tap a command on the phone.</li>}
          {ran.map((m) => (
            <li key={m.id}>
              <span>{m.id}</span>
              <b>{COMMANDS[m.command][0]}</b>
              <em>{COMMANDS[m.command][1]}</em>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
