"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { random } from "../motifs";

const LIMIT = 4;
const GROUPS = 7;

// Seven communities, tight inside and joined by a handful of go-betweens.
function town(seed) {
  const rnd = random(seed);
  const people = [];
  const links = [];
  const join = (a, b) => {
    if (a === b || people[a].near.includes(b)) return;
    people[a].near.push(b);
    people[b].near.push(a);
    links.push([a, b]);
  };
  const spots = [[0.14, 0.27], [0.4, 0.17], [0.7, 0.2], [0.9, 0.46], [0.66, 0.6], [0.36, 0.56], [0.13, 0.76]];
  spots.forEach(([cx, cy], g) => {
    const n = 9 + Math.floor(rnd() * 4);
    const first = people.length;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + rnd() * 0.5;
      const r = 0.02 + 0.115 * Math.sqrt((i + 0.3) / n);
      people.push({ x: cx + Math.cos(a) * r * 0.8, y: cy + Math.sin(a) * r * 1.25, g, near: [], phase: rnd() * 6.3 });
    }
    for (let i = first + 1; i < people.length; i++) {
      const sorted = [];
      for (let j = first; j < i; j++) sorted.push([Math.hypot(people[i].x - people[j].x, people[i].y - people[j].y), j]);
      sorted.sort((p, q) => p[0] - q[0]);
      sorted.slice(0, 2).forEach(([, j]) => join(i, j));
    }
  });
  const bridges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [1, 5]];
  bridges.forEach(([a, b]) => {
    let best = [9];
    people.forEach((p, i) => p.g === a && people.forEach((q, j) => {
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (q.g === b && d < best[0]) best = [d, i, j];
    }));
    join(best[1], best[2]);
  });
  return { people, links, zero: Math.floor(rnd() * people.length) };
}

// Who sits on the most shortest paths (Brandes), skipping anyone isolated.
function betweenness(people, gone) {
  const score = people.map(() => 0);
  people.forEach((_, s) => {
    if (gone.has(s)) return;
    const dist = people.map(() => -1);
    const paths = people.map(() => 0);
    const from = people.map(() => []);
    const order = [s];
    dist[s] = 0;
    paths[s] = 1;
    for (let k = 0; k < order.length; k++) {
      const v = order[k];
      people[v].near.forEach((w) => {
        if (gone.has(w)) return;
        if (dist[w] < 0) {
          dist[w] = dist[v] + 1;
          order.push(w);
        }
        if (dist[w] === dist[v] + 1) {
          paths[w] += paths[v];
          from[w].push(v);
        }
      });
    }
    const share = people.map(() => 0);
    order.reverse().forEach((w) => {
      from[w].forEach((v) => (share[v] += (paths[v] / paths[w]) * (1 + share[w])));
      if (w !== s) score[w] += share[w];
    });
  });
  return score;
}

