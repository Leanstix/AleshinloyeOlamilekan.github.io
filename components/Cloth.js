"use client";

import { useEffect, useRef, useState } from "react";
import { drawStamp, random } from "./motifs";

const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;

const NOISE = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }`;

// r: dye taken up. g/b: height and velocity of the cloth surface.
const SIM = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D s, threads; uniform vec2 px; uniform float aspect, wash; uniform vec4 drops[8]; uniform vec4 push;
void main(){
  vec4 c=texture(s,v);
  vec4 lap=texture(s,v+vec2(px.x,0))+texture(s,v-vec2(px.x,0))+texture(s,v+vec2(0,px.y))+texture(s,v-vec2(0,px.y))-4.*c;
  vec2 q=v*vec2(aspect,1.);
  float thread=texture(threads,v).r*2.;
  float d=c.r+.2*lap.r+(1.-wash)*.085*pow(thread,1.6)*c.r*(1.-c.r);
  d-=wash*((.012+.035*thread)*d+.0015); // the last trace has to go, or it grows back
  for(int i=0;i<8;i++){ if(drops[i].z>0.){ float k=smoothstep(drops[i].z,0.,distance(q,drops[i].xy*vec2(aspect,1.))); d=mix(d,max(drops[i].w,0.),k*abs(drops[i].w<0.?.25:1.)); } }
  float vel=(c.b+.22*lap.g)*.978, h=(c.g+vel)*.997;
  h-=push.w*smoothstep(push.z,0.,distance(q,push.xy*vec2(aspect,1.)));
  o=vec4(clamp(d,0.,1.),clamp(h,-1.,1.),clamp(vel,-1.,1.),1.);
}`;

// Slow swells in the cloth. Soft enough to work out at low resolution.
const FOLD = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform float t, aspect;
${NOISE}
float fold(vec2 q){ return fbm(q*vec2(1.5,.8)+vec2(t*.05,t*.025))+.35*sin(q.x*4.2+q.y*1.4+2.5*fbm(q*1.3)+t*.22); }
void main(){ vec2 q=v*vec2(aspect,1.); float e=.012, f=fold(q);
  o=vec4(vec2(fold(q+vec2(e,0))-f,fold(q+vec2(0,e))-f)/e,0.,1.); }`;

// What never moves: cracks in the paste, uneven dye, cotton slub.
const GRAIN = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform float aspect;
${NOISE}
void main(){ vec2 q=v*vec2(aspect,1.); float vein=abs(fbm(q*9.+3.)-fbm(q*7.+11.));
  o=vec4(smoothstep(.012,.0,vein)*.5,fbm(q*3.2+20.),noise(q*40.),1.); }`;

