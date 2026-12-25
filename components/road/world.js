import * as THREE from "three";
import { Kit, bend, bent, board, fit, letterGeometry, letterWidth, paint, random } from "./kit";
import { places } from "./places";

export const GAP = 170; // metres between places
const SIDE = 21; // how far off the road a place stands
const LANE = 3.4;
const rnd = random(234);
const V = THREE.Vector3;
const mix = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
const ease = (t) => t * t * (3 - 2 * t);

// One day, from leaving home to arriving: [when, sky, horizon, sun, sunlight, ambient, night, sun height]
const DAY = [
  [0, "#5f9fb5", "#ffc98f", "#ffd19a", 2, 1.5, 0, 0.16],
  [0.14, "#3d9ccc", "#d9ecdf", "#fff0cf", 2.7, 1.9, 0, 0.5],
  [0.45, "#2c8fc9", "#e3efdc", "#fff6e0", 3, 2, 0, 0.95],
  [0.64, "#7fa39a", "#f4c77c", "#ffca78", 2.8, 1.7, 0, 0.4],
  [0.78, "#7a4a55", "#f7803c", "#ff8a45", 2.1, 1.3, 0.25, 0.1],
  [0.88, "#1d2a30", "#a8482f", "#ff7a50", 0.8, 0.9, 0.8, -0.02],
  [0.96, "#06131a", "#23423f", "#b4d2c4", 0.75, 1.15, 1, 0.36],
  [1, "#06131a", "#23423f", "#b4d2c4", 0.75, 1.15, 1, 0.36],
].map((row) => row.map((v) => (typeof v === "string" ? new THREE.Color(v) : v)));

function bumps(x, z) {
  return Math.sin(x * 0.031 + z * 0.017) * 3 + Math.sin(x * 0.013 - z * 0.029 + 2) * 4 + Math.sin(z * 0.06 + x * 0.05) * 1.2;
}

