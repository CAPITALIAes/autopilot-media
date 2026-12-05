/* CAPITALIA — kit 3D compartido: escenarios, modelos (Blender), gráficos 3D y selector */
import * as THREE from "../vendor/three.module.min.js";
import { RoomEnvironment } from "../vendor/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "../vendor/jsm/geometries/RoundedBoxGeometry.js";
export { THREE };

export const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const BASE = new URL("./", import.meta.url).href;

/* ---------- materiales de marca ---------- */
export const MAT = {
  chrome: new THREE.MeshStandardMaterial({ color: 0xf1f3fa, metalness: 1, roughness: .2, envMapIntensity: 1.9 }),
  copper: new THREE.MeshStandardMaterial({ color: 0xff9a7a, metalness: 1, roughness: .26, envMapIntensity: 1.7 }),
  coral: new THREE.MeshPhysicalMaterial({ color: 0xff5a36, roughness: .32, clearcoat: 1, clearcoatRoughness: .2 }),
  paper: new THREE.MeshStandardMaterial({ color: 0xf3f1ec, roughness: .55 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x0d0e28, metalness: .55, roughness: .3 }),
  cobalt: new THREE.MeshPhysicalMaterial({ color: 0x2a40d8, metalness: .35, roughness: .28, clearcoat: 1 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x6b75a0, metalness: 1, roughness: .28, envMapIntensity: 1.6 }),
  white: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .25, clearcoat: 1 }),
  mist: new THREE.MeshPhysicalMaterial({ color: 0xc3c9fa, roughness: .3, clearcoat: 1 }),
  coralGhost: new THREE.MeshPhysicalMaterial({ color: 0xff5a36, roughness: .2, transmission: .6, transparent: true, opacity: .35, thickness: .5 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .04, metalness: 0, transparent: true, opacity: .16, clearcoat: 1, envMapIntensity: 2.5, side: THREE.DoubleSide, depthWrite: false }),
};

/* ---------- monedas: geometría ligera + mapas de relieve renderizados desde Blender ---------- */
const TL = new THREE.TextureLoader();
const tex = (f, srgb = false) => { const t = TL.load(BASE + "tex/" + f); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const COIN_COL = { bi: 0xe4e2dc, gold: 0xf3cc72, cu: 0xf0a585 };
const coinMats = {};
export function coinMat(kind) {
  if (coinMats[kind]) return coinMats[kind];
  const face = new THREE.MeshStandardMaterial({ color: COIN_COL[kind], metalness: 1, roughness: 1, roughnessMap: tex(kind + "_r.webp"), normalMap: tex(kind + "_n.webp"), normalScale: new THREE.Vector2(1.4, 1.4), envMapIntensity: 1.5 });
  const side = new THREE.MeshStandardMaterial({ color: COIN_COL[kind], metalness: 1, roughness: .32, envMapIntensity: 1.5 });
  return (coinMats[kind] = [side, face, face]);
}
const SERIES_COIN = { chrome: "bi", white: "bi", copper: "gold", coral: "cu", gold: "gold" };
export const coinFor = mat => { const k = Object.keys(MAT).find(n => MAT[n] === mat); return coinMat(SERIES_COIN[k] || "bi"); };
let modelsP = null;
export function models() {
  if (!modelsP) modelsP = Promise.resolve().then(() => {
    const coinGeo = new THREE.CylinderGeometry(1, 1, .17, 72, 1);
    ["bi", "gold", "cu"].forEach(coinMat);
    return { coinGeo };
  });
  return modelsP;
}
export const clone = (M, name) => M[name].clone(true);

/* ---------- escenario ---------- */
const stages = new Set();
let pointer = { x: 0, y: 0 };
addEventListener("pointermove", e => { pointer.x = e.clientX / innerWidth - .5; pointer.y = e.clientY / innerHeight - .5; stages.forEach(s => s.visible && s.wake(45)); }, { passive: true });
let t0 = performance.now(), last = t0, running = false;
function loop(now) {
  const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now;
  let any = false;
  stages.forEach(s => { if (s.visible && s.dirty > 0) { s.dirty--; s.tick(t, dt); any = true; } });
  if (any) requestAnimationFrame(loop); else running = false;
}
function kick() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } }

