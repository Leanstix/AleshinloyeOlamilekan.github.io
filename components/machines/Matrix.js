"use client";

import { Fragment, useEffect, useRef, useState } from "react";

const ACTIONS = ["read", "update", "delete", "export"];
const ROLES = [
  ["owner", ["allow", "allow", "allow", "allow"]],
  ["teammate", ["allow", "allow", "deny", "deny"]],
  ["admin", ["allow", "allow", "allow", "allow"]],
  ["other tenant", ["conceal", "conceal", "conceal", "conceal"]],
  ["signed out", ["login", "login", "login", "login"]],
];
const CODES = { allow: 200, deny: 403, conceal: 404, login: 401 };
const WORDS = { allow: "allow", deny: "deny", conceal: "conceal", login: "sign in" };
const TOTAL = ROLES.length * ACTIONS.length;

function Mark({ kind }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="4">
      {kind === "allow" && <><circle cx="20" cy="20" r="15" /><circle cx="20" cy="20" r="5" fill="currentColor" /></>}
      {kind === "deny" && <path d="M6 6 34 34M34 6 6 34" />}
      {kind === "conceal" && <path d="M4 8H36M4 16H36M4 24H36M4 32H36" />}
      {kind === "login" && <path d="M20 4 36 20 20 36 4 20Z" />}
    </svg>
  );
}

export default function Matrix() {
  const [broken, setBroken] = useState(() => new Set());
  const [run, setRun] = useState({ at: 0, results: null });
  const timer = useRef(0);
  useEffect(() => () => clearInterval(timer.current), []);

  const actual = (r, a) => {
    const want = ROLES[r][1][a];
    if (!broken.has(`${r}-${a}`)) return want;
    return want === "allow" ? "deny" : "allow";
  };
  function toggle(key) {
    clearInterval(timer.current);
    setRun({ at: 0, results: null });
    setBroken((old) => {
      const now = new Set(old);
      now.has(key) ? now.delete(key) : now.add(key);
      return now;
    });
  }
  function test() {
    clearInterval(timer.current);
    let at = 0;
    setRun({ at, results: true });
    timer.current = setInterval(() => {
      at += 1;
      setRun({ at, results: true });
      if (at >= TOTAL) clearInterval(timer.current);
    }, 55);
  }
  const done = run.results && run.at >= TOTAL;
  const failures = [...broken].map((k) => k.split("-").map(Number)).sort((x, y) => x[0] - y[0] || x[1] - y[1]);

  return (
    <div className="mx">
      <div className="mx-scroll">
        <table>
          <caption className="ad-sr">What each role may do to an invoice. Select a cell to break its rule.</caption>
          <thead>
            <tr>
              <td />
              {ACTIONS.map((a) => <th key={a} scope="col">{a}</th>)}
            </tr>
          </thead>
          <tbody>
            {ROLES.map(([role, wants], r) => (
              <tr key={role}>
                <th scope="row">{role}</th>
                {wants.map((want, a) => {
                  const key = `${r}-${a}`;
                  const now = actual(r, a);
                  const tested = run.results && run.at > r * ACTIONS.length + a;
                  return (
                    <td key={a}>
                      <button
                        type="button"
                        onClick={() => toggle(key)}
                        aria-pressed={broken.has(key)}
                        data-result={tested ? (now === want ? "pass" : "fail") : undefined}
                        aria-label={`${role} ${ACTIONS[a]}: API answers ${CODES[now]}`}
                      >
                        <Mark kind={now} />
                        <span>{WORDS[now]}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mx-report">
        <div className="ad-controls">
          <button className="ad-button" type="button" onClick={test}>Run the tests</button>
          {broken.size > 0 && (
            <button className="ad-button ad-quiet" type="button" onClick={() => { clearInterval(timer.current); setBroken(new Set()); setRun({ at: 0, results: null }); }}>
              Fix the API
            </button>
          )}
        </div>
        <div aria-live="polite">
          {!run.results && (
            <p>
              {broken.size
                ? `${broken.size} ${broken.size === 1 ? "hole" : "holes"} in the API. Will the tests notice?`
                : "The API follows the contract. Click any stamp to break it."}
            </p>
          )}
          {run.results && !done && <p>{run.at} of {TOTAL}</p>}
          {done && (
            <>
              <p className="mx-verdict" data-fail={failures.length > 0}>
                {failures.length ? "Merge blocked" : "Safe to merge"}
              </p>
              <p>{failures.length ? `${failures.length} failed, ${TOTAL - failures.length} passed` : `${TOTAL} passed`}</p>
              <ul>
                {failures.slice(0, 4).map(([r, a]) => (
                  <Fragment key={`${r}-${a}`}>
                    <li>{ROLES[r][0]}, {ACTIONS[a]}: expected {CODES[ROLES[r][1][a]]}, got {CODES[actual(r, a)]}</li>
                  </Fragment>
                ))}
                {failures.length > 4 && <li>and {failures.length - 4} more</li>}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
