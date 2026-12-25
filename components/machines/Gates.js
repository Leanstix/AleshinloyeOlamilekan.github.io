"use client";

import { useEffect, useRef, useState } from "react";
import Strip from "../Strip";

// Invented estates and visitors.
const ESTATES = [
  { name: "Palm Court", motif: 2 },
  { name: "Kola Close", motif: 0 },
  { name: "River Side", motif: 11 },
];
const VISITORS = [
  ["Tunde", 1], ["Amaka", 0], ["Bisi", 2], ["Ifeanyi", 1], ["Zainab", 2], ["Kunle", 0], ["Ngozi", 1], ["Femi", 2],
];

export default function Gates() {
  const [turn, setTurn] = useState(0);
  const [gate, setGate] = useState(null);
  const [viewer, setViewer] = useState(0);
  const [book, setBook] = useState([
    { id: -1, name: "Seun", estate: 0 },
    { id: -2, name: "Halima", estate: 2 },
    { id: -3, name: "Chidi", estate: 1 },
  ]);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const [name, home] = VISITORS[turn % VISITORS.length];

  function knock(i) {
    if (gate?.open) return;
    clearTimeout(timer.current);
    const open = i === home;
    setGate({ i, open, name, n: (gate?.n || 0) + 1 });
    if (open) setBook((all) => [{ id: turn, name, estate: i }, ...all].slice(0, 6));
    timer.current = setTimeout(() => {
      setGate(null);
      if (open) setTurn((t) => t + 1);
    }, open ? 1100 : 1700);
  }

  return (
    <div className="gt">
      <div className="gt-guest" aria-live="polite">
        <Strip key={home} motifs={[ESTATES[home].motif]} size={56} color="#0d1440" />
        <p>
          <b>{name}</b> has a pass with this stamp.
          <span>
            {gate
              ? gate.open
                ? `Checked in at ${ESTATES[gate.i].name}.`
                : `${ESTATES[gate.i].name} has no visitor called ${gate.name}.`
              : "Which gate?"}
          </span>
        </p>
      </div>
      <div className="gt-row">
        {ESTATES.map((e, i) => (
          <button
            key={e.name}
            type="button"
            className="gt-gate"
            data-open={gate?.i === i && gate.open}
            data-shut={gate?.i === i && !gate.open}
            onClick={() => knock(i)}
          >
            <span className="gt-doors" aria-hidden="true">
              <Strip motifs={[e.motif]} size={62} />
              <Strip motifs={[e.motif]} size={62} />
            </span>
            {e.name}
          </button>
        ))}
      </div>
      <div className="gt-book">
        <fieldset>
          <legend>Open the logbook as the manager of</legend>
          {ESTATES.map((e, i) => (
            <label key={e.name}>
              <input type="radio" name="estate" checked={viewer === i} onChange={() => setViewer(i)} />
              {e.name}
            </label>
          ))}
        </fieldset>
        <ol>
          {book.map((row) =>
            row.estate === viewer ? (
              <li key={row.id}>{row.name}<span>Checked in</span></li>
            ) : (
              <li key={row.id} className="gt-hidden"><span className="ad-sr">Another estate’s record, not visible</span></li>
            ),
          )}
        </ol>
      </div>
    </div>
  );
}
