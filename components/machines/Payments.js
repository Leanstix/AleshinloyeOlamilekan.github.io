"use client";

import { useEffect, useRef, useState } from "react";

const PRICE = 120;
const STAGES = ["Created", "Captured", "Verified", "Payout ready"];

export default function Payments() {
  const [guard, setGuard] = useState(true);
  const [stage, setStage] = useState(-1);
  const [charges, setCharges] = useState(0);
  const [slips, setSlips] = useState([]);
  const [received, setReceived] = useState(0);
  const next = useRef(0);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function arrive(first) {
    const id = (next.current += 1);
    const accepted = first || !guard;
    setReceived((n) => n + 1);
    if (accepted) setCharges((n) => n + 1);
    setSlips((all) => [...all.slice(0, 1), ...all.slice(1).slice(-12), { id, accepted, tilt: ((id * 37) % 17) - 8 }]);
  }
  function pay() {
    timers.current.forEach(clearTimeout);
    setSlips([]);
    setCharges(0);
    setReceived(0);
    setStage(0);
    timers.current = [
      setTimeout(() => setStage(1), 450),
      setTimeout(() => {
        setStage(2);
        arrive(true);
      }, 900),
      setTimeout(() => setStage(3), 1450),
    ];
  }
  function flood() {
    timers.current = Array.from({ length: 10 }, (_, i) => setTimeout(() => arrive(false), i * 70));
  }
  const settled = stage === 3;
  const over = charges > 1;

  return (
    <div className="py">
      <div className="py-total" data-over={over}>
        <p className="ad-machine-label">Customer charged</p>
        <output>${charges * PRICE}</output>
        <p aria-live="polite">
          {stage < 0 && "A $120 booking, not yet paid."}
          {stage >= 0 && !settled && "Waiting for PayPal…"}
          {settled && !over && received === 1 && "Paid once. Now replay that same webhook."}
          {settled && !over && received > 1 && `${received} webhooks received. ${received - 1} recognised and dropped.`}
          {settled && over && `The same payment was recorded ${charges} times. That’s the bug.`}
        </p>
      </div>
      <ol className="py-stages">
        {STAGES.map((name, i) => (
          <li key={name} data-done={stage >= i}>{name}</li>
        ))}
      </ol>
      <div className="py-pile" aria-hidden="true">
        {!slips.length && <p>Webhooks land here</p>}
        {slips.map((s) => (
          <span key={s.id} data-ok={s.accepted} style={{ "--tilt": `${s.tilt}deg` }}>
            {s.accepted ? "Recorded" : "Seen it"}
          </span>
        ))}
      </div>
      <div className="ad-controls">
        <button className="ad-button" type="button" onClick={pay}>
          {stage < 0 ? "Pay $120" : "Start over"}
        </button>
        <button className="ad-button" type="button" onClick={() => arrive(false)} disabled={!settled}>
          Replay webhook
        </button>
        <button className="ad-button" type="button" onClick={flood} disabled={!settled}>
          Replay ×10
        </button>
        <label className="ad-switch">
          <input type="checkbox" checked={guard} onChange={() => setGuard(!guard)} />
          Duplicate safeguard
        </label>
      </div>
    </div>
  );
}
