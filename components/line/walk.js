// Turns path data into evenly spaced points in one pass. The browser's getPointAtLength starts from
// the beginning of the path for every point, which took seconds for a line this long.
// Knows the commands the drawings use: M, L, C, Q and A, in either case.

const TAKES = { m: 2, l: 2, c: 6, q: 4, a: 7 };

function arc(points, x0, y0, rx, ry, large, sweep, x1, y1) {
  const [hx, hy] = [(x0 - x1) / 2, (y0 - y1) / 2];
  const over = Math.sqrt((hx / rx) ** 2 + (hy / ry) ** 2);
  if (!over) return;
  if (over > 1) [rx, ry] = [rx * over, ry * over];
  const d = (rx * hy) ** 2 + (ry * hx) ** 2;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * ry) ** 2 / d - 1));
  const [cx, cy] = [(k * rx * hy) / ry, (-k * ry * hx) / rx];
  const from = Math.atan2((hy - cy) / ry, (hx - cx) / rx);
  let turn = Math.atan2((-hy - cy) / ry, (-hx - cx) / rx) - from;
  if (sweep && turn < 0) turn += Math.PI * 2;
  if (!sweep && turn > 0) turn -= Math.PI * 2;
  const n = Math.max(4, Math.ceil(Math.abs(turn) / 0.12));
  for (let i = 1; i <= n; i++) {
    const a = from + (turn * i) / n;
    points.push([cx + rx * Math.cos(a) + (x0 + x1) / 2, cy + ry * Math.sin(a) + (y0 + y1) / 2]);
  }
}

export function walk(d, step) {
  const corners = [];
  let [x, y] = [0, 0];
  for (const [, command, rest] of d.matchAll(/([a-z])([^a-z]*)/gi)) {
    const kind = command.toLowerCase();
    const near = kind === command;
    const all = (rest.match(/-?\d*\.?\d+(?:e-?\d+)?/gi) || []).map(Number);
    for (let i = 0; i + TAKES[kind] <= all.length; i += TAKES[kind]) {
      const v = all.slice(i, i + TAKES[kind]);
      const [ox, oy] = near ? [x, y] : [0, 0];
      const end = [v.at(-2) + ox, v.at(-1) + oy];
      if (kind === "a") arc(corners, x, y, v[0], v[1], v[3], v[4], ...end);
      else if (kind === "c" || kind === "q") {
        const a = [v[0] + ox, v[1] + oy];
        const b = kind === "c" ? [v[2] + ox, v[3] + oy] : a;
        const n = Math.max(4, Math.min(80, Math.ceil((Math.hypot(a[0] - x, a[1] - y) + Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(end[0] - b[0], end[1] - b[1])) / 5)));
        for (let s = 1; s <= n; s++) {
          const t = s / n;
          const u = 1 - t;
          const mix = (p, q, r, e) => (kind === "c" ? u * u * u * p + 3 * u * u * t * q + 3 * u * t * t * r + t * t * t * e : u * u * p + 2 * u * t * q + t * t * e);
          corners.push([mix(x, a[0], b[0], end[0]), mix(y, a[1], b[1], end[1])]);
        }
      } else corners.push(end);
      [x, y] = end;
    }
  }
  const far = [0];
  for (let i = 1; i < corners.length; i++) far.push(far[i - 1] + Math.hypot(corners[i][0] - corners[i - 1][0], corners[i][1] - corners[i - 1][1]));
  const total = far.at(-1);
  const n = Math.max(1, Math.round(total / step));
  const points = [];
  let j = 0;
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * total;
    while (j < far.length - 2 && far[j + 1] < s) j++;
    const t = (s - far[j]) / (far[j + 1] - far[j] || 1);
    points.push([corners[j][0] + (corners[j + 1][0] - corners[j][0]) * t, corners[j][1] + (corners[j + 1][1] - corners[j][1]) * t]);
  }
  return points;
}