export function stage(canvas, { fov = 32, pos = [0, 1.2, 9], target = [0, 0, 0], tilt = .25, exposure = 1.05, tint = true } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); }
  catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene();
  const room = new RoomEnvironment();
  if (tint) {
    const p = (c, k, w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; room.add(m); };
    p(0x3d58f2, 6, 3, 8, -9, 3, 0, Math.PI / 2); p(0xff5a36, 5, 2.5, 6, 9, 2, -2, -Math.PI / 2);
  }
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, .03).texture; pm.dispose();
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-4, 9, 6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: .5, far: 40 }); key.shadow.radius = 6; key.shadow.bias = -.0005; scene.add(key);
  const rimL = new THREE.DirectionalLight(0xff8a66, 1.2); rimL.position.set(6, 3, -5); scene.add(rimL);
  scene.add(new THREE.HemisphereLight(0xdfe4ff, 0x1a1d45, .5));
  const cam = new THREE.PerspectiveCamera(fov, 1, .1, 200); cam.position.set(...pos); cam.lookAt(...target);
  const root = new THREE.Group(); scene.add(root);
  const fns = [];
  const s = {
    THREE, renderer, scene, cam, root, canvas, visible: false, w: 1, h: 1, fns, composer: null, tiltAmt: tilt, tx: 0, ty: 0, dirty: 2,
    on(fn) { fns.push(fn); return s; },
    wake(n = 90) { s.dirty = Math.max(s.dirty, n); if (s.visible) kick(); },
    resize() { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w === s.w && h === s.h) return; s.w = w; s.h = h; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (s.composer) s.composer.setSize(w, h); },
    tick(t, dt) {
      s.resize();
      s.tx += (pointer.x - s.tx) * .06; s.ty += (pointer.y - s.ty) * .06;
      if (!RM) { root.rotation.y = s.tx * s.tiltAmt; root.rotation.x = s.ty * s.tiltAmt * .5; }
      fns.forEach(f => f(t, dt));
      if (s.composer) s.composer.render(); else renderer.render(scene, cam);
    },
  };
  new IntersectionObserver(es => { s.visible = es[0].isIntersecting; if (s.visible) s.wake(30); }, { rootMargin: "100px" }).observe(canvas);
  addEventListener("resize", () => s.wake(5));
  stages.add(s);
  return s;
}

/* ---------- utilidades ---------- */
export const nf = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0, useGrouping: "always" });
export const eur = n => nf.format(Math.round(n)) + " €";
export const short = n => Math.abs(n) >= 1e6 ? (n / 1e6).toLocaleString("es-ES", { maximumFractionDigits: 1 }) + " M€" : Math.abs(n) >= 1e4 ? nf.format(n / 1000) + "k €" : eur(n);

/* etiquetas HTML proyectadas desde 3D */
function overlay(s) {
  const host = s.canvas.parentElement; if (getComputedStyle(host).position === "static") host.style.position = "relative";
  const ov = document.createElement("div"); ov.className = "ov3d"; ov.setAttribute("aria-hidden", "true"); host.appendChild(ov);
  const V = new THREE.Vector3();
  return {
    el: ov,
    place(el, obj, offset = [0, 0, 0]) { V.set(...offset); obj.localToWorld(V); V.project(s.cam); el.style.transform = `translate(-50%,-100%) translate(${(V.x * .5 + .5) * s.w}px,${(-V.y * .5 + .5) * s.h}px)`; },
    add(cls, txt) { const e = document.createElement("span"); e.className = cls; e.textContent = txt; ov.appendChild(e); return e; },
    clear() { ov.textContent = ""; },
  };
}

