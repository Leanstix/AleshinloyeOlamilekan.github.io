import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import letters from "./letters.json";

// The road bends and falls away with distance. Everything in the world shares this.
export const bend = { value: new THREE.Vector2(0, -0.0003) };
const PROJECT = `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
vec4 placed = modelMatrix * mvPosition;
float ahead = min( placed.z - cameraPosition.z + 14.0, 0.0 );
placed.xy += uBend * ahead * ahead;
mvPosition = viewMatrix * placed;
gl_Position = projectionMatrix * mvPosition;`;
export function bent(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBend = bend;
    shader.vertexShader = `uniform vec2 uBend;\n${shader.vertexShader.replace("#include <project_vertex>", PROJECT)}`;
  };
  material.customProgramCacheKey = () => "bent";
  return material;
}

export const paint = () => bent(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));

export function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Collects coloured primitives and bakes them into one mesh. `glow` parts light up at night.
export class Kit {
  solid = [];
  lit = [];
  put(geometry, color, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, scale = 1, glow = false } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    g.deleteAttribute("uv");
    const s = Array.isArray(scale) ? scale : [scale, scale, scale];
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
        new THREE.Vector3(...s),
      ),
    );
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const data = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(data, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(data, 3));
    (glow ? this.lit : this.solid).push(g);
    return this;
  }
  // A box standing on y.
  box(w, h, d, color, x = 0, y = 0, z = 0, options) {
    return this.put(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, options);
  }
  pole(r, h, color, x = 0, y = 0, z = 0, sides = 6, top = r, options) {
    return this.put(new THREE.CylinderGeometry(top, r, h, sides), color, x, y + h / 2, z, options);
  }
  cone(r, h, color, x = 0, y = 0, z = 0, sides = 8, options) {
    return this.put(new THREE.ConeGeometry(r, h, sides), color, x, y + h / 2, z, options);
  }
  // A pitched roof whose ridge runs along x.
  roof(w, h, d, color, x = 0, y = 0, z = 0) {
    const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    g.translate(0, 0, -w / 2);
    return this.put(g, color, x, y, z, { ry: Math.PI / 2 });
  }
  geometry() {
    return mergeGeometries(this.solid);
  }
  build(material, glowMaterial) {
    const group = new THREE.Group();
    if (this.solid.length) group.add(new THREE.Mesh(mergeGeometries(this.solid), material));
    if (this.lit.length) group.add(new THREE.Mesh(mergeGeometries(this.lit), glowMaterial));
    group.children.forEach((m) => (m.frustumCulled = false));
    return group;
  }
}

// Solid letters, cut from the same face as the shop signs.
export function letterGeometry(char, size, depth) {
  const path = new THREE.ShapePath();
  letters[char].d.forEach(([type, ...n]) => {
    const p = n.map((v) => v * size);
    if (type === "M") path.moveTo(...p);
    else if (type === "L") path.lineTo(...p);
    else if (type === "Q") path.quadraticCurveTo(...p);
    else if (type === "C") path.bezierCurveTo(...p);
  });
  const shapes = path.toShapes(false);
  return new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: false, curveSegments: 5 });
}
export const letterWidth = (char) => letters[char].w;

// Hand-painted boards and road signs, drawn once to a canvas.
export function board(width, height, draw, material) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = Math.round((768 * height) / width);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const c = canvas.getContext("2d");
  const paintIt = (extra) => {
    draw(c, canvas.width, canvas.height, extra);
    texture.needsUpdate = true;
  };
  paintIt();
  const mat = bent(new THREE.MeshBasicMaterial({ map: texture }));
  material.push(mat);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height, 6, 1), mat);
  mesh.frustumCulled = false;
  mesh.redraw = paintIt;
  return mesh;
}

export function fit(c, text, family, max, width) {
  let size = max;
  do c.font = family(size);
  while (c.measureText(text).width > width && (size -= 4) > 12);
  return size;
}
