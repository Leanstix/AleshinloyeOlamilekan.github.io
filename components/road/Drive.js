"use client";

import { useEffect, useRef, useState } from "react";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);

function horn(audio) {
  const start = audio.currentTime;
  [[0, 0.13], [0.19, 0.34]].forEach(([from, length]) =>
    [415, 523].forEach((pitch) => {
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = "square";
      o.frequency.value = pitch;
      g.gain.setValueAtTime(0, start + from);
      g.gain.linearRampToValueAtTime(0.045, start + from + 0.015);
      g.gain.setValueAtTime(0.045, start + from + length - 0.03);
      g.gain.linearRampToValueAtTime(0, start + from + length);
      o.connect(g).connect(audio.destination);
      o.start(start + from);
      o.stop(start + from + length);
    }),
  );
}

// Draws the road behind the page and turns scrolling into driving.
export default function Drive({ stops, base }) {
  const canvas = useRef(null);
  const cab = useRef(null);
  const world = useRef(null);
  const audio = useRef(null);
  const [state, setState] = useState("loading");
  const [here, setHere] = useState(0);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gone = false;
    let frame = 0;
    let last = 0;
    let marks = [];
    let dirty = true;

    // Where on the page each stop is reached and left behind.
    const measure = () => {
      const vh = innerHeight;
      const hello = document.querySelector(`#${stops[0].id} [data-panel]`).getBoundingClientRect();
      world.current.resize((hello.top + scrollY) / vh);
      const end = world.current.end;
      const gap = end / (stops.length - 1);
      marks = stops.map(({ id }, i) => {
        const box = document.getElementById(id).querySelector("[data-panel]").getBoundingClientRect();
        const top = box.top + scrollY;
        const bottom = box.bottom + scrollY;
        const final = i === stops.length - 1;
        const max = document.documentElement.scrollHeight - vh;
        return {
          from: i ? top - vh * 0.7 : 0,
          to: final ? max : Math.max(top - vh * 0.5, bottom - vh * 0.45),
          a: final ? end - 26 : i ? i * gap - 38 : 0,
          b: final ? end : i ? i * gap - 29 : 8,
        };
      });
      dirty = true;
    };
    const where = () => {
      const y = clamp(scrollY, 0, marks.at(-1).to);
      const ramp = innerHeight * 0.45;
      let i = marks.findLastIndex((m) => y >= m.from);
      if (i < 0) i = 0;
      const m = marks[i];
      if (y <= m.to) return { i, at: m.a + ((m.b - m.a) * (y - m.from)) / Math.max(1, m.to - m.from), park: 1 };
      const n = marks[i + 1];
      const t = (y - m.to) / Math.max(1, n.from - m.to);
      const park = Math.max(1 - (y - m.to) / ramp, 1 - (n.from - y) / ramp, 0);
      if (still) return t < 0.5 ? { i, at: m.b, park: 1 } : { i: i + 1, at: n.a, park: 1 };
      return { i: t < 0.6 ? i : i + 1, at: m.b + (n.a - m.b) * t, park: ease(clamp(park, 0, 1)) };
    };

    let shown = -1;
    const run = (now) => {
      frame = requestAnimationFrame(run);
      const dt = Math.min(0.1, (now - last) / 1000 || 0);
      last = now;
      if (still && !dirty) return;
      dirty = false;
      const { i, at, park } = where();
      const real = world.current.frame(at, park, dt);
      cab.current?.style.setProperty("--at", clamp(real / world.current.end, 0, 1));
      if (i !== shown) setHere((shown = i));
    };
    const onScroll = () => (dirty = true);
    const lost = (event) => {
      event.preventDefault();
      cancelAnimationFrame(frame);
      setState("plain");
    };
    const element = canvas.current;
    const sizer = new ResizeObserver(measure);

    (async () => {
      const css = getComputedStyle(document.documentElement);
      const [display, text] = ["--chango", "--overpass"].map((name) => css.getPropertyValue(name).split(",")[0]);
      const [{ createWorld }] = await Promise.all([
        import("./world"),
        document.fonts.load(`40px ${display}`).catch(() => {}),
        document.fonts.load(`700 40px ${text}`).catch(() => {}),
      ]);
      if (gone) return;
      world.current = createWorld(element, {
        stops,
        still,
        asset: (path) => `${base}/${path}`,
        fonts: { display: (s) => `${s}px ${display}`, text: (s) => `700 ${s}px ${text}` },
      });
      element.addEventListener("webglcontextlost", lost);
      measure();
      sizer.observe(document.body);
      addEventListener("scroll", onScroll, { passive: true });
      addEventListener("resize", measure);
      if (still) [400, 1500, 4000].forEach((ms) => setTimeout(onScroll, ms)); // pictures arriving late
      frame = requestAnimationFrame(run);
      setState("ready");
    })().catch((error) => {
      console.error(error);
      if (!gone) setState("plain");
    });

    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      sizer.disconnect();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", measure);
      element.removeEventListener("webglcontextlost", lost);
      world.current?.dispose();
      world.current = null;
    };
  }, [stops, base]);

  const honk = () => {
    audio.current ??= new AudioContext();
    audio.current.resume();
    horn(audio.current);
    world.current?.honk();
  };
  useEffect(() => {
    const key = (event) => {
      if (event.key.toLowerCase() !== "h" || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (!event.target.closest?.("input, textarea")) honk();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });

  return (
    <>
      <canvas ref={canvas} className="rd-view" data-state={state} aria-hidden="true" />
      <div className="rd-dash">
        <nav className="rd-route" aria-label="Stops on the road" ref={cab}>
          <ol>
            {stops.map((stop, i) => (
              <li key={stop.id}>
                <a href={`#${stop.id}`} aria-current={here === i ? "true" : undefined}>
                  <span>{stop.sign}</span>
                </a>
              </li>
            ))}
          </ol>
          <i aria-hidden="true" />
        </nav>
        {state === "ready" && (
          <button type="button" className="rd-horn" onClick={honk} title="Or press H">
            Honk
          </button>
        )}
      </div>
    </>
  );
}