// How readily each spot drinks: along the warp, along the weft, and by chance.
const THREAD = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform float aspect;
${NOISE}
void main(){ vec2 q=v*vec2(aspect,1.);
  o=vec4(.5*(.55*noise(q*vec2(14.,90.))+.55*noise(q*vec2(90.,14.))+.9*fbm(q*5.)),0.,0.,1.); }`;

const DRAW = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D s, mask, folds, grain; uniform vec2 res, px, centre, brow; uniform float spacing, radius, dpr;
void main(){
  float asp=res.x/res.y;
  float hx=texture(s,v+vec2(px.x,0)).g-texture(s,v-vec2(px.x,0)).g;
  float hy=texture(s,v+vec2(0,px.y)).g-texture(s,v-vec2(0,px.y)).g;
  vec2 g=texture(folds,v).xy;
  vec2 u=v+(vec2(hx,hy)*.09+g*.0011)/vec2(asp,1.);
  vec4 m=texture(mask,vec2(u.x,1.-u.y));
  vec3 n=texture(grain,u).rgb;

  // The face is cut as shallow arcs whose width follows the light on it.
  float head=smoothstep(.35,.65,m.b), aa=1.7/spacing;
  float tri=abs(fract(distance(u*res,brow)/spacing)-.5)*2.;
  float lum=m.g/max(m.b,.01);
  float w=.95*pow(smoothstep(.03,.86,lum),.86);
  float face=smoothstep(w+aa,w-aa,tri)*step(.03,w);
  // The halo is tied rings, every other one broken into beads.
  vec2 r2=u*res-centre; float r=length(r2), big=spacing*3.4;
  float ph2=r/big, id=floor(ph2), tri2=abs(fract(ph2)-.5)*2.;
  float beads=mod(id,2.)<.5?1.:smoothstep(-.35,.1,sin(atan(r2.y,r2.x)*floor(id*6.+4.)));
  float w2=.5*beads, aa2=1.7/big;
  float halo=smoothstep(w2+aa2,w2-aa2,tri2)*step(.02,w2)*step(r,radius)*step(big*.9,r);
  float resist=clamp(m.r+mix(halo,face,head),0.,1.);

  float d=texture(s,u).r;
  float take=smoothstep(.1,.7,d);
  float tide=smoothstep(.06,.3,d)*(1.-smoothstep(.3,.85,d));
  vec3 cotton=vec3(.925,.942,.968)-.035*n.b;
  vec3 pale=vec3(.30,.41,.76), deep=vec3(.058,.082,.265), mid=vec3(.115,.165,.46);
  vec3 dye=mix(mix(pale,mid,smoothstep(.0,.55,take)),mix(mid,deep,smoothstep(.25,.68,n.g+.12)),take);
  dye=mix(dye,deep*.85,tide*.55);
  vec3 col=mix(cotton,dye,take*(1.-resist*(1.-n.r*take*(1.-head)*.8)*.97));
  col*=1.-resist*(1.-take)*.085;                       // dry paste on bare cotton
  vec2 th=v*res/dpr*1.5708; col*=1.+sin(th.x)*sin(th.y)*.035;
  float light=dot(vec2(hx,hy),vec2(-.6,.8))*7.+dot(g,vec2(-.5,.4))*.05;
  col*=1.+clamp(light,-.4,.55); col+=max(light,0.)*.05;
  o=vec4(col,1.);
}`;

function program(gl, frag) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, "p");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const found = {};
  return { p, u: (name) => (found[name] ??= gl.getUniformLocation(p, name)) };
}

// Red holds stamps and lettering, green the portrait's light, blue its outline.
function paintMask(canvas, host, title, portrait, dpr) {
  const w = host.clientWidth;
  const h = host.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const c = canvas.getContext("2d");
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = "#000";
  c.fillRect(0, 0, w, h);

  const lines = [...title.querySelectorAll("[data-line]")];
  const hostBox = host.getBoundingClientRect();
  const nameTop = lines[0].getBoundingClientRect().top - hostBox.top;
  const ph = Math.min(nameTop / 0.735, w * 1.22);
  const pw = ph * (portrait.width / portrait.height);
  const px = w / 2 - pw * 0.488;
  const py = Math.max(4, nameTop - ph * 0.755);
  const centre = [w / 2, py + ph * 0.4];
  const radius = ph * 0.53;

  const cell = w < 700 ? w / 5 : Math.max(96, w / 13);
  const cols = Math.ceil(w / cell);
  const rows = Math.ceil(h / cell);
  const rnd = random(1960);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const n = Math.floor(rnd() * 16);
      drawStamp(c, n, x * cell + cell * 0.1, y * cell + cell * 0.1, cell * 0.8, "#f00", 0.032);
      c.fillStyle = "#f00";
      for (let k = 0; k < 8; k++) {
        c.fillRect(x * cell - 1.2, y * cell + (k * cell) / 8, 2.4, cell / 14);
        c.fillRect(x * cell + (k * cell) / 8, y * cell - 1.2, cell / 14, 2.4);
      }
    }
  c.fillStyle = "#000";
  c.beginPath();
  c.arc(centre[0], centre[1], radius + 9, 0, 7);
  c.fill();
  c.save();
  c.globalCompositeOperation = "source-over";
  c.beginPath();
  c.rect(px, py + ph * 0.6, pw, h);
  c.clip();
  c.globalCompositeOperation = "multiply";
  c.drawImage(portrait.knock, px, py, pw, ph);
  c.restore();
  c.globalCompositeOperation = "lighter";
  c.drawImage(portrait.data, px, py, pw, ph);
  c.globalCompositeOperation = "source-over";

  const style = getComputedStyle(title);
  const size = parseFloat(style.fontSize);
  c.font = `${size}px ${style.fontFamily}`;
  c.textBaseline = "alphabetic";
  c.lineJoin = "round";
  const spots = lines.map((el) => {
    const box = el.getBoundingClientRect();
    const m = c.measureText(el.textContent);
    const asc = m.fontBoundingBoxAscent;
    const y = box.top - hostBox.top + (box.height - asc - m.fontBoundingBoxDescent) / 2 + asc;
    return [el.textContent, box.left - hostBox.left, y];
  });
  c.strokeStyle = "#00f"; // outline with no light in it, so nothing is drawn there
  c.lineWidth = Math.max(14, size * 0.17);
  spots.forEach((s) => c.strokeText(...s));
  c.fillStyle = "#f00";
  spots.forEach((s) => c.fillText(...s));
  return { centre, brow: [w / 2, py - ph * 0.55], radius, spacing: Math.max(4.4, ph / 132) };
}