/* ---------- gráfico de columnas 3D (cajas o pilas de monedas) ---------- */
export class Bars3D {
  constructor(s, M, { coins = false, width = 8, height = 3.6, depth = .7 } = {}) {
    Object.assign(this, { s, M, coins, width, height, depth });
    this.g = new THREE.Group(); s.root.add(this.g); this.cols = []; this.ov = overlay(s);
    this.tip = this.ov.add("tip3d", ""); this.tip.style.opacity = 0;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: .45 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -.005; floor.receiveShadow = true; this.g.add(floor);
    const plinth = new THREE.Mesh(new RoundedBoxGeometry(width + 1.2, .18, 2.4, 4, .08), MAT.ink); plinth.position.y = -.1; plinth.receiveShadow = true; this.g.add(plinth);
    this.ray = new THREE.Raycaster(); this.mouse = new THREE.Vector2(9, 9); this.hover = -1;
    s.canvas.addEventListener("pointermove", e => { const r = s.canvas.getBoundingClientRect(); this.mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); s.wake(20); });
    s.canvas.addEventListener("pointerleave", () => { this.mouse.set(9, 9); s.wake(20); });
    s.on((t, dt) => this.frame(t, dt));
  }
  set(labels, series, { every = 1, fmt = short } = {}) {
    const n = labels.length;
    if (n !== this.cols.length || series.length !== this.nSeries) this.build(n, series);
    const tot = labels.map((_, i) => series.reduce((a, se) => a + Math.max(0, se.values[i]), 0));
    const max = Math.max(...tot, 1e-9);
    this.cols.forEach((c, i) => {
      c.target = series.map(se => Math.max(0, se.values[i]) / max * this.height);
      c.total = tot[i]; c.label = labels[i]; c.parts = series.map(se => [se.name, se.values[i]]);
      c.lab.textContent = (i % every === 0 || i === n - 1) ? labels[i] : "";
    });
    this.fmt = fmt;
    const lastC = this.cols[n - 1]; this.topLab.textContent = fmt(tot[n - 1]);
    this.topCol = lastC; this.s.wake(150);
  }
  build(n, series) {
    this.cols.forEach(c => { this.g.remove(c.grp); }); this.ov.clear(); this.tip = this.ov.add("tip3d", ""); this.tip.style.opacity = 0;
    this.nSeries = series.length; this.cols = [];
    const gap = this.width / n, w = Math.min(.9, gap * .72);
    const box = new RoundedBoxGeometry(1, 1, 1, 3, .08); box.translate(0, .5, 0);
    for (let i = 0; i < n; i++) {
      const grp = new THREE.Group(); grp.position.x = -this.width / 2 + gap * (i + .5); this.g.add(grp);
      const segs = series.map(se => {
        let m;
        if (this.coins) { m = new THREE.InstancedMesh(this.M.coinGeo, coinFor(se.mat), 70); m.count = 0; m.frustumCulled = false; m.userData.r = w * .5; }
        else { m = new THREE.Mesh(box, se.mat); m.scale.set(w, .0001, Math.min(this.depth, w)); }
        m.castShadow = true; m.receiveShadow = true;
        grp.add(m); return { m, h: 0 };
      });
      const hit = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ visible: false })); hit.scale.set(gap, this.height * 1.1, 1.2); grp.add(hit);
      this.cols.push({ grp, segs, hit, i, target: series.map(() => 0), lab: this.ov.add("axis3d", "") });
    }
    this.topLab = this.ov.add("top3d", "");
  }
  frame(t, dt) {
    const k = RM ? 1 : 1 - Math.pow(.001, dt);
    const D = new THREE.Object3D();
    this.cols.forEach(c => {
      let y = 0;
      c.segs.forEach((sg, j) => {
        sg.h += (c.target[j] - sg.h) * k;
        if (this.coins) {
          const r = sg.m.userData.r, step = this.height / 64, n = Math.max(0, Math.min(70, Math.round(sg.h / step)));
          for (let q = 0; q < n; q++) { D.position.set(Math.sin(q * 2.1 + c.i) * .015, y + q * step + step / 2, Math.cos(q * 1.7) * .015); D.rotation.set(0, q * .7, 0); D.scale.set(r, step / .17 * .98, r); D.updateMatrix(); sg.m.setMatrixAt(q, D.matrix); }
          sg.m.count = n; sg.m.instanceMatrix.needsUpdate = true; y += n * step;
        } else { sg.m.position.y = y; sg.m.scale.y = Math.max(.0001, sg.h); y += sg.h; }
      });
      c.top = y;
      this.ov.place(c.lab, c.grp, [0, -.12, .8]); c.lab.style.transform += " translateY(100%)";
    });
    if (this.topCol) this.ov.place(this.topLab, this.topCol.grp, [0, this.topCol.top + .25, 0]);
    // hover
    this.ray.setFromCamera(this.mouse, this.s.cam);
    const hits = this.ray.intersectObjects(this.cols.map(c => c.hit));
    const h = hits.length ? this.cols.find(c => c.hit === hits[0].object) : null;
    this.cols.forEach(c => { const target = h && c !== h ? .35 : 1; c.segs.forEach(sg => { sg.m.visible = true; }); c.grp.scale.y += ((h === c ? 1.04 : 1) - c.grp.scale.y) * .2; });
    if (h) { this.tip.innerHTML = `<b>${h.label}</b>${h.parts.map(([n, v]) => n ? `<span>${n}: ${this.fmt(v)}</span>` : "").join("")}<span>Total: ${this.fmt(h.total)}</span>`; this.tip.style.opacity = 1; this.ov.place(this.tip, h.grp, [0, h.top + .5, 0]); this.topLab.style.opacity = 0; }
    else { this.tip.style.opacity = 0; this.topLab.style.opacity = 1; }
  }
}

