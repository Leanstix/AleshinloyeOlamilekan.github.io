"use client";

import { useState } from "react";

// Amounts are whole naira. An invented child, wallet and menu.
const TOP_UP = 5000;
const COIN = 100;
const MENU = [
  { name: "Jollof rice", kind: "Meals", price: 1200 },
  { name: "Meat pie", kind: "Snacks", price: 600 },
  { name: "Chin chin", kind: "Snacks", price: 300 },
  { name: "Soft drink", kind: "Drinks", price: 500 },
];
const KINDS = ["Meals", "Snacks", "Drinks"];
const naira = (n) => `₦${n.toLocaleString("en-NG")}`;

export default function Canteen() {
  const [limit, setLimit] = useState(1500);
  const [allowed, setAllowed] = useState(["Meals", "Snacks"]);
  const [card, setCard] = useState(true);
  const [day, setDay] = useState(1);
  // Entries are only ever added. A reversal is a second entry, not a deletion.
  const [book, setBook] = useState([]);
  const [reply, setReply] = useState(null);

  const spent = book.reduce((sum, e) => sum + e.amount, 0);
  const today = book.filter((e) => e.day === day).reduce((sum, e) => sum + e.amount, 0);
  const wallet = TOP_UP - spent;
  const undone = new Set(book.map((e) => e.reverses));
  const last = [...book].reverse().find((e) => e.day === day && !e.reverses && !undone.has(e.id));

  function buy(item) {
    let no = "";
    if (!card) no = "This card is switched off.";
    else if (!allowed.includes(item.kind)) no = `${item.kind} aren’t allowed on this card.`;
    else if (item.price > wallet) no = "There isn’t enough in the wallet.";
    else if (today + item.price > limit) no = `That would go over today’s ${naira(limit)} limit.`;
    if (!no) setBook([...book, { id: book.length + 1, day, name: item.name, amount: item.price }]);
    setReply({ ok: !no, text: no || `Paid ${naira(item.price)} for ${item.name.toLowerCase()}.` });
  }
  function reverse() {
    setBook([...book, { id: book.length + 1, day, name: last.name, amount: -last.amount, reverses: last.id }]);
    setReply({ ok: true, text: `${naira(last.amount)} went back to the wallet.` });
  }
  function tomorrow() {
    setDay(day + 1);
    setReply({ ok: true, text: "A new day. The daily limit starts again." });
  }
  function restart() {
    setBook([]);
    setDay(1);
    setReply(null);
  }

  return (
    <div className="cn">
      <fieldset className="cn-rules">
        <legend className="ad-machine-label">You’re the parent</legend>
        <label className="cn-limit">
          <span>Daily limit <b>{naira(limit)}</b></span>
          <input type="range" min="0" max="3000" step="100" value={limit} aria-valuetext={naira(limit)} onChange={(e) => setLimit(Number(e.target.value))} />
        </label>
        {KINDS.map((kind) => (
          <label key={kind}>
            <input
              type="checkbox"
              checked={allowed.includes(kind)}
              onChange={() => setAllowed(allowed.includes(kind) ? allowed.filter((k) => k !== kind) : [...allowed, kind])}
            />
            Allow {kind.toLowerCase()}
          </label>
        ))}
        <label>
          <input type="checkbox" checked={card} onChange={() => setCard(!card)} />
          Card switched on
        </label>
      </fieldset>

      <div className="cn-till">
        <p className="ad-machine-label">Now you’re the hungry child, day {day}</p>
        <div className="cn-menu">
          {MENU.map((item) => (
            <button key={item.name} type="button" onClick={() => buy(item)}>
              <b>{item.name}</b>
              <span>{naira(item.price)}</span>
            </button>
          ))}
        </div>
        <p className="cn-reply" data-ok={reply ? reply.ok : undefined} aria-live="polite">
          {reply ? reply.text : "What are you having?"}
        </p>
        <div className="ad-controls">
          <button className="ad-button ad-quiet" type="button" onClick={reverse} disabled={!last}>Reverse the last one</button>
          <button className="ad-button ad-quiet" type="button" onClick={wallet > 0 ? tomorrow : restart}>
            {wallet > 0 ? "Next day" : "Top up again"}
          </button>
        </div>
      </div>

      <div className="cn-ledger">
        <div className="cn-sums">
          <p>Child’s wallet <output>{naira(wallet)}</output></p>
          <p>Owed to the canteen <output>{naira(spent)}</output></p>
        </div>
        <div className="cn-coins" aria-hidden="true">
          {Array.from({ length: TOP_UP / COIN }, (_, i) => (
            <i key={i} data-spent={i >= wallet / COIN} />
          ))}
        </div>
        <p>Each stamp is ₦100. {naira(TOP_UP)} went in, and {naira(TOP_UP)} is still accounted for.</p>
        <ol aria-label="Ledger entries">
          {!book.length && <li className="cn-empty">Purchases are written here. They can be reversed, never erased.</li>}
          {book.slice(-4).reverse().map((e) => (
            <li key={e.id}>
              <span>{e.reverses ? `${e.name}, reversed` : e.name}</span>
              <span>Wallet {e.amount > 0 ? "−" : "+"}{naira(Math.abs(e.amount))}</span>
              <span>Canteen {e.amount > 0 ? "+" : "−"}{naira(Math.abs(e.amount))}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