function readPortrait(img) {
  const width = 860;
  const height = Math.round((width * img.naturalHeight) / img.naturalWidth);
  const make = () => Object.assign(document.createElement("canvas"), { width, height });
  const data = make();
  const knock = make();
  const c = data.getContext("2d", { willReadFrequently: true });
  c.drawImage(img, 0, 0, width, height);
  const px = c.getImageData(0, 0, width, height);
  const k = new ImageData(width, height);
  for (let i = 0; i < px.data.length; i += 4) {
    const a = px.data[i + 3] / 255;
    const lum = (px.data[i] * 0.3 + px.data[i + 1] * 0.55 + px.data[i + 2] * 0.15) * a;
    k.data[i] = k.data[i + 1] = k.data[i + 2] = 255 * (1 - a);
    k.data[i + 3] = 255;
    px.data[i] = 0;
    px.data[i + 1] = lum;
    px.data[i + 2] = 255 * a;
    px.data[i + 3] = 255;
  }
  c.putImageData(px, 0, 0);
  knock.getContext("2d").putImageData(k, 0, 0);
  return { data, knock, width, height };
}

export default function Cloth({ portraitSrc, children }) {
  const host = useRef(null);
  const canvasRef = useRef(null);
  const title = useRef(null);
  const rinse = useRef(() => {});
  const [state, setState] = useState("loading");
  const [bare, setBare] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const el = host.current;
    let still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: still, powerPreference: "low-power" });
    if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) {
      setState("plain");
      return;
    }
    let sim, draw, foldPass, grainPass, threadPass;
    try {
      sim = program(gl, SIM);
      draw = program(gl, DRAW);
      foldPass = program(gl, FOLD);
      grainPass = program(gl, GRAIN);
      threadPass = program(gl, THREAD);
    } catch (error) {
      console.error(error);
      setState("plain");
      return;
    }
    let dead = false;
    let frame = 0;
    let visible = true;
    let portrait;
    let layout;
    let tex = [];
    let fbo = [];
    let size = [1, 1];
    let queue = [];
    let push = null;
    let washUntil = 0;
    let idle = 0;
    let last = 0;
    let owed = 0;
    let time = 0;
    let quality = 1;
    let slow = 0;
    const maskTex = gl.createTexture();
    const foldTex = gl.createTexture();
    const grainTex = gl.createTexture();
    const threadTex = gl.createTexture();
    const foldBuf = gl.createFramebuffer();
    const mask = document.createElement("canvas");
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const params = (filter) => {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    const clear = (dye) => {
      fbo.forEach((f) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.clearColor(dye, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
      });
    };
    const pour = () => {
      queue.push(
        [0.5, 0.62, 0.05, 1], [0.12, 0.85, 0.04, 1], [0.87, 0.28, 0.05, 1], [0.2, 0.2, 0.045, 1],
        [0.8, 0.9, 0.035, 1], [0.5, 0.05, 0.04, 1], [0.02, 0.5, 0.03, 1],
      );
    };
    const target = (texture, w, h, internal, type) => {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, gl.RGBA, type, null);
      params(gl.LINEAR);
    };
    const into = (texture, w, h, pass) => {
      gl.useProgram(pass.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, foldBuf);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.viewport(0, 0, w, h);
      gl.uniform1f(pass.u("aspect"), canvas.width / canvas.height);
    };
    let seen = 0;
    const resize = () => {
      if (!portrait || !el.clientWidth) return;
      const dpr = Math.min(devicePixelRatio || 1, 1.75, 2400 / el.clientWidth) * quality;
      layout = { ...paintMask(mask, el, title.current, portrait, dpr), dpr };
      canvas.width = mask.width;
      canvas.height = mask.height;
      gl.bindTexture(gl.TEXTURE_2D, maskTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
      params(gl.LINEAR);
      gl.activeTexture(gl.TEXTURE0);
      target(foldTex, 160, 90, gl.RGBA16F, gl.HALF_FLOAT);
      target(grainTex, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE);
      into(grainTex, canvas.width, canvas.height, grainPass);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const long = 340;
      const k = long / Math.max(canvas.width, canvas.height);
      const next = [Math.round(canvas.width * k), Math.round(canvas.height * k)];
      if (next.join() !== size.join()) {
        size = next;
        tex.forEach((x) => gl.deleteTexture(x));
        fbo.forEach((x) => gl.deleteFramebuffer(x));
        tex = [0, 1].map(() => {
          const x = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, x);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, ...size, 0, gl.RGBA, gl.HALF_FLOAT, null);
          params(gl.LINEAR);
          return x;
        });
        fbo = tex.map((x) => {
          const f = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, f);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0);
          return f;
        });
        target(threadTex, ...size, gl.RGBA16F, gl.HALF_FLOAT);
        into(threadTex, ...size, threadPass);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        clear(still || seen ? 1 : 0);
        if (!still && !seen) pour();
        seen = 1;
      }
      if (still) paint();
    };
    const step = (now) => {
      gl.useProgram(sim.p);
      gl.viewport(0, 0, ...size);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[1]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex[0]);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, threadTex);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(sim.u("s"), 0);
      gl.uniform1i(sim.u("threads"), 1);
      gl.uniform2f(sim.u("px"), 1 / size[0], 1 / size[1]);
      gl.uniform1f(sim.u("aspect"), size[0] / size[1]);
      gl.uniform1f(sim.u("wash"), now < washUntil ? 1 : 0);
      const flat = new Float32Array(32);
      queue.splice(0, 8).forEach((d, i) => flat.set(d, i * 4));
      gl.uniform4fv(sim.u("drops"), flat);
      gl.uniform4f(sim.u("push"), ...(push || [0, 0, 0.01, 0]));
      push = null;
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      tex.reverse();
      fbo.reverse();
    };
    const paint = () => {
      into(foldTex, 160, 90, foldPass);
      gl.uniform1f(foldPass.u("t"), time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(draw.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex[0]);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, maskTex);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, foldTex);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, grainTex);
      gl.activeTexture(gl.TEXTURE0);
      ["s", "mask", "folds", "grain"].forEach((name, i) => gl.uniform1i(draw.u(name), i));
      gl.uniform2f(draw.u("brow"), layout.brow[0] * layout.dpr, canvas.height - layout.brow[1] * layout.dpr);
      gl.uniform2f(draw.u("res"), canvas.width, canvas.height);
      gl.uniform2f(draw.u("px"), 1 / size[0], 1 / size[1]);
      gl.uniform2f(draw.u("centre"), layout.centre[0] * layout.dpr, canvas.height - layout.centre[1] * layout.dpr);
      gl.uniform1f(draw.u("spacing"), layout.spacing * layout.dpr);
      gl.uniform1f(draw.u("radius"), layout.radius * layout.dpr);
      gl.uniform1f(draw.u("dpr"), layout.dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now) => {
      frame = 0;
      if (dead || !visible) return;
      const dt = Math.min(0.2, (now - last) / 1000 || 0);
      last = now;
      // Slow graphics: draw fewer pixels, and if that isn't enough, show the finished cloth.
      slow = dt > 0.036 ? slow + dt : Math.max(0, slow - dt * 2);
      if (slow > 0.7) {
        slow = 0;
        if (quality > 0.5) {
          quality *= 0.7;
          resize();
        } else if (dt > 0.08) {
          still = true;
          quality = 1;
          clear(1);
          resize();
          setState("still");
          return;
        }
      }
      time += dt;
      owed = Math.min(owed + dt * 120, 24);
      while (owed >= 1) {
        step(now);
        owed -= 1;
      }
      if (idle && now > idle) {
        idle = 0;
        pour();
        setBare(false);
      }
      paint();
      frame = requestAnimationFrame(loop);
    };
    const start = () => {
      if (!still && !frame && visible && layout) {
        last = performance.now();
        frame = requestAnimationFrame(loop);
      }
    };

    const at = (event) => {
      const box = canvas.getBoundingClientRect();
      return [(event.clientX - box.left) / box.width, 1 - (event.clientY - box.top) / box.height];
    };
    const move = (event) => {
      if (still) return;
      const [x, y] = at(event);
      const down = event.buttons > 0;
      push = [x, y, down ? 0.09 : 0.06, down ? 0.09 : 0.035];
      if (idle && performance.now() > washUntil) {
        queue.push([x, y, 0.035, 1]);
        idle = performance.now() + 2500;
      } else if (down && !idle) queue.push([x, y, 0.11, -1]);
    };
    const press = (event) => {
      if (still) return;
      const [x, y] = at(event);
      push = [x, y, 0.12, 0.35];
      queue.push(idle ? [x, y, 0.06, 1] : [x, y, 0.13, -1]);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", press);
    rinse.current = () => {
      washUntil = performance.now() + 1500;
      idle = performance.now() + 6500;
      setBare(true);
    };

    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    watcher.observe(el);
    const sizer = new ResizeObserver(resize);
    const lost = (event) => {
      event.preventDefault();
      dead = true;
      setState("plain");
    };
    canvas.addEventListener("webglcontextlost", lost);

    const img = new Image();
    img.src = portraitSrc;
    // Only the first family: the generated fallbacks point at local fonts that may not exist.
    const family = getComputedStyle(title.current).fontFamily.split(",")[0];
    const lettering = document.fonts.load(`100px ${family}`, "OLAMILEKAN").catch(() => {});
    Promise.all([img.decode(), lettering])
      .then(() => {
        if (dead) return;
        portrait = readPortrait(img);
        resize();
        sizer.observe(el);
        setState(still ? "still" : "live");
        start();
      })
      .catch((error) => {
        console.error(error);
        if (!dead) setState("plain");
      });

    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      sizer.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", press);
      canvas.removeEventListener("webglcontextlost", lost);
    };
  }, [portraitSrc]);

  return (
    <section className="ad-hero" id="home" data-state={state}>
      <div className="ad-cloth" ref={host}>
        <canvas ref={canvasRef} aria-hidden="true" />
        <img className="ad-hero-fallback" src={portraitSrc} alt="" width="1227" height="1282" />
        <h1 ref={title} aria-label="Aleshinloye Olamilekan">
          <span data-line aria-hidden="true">OLAMI</span>
          <span data-line aria-hidden="true">LEKAN</span>
        </h1>
      </div>
      <div className="ad-selvedge">
        {children}
        {state === "live" && (
          <button className="ad-button ad-quiet" type="button" onClick={() => rinse.current()} disabled={bare}>
            {bare ? "Now touch the cloth" : "Rinse and dye it yourself"}
          </button>
        )}
      </div>
    </section>
  );
}