/* ---------- donut 3D ---------- */
export class Donut3D {
  constructor(s) {
    this.s = s; this.g = new THREE.Group(); this.g.rotation.x = -Math.PI / 2; s.root.add(this.g); this.ov = overlay(s); this.parts = []; this.labs = [];
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: .45 })); fl.rotation.x = -Math.PI / 2; fl.position.y = -.02; fl.receiveShadow = true; s.root.add(fl);
    s.on((t) => { this.parts.forEach((m, i) => { const d = m.userData; d.off += ((this.sel === i ? .35 : .08) - d.off) * .15; m.position.set(Math.cos(d.mid) * d.off, Math.sin(d.mid) * d.off, 0); this.ov.place(this.labs[i], m, [Math.cos(d.mid) * 2.05, Math.sin(d.mid) * 2.05, .6]); }); });
  }
  set(parts) {
    this.s.wake(60);
    this.parts.forEach(m => { this.g.remove(m); m.geometry.dispose(); }); this.ov.clear(); this.parts = []; this.labs = [];
    const tot = parts.reduce((a, p) => a + p.v, 0); let a = Math.PI / 2;
    parts.forEach((p, i) => {
      const da = p.v / tot * Math.PI * 2, R = 2.2, r = 1.1, sh = new THREE.Shape();
      sh.absarc(0, 0, R, a, a + da, false); sh.absarc(0, 0, r, a + da, a, true);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: .5 + (p.h || 0), bevelEnabled: true, bevelThickness: .06, bevelSize: .05, bevelSegments: 3, curveSegments: 48 });
      const m = new THREE.Mesh(geo, p.mat); m.castShadow = true; m.receiveShadow = true; m.userData = { mid: a + da / 2, off: .08 }; this.g.add(m); this.parts.push(m);
      const l = this.ov.add("pie3d", ""); l.innerHTML = `<b>${p.v} %</b>${p.label}`; this.labs.push(l);
      a += da;
    });
  }
  select(i) { this.sel = i; this.s.wake(60); }
}

/* ---------- bote de cristal que se llena de monedas ---------- */
export class Jar3D {
  constructor(s, M) {
    this.s = s; this.g = new THREE.Group(); s.root.add(this.g); this.fill = 0; this.target = 0; this.ov = overlay(s);
    const H = 3.4, R = 1.35; this.H = H;
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 64, 1, true), MAT.glass); jar.position.y = H / 2; this.g.add(jar);
    const bottom = new THREE.Mesh(new THREE.CylinderGeometry(R, R, .1, 64), MAT.glass); bottom.position.y = .05; this.g.add(bottom);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.04, R * 1.04, .22, 64), MAT.coral); lid.position.y = H + .25; this.g.add(lid);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.06, .035, 12, 96), MAT.coral); ring.rotation.x = Math.PI / 2; ring.position.y = H * .92; this.g.add(ring); this.ring = ring;
    this.coins = new THREE.InstancedMesh(M.coinGeo, coinMat("gold"), 260); this.coins.count = 0; this.coins.frustumCulled = false; this.coins.castShadow = true; this.g.add(this.coins);
    lid.castShadow = true; const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: .45 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; this.g.add(fl);
    let sd = 3; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    this.slots = Array.from({ length: 260 }, (_, i) => ({ x: (rnd() - .5) * 1.7, z: (rnd() - .5) * 1.7, rx: (rnd() - .5) * .6, rz: (rnd() - .5) * .6, ry: rnd() * 6 }));
    this.lab = this.ov.add("top3d", "Objetivo");
    this.g.position.y = -1.9;
    s.on((t, dt) => {
      this.fill += (this.target - this.fill) * (RM ? 1 : 1 - Math.pow(.002, dt));
      const n = Math.round(this.fill * 240), D = new THREE.Object3D();
      for (let i = 0; i < n; i++) { const sl = this.slots[i]; D.position.set(sl.x * .85, .12 + i * (H * .9 / 240), sl.z * .85); D.rotation.set(sl.rx, sl.ry, sl.rz); D.scale.setScalar(.42); D.updateMatrix(); this.coins.setMatrixAt(i, D.matrix); }
      this.coins.count = n; this.coins.instanceMatrix.needsUpdate = true;
      this.ov.place(this.lab, this.ring, [0, .25, 0]);
    });
  }
  set(f) { this.target = clamp(f); this.s.wake(150); }
}


