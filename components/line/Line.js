"use client";

import { useEffect, useRef, useState } from "react";
import { drawing } from "./drawings";
import { walk } from "./walk";

const STEP = 5; // pixels between points on the line
const PIECE = 60; // points in one <path>
const NS = "http://www.w3.org/2000/svg";
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);
const f = (n) => Math.round(n * 10) / 10;

// Out of one drawing, down past the words, and across the gap into the next one.
function connect([x0, y0], [x1, y1], edge, rail) {
  let d = `M${x0},${y0}`;
  const past = rail !== undefined && edge - y0 > 170; // words to get past first
  if (Math.abs(x1 - x0) < 3 && (!past || Math.abs(x0 - rail) < 4)) return `${d}L${x1},${y1}`;
  let [x, y] = [x0, y0];
  if (past) {
    d += `C${x},${y + 44} ${rail},${y + 26} ${rail},${y + 74}`;
    [x, y] = [rail, y + 74];
  }
  const from = clamp(edge, y, Math.max(y, y1 - 120));
  d += `L${x},${from}`;
  const pull = (y1 - from) * 0.9;
  const mid = [(x + x1) / 2, (from + y1) / 2];
  const [tx, ty] = [x1 - x, y1 - from - pull * 2 + pull];
  const size = Math.hypot(tx, ty);
  // Halve the curve so there is somewhere to turn a loop.
  const a = [`${x},${from + pull / 2}`, `${(x * 3 + x1) / 4},${from + pull / 2 + (y1 - from) / 4 - pull / 4}`];
  const q1 = [x, from + pull];
  const q2 = [x1, y1 - pull];
  const c1 = [(x + q1[0]) / 2, (from + q1[1]) / 2];
  const c2 = [(c1[0] + (q1[0] + q2[0]) / 2) / 2, (c1[1] + (q1[1] + q2[1]) / 2) / 2];
  const c4 = [(q2[0] + x1) / 2, (q2[1] + y1) / 2];
  const c3 = [((q1[0] + q2[0]) / 2 + c4[0]) / 2, ((q1[1] + q2[1]) / 2 + c4[1]) / 2];
  d += `C${c1} ${c2} ${mid}`;
  if (rail === undefined && Math.abs(x1 - x) > 240) {
    const [ux, uy] = [(c3[0] - c2[0]) / Math.hypot(c3[0] - c2[0], c3[1] - c2[1]), (c3[1] - c2[1]) / Math.hypot(c3[0] - c2[0], c3[1] - c2[1])];
    const r = 38;
    const [nx, ny] = ux > 0 ? [uy, -ux] : [-uy, ux];
    const turn = ux > 0 ? 0 : 1;
    d += `A${r},${r} 0 0 ${turn} ${mid[0] + nx * r * 2},${mid[1] + ny * r * 2}A${r},${r} 0 0 ${turn} ${mid}`;
  }
  return `${d}C${c3} ${c4} ${x1},${y1}`;
}

function pluckSound(audio, pitch, strength) {
  const t = audio.currentTime;
  const out = audio.createGain();
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(0.16 * strength, t + 0.004);
  out.gain.exponentialRampToValueAtTime(0.0004, t + 1.1);
  out.connect(audio.destination);
  [[1, "triangle", 1], [2.003, "sine", 0.35]].forEach(([k, type, level]) => {
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = type;
    o.frequency.setValueAtTime(pitch * k * 1.012, t);
    o.frequency.exponentialRampToValueAtTime(pitch * k, t + 0.06);
    g.gain.value = level;
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 1.15);
  });
}

