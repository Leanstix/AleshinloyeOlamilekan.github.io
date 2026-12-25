// Every drawing is one unbroken path that comes in at the top and leaves at the bottom.
// Where the pen has to go back over itself, it does, so nothing is ever lifted.

const f = (n) => Math.round(n * 10) / 10;

// A path through points with softened corners. Strings are passed through as raw path commands.
function trace(radius, ...points) {
  let d = `M${points[0]}`;
  for (let i = 1; i < points.length; i++) {
    const [p, q, r] = [points[i - 1], points[i], points[i + 1]];
    if (typeof q === "string") {
      d += q;
      continue;
    }
    if (!r || typeof r === "string" || typeof p === "string") {
      d += `L${q}`;
      continue;
    }
    const a = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const b = Math.hypot(r[0] - q[0], r[1] - q[1]);
    const back = (q[0] - p[0]) * (r[0] - q[0]) + (q[1] - p[1]) * (r[1] - q[1]) < -0.98 * a * b;
    const k = back ? 0 : Math.min(radius, a / 2, b / 2);
    const from = [f(q[0] - ((q[0] - p[0]) / a) * k), f(q[1] - ((q[1] - p[1]) / a) * k)];
    const to = [f(q[0] + ((r[0] - q[0]) / b) * k), f(q[1] + ((r[1] - q[1]) / b) * k)];
    d += k ? `L${from}Q${q} ${to}` : `L${q}`;
  }
  return d;
}

// ---- Handwriting. Each letter starts and ends on the baseline: [width, path from 0,0]
const letters = {
  o: [142, "c30,0 45,0 66,0c30,0 50,-22 50,-52c0,-30 -20,-52 -50,-52c-30,0 -50,22 -50,52c0,30 20,52 50,52c30,0 46,0 76,0"],
  a: [160, "c30,0 45,0 66,0c30,0 50,-22 50,-52c0,-30 -20,-52 -50,-52c-30,0 -50,22 -50,52c0,30 20,52 50,52c30,0 50,-22 50,-52l0,-50l0,72c0,20 10,30 44,30"],
  l: [106, "c44,0 88,-90 88,-172c0,-62 -46,-62 -46,0l0,128c0,30 14,44 64,44"],
  e: [120, "c50,0 98,-26 98,-62c0,-26 -14,-42 -38,-42c-30,0 -46,24 -46,52c0,32 20,52 52,52c24,0 34,0 54,0"],
  i: [84, "c26,0 38,-40 38,-102l0,72c0,20 10,30 46,30"],
  m: [234, "c22,0 28,-104 60,-104c24,0 24,24 24,46l0,58l0,-58c0,-26 14,-46 36,-46c24,0 24,24 24,46l0,58l0,-58c0,-26 14,-46 36,-46c24,0 24,24 24,46l0,28c0,20 8,30 30,30"],
  n: [174, "c22,0 28,-104 60,-104c24,0 24,24 24,46l0,58l0,-58c0,-26 14,-46 36,-46c24,0 24,24 24,46l0,28c0,20 8,30 30,30"],
  k: [146, "c30,0 42,-56 54,-120c12,-64 10,-102 -8,-102c-14,0 -14,30 -14,50l0,172l0,-46c6,-38 28,-60 54,-60c36,0 30,54 -14,58l-26,3l18,-1c28,0 22,46 82,46"],
};

function name(rows) {
  const widths = rows.map((row) => [...row].reduce((sum, c) => sum + letters[c][0], 0));
  const inset = rows.length > 1 ? 74 : 0; // room for the line to swing round
  const w = Math.max(...widths) + 90 + inset;
  const step = 300;
  let d = "";
  let dot;
  rows.forEach((row, r) => {
    const y = 236 + r * step;
    let x = inset;
    d += r ? "" : `M-600,${y}L${inset},${y}`;
    for (const c of row) {
      if (c === "i") dot = [x + 38, y - 152];
      d += letters[c][1];
      x += letters[c][0];
    }
    // Swing back round to the start of the next row, or off down the page.
    d += r < rows.length - 1 ? `c70,0 70,92 0,92L${inset + 10},${y + 92}C${inset - 70},${y + 92} ${inset - 70},${y + step} ${inset},${y + step}` : "c60,0 84,20 84,74";
  });
  return { w, h: 236 + (rows.length - 1) * step + 74, d, dot };
}

const awning = Array.from({ length: 5 }, () => "a32,30 0 0 0 64,0").join("");
const fruit = Array.from({ length: 4 }, () => "a24,24 0 0 0 -48,0").join("");
const pane = (x) => [[x, 205], [x - 32, 205], [x - 32, 170], [x, 170], [x, 205], [x - 32, 205]];

const bars = [];
for (let i = 0; i < 10; i++) {
  const x = f(108 + i * 22.6);
  const top = f(150 - 66 * Math.sin((i / 9) * Math.PI));
  bars.push(...(i % 2 ? [[x, top], [x, 270]] : [[x, 270], [x, top]]));
}