export default function Outbreak() {
  const [seed, setSeed] = useState(7);
  const graph = useMemo(() => town(seed), [seed]);
  const [gone, setGone] = useState(() => new Set());
  const [spread, setSpread] = useState(null);
  const canvasRef = useRef(null);
  const live = useRef({});
  const { people, links, zero } = graph;

  const reach = useMemo(() => {
    const day = people.map(() => -1);
    const queue = [zero];
    day[zero] = 0;
    for (let k = 0; k < queue.length; k++)
      people[queue[k]].near.forEach((w) => {
        if (day[w] < 0 && !gone.has(w)) {
          day[w] = day[queue[k]] + 1;
          queue.push(w);
        }
      });
    return { day, total: queue.length, last: Math.max(...day) };
  }, [people, zero, gone]);

  const over = spread !== null && spread >= reach.last;
  useEffect(() => {
    if (spread === null || over) return;
    const t = setTimeout(() => setSpread(spread + 1), 330);
    return () => clearTimeout(t);
  }, [spread, over]);

  live.current = { gone, spread, reach };
  useEffect(() => {
    const canvas = canvasRef.current;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = canvas.getContext("2d");
    const lit = people.map(() => 0);
    let frame = 0;
    let visible = false;
    const draw = (now) => {
      frame = 0;
      const { gone: out, spread: step, reach: r } = live.current;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const t = still ? 0 : now / 1000;
      const at = people.map((p) => [
        p.x * w + Math.sin(t * 0.7 + p.phase) * 3,
        p.y * h + Math.cos(t * 0.6 + p.phase * 2) * 3,
      ]);
      const sick = (i) => i === zero || (step !== null && r.day[i] >= 0 && r.day[i] <= step);
      links.forEach(([a, b]) => {
        if (out.has(a) || out.has(b)) return;
        const hot = sick(a) && sick(b);
        ctx.strokeStyle = hot ? "#ff8a55" : "rgba(195,208,236,.42)";
        ctx.lineWidth = hot ? 2.5 : 1.3;
        ctx.beginPath();
        ctx.moveTo(...at[a]);
        ctx.lineTo(...at[b]);
        ctx.stroke();
      });
      const s = w < 600 ? 6 : 9;
      people.forEach((p, i) => {
        const [x, y] = at[i];
        const ill = sick(i);
        lit[i] += ((ill ? 1 : 0) - lit[i]) * (still ? 1 : 0.14);
        ctx.beginPath();
        if (out.has(i)) {
          ctx.strokeStyle = "#eef2f8";
          ctx.lineWidth = 2;
          ctx.setLineDash([3, 3]);
          ctx.arc(x, y, s + 3, 0, 7);
          ctx.stroke();
          ctx.setLineDash([]);
          return;
        }
        ctx.fillStyle = ill ? "#ff8a55" : "#eef2f8";
        ctx.arc(x, y, s * (0.75 + lit[i] * 0.35), 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.fillStyle = "#0d1440";
        ctx.arc(x, y, s * 0.3, 0, 7);
        ctx.fill();
        if (i === zero) {
          ctx.strokeStyle = "#ff8a55";
          ctx.lineWidth = 2;
          [6, 12].forEach((k) => {
            ctx.beginPath();
            ctx.arc(x, y, s + k + (still ? 0 : Math.sin(t * 3) * 1.5), 0, 7);
            ctx.stroke();
          });
        }
      });
      if (visible && !still) frame = requestAnimationFrame(draw);
    };
    canvas.redraw = () => still && draw(0);
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(draw);
    });
    watcher.observe(canvas);
    return () => {
      visible = false;
      cancelAnimationFrame(frame);
      watcher.disconnect();
    };
  }, [people, links, zero]);
  useEffect(() => {
    canvasRef.current.redraw?.();
  }, [gone, spread]);

  function isolate(i) {
    if (spread !== null || i === zero) return;
    setGone((old) => {
      const now = new Set(old);
      if (now.has(i)) now.delete(i);
      else if (now.size < LIMIT) now.add(i);
      return now;
    });
  }
  function tap(event) {
    const box = canvasRef.current.getBoundingClientRect();
    let best = [30, -1];
    people.forEach((p, i) => {
      const d = Math.hypot(p.x * box.width - (event.clientX - box.left), p.y * box.height - (event.clientY - box.top));
      if (d < best[0]) best = [d, i];
    });
    if (best[1] >= 0) isolate(best[1]);
  }
  function suggest() {
    const score = betweenness(people, gone);
    let top = -1;
    score.forEach((v, i) => {
      if (i !== zero && !gone.has(i) && (top < 0 || v > score[top])) top = i;
    });
    isolate(top);
  }
  function reset(fresh) {
    setSpread(null);
    setGone(new Set());
    if (fresh) setSeed((s) => s + 1);
  }

  return (
    <div className="ob">
      <canvas
        ref={canvasRef}
        onClick={tap}
        role="img"
        aria-label={`Contact network of ${people.length} people. One is infected. ${gone.size} isolated.`}
      />
      <div className="ob-panel">
        <p aria-live="polite">
          {spread === null && (gone.size < LIMIT
            ? `One person is infected. Isolate up to ${LIMIT} others, then let it spread. ${LIMIT - gone.size} left.`
            : "That’s everyone you can isolate. Let it spread.")}
          {spread !== null && !over && `Step ${spread}`}
          {over && (
            <>
              <b>{reach.total} of {people.length}</b> infected.{" "}
              {reach.total <= people.length * 0.35 ? "You contained it." : gone.size ? "Try cutting the links between groups." : "Now try isolating the go-betweens first."}
            </>
          )}
        </p>
        <div className="ad-controls">
          {spread === null ? (
            <>
              <button className="ad-button" type="button" onClick={() => setSpread(0)}>Let it spread</button>
              <button className="ad-button ad-quiet" type="button" onClick={suggest} disabled={gone.size >= LIMIT}>
                Isolate the top spreader
              </button>
            </>
          ) : (
            <>
              <button className="ad-button" type="button" onClick={() => reset(false)}>Try again</button>
              <button className="ad-button ad-quiet" type="button" onClick={() => reset(true)}>New town</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