export default function Line() {
  const svg = useRef(null);
  const dot = useRef(null);
  const audio = useRef(null);
  const loud = useRef(false);
  const [sound, setSound] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const clean = useRef(null);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = svg.current;
    const bead = dot.current;
    const own = document.createElementNS(NS, "path"); // what the visitor adds
    let line; // everything about the line as laid out for this screen
    let head = 0;
    let intro = still ? 1 : 0;
    let hop = 0; // 0: the bead is the dot on the i. 1: it is the tip of the pen.
    let frame = 0;
    let last = 0;
    let held = false;
    let yours = [];
    let layoutKey = "";

    function layout() {
      const slots = [...document.querySelectorAll("[data-line]")];
      const wide = innerWidth > 860;
      const X = [];
      const Y = [];
      const table = []; // [how far down the page, how far along the line]
      let dotAt = null;
      let nameEnd = 0;
      let before = null;
      const add = (points, place) => {
        for (let i = X.length ? 1 : 0; i < points.length; i++) {
          X.push(points[i][0] * place.k + place.x);
          Y.push(points[i][1] * place.k + place.y);
        }
      };
      const mark = (y) => table.push([Math.max(y, table.at(-1)?.[0] ?? 0), X.length - 1]);
      slots.forEach((slot) => {
        const kind = slot.dataset.line;
        const box = slot.getBoundingClientRect();
        const [left, top] = [box.left + scrollX, box.top + scrollY];
        const art = drawing(kind, box.width, box.height);
        const k = Math.min(box.width / art.w, box.height / art.h);
        const place = { k, x: left + (box.width - art.w * k) / 2, y: top + (box.height - art.h * k) / 2 };
        const points = walk(art.d, STEP / k);
        const [enter, leave] = [points[0], points.at(-1)].map(([x, y]) => [x * k + place.x, y * k + place.y]);
        const block = slot.closest("[data-block]").getBoundingClientRect();
        if (before) {
          const same = before.block === slot.closest("[data-block]");
          add(walk(connect(before.leave, enter, same ? (wide ? before.leave[1] + 24 : enter[1] - 120) : before.edge, wide ? undefined : 17), STEP), { k: 1, x: 0, y: 0 });
          mark(enter[1]);
        }
        add(points, place);
        if (kind === "name") {
          dotAt = [art.dot[0] * k + place.x, art.dot[1] * k + place.y];
          nameEnd = X.length - 1;
          table.push([-1e5, nameEnd]);
          mark(leave[1]);
        } else mark(Math.max(leave[1], top + box.height * 0.9));
        before = { leave, block: slot.closest("[data-block]"), edge: block.bottom + scrollY - (wide ? 90 : 56) };
      });

      const n = X.length;
      root.replaceChildren();
      const pieces = [];
      for (let from = 0; from < n - 1; from += PIECE) {
        const to = Math.min(n - 1, from + PIECE);
        const el = document.createElementNS(NS, "path");
        root.append(el);
        const xs = X.slice(from, to + 1);
        const ys = Y.slice(from, to + 1);
        pieces.push({ from, to, el, shown: -1, left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) });
      }
      root.append(own);
      root.setAttribute("height", document.documentElement.scrollHeight);
      const zeros = () => new Float32Array(n);
      line = { X, Y, n, pieces, table, dotAt, nameEnd, dx: zeros(), dy: zeros(), vx: zeros(), vy: zeros(), live: new Set() };
    }

    const at = (i) => {
      const a = clamp(Math.floor(i), 0, line.n - 1);
      const b = Math.min(line.n - 1, a + 1);
      const t = i - a;
      const x = (j) => line.X[j] + line.dx[j];
      const y = (j) => line.Y[j] + line.dy[j];
      return [x(a) + (x(b) - x(a)) * t, y(a) + (y(b) - y(a)) * t];
    };
    function paint(piece, force) {
      const upto = clamp(head, piece.from, piece.to);
      if (!force && upto === piece.shown) return;
      piece.shown = upto;
      if (upto <= piece.from) return piece.el.removeAttribute("d");
      let d = "";
      for (let i = piece.from; i <= upto; i++) d += `${d ? "L" : "M"}${f(line.X[i] + line.dx[i])},${f(line.Y[i] + line.dy[i])}`;
      if (upto % 1) d += `L${at(upto).map(f)}`;
      piece.el.setAttribute("d", d);
    }
    function goal() {
      if (still) return line.n - 1;
      const max = document.documentElement.scrollHeight - innerHeight;
      const y = scrollY + innerHeight * (0.7 + 0.3 * clamp((scrollY - max + innerHeight) / innerHeight, 0, 1));
      if (scrollY < 8) return line.nameEnd;
      const t = line.table;
      if (y >= t.at(-1)[0]) return line.n - 1;
      const j = t.findIndex(([edge]) => edge > y);
      if (j < 2) return line.nameEnd;
      const [[y0, s0], [y1, s1]] = [t[j - 1], t[j]];
      return s0 + ((s1 - s0) * (y - y0)) / Math.max(1, y1 - y0);
    }

    // The line is a string: each point is pulled by its neighbours and drawn back to where it belongs.
    function wobble(dt) {
      const { dx, dy, vx, vy, pieces, live, n } = line;
      const near = new Set();
      live.forEach((p) => [p - 1, p, p + 1].forEach((q) => pieces[q] && near.add(q)));
      const steps = 3;
      const h = Math.min(dt, 0.034) / steps;
      for (let s = 0; s < steps; s++) {
        near.forEach((q) => {
          for (let i = Math.max(1, pieces[q].from); i < Math.min(n - 1, pieces[q].to); i++) {
            vx[i] += ((dx[i - 1] + dx[i + 1] - 2 * dx[i]) * 9000 - dx[i] * 420 - vx[i] * 5) * h;
            vy[i] += ((dy[i - 1] + dy[i + 1] - 2 * dy[i]) * 9000 - dy[i] * 420 - vy[i] * 5) * h;
          }
        });
        near.forEach((q) => {
          for (let i = Math.max(1, pieces[q].from); i < Math.min(n - 1, pieces[q].to); i++) {
            dx[i] += vx[i] * h;
            dy[i] += vy[i] * h;
          }
        });
      }
      near.forEach((q) => {
        let energy = 0;
        for (let i = pieces[q].from; i < pieces[q].to; i++) energy = Math.max(energy, Math.abs(dx[i]) + Math.abs(dy[i]), (Math.abs(vx[i]) + Math.abs(vy[i])) / 40);
        if (energy > 0.12) live.add(q);
        else {
          live.delete(q);
          for (let i = pieces[q].from; i < pieces[q].to; i++) dx[i] = dy[i] = vx[i] = vy[i] = 0;
        }
      });
      // A piece ends on the first point of the next, so the one before has to be redrawn as well.
      near.forEach((q) => [q - 1, q].forEach((r) => pieces[r] && paint(pieces[r], true)));
    }

    function tick() {
      frame = 0;
      const now = performance.now();
      const dt = clamp((now - last) / 1000, 0.001, 0.05);
      last = now;
      if (intro < 1) {
        intro = Math.min(1, intro + dt / 2.6);
        head = ease(intro) * line.nameEnd;
      } else {
        const to = goal();
        head += (to - head) * (still ? 1 : 1 - Math.exp(-dt * 6));
        if (Math.abs(to - head) < 0.4) head = to;
      }
      const atEnd = scrollY > document.documentElement.scrollHeight - innerHeight * 2;
      const out = still ? +atEnd : +(intro < 1 || head > line.nameEnd + 1);
      hop = still ? out : intro < 1 ? 1 : clamp(hop + Math.sign(out - hop) * dt * 2.6, Math.min(hop, out), Math.max(hop, out));
      if (line.live.size) wobble(dt);
      line.pieces.forEach((p) => paint(p));
      const tip = yours.length ? yours.at(-1) : at(head);
      const k = ease(hop);
      const x = line.dotAt[0] + (tip[0] - line.dotAt[0]) * k;
      const y = line.dotAt[1] + (tip[1] - line.dotAt[1]) * k - Math.sin(k * Math.PI) * 60;
      bead.style.transform = `translate(${f(x)}px,${f(y)}px)`;
      bead.dataset.ready = "true";
      const end = head >= line.n - 2 && hop === 1;
      if ((bead.dataset.free === "true") !== end) bead.dataset.free = end;
      bead.tabIndex = end ? 0 : -1;
      if (intro < 1 || line.live.size || Math.abs(goal() - head) > 0.3 || hop !== out) wake();
    }
    function wake() {
      if (!frame) {
        if (performance.now() - last > 200) last = performance.now() - 16;
        frame = requestAnimationFrame(tick);
      }
    }

    // ---- Plucking
    let from = null;
    function pluck(x, y, mx, my) {
      const { pieces, X, Y, vx, vy, live } = line;
      let best = 16 * 16;
      let hit = -1;
      pieces.forEach((p) => {
        if (p.from > head || x < p.left - 16 || x > p.right + 16 || y < p.top - 16 || y > p.bottom + 16) return;
        for (let i = p.from; i < Math.min(p.to, head); i++) {
          const d = (X[i] - x) ** 2 + (Y[i] - y) ** 2;
          if (d < best) [best, hit] = [d, i];
        }
      });
      if (hit < 0) return false;
      const speed = Math.hypot(mx, my) || 1;
      const push = clamp(speed * 26, 260, 900);
      for (let i = Math.max(1, hit - 14); i < Math.min(line.n - 1, hit + 15); i++) {
        const w = Math.exp(-((i - hit) ** 2) / 40);
        vx[i] += (mx / speed) * push * w;
        vy[i] += (my / speed) * push * w;
        live.add(Math.min(pieces.length - 1, Math.floor(i / PIECE)));
      }
      if (loud.current) {
        const scale = [0, 2, 4, 7, 9];
        const note = Math.floor(clamp(x / innerWidth, 0, 0.999) * 15);
        pluckSound(audio.current, 146.83 * 2 ** ((scale[note % 5] + 12 * Math.floor(note / 5)) / 12), clamp(push / 700, 0.4, 1));
      }
      wake();
      return true;
    }
    let rest = 0;
    const move = (e) => {
      if (held || still) return;
      const [x, y] = [e.pageX, e.pageY];
      if (from && e.pointerType === "mouse" && performance.now() > rest) {
        const [mx, my] = [x - from[0], y - from[1]];
        const steps = Math.min(12, Math.ceil(Math.hypot(mx, my) / 14));
        for (let i = 1; i <= steps; i++)
          if (pluck(from[0] + (mx * i) / steps, from[1] + (my * i) / steps, mx, my)) {
            rest = performance.now() + 90;
            break;
          }
      }
      from = [x, y];
    };
    const press = (e) => !held && !still && !e.target.closest("a, button") && pluck(e.pageX, e.pageY, 0, 24);

    // ---- The visitor's turn: take the dot and carry on
    function extend(x, y) {
      const pad = document.querySelector('[data-line="pad"]').getBoundingClientRect();
      const p = [clamp(x, pad.left + scrollX + 12, pad.right + scrollX - 12), clamp(y, pad.top + scrollY + 12, pad.bottom + scrollY - 12)];
      if (!yours.length) yours.push(at(line.n - 1));
      const q = yours.at(-1);
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 3) return;
      yours.push(p);
      // Curves through the midpoints, so a shaky hand still draws a smooth line.
      let d = `M${yours[0].map(f)}`;
      for (let i = 1; i < yours.length - 1; i++) d += `Q${yours[i].map(f)} ${f((yours[i][0] + yours[i + 1][0]) / 2)},${f((yours[i][1] + yours[i + 1][1]) / 2)}`;
      own.setAttribute("d", `${d}L${yours.at(-1).map(f)}`);
      setDrawn(true);
      wake();
    }
    const take = (e) => {
      if (bead.dataset.free !== "true") return;
      held = true;
      bead.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    const drag = (e) => held && extend(e.pageX, e.pageY);
    const drop = () => (held = false);
    const key = (e) => {
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!way || bead.dataset.free !== "true") return;
      e.preventDefault();
      const [x, y] = yours.at(-1) || at(line.n - 1);
      extend(x + way[0] * 18, y + way[1] * 18);
    };
    clean.current = () => {
      yours = [];
      own.removeAttribute("d");
      setDrawn(false);
      wake();
    };

    const fit = () => {
      const now = [...document.querySelectorAll("[data-line]")].map((e) => {
        const b = e.getBoundingClientRect();
        return [b.left, b.top + scrollY, b.width, b.height].map(Math.round).join();
      }).join(";");
      if (now === layoutKey) return;
      layoutKey = now;
      const share = line ? head / line.n : 0;
      layout();
      head = share * line.n;
      clean.current();
    };
    const sizer = new ResizeObserver(fit);
    let gone = false;
    document.fonts.ready.then(() => {
      if (gone) return;
      fit();
      sizer.observe(document.body);
      wake();
    });
    addEventListener("scroll", wake, { passive: true });
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", press, { passive: true });
    bead.addEventListener("pointerdown", take);
    bead.addEventListener("pointermove", drag);
    bead.addEventListener("pointerup", drop);
    bead.addEventListener("pointercancel", drop);
    bead.addEventListener("keydown", key);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      sizer.disconnect();
      removeEventListener("scroll", wake);
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", press);
      bead.removeEventListener("pointerdown", take);
      bead.removeEventListener("pointermove", drag);
      bead.removeEventListener("pointerup", drop);
      bead.removeEventListener("pointercancel", drop);
      bead.removeEventListener("keydown", key);
    };
  }, []);

  const toggle = () => {
    audio.current ??= new AudioContext();
    audio.current.resume();
    loud.current = !sound;
    setSound(!sound);
    if (!sound) [0, 4, 7].forEach((n, i) => setTimeout(() => pluckSound(audio.current, 293.66 * 2 ** (n / 12), 0.7), i * 110));
  };

  return (
    <>
      <svg ref={svg} className="ln-line" aria-hidden="true" />
      <button type="button" ref={dot} className="ln-dot" aria-label="Carry on the line. Drag, or use the arrow keys, once it reaches the end of the page." />
      <button type="button" className="ln-sound" onClick={toggle}>
        {sound ? "Mute" : "Play sound"}
      </button>
      {drawn && (
        <button type="button" className="ln-rub" onClick={() => clean.current()}>
          Rub it out
        </button>
      )}
    </>
  );
}
