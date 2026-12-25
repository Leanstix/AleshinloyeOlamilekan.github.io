// Sixteen stamps, drawn on a unit square. They follow the look of àdìrẹ
// (resist-dyed cloth) but the drawings are original to this site.
const TAU = Math.PI * 2;

const line = (c, ...pts) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};
const ring = (c, x, y, r) => {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
};
const dot = (c, x, y, r) => {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
};
const shape = (c, ...pts) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
};

export const stamps = [
  // tied rings
  (c) => {
    [0.42, 0.31, 0.2].forEach((r) => ring(c, 0.5, 0.5, r));
    dot(c, 0.5, 0.5, 0.08);
  },
  // burst of dots
  (c) => {
    dot(c, 0.5, 0.5, 0.09);
    [8, 14, 20].forEach((n, k) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const r = 0.18 + k * 0.12;
        dot(c, 0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r, 0.026);
      }
    });
  },
  // four leaves
  (c) => {
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(0.5, 0.5);
      c.rotate((i * TAU) / 4 + TAU / 8);
      c.beginPath();
      c.moveTo(0.05, 0);
      c.quadraticCurveTo(0.28, -0.25, 0.56, 0);
      c.quadraticCurveTo(0.28, 0.25, 0.05, 0);
      c.stroke();
      line(c, [0.14, 0], [0.46, 0]);
      c.restore();
    }
  },
  // comb drawn through paste
  (c) => {
    for (let i = 0; i < 6; i++) {
      const y = 0.13 + i * 0.148;
      c.beginPath();
      c.moveTo(0.06, y);
      c.bezierCurveTo(0.28, y - 0.17, 0.3, y + 0.17, 0.5, y);
      c.bezierCurveTo(0.7, y - 0.17, 0.72, y + 0.17, 0.94, y);
      c.stroke();
    }
  },
  // cut triangles
  (c) => {
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 3; x++) {
        const a = 0.07 + x * 0.29;
        const b = 0.07 + y * 0.29;
        shape(c, [a, b + 0.27], [a + 0.135, b + 0.02], [a + 0.27, b + 0.27]);
      }
  },
  // snail
  (c) => {
    c.beginPath();
    for (let i = 0; i <= 120; i++) {
      const a = (i / 120) * TAU * 3.2;
      const r = 0.03 + (i / 120) * 0.4;
      const x = 0.5 + Math.cos(a) * r;
      const y = 0.5 + Math.sin(a) * r;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.stroke();
  },
  // nested diamond
  (c) => {
    [0.44, 0.31, 0.18].forEach((r) => {
      c.beginPath();
      c.moveTo(0.5, 0.5 - r);
      c.lineTo(0.5 + r, 0.5);
      c.lineTo(0.5, 0.5 + r);
      c.lineTo(0.5 - r, 0.5);
      c.closePath();
      c.stroke();
    });
    [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]].forEach(([x, y]) => dot(c, x, y, 0.045));
  },
  // bird
  (c) => {
    c.beginPath();
    c.moveTo(0.1, 0.4);
    c.lineTo(0.24, 0.3);
    c.quadraticCurveTo(0.36, 0.18, 0.44, 0.36);
    c.quadraticCurveTo(0.6, 0.5, 0.92, 0.3);
    c.quadraticCurveTo(0.86, 0.72, 0.5, 0.74);
    c.quadraticCurveTo(0.26, 0.7, 0.26, 0.42);
    c.closePath();
    c.stroke();
    dot(c, 0.31, 0.33, 0.028);
    line(c, [0.45, 0.56], [0.72, 0.5]);
    line(c, [0.48, 0.64], [0.68, 0.6]);
    line(c, [0.46, 0.74], [0.46, 0.9], [0.36, 0.9]);
    line(c, [0.56, 0.73], [0.56, 0.9], [0.46, 0.9]);
  },
  // pillars
  (c) => {
    line(c, [0.06, 0.92], [0.94, 0.92]);
    shape(c, [0.08, 0.32], [0.5, 0.08], [0.92, 0.32]);
    for (let i = 0; i < 4; i++) c.fillRect(0.13 + i * 0.21, 0.39, 0.1, 0.46);
  },
  // seven hills
  (c) => {
    [[0.2, 0.36], [0.5, 0.36], [0.8, 0.36], [0.35, 0.62], [0.65, 0.62], [0.2, 0.88], [0.8, 0.88]].forEach(
      ([x, y]) => {
        [0.14, 0.075].forEach((r) => {
          c.beginPath();
          c.arc(x, y, r, Math.PI, TAU);
          c.stroke();
        });
      },
    );
  },
  // cross and dots
  (c) => {
    line(c, [0.1, 0.1], [0.9, 0.9]);
    line(c, [0.9, 0.1], [0.1, 0.9]);
    [[0.5, 0.17], [0.83, 0.5], [0.5, 0.83], [0.17, 0.5]].forEach(([x, y]) => {
      ring(c, x, y, 0.1);
      dot(c, x, y, 0.035);
    });
  },
  // fish scales
  (c) => {
    c.save();
    c.beginPath();
    c.rect(0.05, 0.05, 0.9, 0.9);
    c.clip();
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 5; x++)
        [0.15, 0.08].forEach((r) => {
          c.beginPath();
          c.arc((x - (y % 2) * 0.5) * 0.3 + 0.05, 0.05 + y * 0.2, r, 0, Math.PI);
          c.stroke();
        });
    c.restore();
  },
  // prompt
  (c) => {
    c.save();
    c.lineWidth *= 2;
    line(c, [0.16, 0.24], [0.44, 0.5], [0.16, 0.76]);
    line(c, [0.52, 0.78], [0.86, 0.78]);
    c.restore();
  },
  // braces
  (c) => {
    [1, -1].forEach((s) => {
      c.save();
      c.translate(0.5, 0.5);
      c.scale(s, 1);
      c.lineWidth *= 1.5;
      c.beginPath();
      c.moveTo(-0.16, -0.38);
      c.quadraticCurveTo(-0.3, -0.38, -0.3, -0.22);
      c.quadraticCurveTo(-0.3, 0, -0.43, 0);
      c.quadraticCurveTo(-0.3, 0, -0.3, 0.22);
      c.quadraticCurveTo(-0.3, 0.38, -0.16, 0.38);
      c.stroke();
      c.restore();
    });
    [0.32, 0.5, 0.68].forEach((y) => dot(c, 0.5, y, 0.05));
  },
  // zigzag roofs
  (c) => {
    for (let i = 0; i < 5; i++) {
      const y = 0.24 + i * 0.16;
      line(c, [0.06, y], [0.207, y - 0.14], [0.353, y], [0.5, y - 0.14], [0.647, y], [0.793, y - 0.14], [0.94, y]);
    }
  },
  // eye
  (c) => {
    [0.36, 0.24].forEach((h) => {
      c.beginPath();
      c.moveTo(0.05, 0.5);
      c.quadraticCurveTo(0.5, 0.5 - h * 1.8, 0.95, 0.5);
      c.quadraticCurveTo(0.5, 0.5 + h * 1.8, 0.05, 0.5);
      c.stroke();
    });
    dot(c, 0.5, 0.5, 0.11);
  },
];

export function drawStamp(ctx, index, x, y, size, color, weight = 0.035) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = weight;
  ctx.lineCap = ctx.lineJoin = "round";
  stamps[((index % stamps.length) + stamps.length) % stamps.length](ctx);
  ctx.restore();
}

export function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