// Rows of permission checks in boxes. Everyone gets a tick but one.
const checks = [];
for (let row = 0; row < 3; row++)
  for (let i = 0; i < 4; i++) {
    const at = (x, y) => [row % 2 ? 412 - (40 + i * 92 + x) : 40 + i * 92 + x, 34 + row * 92 + y];
    const [tl, tr, br, bl, mid, out] = [at(0, 0), at(58, 0), at(58, 58), at(0, 58), at(0, 29), at(58, 29)];
    if (row === 1 && i === 1) checks.push(mid, tl, br, bl, tr, tl, bl, br, tr, out);
    else {
      const tick = row % 2 ? [at(0, 0), at(36, 46), out, at(58, 0), at(0, 0), at(0, 58), at(58, 58), out] : [at(22, 46), tr, tl, bl, br, tr, out];
      checks.push(mid, ...tick);
    }
    if (i === 3) checks.push([row % 2 ? 12 : 400, 63 + row * 92], ...(row < 2 ? [[row % 2 ? 12 : 400, 155 + row * 92]] : []));
  }

const drawings = {
  halo: { w: 400, h: 420, d: "M392,-40C396,40 399,130 396,210C390,330 310,404 198,402C82,400 4,316 8,200C12,86 92,14 204,16C314,18 384,98 380,206C376,300 322,378 210,384C96,390 26,300 30,196C34,96 120,34 210,38C318,42 392,170 392,420" },
  laptop: {
    w: 450, h: 320,
    d: trace(9, [72, 0], [72, 78], [186, 78], [186, 104], [98, 104], [98, 130], [238, 130], [238, 156], [140, 156], [140, 182], [300, 182], [300, 214], [40, 214], [40, 44], [300, 44], [300, 214], [332, 246], [8, 246], [40, 214], [300, 214], [332, 246], [360, 246], [360, 92], [438, 92], [438, 262], [360, 262], [360, 236], [438, 236], [399, 236], [399, 320]),
  },
  stall: {
    w: 420, h: 330,
    d: `M100,0L100,40L50,110${awning}L320,40L100,40L114,110L114,220` +
      trace(6, [114, 220], [66, 220], [66, 292], [354, 292], [354, 220], [306, 220], [306, 112], [306, 220]).replace(/^M/, "L") +
      `${fruit}L210,220L210,330`,
  },
  school: {
    w: 420, h: 330,
    d: `M210,-20L210,8C232,-8 252,24 280,8L280,46C252,62 232,30 210,46L210,92` +
      trace(5, [210, 92], [388, 150], [32, 150], [210, 92], [32, 150], [60, 150], [60, 284], [178, 284], [178, 254]).replace(/^M/, "L") +
      "c0,-42 64,-42 64,0" +
      trace(5, [242, 254], [242, 284], [360, 284], [360, 150], [360, 205], ...[340, 284, 168, 112].flatMap(pane), [60, 205], [60, 284], [110, 284], [110, 330]).replace(/^M/, "L"),
  },
  gate: {
    w: 420, h: 330,
    d: `M60,0L60,34a15,15 0 1 1 -0.1,0a15,15 0 0 1 0.1,30` +
      trace(6, [60, 64], [86, 64], [86, 288], [34, 288], [34, 64], [86, 64], [86, 270], ...bars, [334, 270], [334, 64], [360, 64]).replace(/^M/, "L") +
      `a15,15 0 1 1 0.1,0` +
      trace(6, [360, 64], [386, 64], [386, 288], [334, 288], [334, 270], [334, 288], [360, 288], [360, 330]).replace(/^M/, "L"),
  },
  checks: { w: 420, h: 330, d: trace(5, [12, 0], [12, 63], ...checks, [400, 330]) },
  heart: {
    w: 420, h: 330,
    d: "M210,-10L210,92C180,20 52,22 60,132C66,206 156,254 210,300C264,254 354,206 360,132C368,22 240,20 210,92C240,20 368,22 360,132" +
      trace(6, [360, 132], [356, 152], [268, 152], [250, 104], [222, 222], [196, 78], [174, 152], [30, 152], [12, 170], [12, 330]).replace(/^M/, "L"),
  },
  envelope: {
    w: 420, h: 330,
    d: trace(8, [210, 0], [210, 60], [36, 60], [36, 282], [384, 282], [384, 60], [210, 60], [384, 60], [210, 192], [36, 60], [36, 282], [210, 282], [210, 330]),
  },
};

// A small loop hung on a straight line, to mark a place on it.
function loop(w, h) {
  const r = Math.min(14, w * 0.2);
  return `M${w / 2},0L${w / 2},${18 + r}a${r},${r} 0 1 1 ${-r},${-r}c${r * 0.9},0 ${r},${r * 1.4} ${r},${r * 2.6}L${w / 2},${h}`;
}

export function drawing(kind, width, height) {
  if (kind === "name") return name(width > 700 ? ["olamilekan"] : ["olami", "lekan"]);
  // A frame round a picture, a loop beside a job, or the blank space at the end: these take the shape of their box.
  const [w, h] = [width, height];
  if (kind === "frame") return { w, h, d: trace(16, [0, 0], [w, 0], [w, h], [0, h], [0, 0], [0, h]) };
  if (kind === "knot") return { w, h, d: loop(w, h) };
  if (kind === "pad") return { w, h, d: `M${w / 2},0L${w / 2},${h * 0.2}C${w / 2},${h * 0.5} ${w * 0.36},${h * 0.62} ${w * 0.3},${h * 0.44}C${w * 0.25},${h * 0.26} ${w * 0.44},${h * 0.42} ${w / 2},${h * 0.52}` };
  return drawings[kind];
}
