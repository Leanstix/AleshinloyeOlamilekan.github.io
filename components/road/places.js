import * as THREE from "three";
import { Kit, board, fit } from "./kit";

const CREAM = "#f3e2b8";
const MAROON = "#7d1d22";
const RUST = "#a4512c";
const CONCRETE = "#b9b2a4";
const WINDOW = "#ffd27a";

// A shop sign: painted ground, dropped shadow, one line of trade underneath.
function shopSign(kits, w, h, name, line, ground, ink, shadow) {
  const { display, text } = kits.fonts;
  return board(w, h, (c, W, H) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, W, H);
    c.strokeStyle = ink;
    c.lineWidth = 10;
    c.strokeRect(16, 16, W - 32, H - 32);
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    const size = fit(c, name, display, H * 0.46, W - 90);
    const y = H * (line ? 0.55 : 0.5) + size * (line ? 0.12 : 0.34);
    c.fillStyle = shadow;
    c.fillText(name, W / 2 + size * 0.07, y + size * 0.07);
    c.fillStyle = ink;
    c.fillText(name, W / 2, y);
    if (line) {
      fit(c, line, text, H * 0.17, W - 90);
      c.fillText(line, W / 2, H * 0.84);
    }
  }, kits.boards);
}

function picture(kits, w, h, src, position = 0.5) {
  const mesh = board(w, h, (c, W, H, img) => {
    c.fillStyle = "#f3e2b8";
    c.fillRect(0, 0, W, H);
    if (!img) return;
    const k = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const [iw, ih] = [img.naturalWidth * k, img.naturalHeight * k];
    c.drawImage(img, (W - iw) / 2, (H - ih) * position, iw, ih);
  }, kits.boards);
  const img = new Image();
  img.onload = () => mesh.redraw(img);
  img.src = src;
  return mesh;
}

function hoarding(k, w, h, y, x = 0, z = 0, color = "#5d6163") {
  k.pole(0.28, y + h * 0.5, color, x - w * 0.3, 0, z - 0.5);
  k.pole(0.28, y + h * 0.5, color, x + w * 0.3, 0, z - 0.5);
  k.box(w + 0.5, h + 0.5, 0.35, "#33383a", x, y - 0.25, z - 0.25);
  k.box(w + 0.5, 0.12, 1, color, x, y - 0.4, z + 0.3);
}
const set = (mesh, x, y, z = 0, ry = 0) => {
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  return mesh;
};

function windows(k, n, x0, gap, y, z, w = 1.1, h = 1.2) {
  for (let i = 0; i < n; i++) {
    k.box(w + 0.2, h + 0.2, 0.08, "#6a4a33", x0 + i * gap, y - 0.1, z);
    k.box(w, h, 0.1, WINDOW, x0 + i * gap, y, z + 0.03, { glow: true });
  }
}
function stripes(k, length, y, x, z, a = "#d8322a", b = "#f5f1e6") {
  for (let i = 0; i < 8; i++) k.box(length / 8, 0.22, 0.22, i % 2 ? a : b, x + (i + 0.5) * (length / 8), y, z);
}