/* ---------- inflación: 100 € en monedas que se desintegran (shader de disolución con borde incandescente) ---------- */
const DISSOLVE_GLSL = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float dnz(vec3 p){return vn(p*3.2)*.62+vn(p*8.5)*.38;}`;
function dissolving(base, u, seed) {
  const m = base.clone(); m.envMapIntensity = 2.3;
  m.onBeforeCompile = sh => {
    sh.uniforms.uDis = u; sh.uniforms.uSeed = { value: seed };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPL = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vPL;\nuniform float uDis;\nuniform float uSeed;" + DISSOLVE_GLSL)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
  float nz = dnz(vPL + vec3(uSeed));
  float th = uDis * 1.16 - .06;
  if (nz < th) discard;
  float edge = (1. - smoothstep(0., .08, nz - th)) * step(.002, uDis);
  totalEmissiveRadiance += mix(vec3(1., .22, .06), vec3(1., .78, .45), edge) * edge * 4.;
  diffuseColor.rgb *= 1. - edge * .7;`);
  };
  m.customProgramCacheKey = () => "dissolve";
  return m;
}
export class Infl3D {
  constructor(s, M) {
    this.s = s; this.g = new THREE.Group(); s.root.add(this.g);
    const towers = [[-1.8, -.3, 8, "bi"], [.15, .3, 7, "gold"], [2.05, -.2, 5, "cu"]];
    this.coins = []; let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const S = .82, T = .17 * S;
    towers.forEach(([x, z, n, kind]) => {
      const base = coinMat(kind);
      for (let k = 0; k < n; k++) {
        const u = { value: 0 };
        const mesh = new THREE.Mesh(M.coinGeo, base.map(b => dissolving(b, u, rnd() * 50)));
        mesh.scale.set(S, S, S);
        mesh.position.set(x + (rnd() - .5) * .07, T / 2 + k * T * 1.02, z + (rnd() - .5) * .07);
        mesh.rotation.set((rnd() - .5) * .04, rnd() * 6.28, (rnd() - .5) * .04);
        mesh.castShadow = true; mesh.receiveShadow = true;
        this.g.add(mesh); this.coins.push({ mesh, u, cur: 0, tgt: 0 });
      }
    });
    // la moneda que se está desintegrando suelta chispas
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: .28 }));
    fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; this.g.add(fl);
    this.g.position.y = -.55; this.rot = 0; this.rotT = 0;
    s.on((t, dt) => {
      const k = RM ? 1 : 1 - Math.pow(.004, dt);
      let moving = false;
      this.coins.forEach(c => { const d = c.tgt - c.cur; if (Math.abs(d) > .002) { c.cur += d * k; moving = true; } else c.cur = c.tgt; c.u.value = c.cur; c.mesh.visible = c.cur < .995; });
      this.rot += (this.rotT - this.rot) * k; this.g.rotation.y = this.rot;
      if (moving || Math.abs(this.rotT - this.rot) > .001) s.wake(2);
    });
  }
  /* v = valor real en € (0–100); p = progreso de la sección (gira un poco la escena) */
  set(v, p = 0) {
    const N = this.coins.length, keep = clamp(v / 100) * N;
    this.coins.forEach((c, i) => { c.tgt = clamp(i + 1 - keep); });
    this.rotT = -.35 + p * .7; this.s.wake(30);
  }
}
