"use client";

import { useEffect, useRef, useState } from "react";

// An invented school, accounts and bills. Amounts are kobo.
const SCHOOL = "Iroko Hill College";
const ACCOUNTS = [
  { bank: "First account", holder: "IROKO HILL COLL LTD", match: true },
  { bank: "Second account", holder: "BRIGHT STAR VENTURES", match: false },
];
const BILLS = [
  ["Term fees", 15000000],
  ["School uniform", 1800000],
  ["Exam registration", 200000],
];
const STOPS = ["Parent pays", "Paystack takes its fee", "School’s own subaccount", "School’s bank"];

// Paystack's local card price: 1.5% + ₦100, the ₦100 waived under ₦2,500, at most ₦2,000.
const charge = (total) => Math.min(Math.ceil((total * 150) / 10000) + (total >= 250000 ? 10000 : 0), 200000);
// It is taken from the total, so find the total that leaves the whole bill.
function added(bill) {
  let total = bill;
  while (bill + charge(total) !== total) total = bill + charge(total);
  return total - bill;
}
const naira = (kobo) =>
  `₦${(kobo / 100).toLocaleString("en-NG", { minimumFractionDigits: kobo % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

export default function Fees() {
  const [account, setAccount] = useState(null);
  const [checked, setChecked] = useState(false);
  const [bill, setBill] = useState(0);
  const [paid, setPaid] = useState([]);
  const [stop, setStop] = useState(-1);
  const [moving, setMoving] = useState(0);
  const lookup = useRef(0);
  useEffect(() => () => clearTimeout(lookup.current), []);

  // The rest of the journey needs nobody to press anything.
  useEffect(() => {
    if (stop < 0 || stop >= 3) return;
    const next = setTimeout(() => setStop(stop + 1), stop === 2 ? 1500 : 850);
    return () => clearTimeout(next);
  }, [stop]);

  function choose(i) {
    clearTimeout(lookup.current);
    setAccount(i);
    setChecked(false);
    lookup.current = setTimeout(() => setChecked(true), 700);
  }
  const ready = checked && ACCOUNTS[account].match;
  const busy = stop >= 0 && stop < 3;
  const [name, amount] = BILLS[bill];
  const fee = added(amount);
  const inBank = paid.reduce((sum, i) => sum + BILLS[i][1], 0) - (busy ? BILLS[moving][1] : 0);
  function pay() {
    setPaid([...paid, bill]);
    setMoving(bill);
    setStop(0);
  }
  function restart() {
    setPaid([]);
    setStop(-1);
  }

  const sent = BILLS[moving][1];
  const cut = added(sent);
  const amounts = [sent + cut, cut, sent, inBank];

  return (
    <div className="fe">
      <fieldset className="cn-rules" disabled={busy}>
        <legend className="ad-machine-label">You’re {SCHOOL}</legend>
        <p>Which bank account should fees go to?</p>
        {ACCOUNTS.map((a, i) => (
          <label key={a.holder}>
            <input type="radio" name="fees-account" checked={account === i} onChange={() => choose(i)} />
            {a.bank}
          </label>
        ))}
        <div className="fe-check" aria-live="polite">
          {account !== null && !checked && <p>Asking Paystack who owns it…</p>}
          {checked && (
            <>
              <p>Paystack says it belongs to <b>{ACCOUNTS[account].holder}</b>.</p>
              <p className="fe-verdict" data-ok={ready}>
                {ready ? "The name matches. Subaccount opened automatically." : "The name doesn’t match. Held for a person to check, and no fees can be paid."}
              </p>
            </>
          )}
        </div>
      </fieldset>

      <div className="cn-till">
        <p className="ad-machine-label">Now you’re the parent</p>
        <div className="fe-parent">
          <fieldset className="fe-bills" disabled={busy}>
            <legend className="ad-sr">Choose a bill</legend>
            {BILLS.map(([label, cost], i) => (
              <label key={label}>
                <input type="radio" name="fees-bill" checked={bill === i} onChange={() => setBill(i)} />
                <span>{label}</span>
                <span>{paid.includes(i) ? "Paid" : naira(cost)}</span>
              </label>
            ))}
          </fieldset>
          <dl className="fe-receipt">
            <div><dt>{name}</dt><dd>{naira(amount)}</dd></div>
            <div><dt>Paystack’s fee</dt><dd>{naira(fee)}</dd></div>
            <div><dt>SchoolPay’s cut</dt><dd>₦0</dd></div>
            <div><dt>You pay</dt><dd>{naira(amount + fee)}</dd></div>
          </dl>
        </div>
        <div className="ad-controls">
          {paid.length === BILLS.length && !busy ? (
            <button className="ad-button" type="button" onClick={restart}>Start a new term</button>
          ) : (
            <button className="ad-button" type="button" onClick={pay} disabled={!ready || busy || paid.includes(bill)}>
              {paid.includes(bill) ? "Paid" : `Pay ${naira(amount + fee)}`}
            </button>
          )}
          {!ready && <p>{checked ? "This school can’t take payments yet." : "The school needs an account first."}</p>}
        </div>
      </div>

      <div className="fe-journey">
        <ol style={{ "--stop": Math.max(stop, 0) }} data-started={stop >= 0}>
          {STOPS.map((label, i) => (
            <li key={label} data-reached={stop >= i}>
              <span>{label}</span>
              <b>{stop >= i ? naira(amounts[i]) : "₦0"}</b>
            </li>
          ))}
        </ol>
        <p aria-live="polite">
          {stop < 0 && "School fees never pass through SchoolPay’s own balance."}
          {busy && stop < 2 && "On its way, with nobody at SchoolPay touching it."}
          {stop === 2 && "Waiting for the next business day…"}
          {stop === 3 && `${naira(sent)} billed, ${naira(sent)} in the school’s bank.`}
        </p>
      </div>
    </div>
  );
}