export const places = {
  about(kits) {
    const k = new Kit();
    hoarding(k, 11, 11.4, 3.2);
    const face = board(11, 11.4, (c, W, H, img) => {
      c.fillStyle = "#f2b632";
      c.fillRect(0, 0, W, H);
      c.fillStyle = "#e4572e";
      for (let i = 0; i < 18; i++) {
        c.beginPath();
        c.moveTo(W / 2, H * 0.55);
        c.arc(W / 2, H * 0.55, W * 1.2, (i / 9) * Math.PI, ((i + 0.5) / 9) * Math.PI);
        c.fill();
      }
      if (img) {
        const w = W * 0.98;
        const h = (w * img.naturalHeight) / img.naturalWidth;
        c.drawImage(img, (W - w) / 2, H - h, w, h);
      }
    }, kits.boards);
    const img = new Image();
    img.onload = () => face.redraw(img);
    img.src = kits.asset("portrait-cutout.webp");
    return [k, [set(face, 0, 8.9, 0.02)]];
  },

  "remote-code"(kits) {
    const k = new Kit();
    // The mast: four legs and cross-braces, painted red and white.
    for (let i = 0; i < 9; i++) {
      const w = 2.3 - i * 0.22;
      const c = i % 2 ? "#f5f1e6" : "#d8322a";
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => k.box(0.16, 2.8, 0.16, c, 9 + a * w * 0.5, i * 2.8, -5 + b * w * 0.5));
      k.box(w, 0.12, w, c, 9, i * 2.8 + 2.7, -5);
      k.box(w * 1.5, 0.1, 0.1, c, 9, i * 2.8 + 1.3, -5 + w / 2, { rz: 0.9 });
      k.box(w * 1.5, 0.1, 0.1, c, 9, i * 2.8 + 1.3, -5 + w / 2, { rz: -0.9 });
    }
    k.pole(0.08, 4, "#dddddd", 9, 25, -5);
    k.put(new THREE.SphereGeometry(0.35, 6, 5), "#ff3b2e", 9, 29.2, -5, { glow: true });
    [[19, 0.6], [16.5, -0.5], [14, 0.4]].forEach(([y, r]) => k.put(new THREE.SphereGeometry(1, 8, 4, 0, 6.3, 0, 1.1), "#f5f1e6", 9 + r, y, -4, { rx: 1.4, ry: r }));
    k.box(10.5, 4.4, 5, "#2f8f83", 0, 0, 0);
    k.box(11.6, 0.25, 6.4, RUST, 0, 4.4, 0.4);
    k.box(2, 2.9, 0.1, "#3b2a20", -3.4, 0, 2.52);
    k.box(4.6, 1.9, 0.1, WINDOW, 1.8, 1.1, 2.55, { glow: true });
    k.box(5.2, 0.2, 1.2, "#8a5a3a", 1.8, 0.95, 3);
    [0.4, 1.8, 3.2].forEach((x, i) => {
      k.box(1, 0.7, 0.08, "#1e2527", x, 1.25, 2.9, { rx: -0.2 });
      k.box(0.86, 0.56, 0.08, ["#7ef0b8", "#ffe08a", "#9fd8ff"][i], x, 1.32, 2.94, { rx: -0.2, glow: true });
    });
    k.box(1.2, 0.5, 0.6, "#e4572e", -0.8, 0, 4.2);
    return [k, [set(shopSign(kits, 10.4, 3, "Remote Code", "Your screen, from anywhere", CREAM, "#174b45", "#e4572e"), 0, 6.3, 2.2)]];
  },

  payments(kits) {
    const k = new Kit();
    const cloth = ["#e4572e", "#f2b632", "#2f8f83", "#f5f1e6", "#c5304a", "#3f7cc4", "#f2b632"];
    [[-8, 3.5], [-3.6, 5], [0.8, 3.2], [5.2, 5.2], [-6, -0.6], [-1.2, -1], [3.6, -0.8]].forEach(([x, z], i) => {
      k.pole(0.07, 3.2, "#6a4a33", x, 0, z);
      for (let s = 0; s < 8; s++) {
        const g = new THREE.ConeGeometry(2.3, 1, 1, 1, false, (s * Math.PI) / 4, Math.PI / 4);
        k.put(g, s % 2 ? cloth[i] : "#f5f1e6", x, 3.5, z);
      }
      k.box(2.6, 0.15, 1.3, "#8a5a3a", x, 0.9, z + 0.6);
      [-1.1, 1.1].forEach((a) => k.box(0.1, 0.9, 0.1, "#6a4a33", x + a, 0, z + 0.6));
      for (let f = 0; f < 6; f++)
        k.put(new THREE.IcosahedronGeometry(0.24, 0), ["#e4572e", "#7aa83a", "#f2b632", "#c5304a"][(f + i) % 4], x - 1 + f * 0.4, 1.25, z + 0.4 + (f % 2) * 0.4);
      k.pole(0.5, 0.8, "#c9a36a", x + 1.6, 0, z - 0.4, 8, 0.4);
    });
    hoarding(k, 11.5, 7.8, 5.4, 0, -4.5);
    return [k, [
      set(picture(kits, 11.5, 7.8, kits.asset("vendorizeme-preview.jpg")), 0, 9.3, -4.45),
      set(shopSign(kits, 8, 1.9, "VendorizeMe", "", MAROON, CREAM, "#2b0a0c"), 0, 14.4, -4.3),
    ]];
  },

  allowance(kits) {
    const k = new Kit();
    k.box(19, 7, 6, CREAM, 2, 0, -4);
    k.box(19.2, 1, 6.2, MAROON, 2, 0, -4);
    k.box(19.8, 0.2, 7.8, CONCRETE, 2, 3.5, -3.4);
    k.roof(20.4, 2.6, 8.4, RUST, 2, 7, -3.8);
    for (let i = 0; i < 8; i++) k.box(0.28, 7, 0.28, "#f5f1e6", -7 + i * 2.6, 0, 0.2);
    k.box(18.6, 0.12, 0.12, MAROON, 2, 4.5, 0.2);
    windows(k, 7, -5.8, 2.6, 1.6, -0.98);
    windows(k, 7, -5.8, 2.6, 4.9, -0.98);
    k.pole(0.09, 11, "#e6e6e0", -9.6, 0, 3);
    ["#0a7a43", "#f5f1e6", "#0a7a43"].forEach((c, i) => k.box(1, 1.9, 0.06, c, -9.1 + i, 8.9, 3));
    // School bus
    k.box(6.6, 2, 2.2, "#f2b632", 5.5, 0.6, 4.2);
    k.box(6.2, 0.9, 2.1, "#2c3538", 5.5, 2, 4.2);
    k.box(6.6, 0.3, 2.2, "#f2b632", 5.5, 2.9, 4.2);
    k.box(6.62, 0.16, 2.24, "#1e2527", 5.5, 1.3, 4.2);
    [3.4, 7.6].forEach((x) => k.pole(0.5, 2.3, "#1e2527", x, -0.65, 4.2, 10, 0.5, { rx: Math.PI / 2 }));
    return [k, [set(shopSign(kits, 9, 2.7, "SchoolPay", "Fees straight to the school", "#0a5f3c", "#fff6d8", "#06331f"), 0.4, 11.2, 0.4)]];
  },

  access(kits) {
    const k = new Kit();
    [-6, 6].forEach((x) => {
      k.box(1.7, 6, 1.7, "#d9b98a", x, 0, 0);
      k.box(2.1, 0.4, 2.1, MAROON, x, 6, 0);
      k.put(new THREE.SphereGeometry(0.45, 8, 6), WINDOW, x, 6.8, 0, { glow: true });
    });
    k.box(8, 3.4, 0.5, "#d9b98a", 10.8, 0, 0);
    k.box(6, 3.4, 0.5, "#d9b98a", -10, 0, 0);
    k.box(3.2, 3.4, 3, "#f5f1e6", -3.8, 0, 2.2);
    k.box(3.8, 0.25, 3.8, MAROON, -3.8, 3.4, 2.2);
    k.box(1.7, 1.2, 0.1, WINDOW, -3.6, 1.4, 3.73, { glow: true });
    [[-3.5, "#f3e2b8"], [4, "#e7b07a"], [11, "#cfd8c4"], [-11, "#e9cdb0"]].forEach(([x, c], i) => {
      const z = -11 - (i % 2) * 3;
      k.box(6, 5, 5, c, x, 0, z);
      k.roof(7, 2.3, 6.4, i % 2 ? RUST : "#7a4a38", x, 5, z);
      windows(k, 2, x - 1.4, 2.8, 2.2, z + 2.52);
    });
    // The boom lifts as you pull up.
    const boom = new Kit();
    stripes(boom, 7, -0.11, 0, 0);
    k.box(0.5, 1.4, 0.5, "#33383a", -2, 0, 3.4);
    return [k, [set(shopSign(kits, 11, 2.5, "Visitly", "Every visitor, the right gate", "#f5f1e6", "#24406b", "#e4b04a"), 0, 8.3, 0.4)], (group, m) => {
      const arm = boom.build(m.solid, m.glow);
      arm.position.set(-1.9, 1.5, 3.4);
      group.add(arm);
      return ({ near }) => (arm.rotation.z = near * 0.72);
    }];
  },

  testing(kits) {
    const k = new Kit();
    for (let i = 0; i < 6; i++) {
      const [x, z] = [-8 + (i % 3) * 1.5, 4 - Math.floor(i / 3) * 1.6];
      [["#d8322a", 0], ["#f5f1e6", 0.42], ["#d8322a", 0.84]].forEach(([c, y]) => k.pole(0.55, 0.42, c, x, y, z, 10));
    }
    k.box(5, 3.4, 4, "#5e7d4d", -1, 0, -1.5);
    k.box(5.8, 0.25, 5, "#3f4b3a", -1, 3.4, -1.2);
    k.box(2, 1.3, 0.1, WINDOW, 0.1, 1.3, 0.55, { glow: true });
    k.box(1.1, 2.5, 0.1, "#2c3a27", -2.4, 0, 0.55);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7 - r; i++) k.box(1.15, 0.42, 0.75, "#c9a36a", 2.6 + i * 1.2 + r * 0.6, r * 0.42, 2.6);
    [[-4, 6], [-2, 6.6], [0, 6], [2, 6.6], [4, 6]].forEach(([x, z]) => {
      k.cone(0.4, 1.1, "#f0622a", x, 0, z, 8);
      k.box(0.9, 0.08, 0.9, "#f0622a", x, 0, z);
    });
    k.pole(0.12, 5.2, "#9aa0a0", 9.6, 0, 3);
    k.put(new THREE.CylinderGeometry(1.35, 1.35, 0.12, 8), "#c81e1e", 9.6, 5.6, 3, { rx: Math.PI / 2, ry: 0 });
    hoarding(k, 12, 3.4, 5.2, 0, -4);
    const boom = new Kit();
    stripes(boom, 6.4, -0.11, 0, 0);
    k.box(0.6, 1.5, 0.6, "#33383a", -11.1, 0, 4.4);
    return [k, [set(shopSign(kits, 12, 3.4, "pytest-authz-matrix", "Permissions checked here", "#1f2a24", "#f2b632", "#7a1f1c"), 0, 6.9, -3.95)], (group, m) => {
      const arm = boom.build(m.solid, m.glow);
      arm.position.set(-11, 1.6, 4.4);
      group.add(arm);
      return ({ near }) => (arm.rotation.z = near * 0.85);
    }];
  },

  health(kits) {
    const k = new Kit();
    k.box(13, 5, 7, "#f5f1e6", 0, 0, -3);
    k.box(13.6, 0.35, 7.8, "#2f8f83", 0, 5, -3);
    k.box(13.1, 0.9, 7.1, "#2f8f83", 0, 0, -3);
    k.box(4.4, 0.25, 3.4, "#2f8f83", 0, 3.5, 2);
    [-2, 2].forEach((x) => k.box(0.22, 3.5, 0.22, "#f5f1e6", x, 0, 3.4));
    k.box(2.4, 2.9, 0.1, WINDOW, 0, 0, 0.53, { glow: true });
    windows(k, 2, -5, 1.9, 1.9, 0.5);
    windows(k, 2, 3.2, 1.9, 1.9, 0.5);
    // A green cross on the roof
    k.box(0.9, 3, 0.5, "#2fbf71", -5, 5.4, -1, { glow: true });
    k.box(3, 0.9, 0.5, "#2fbf71", -5, 6.45, -1, { glow: true });
    // Ambulance
    k.box(4.6, 2.2, 2.1, "#f5f1e6", 6.4, 0.6, 4.6);
    k.box(1.5, 1.4, 2, "#f5f1e6", 3.4, 0.6, 4.6);
    k.box(0.9, 0.8, 1.9, "#2c3538", 3.7, 1.7, 4.6);
    k.box(6.1, 0.3, 2.14, "#2fbf71", 5.7, 1.3, 4.6);
    k.box(0.6, 0.3, 1.2, "#ff5a3c", 4.8, 2.8, 4.6, { glow: true });
    [3.6, 7.6].forEach((x) => k.pole(0.45, 2.2, "#1e2527", x, -0.6, 4.6, 10, 0.45, { rx: Math.PI / 2 }));
    return [k, [set(shopSign(kits, 9, 2.7, "Lafiya", "HealthTrace 2026 winner", "#fff6d8", "#17694f", "#f2b632"), 1.6, 7.2, 0.8)]];
  },

  web(kits) {
    const k = new Kit();
    const shots = ["analogue-resume-preview.jpg", "analogue-pay-preview.jpg", "gradxtech-preview.jpg"];
    const spots = [[-5.5, 4, 4.4], [2.6, 4.6, -2.5], [10.4, 5.4, -10]];
    spots.forEach(([x, y, z]) => hoarding(k, 8.6, 5.9, y, x, z));
    return [k, shots.map((src, i) => set(picture(kits, 8.6, 5.9, kits.asset(src)), spots[i][0], spots[i][1] + 2.95, spots[i][2] + 0.02))];
  },

  experience(kits) {
    const k = new Kit();
    const stones = ["2021", "2024", "2025", "Now"];
    const faces = stones.map((year, i) => {
      const [x, z] = [-6.5 + i * 4.4, 5 - i * 2.4];
      const h = 3.2 + i * 1.25;
      k.box(3, h, 0.9, "#f5f1e6", x, 0, z);
      k.put(new THREE.CylinderGeometry(1.5, 1.5, 0.89, 16), "#e4572e", x, h, z, { rx: Math.PI / 2 });
      k.box(3.5, 0.5, 1.4, CONCRETE, x, 0, z);
      return set(board(2.7, 1.5, (c, W, H) => {
        c.fillStyle = "#f5f1e6";
        c.fillRect(0, 0, W, H);
        c.fillStyle = "#1e2527";
        c.textAlign = "center";
        const s = fit(c, year, kits.fonts.display, H * 0.62, W - 60);
        c.fillText(year, W / 2, H / 2 + s * 0.35);
      }, kits.boards), x, h - 0.8, z + 0.47);
    });
    return [k, faces];
  },
};