export function createWorld(canvas, { stops, fonts, asset, still }) {
  const END = GAP * (stops.length - 1); // the last stop is the city
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog("#ffffff", 60, 330);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.5, 900);

  const solid = paint();
  const glow = bent(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const boards = [];
  const kits = { fonts, asset, boards };
  // Only the stretch of road near the cab is drawn: [object, from, to] in metres along the drive.
  const stretches = [];
  const near = (object, from, to) => {
    object.traverse((o) => (o.frustumCulled = false)); // the bend moves things after three.js has measured them
    stretches.push([object, from, to]);
    scene.add(object);
    return object;
  };
  const add = (geometry, material, count, place) => {
    const o = new THREE.Object3D();
    const tint = new THREE.Color();
    const bins = new Map();
    for (let i = 0; i < count; i++) {
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(1);
      tint.set("#ffffff");
      place(o, i, tint);
      o.updateMatrix();
      const bin = Math.floor(-o.position.z / 120);
      if (!bins.has(bin)) bins.set(bin, []);
      bins.get(bin).push([o.matrix.clone(), tint.clone()]);
    }
    bins.forEach((items, bin) => {
      const mesh = new THREE.InstancedMesh(geometry, material, items.length);
      items.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      near(mesh, bin * 120, bin * 120 + 120);
    });
  };

  // ---- Ground. Red laterite by the road, then bush, then hills; the city's hills close the view.
  let ground;
  function height(x, z) {
    const out = Math.abs(x);
    const d = -z;
    let h = clamp((out - 34) / 60, 0, 1) * (7 + bumps(x, z)) + clamp((out - 90) / 120, 0, 1) * 16;
    const front = clamp((d - END - 25) / 150, 0, 1);
    const flank = clamp((d - END + 50) / 90, 0, 1) * clamp((out - 26) / 60, 0, 1);
    h += ease(front) * (30 + bumps(x * 2, z * 2) * 1.8) + ease(flank) * (15 + bumps(x * 2.2, z) * 1.2);
    return h;
  }
  {
    const xs = [-260, -190, -140, -100, -74, -54, -40, -30, -19, -9.5, -7.4, 7.4, 9.5, 19, 30, 40, 54, 74, 100, 140, 190, 260];
    const rows = Math.ceil((END + 420) / 8);
    const position = [];
    const color = [];
    const c = new THREE.Color();
    const tones = ["#b4532a", "#a94a26", "#c0623a"];
    const greens = ["#6f8f3c", "#7d9a45", "#5f8238", "#8aa04c"];
    const corner = (i, j) => {
      const z = 60 - j * 8;
      return [xs[i], Math.abs(xs[i]) < 10 ? -0.02 : height(xs[i], z) - 0.02, z];
    };
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < xs.length - 1; i++) {
        const mid = Math.abs((xs[i] + xs[i + 1]) / 2);
        const [a, b, d, e] = [corner(i, j), corner(i + 1, j), corner(i, j + 1), corner(i + 1, j + 1)];
        [[a, b, d], [b, e, d]].forEach((tri) => {
          const earth = mid < 26 + rnd() * 12;
          c.set(earth ? tones[Math.floor(rnd() * 3)] : greens[Math.floor(rnd() * 4)]);
          if (mid > 7) c.offsetHSL(0, 0, (rnd() - 0.5) * 0.035);
          tri.forEach((p) => {
            position.push(...p);
            color.push(c.r, c.g, c.b);
          });
        });
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
    g.computeVertexNormals();
    ground = new THREE.Mesh(g, solid);
    ground.frustumCulled = false;
    ground.row = (xs.length - 1) * 6; // vertices in 8 m of road
    scene.add(ground);

    const strip = (w, x, y, tone, from = 70, to = -END - 60) => {
      const p = new THREE.PlaneGeometry(w, from - to, 1, Math.ceil((from - to) / 8));
      p.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(p, bent(new THREE.MeshLambertMaterial({ color: tone })));
      m.position.set(x, y, (from + to) / 2);
      m.frustumCulled = false;
      scene.add(m);
    };
    strip(14.4, 0, 0.02, "#4b4a4a");
    strip(0.22, -6.7, 0.05, "#e9e2d0");
    strip(0.22, 6.7, 0.05, "#e9e2d0");
    const dash = new THREE.BoxGeometry(0.24, 0.02, 3.4);
    add(dash, bent(new THREE.MeshLambertMaterial({ color: "#f2c033" })), Math.floor((END + 100) / 9), (o, i) => o.position.set(0, 0.05, 50 - i * 9));
  }

  // ---- Growing things and poles
  const clear = (x, z) => stops.some((_, i) => i && x > 5 && x < 47 && -z > i * GAP - 66 && -z < i * GAP + 27) || (-z < 70 && -z > 10 && Math.abs(x) < 46);
  const spot = (o, min, max, y = 0) => {
    let x;
    let z;
    do {
      x = (min + rnd() ** 1.6 * (max - min)) * (rnd() < 0.5 ? -1 : 1);
      z = 30 - rnd() * (END + 60);
    } while (clear(x, z));
    o.position.set(x, height(x, z) + y, z);
    o.rotation.y = rnd() * 6.3;
  };
  {
    const palm = new Kit();
    for (let i = 0; i < 5; i++) palm.pole(0.27 - i * 0.03, 1.9, "#8a6a4c", Math.sin(i * 0.35) * 0.5, i * 1.8, 0, 5, 0.24 - i * 0.03);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283;
      const tone = i % 2 ? "#4f7d2f" : "#5f9138";
      palm.box(2.2, 0.09, 0.62, tone, 0.5 + Math.cos(a) * 1, 9.15, Math.sin(a) * 1, { ry: -a, rz: 0.12 });
      palm.box(2, 0.08, 0.4, tone, 0.5 + Math.cos(a) * 2.75, 8.55, Math.sin(a) * 2.75, { ry: -a, rz: -0.65 });
    }
    add(palm.geometry(), solid, 130, (o, i, t) => {
      spot(o, 13, 80);
      o.scale.setScalar(0.75 + rnd() * 0.6);
      t.offsetHSL(0, 0, -rnd() * 0.15);
    });
    const mango = new Kit();
    mango.pole(0.45, 3, "#6b4a33", 0, 0, 0, 6, 0.3);
    [[0, 5, 0, 2.7], [1.7, 4.2, 0.6, 1.9], [-1.6, 4.4, -0.5, 2], [0.2, 4.1, -1.8, 1.8]].forEach(([x, y, z, r], i) =>
      mango.put(new THREE.IcosahedronGeometry(r, 0), ["#3f6e2d", "#4a7c33", "#36622a", "#558838"][i], x, y, z, { ry: i }));
    add(mango.geometry(), solid, 170, (o, i, t) => {
      spot(o, 17, 130);
      o.scale.setScalar(0.7 + rnd() * 0.9);
      t.offsetHSL(0, 0, -rnd() * 0.2);
    });
    const tuft = new Kit();
    [[0, 0, 0.9], [0.5, 0.3, 0.6], [-0.4, 0.4, 0.7]].forEach(([x, z, h]) => tuft.cone(0.35, h, "#8ba544", x, 0, z, 4));
    add(tuft.geometry(), solid, 420, (o) => {
      spot(o, 9.5, 44);
      o.scale.setScalar(0.6 + rnd() * 1.1);
    });
    const pole = new Kit();
    pole.pole(0.16, 9, "#7b6a58", 0, 0, 0, 5, 0.11).box(2.4, 0.14, 0.14, "#7b6a58", 0, 8.2, 0);
    const first = -78; // past the name, so nothing stands in front of it
    const n = Math.floor((END - 60) / 38);
    add(pole.geometry(), solid, n, (o, i) => o.position.set(-11.5, 0, first - i * 38));
    const wire = [];
    for (let i = 0; i < n - 1; i++)
      [-1.1, 0, 1.1].forEach((x) => {
        for (let s = 0; s < 5; s++)
          [s, s + 1].forEach((q) => wire.push(-11.5 + x, 8.3 - 4 * 0.9 * (q / 5) * (1 - q / 5), first - (i + q / 5) * 38));
      });
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(wire, 3));
    const lines = new THREE.LineSegments(g, bent(new THREE.LineBasicMaterial({ color: "#3b342d" })));
    lines.frustumCulled = false;
    scene.add(lines);
  }

  // ---- The name: either side of the road, or stacked on a gantry when the screen is tall
  const NAME = 44;
  const names = ["OLAMI", "LEKAN"].map((text, n) => {
    const group = new THREE.Group();
    let x = 0;
    [...text].forEach((c, i) => {
      const k = new Kit();
      k.put(letterGeometry(c, 1, 0.17), "#fff1cf");
      k.put(letterGeometry(c, 1, 0.012), ["#d8402a", "#0f7568", "#a81e3c", "#1f5596", "#e08a0c"][(i + n * 3) % 5], 0, 0, 0.17);
      const m = k.build(solid, glow);
      m.position.x = x;
      group.add(m);
      x += letterWidth(c);
    });
    group.width = x;
    scene.add(group);
    return group;
  });
  const gantry = new Kit();
  [-9.5, 9.5].forEach((x) => gantry.box(0.5, 25, 0.5, "#6f7778", x, 0, 0));
  [6.6, 16.1].forEach((y) => gantry.box(36, 0.4, 0.7, "#6f7778", 0, y, 0.5));
  const frameOver = gantry.build(solid, glow);
  frameOver.position.z = -NAME - 0.8;
  scene.add(frameOver);
  function layName(view) {
    // view: how many metres of scenery fit across the screen where the letters stand
    frameOver.visible = !wide;
    names.forEach((g, n) => {
      const size = wide ? Math.min(13, (view * 0.475 - 7.8) / g.width) : Math.min(8.6, (view * 0.92) / g.width);
      g.scale.setScalar(size);
      if (wide) g.position.set(n ? 7.8 : -7.8 - g.width * size, 0, -NAME);
      else g.position.set((-g.width * size) / 2, n ? 7 : 16.5, -NAME);
    });
  }

  // ---- Places, and a green sign ahead of each
  const alive = [];
  stops.forEach((stop, i) => {
    const z = -i * GAP;
    if (places[stop.id]) {
      const [kit, faces, animate] = places[stop.id](kits);
      const group = kit.build(solid, glow);
      group.add(...faces);
      group.position.set(SIDE, 0, z);
      group.rotation.y = -0.42;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(33, 0.1, 25), bent(new THREE.MeshLambertMaterial({ color: "#c0714a" })));
      pad.position.set(2, 0, -2);
      group.add(pad);
      near(group, i * GAP - 20, i * GAP + 20);
      if (animate) alive.push({ at: i * GAP, run: animate(group, { solid, glow }) });
    }
    if (i) {
      const sign = board(6.4, 2.5, (c, W, H) => {
        c.fillStyle = "#f5f1e6";
        c.fillRect(0, 0, W, H);
        c.fillStyle = "#0b6b3f";
        c.beginPath();
        c.roundRect(10, 10, W - 20, H - 20, 22);
        c.fill();
        c.fillStyle = "#ffffff";
        c.textBaseline = "alphabetic";
        fit(c, stop.sign, fonts.text, H * 0.34, W - 90);
        c.fillText(stop.sign, 42, H * 0.47);
        c.font = fonts.text(H * 0.22);
        c.fillText(stop.after || "Next right", 42, H * 0.8);
      }, boards);
      const g = new Kit().pole(0.13, 3.4, "#9aa0a0", -2, 0, -0.12).pole(0.13, 3.4, "#9aa0a0", 2, 0, -0.12).build(solid, glow);
      sign.position.y = 4.4;
      g.add(sign);
      g.position.set(12, 0, z + 64);
      g.rotation.y = -0.16;
      near(g, i * GAP - 64, i * GAP - 64);
    }
  });

  let specks;
  // ---- Ibadan: rusted roofs on every hill, and lights in the windows after dark
  {
    const home = new Kit();
    home.box(5, 3.2, 4.4, "#ffffff", 0, 0, 0);
    home.roof(5.9, 1.7, 5.4, "#a4512c", 0, 3.2, 0);
    const spots = [];
    for (let i = 0; i < 620; i++) {
      const flank = i < 250;
      const x = (flank ? 24 + rnd() * 85 : rnd() * 165) * (rnd() < 0.5 ? -1 : 1);
      const z = -END + (flank ? 34 - rnd() * 90 : -48 - rnd() * 170);
      if (clear(x, z)) continue;
      spots.push([x, height(x, z) - 0.6, z, (rnd() - 0.5) * 0.9, 0.8 + rnd() * 0.7]);
    }
    const walls = ["#f3e2b8", "#e6c79a", "#d9a878", "#efe9da", "#cdbfa6", "#e2b48c"];
    add(home.geometry(), solid, spots.length, (o, i, t) => {
      const [x, y, z, r, s] = spots[i];
      o.position.set(x, y, z);
      o.rotation.y = r;
      o.scale.set(s, s * (0.9 + rnd() * 0.7), s);
      t.set(walls[Math.floor(rnd() * 6)]);
    });
    const pane = new Kit().box(0.9, 0.9, 0.05, "#ffc766", -1.1, 1.3, 2.24).box(0.9, 0.9, 0.05, "#ffdf9a", 1.1, 1.3, 2.24);
    add(pane.geometry(), glow, spots.length, (o, i) => {
      const [x, y, z, r, s] = spots[i];
      o.position.set(x, y, z);
      o.rotation.y = r;
      o.scale.setScalar(rnd() < 0.2 ? 0.001 : s);
    });
    // Everyone else's lights, too far away to be more than points
    const far = [];
    const tones = [];
    const warm = ["#ffd27a", "#ffb75e", "#fff0c8", "#ff9a4a"].map((c) => new THREE.Color(c));
    for (let i = 0; i < 1500; i++) {
      const x = (rnd() - 0.5) * 420;
      const z = -END - 30 - rnd() * 260;
      if (Math.abs(x) < 24 && z > -END - 60) continue;
      far.push(x, height(x, z) + 1 + rnd() * 3.5, z);
      const c = warm[Math.floor(rnd() * 4)];
      tones.push(c.r, c.g, c.b);
    }
    const g0 = new THREE.BufferGeometry();
    g0.setAttribute("position", new THREE.Float32BufferAttribute(far, 3));
    g0.setAttribute("color", new THREE.Float32BufferAttribute(tones, 3));
    specks = new THREE.Points(g0, bent(new THREE.PointsMaterial({ size: 0.95, vertexColors: true, transparent: true, fog: false, depthWrite: false })));
    specks.frustumCulled = false;
    near(specks, END, END + 300);
    const lamp = new Kit().pole(0.12, 7.4, "#7d8585", 0, 0, 0, 5, 0.08).box(2.4, 0.12, 0.14, "#7d8585", 1, 7.3, 0);
    const bulb = new Kit().box(0.9, 0.12, 0.4, "#ffb75e", 2, 7.15, 0);
    const count = 34;
    const along = (o, i) => {
      const side = i % 2 ? 1 : -1;
      o.position.set(side * 8.4, 0, -END + 300 - Math.floor(i / 2) * 20);
      o.rotation.y = side > 0 ? Math.PI : 0;
    };
    add(lamp.geometry(), solid, count, along);
    add(bulb.geometry(), glow, count, along);
    const arch = new Kit();
    [-9.4, 9.4].forEach((x) => arch.box(0.7, 8.6, 0.7, "#8b9292", x, 0, 0));
    arch.box(19.6, 0.5, 0.5, "#8b9292", 0, 8.4, 0).box(19.6, 0.5, 0.5, "#8b9292", 0, 6.2, 0);
    const g = arch.build(solid, glow);
    const face = board(13, 3.1, (c, W, H) => {
      c.fillStyle = "#0b6b3f";
      c.fillRect(0, 0, W, H);
      c.strokeStyle = "#fff";
      c.lineWidth = 7;
      c.strokeRect(12, 12, W - 24, H - 24);
      c.fillStyle = "#fff";
      c.textAlign = "center";
      const s = fit(c, "IBADAN", fonts.display, H * 0.62, W - 80);
      c.fillText("IBADAN", W / 2, H / 2 + s * 0.35);
    }, boards);
    face.position.set(0, 7.6, 0.4);
    g.add(face);
    g.position.z = -END + 70;
    near(g, END - 70, END - 70);
  }

  // ---- Vehicles. The cab is a little Micra in maroon and cream.
  const soft = (w, d, stopAt, tone) => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d");
    const r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, tone);
    r.addColorStop(stopAt, tone);
    r.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = r;
    x.fillRect(0, 0, 64, 64);
    const g = new THREE.PlaneGeometry(w, d, 1, 4).rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, bent(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })));
    m.frustumCulled = false;
    return m;
  };
  const profile = (kit, pts, width, color) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), { depth: width, bevelEnabled: false });
    g.translate(0, 0, -width / 2);
    return kit.put(g, color, 0, 0, 0, { ry: Math.PI / 2 }); // profile x becomes forward (-z)
  };
  const wheel = new Kit().pole(0.36, 0.26, "#1e2022", 0, -0.13, 0, 12).pole(0.19, 0.28, "#c9ccc8", 0, -0.14, 0, 6).geometry().rotateZ(Math.PI / 2);
  const car = new THREE.Group();
  const body = new THREE.Group();
  const wheels = [];
  {
    const k = new Kit();
    profile(k, [[-1.8, 0.34], [1.75, 0.34], [1.86, 0.62], [1.7, 0.9], [0.95, 1.02], [-1.78, 1.02], [-1.88, 0.7]], 1.66, "#7d1d22");
    profile(k, [[-1.7, 1.02], [1, 1.02], [0.4, 1.52], [-1.35, 1.52]], 1.46, "#22302f");
    profile(k, [[-1.42, 1.5], [0.42, 1.5], [0.28, 1.62], [-1.3, 1.62]], 1.52, "#f3e2b8");
    [[-1.55, 0.14], [-0.35, 0.1], [0.62, 0.12]].forEach(([z, w]) => k.box(1.5, 0.5, w, "#f3e2b8", 0, 1.02, -z));
    k.box(1.7, 0.16, 3.4, "#f3e2b8", 0, 0.62, 0);
    k.box(1.72, 0.2, 0.2, "#33383a", 0, 0.36, 1.84).box(1.72, 0.2, 0.2, "#33383a", 0, 0.36, -1.78);
    k.box(0.62, 0.2, 0.05, "#f5f1e6", 0, 0.62, 1.9);
    // Luggage: a trunk, a rolled mat and a jerrycan
    k.box(1.36, 0.05, 1.5, "#4d4a45", 0, 1.68, 0.4);
    k.box(0.85, 0.36, 0.6, "#c98b3c", -0.22, 1.73, 0.25).box(0.87, 0.05, 0.1, "#6b3f1e", -0.22, 1.9, 0.25);
    k.pole(0.17, 1.2, "#2f8f83", 0, 1.3, 0.85, 8, 0.17, { rz: Math.PI / 2 });
    k.box(0.3, 0.42, 0.36, "#f2b632", 0.44, 1.73, 0.3);
    [-0.62, 0.62].forEach((x) => {
      k.box(0.3, 0.2, 0.06, "#ff4a36", x, 0.76, 1.86, { glow: true });
      k.box(0.32, 0.2, 0.06, "#fff2c4", x, 0.66, -1.82, { glow: true });
    });
    body.add(k.build(solid, glow));
    [[-0.8, -1.15], [0.8, -1.15], [-0.8, 1.15], [0.8, 1.15]].forEach(([x, z]) => {
      const m = new THREE.Mesh(wheel, solid);
      m.position.set(x, 0.36, z);
      m.frustumCulled = false;
      wheels.push(m);
      car.add(m);
    });
    const shade = soft(2.7, 4.8, 0.4, "rgba(20,10,5,.5)");
    shade.position.y = 0.07;
    car.add(body, shade);
    scene.add(car);
  }
  const beams = soft(11, 26, 0.02, "rgba(255,226,160,1)");
  beams.material.blending = THREE.AdditiveBlending;
  beams.position.set(0, 0.09, -14);
  car.add(beams);

  const makeBus = () => {
    const k = new Kit();
    k.box(1.95, 1.7, 4.5, "#f2b632", 0, 0.4, 0).box(1.99, 0.62, 3.7, "#22302f", 0, 1.3, 0).box(1.95, 0.24, 4.5, "#f2b632", 0, 1.98, 0);
    k.box(2, 0.1, 4.52, "#1e2022", 0, 0.8, 0).box(2, 0.1, 4.52, "#1e2022", 0, 1.02, 0);
    [-0.7, 0.7].forEach((x) => k.box(0.32, 0.22, 0.06, "#fff2c4", x, 0.62, 2.27, { glow: true }));
    [-1.4, 1.4].forEach((z) => k.pole(0.36, 2, "#1e2022", 0, -0.64, z, 10, 0.36, { rz: Math.PI / 2 }));
    return k;
  };
  const makeTruck = (c) => {
    const k = new Kit();
    k.box(2.3, 2, 2, c, 0, 0.6, 3.2).box(2.32, 0.8, 1.4, "#22302f", 0, 1.6, 3.5).box(2.5, 2.4, 6.6, "#8a5a3a", 0, 0.9, -1.4);
    for (let i = 0; i < 9; i++) k.put(new THREE.IcosahedronGeometry(0.75, 0), i % 2 ? "#e6c79a" : "#d9b98a", ((i % 3) - 1) * 0.75, 3.4, -3.8 + i * 0.6);
    [-0.8, 0.8].forEach((x) => k.box(0.36, 0.26, 0.06, "#fff2c4", x, 0.9, 4.22, { glow: true }));
    [-3.4, -1.9, 3].forEach((z) => k.pole(0.48, 2.4, "#1e2022", 0, -0.7, z, 10, 0.48, { rz: Math.PI / 2 }));
    return k;
  };
  const traffic = [makeBus(), makeTruck("#2f8f83"), makeBus(), makeTruck("#c5304a")].map((k, i) => {
    const m = k.build(solid, glow);
    m.position.x = -LANE;
    m.offset = i * 105 + rnd() * 40;
    m.speed = 11 + (i % 3) * 2;
    scene.add(m);
    return m;
  });
  traffic.forEach((m) => (m.visible = !still));

  // ---- Goats, who own the road until they hear a horn
  const goats = [];
  {
    const k = (coat) => {
      const g = new Kit();
      g.box(0.42, 0.5, 1, coat, 0, 0.5, 0).box(0.26, 0.32, 0.42, coat, 0, 0.95, -0.66).box(0.1, 0.4, 0.2, coat, 0, 0.8, -0.45);
      [-0.07, 0.07].forEach((x) => g.box(0.05, 0.22, 0.05, "#e9dcc0", x, 1.25, -0.6, { rx: 0.4 }));
      [[-0.14, -0.36], [0.14, -0.36], [-0.14, 0.36], [0.14, 0.36]].forEach(([x, z]) => g.box(0.09, 0.52, 0.09, "#4a3a2c", x, 0, z));
      return g.build(solid, glow);
    };
    [0.55, 2.55, 5.45, 8.5].forEach((leg, herd) => {
      for (let i = 0; i < 5; i++) {
        const m = k(["#f5f1e6", "#7a4a33", "#2f2a26", "#c9a37a"][(i + herd) % 4]);
        const home = new V(-1 + rnd() * 7, 0, -leg * GAP - rnd() * 7);
        m.position.copy(home);
        m.rotation.y = rnd() * 6.3;
        m.scale.setScalar(0.85 + rnd() * 0.35);
        goats.push({ m, home, facing: m.rotation.y, side: home.x < 1.5 ? -1 : 1, run: 0, off: rnd() * 6 });
        scene.add(m);
      }
    });
  }

  // ---- Sky
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(700, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: new V() }, night: { value: 0 } },
      vertexShader: "varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `varying vec3 d; uniform vec3 top, low, sun, dir; uniform float night;
        float hash(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
        void main(){ vec3 n=normalize(d); float h=clamp(n.y*2.4+.1,0.,1.);
          vec3 c=mix(low,top,pow(h,.62)); float a=dot(n,dir);
          float size=mix(.9965,.9988,night);
          c+=sun*pow(max(a,0.),24.)*.28*(1.-night*.7);
          c=mix(c,mix(sun*1.15,vec3(.95,.97,.88),night),smoothstep(size,size+.0006,a));
          vec3 g=floor(n*150.); float s=step(.9965,hash(g))*smoothstep(.6,.1,length(fract(n*150.)-.5));
          c+=night*s*smoothstep(.04,.3,n.y);
          gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
        }`.replace("#include", "\n#include"),
    }),
  );
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  scene.add(sky);
  const puff = new Kit();
  [[0, 0, 0, 5], [5, -0.6, 1, 3.6], [-5, -0.8, -1, 3.9], [2, 1.6, -1, 3.6]].forEach(([x, y, z, r]) => puff.put(new THREE.IcosahedronGeometry(r, 1), "#ffffff", x, y, z, { scale: [1.5, 0.55, 1] }));
  const cloudPaint = new THREE.MeshBasicMaterial({ fog: false });
  const clouds = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(puff.geometry(), cloudPaint);
    m.position.set((i - 4) * 78 + rnd() * 30, 92 + rnd() * 55, -330 - rnd() * 80);
    m.scale.setScalar(1.2 + rnd() * 1.6);
    clouds.add(m);
  }
  scene.add(clouds);

  const ambient = new THREE.HemisphereLight("#ffffff", "#c98a5c", 1.5);
  const sunlight = new THREE.DirectionalLight("#ffffff", 2);
  scene.add(ambient, sunlight, sunlight.target);

  // ---- Running it
  const now = { sky: new THREE.Color(), low: new THREE.Color(), sun: new THREE.Color() };
  function light(t) {
    let i = 0;
    while (i < DAY.length - 2 && DAY[i + 1][0] < t) i++;
    const [a, b] = [DAY[i], DAY[i + 1]];
    const k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
    now.sky.lerpColors(a[1], b[1], k);
    now.low.lerpColors(a[2], b[2], k);
    now.sun.lerpColors(a[3], b[3], k);
    const night = mix(a[6], b[6], k);
    const up = mix(a[7], b[7], k);
    scene.fog.color.copy(now.low);
    scene.fog.near = mix(70, 45, night);
    scene.fog.far = mix(340, 420, night);
    sky.material.uniforms.top.value.copy(now.sky);
    sky.material.uniforms.low.value.copy(now.low);
    sky.material.uniforms.sun.value.copy(now.sun);
    sky.material.uniforms.dir.value.set(-0.32, up, -1).normalize();
    sky.material.uniforms.night.value = night;
    sunlight.color.copy(now.sun);
    sunlight.intensity = mix(a[4], b[4], k);
    sunlight.position.set(-45, 30 + up * 60, 45); // kept in front of the scenery so faces stay readable
    ambient.color.copy(now.low).lerp(new THREE.Color("#ffffff"), 0.55 - night * 0.3);
    ambient.intensity = mix(a[5], b[5], k);
    glow.color.setScalar(mix(0.62, 1.25, night));
    boards.forEach((m) => m.color.setScalar(mix(0.96, 0.8, night)));
    cloudPaint.color.copy(now.low).lerp(new THREE.Color("#ffffff"), 0.6 * (1 - night)).multiplyScalar(mix(1, 0.35, night));
    beams.material.opacity = night * 0.62;
    beams.visible = night > 0.02;
    specks.material.opacity = night;
    if (night < 0.3) specks.material.opacity = 0;
  }

  let wide = true;
  let quality = 1;
  let slow = 0;
  let parked = 0;
  let canSharpen = true;
  const base = Math.min(devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(base);
  let lift = 0; // raises the opening view so the name clears the sign in front of it
  function resize(clear = 1) {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    wide = w > 860;
    lift = wide ? Math.max(0, 0.67 - clear) : 0;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = wide ? 46 : 62;
    camera.updateProjectionMatrix();
    layName(2 * (NAME + (wide ? 19 : 24)) * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
  }
  resize();

  let at = null;
  let time = 0;
  let honked = -9;
  let speed = 0;
  const look = new V();
  function frame(target, park, dt) {
    if (at === null || still) at = target;
    const before = at;
    at += (target - at) * (1 - Math.exp(-dt * 4.2));
    time += dt;
    speed = mix(speed, dt ? (at - before) / dt : 0, 0.2);
    // Slow graphics: fewer pixels while driving, all of them again once the cab has stopped.
    parked = Math.abs(speed) < 0.4 ? parked + dt : 0;
    const sharp = still || (parked > 0.35 && canSharpen);
    slow = dt > (sharp ? 0.06 : 0.021) ? slow + dt : Math.max(0, slow - dt);
    if (slow > 1.2 && !still) {
      if (sharp) canSharpen = quality === 1;
      if (quality > (dt > 0.034 ? 0.58 : 0.7)) quality *= 0.78;
      slow = 0;
    }
    const pixels = base * (sharp ? 1 : quality);
    if (pixels !== renderer.getPixelRatio()) renderer.setPixelRatio(pixels);

    const z = -at;
    const t = clamp(at / END, 0, 1);
    light(t);
    const sight = mix(350, 480, clamp((at - END + 520) / 200, 0, 1));
    stretches.forEach(([o, from, to]) => (o.visible = to > at - 40 && from < at + sight));
    const row = Math.max(0, Math.floor((at + 10) / 8));
    ground.geometry.setDrawRange(row * ground.row, Math.ceil((sight + 50) / 8) * ground.row);
    const road = 1 - park;
    bend.value.set(Math.sin(at * 0.006) * 0.00042 * clamp(at / 80, 0, 1) * mix(1, 0.35, park) * clamp((END - at) / 150, 0, 1), -0.00026);

    car.position.set(LANE, 0, z);
    body.position.y = still ? 0 : Math.sin(time * 17) * 0.008 * clamp(Math.abs(speed) / 8, 0.25, 1.4) + Math.max(0, 0.25 - (time - honked)) * 0.35;
    body.rotation.x = clamp(speed * 0.0011, -0.05, 0.05);
    wheels.forEach((w) => (w.rotation.x = -at / 0.36));

    const start = clamp(1 - at / 60, 0, 1);
    const arrive = clamp((at - END + 40) / 40, 0, 1);
    const back = mix(mix(12.5, 15.5, park), wide ? 19 : 24, start) + arrive * 10;
    camera.position.set(mix(mix(1.6, -0.6, park), 0, Math.max(start, arrive)), mix(mix(4.6, 4.9, park), 3.5, start) + arrive * 1.6, z + back);
    look.set(mix(mix(1.2, 10.5, park), 0, Math.max(start, arrive)), mix(mix(2.2, 3.9, park), wide ? 6.2 : 7, start) + arrive * (wide ? 3 : 1), z - 22);
    camera.lookAt(look);
    // Leave room for the panel: scenery to the right of it, or above it on a phone.
    const { clientWidth: w, clientHeight: h } = canvas;
    const shift = Math.max(park, 0) * (1 - start);
    if (wide) camera.setViewOffset(w, h, -w * 0.2 * shift, h * lift * start, w, h);
    else camera.setViewOffset(w, h, 0, h * mix(0.05, 0.2, shift), w, h);

    alive.forEach(({ at: there, run }) => run({ near: ease(clamp((at - there + 58) / 24, 0, 1)), time }));
    traffic.forEach((m) => {
      const span = 430;
      m.position.z = z + 40 - ((((m.offset - time * m.speed + at) % span) + span) % span);
    });
    goats.forEach((g) => {
      const gap = at + g.home.z; // negative while the cab is still coming
      const scared = (gap > -17 && gap < 60) || (time - honked < 4 && gap > -75 && gap < 20);
      g.run = still ? (gap > -17 ? 1 : 0) : clamp(g.run + (scared ? dt * 0.85 : gap < -90 || gap > 60 ? -dt : 0), 0, 1);
      const far = ease(g.run);
      g.m.position.x = g.home.x + g.side * far * (13 - Math.abs(g.home.x) * 0.6);
      g.m.position.z = g.home.z - far * 5;
      g.m.position.y = g.run > 0 && g.run < 1 ? Math.abs(Math.sin(g.run * 22 + g.off)) * 0.55 : 0;
      g.m.rotation.y = g.run > 0 && g.run < 1 ? -g.side * 1.25 : g.facing + (still ? 0 : Math.sin(time * 0.6 + g.off) * 0.2);
    });

    sky.position.copy(camera.position);
    clouds.position.set(camera.position.x + Math.sin(time * 0.01) * 20, 0, camera.position.z);
    sunlight.target.position.set(0, 0, z - 20);
    sunlight.position.z += z;
    renderer.render(scene, camera);
    return at;
  }

  return {
    frame,
    resize,
    end: END,
    honk() {
      honked = time;
    },
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
      renderer.dispose();
    },
  };
}
