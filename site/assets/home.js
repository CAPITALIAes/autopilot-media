/* CAPITALIA — portada: escena 3D de monedas, capítulos, ruta, máquina del tiempo, inflación */
const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const nf = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0, useGrouping: "always" });
const eur = n => nf.format(Math.round(n)) + " €";
const progressOf = el => { const r = el.getBoundingClientRect(); const d = el.offsetHeight - innerHeight; return d > 0 ? clamp(-r.top / d) : 0; };

/* ---------- preloader ---------- */
const pre = $("#pre");
if (pre && !RM) {
  const n = $(".pre-n", pre), t0 = performance.now(), D = 1300;
  const tick = now => { const p = clamp((now - t0) / D); n.textContent = Math.round(ease(p) * 100); if (p < 1) requestAnimationFrame(tick); else { pre.classList.add("done"); setTimeout(() => pre.remove(), 1100); } };
  requestAnimationFrame(tick);
} else if (pre) pre.remove();

/* ---------- capítulos ---------- */
const story = $("#story"), chs = $$("#story .ch"), hudN = $(".hud-n"), hudBar = $(".hud-bar i");
let storyP = 0, chapter = 0;
function updStory() {
  if (!story) return;
  storyP = progressOf(story);
  const c = Math.min(chs.length - 1, Math.floor(storyP * chs.length * .999));
  if (c !== chapter) { chapter = c; chs.forEach((e, i) => { e.classList.toggle("on", i === c); e.setAttribute("aria-hidden", i === c ? "false" : "true"); }); }
  if (hudN) hudN.textContent = String(c + 1).padStart(2, "0");
  if (hudBar) hudBar.style.transform = `scaleY(${storyP})`;
}

/* ---------- escena 3D ---------- */
async function initGL() {
  const cv = $("#gl"); if (!cv) return;
  let THREE;
  try { THREE = await import("../vendor/three.module.min.js"); } catch (e) { document.documentElement.classList.add("no-webgl"); return; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" }); }
  catch (e) { document.documentElement.classList.add("no-webgl"); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(34, 1, .1, 100); cam.position.set(0, 0, 13);

  // entorno de estudio procedural para los reflejos metálicos
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30), new THREE.MeshBasicMaterial({ color: 0x0b1466, side: THREE.BackSide })));
  const panel = (w, h, col, k, pos, rot) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...pos); m.rotation.set(...rot); env.add(m); };
  panel(18, 5, 0xffffff, 3.2, [0, 12, 0], [Math.PI / 2, 0, 0]);
  panel(6, 14, 0x3d58f2, 2.5, [-13, 0, 2], [0, Math.PI / 2, 0]);
  panel(5, 12, 0xff5a36, 2.2, [13, -1, -2], [0, -Math.PI / 2, 0]);
  panel(16, 8, 0xdfe4ff, 1.9, [0, 1, 14], [0, Math.PI, 0]);
  panel(30, 4, 0x8090ff, .8, [0, -12, 0], [-Math.PI / 2, 0, 0]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, .035).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff7a5c, 1.2); rim.position.set(-6, -2, -4); scene.add(rim);

  // moneda: canto estriado + caras con relieve
  const g = new THREE.CylinderGeometry(.42, .42, .07, 56, 1); g.rotateX(Math.PI / 2);
  // relieve de las caras: anillos concéntricos y una «C» acuñada
  const tc = document.createElement("canvas"); tc.width = tc.height = 256; const x = tc.getContext("2d");
  x.fillStyle = "#808080"; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = "#fff"; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke();
  x.strokeStyle = "#444"; x.lineWidth = 3; x.beginPath(); x.arc(128, 128, 98, 0, 7); x.stroke();
  for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2; x.fillStyle = "#ddd"; x.fillRect(128 + Math.cos(a) * 104 - 2, 128 + Math.sin(a) * 104 - 2, 4, 4); }
  x.fillStyle = "#fff"; x.font = "800 120px Archivo, Arial Narrow, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("C", 128, 136);
  const bump = new THREE.CanvasTexture(tc);
  const side = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .34 });
  const face = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .92, roughness: .2, bumpMap: bump, bumpScale: 2.2 });
  const mat = [side, face, face];
  const N = innerWidth < 700 ? 300 : 480;
  const mesh = new THREE.InstancedMesh(g, mat, N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const silver = new THREE.Color(0xe6e9f2), copper = new THREE.Color(0xff8f6e), blue = new THREE.Color(0xaab6ff);
  for (let i = 0; i < N; i++) mesh.setColorAt(i, i % 9 === 0 ? copper : i % 13 === 0 ? blue : silver);
  const group = new THREE.Group(); group.add(mesh); scene.add(group);

  // formaciones
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), M4 = new THREE.Matrix4();
  const flat = () => new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 + (rnd() - .5) * .08, rnd() * 6.28, 0));
  const F = [[], [], [], []];
  // 0 · remolino
  for (let i = 0; i < N; i++) { const a = i * .42, r = .35 + Math.sqrt(i / N) * 3.6; F[0].push({ p: new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * .62 + (rnd() - .5) * .4, (rnd() - .5) * 1.6), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6.28, rnd() * 6.28, 0)) }); }
  // 1 · presupuesto: pilas desiguales (cada euro tiene destino)
  const stacks = (cols, weights, spacing, y0, zDepth) => { const tot = weights.reduce((a, b) => a + b, 0); const out = []; let k = 0; weights.forEach((w, c) => { const n = c === weights.length - 1 ? N - k : Math.round(w / tot * N); for (let j = 0; j < n && k < N; j++, k++) { const row = Math.floor(c / cols), col = c % cols; out.push({ p: new THREE.Vector3((col - (cols - 1) / 2) * spacing + (rnd() - .5) * .03, y0 + j * .074, (row - .5) * zDepth), q: flat() }); } }); return out; };
  F[1] = stacks(5, [14, 9, 18, 6, 11, 7, 16, 5, 12, 8], 1.25, -2.4, 1.6);
  // 2 · escudo: esfera de Fibonacci con las caras hacia fuera
  for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; const p = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(2.7); M4.lookAt(p, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); F[2].push({ p, q: new THREE.Quaternion().setFromRotationMatrix(M4) }); }
  // 3 · crecimiento compuesto: columnas exponenciales
  F[3] = stacks(10, Array.from({ length: 10 }, (_, k) => Math.pow(1.38, k)), .78, -2.6, 0);
  const delay = Array.from({ length: N }, () => rnd() * .45);
  const spin = Array.from({ length: N }, () => (rnd() - .5) * 2);

  let W = 0, H = 0;
  const size = () => { W = cv.clientWidth; H = cv.clientHeight; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); const mob = W < 800; group.position.set(mob ? 0 : 2.3, mob ? 1.4 : .2, 0); group.scale.setScalar(mob ? .72 : 1); };
  size(); addEventListener("resize", size);
  let mx = 0, my = 0, tx = 0, ty = 0; addEventListener("pointermove", e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });

  const P = new THREE.Vector3(), QQ = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), extra = new THREE.Quaternion();
  let visible = true; new IntersectionObserver(es => visible = es[0].isIntersecting).observe(story);
  let sm = 0; const t0 = performance.now();
  const frame = now => {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = (now - t0) / 1000;
    sm += (clamp(storyP * 4 - .5, 0, 3) - sm) * (RM ? 1 : .08);
    const s = clamp(sm, 0, 3), i0 = Math.min(2, Math.floor(s)), f = s - i0;
    mx += (tx - mx) * .05; my += (ty - my) * .05;
    for (let i = 0; i < N; i++) {
      const fi = ease(clamp((f - delay[i]) / .55));
      const A = F[i0][i], B = F[i0 + 1][i];
      P.lerpVectors(A.p, B.p, fi);
      P.z += Math.sin(fi * Math.PI) * (1.5 + spin[i]); // arco al cambiar de forma
      QQ.slerpQuaternions(A.q, B.q, fi);
      const wob = (i0 === 0 && f < .05 ? 1 : Math.sin(fi * Math.PI)) * spin[i];
      extra.setFromEuler(E.set(t * .4 * wob, t * .7 * wob, 0)); QQ.multiply(extra);
      if (s < .5) { const a = t * .15 * (1 - s * 2); const c = Math.cos(a), sn = Math.sin(a); const x = P.x, y = P.y; P.x = x * c - y * sn; P.y = x * sn + y * c; }
      P.y += Math.sin(t * 1.3 + i) * .03;
      M4.compose(P, QQ, S); mesh.setMatrixAt(i, M4);
    }
    mesh.instanceMatrix.needsUpdate = true;
    const turn = s > 1.5 && s < 2.5 ? t * .25 : 0;
    group.rotation.set(-.18 + my * .25 + (s > 2.5 ? .25 : s > .5 && s < 1.5 ? .35 : 0), mx * .5 + turn - (s > 2.6 ? .35 : 0), 0);
    renderer.render(scene, cam);
  };
  requestAnimationFrame(frame);
}

/* ---------- manifiesto palabra a palabra ---------- */
const mani = $("#mani"); let maniW = [];
if (mani) { mani.innerHTML = mani.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(" "); maniW = $$(".w", mani); }
function updMani() { if (!mani) return; const r = mani.getBoundingClientRect(); const p = clamp((innerHeight * .85 - r.top) / (r.height + innerHeight * .35)); const k = Math.round(p * maniW.length); maniW.forEach((w, i) => w.classList.toggle("on", i < k || RM)); }

/* ---------- ruta horizontal ---------- */
const route = $("#ruta"), track = $(".route-track");
function sizeRoute() { if (!route) return; if (innerWidth <= 800) { route.style.height = ""; return; } route.style.height = (track.scrollWidth - innerWidth + innerHeight * 1.15) + "px"; }
function updRoute() { if (!route || innerWidth <= 800) return; const p = progressOf(route); track.style.transform = `translate3d(${-p * Math.max(0, track.scrollWidth - innerWidth)}px,0,0)`; }

/* ---------- inflación ---------- */
const infl = $("#inflacion"), coin = $(".infl-coin"), ifv = $("#if-v"), ify = $("#if-y");
function updInfl() { if (!infl) return; const p = progressOf(infl); const y = Math.round(p * 30); const v = 100 / Math.pow(1.03, y); coin.style.setProperty("--s", (.35 + .65 * Math.sqrt(v / 100)).toFixed(3)); ifv.textContent = nf.format(v) + " €"; ify.textContent = y === 0 ? "Hoy" : `En ${y} año${y === 1 ? "" : "s"}`; }

/* ---------- máquina del tiempo ---------- */
const tm = { m: $("#tm-m"), r: $("#tm-r"), y: $("#tm-y") }, viz = $("#tm-viz");
function calcTM() {
  if (!viz) return;
  const m = +tm.m.value, r = +tm.r.value / 100 / 12, Y = +tm.y.value;
  $("#tm-mo").textContent = eur(m); $("#tm-ro").textContent = String(tm.r.value).replace(".", ",") + " %"; $("#tm-yo").textContent = Y + " años";
  const fv = n => r ? m * ((Math.pow(1 + r, n) - 1) / r) : m * n;
  const cols = []; for (let y = 5; y <= Y; y += 5) cols.push({ y, tot: fv(y * 12), ap: m * y * 12 });
  const max = fv(40 * 12) > 0 ? Math.max(...cols.map(c => c.tot)) : 1;
  if (viz.children.length !== cols.length) viz.innerHTML = cols.map(c => `<div class="tm-col"><em></em><div class="i"></div><div class="a"></div><small>${c.y}a</small></div>`).join("");
  $$(".tm-col", viz).forEach((el, i) => { const c = cols[i]; const h = el.clientHeight || 400; el.querySelector(".a").style.height = (c.ap / max * 92) + "%"; el.querySelector(".i").style.height = ((c.tot - c.ap) / max * 92) + "%"; const em = el.querySelector("em"); em.textContent = nf.format(c.tot / 1000) + "k"; em.style.bottom = (c.tot / max * 92) + "%"; void h; });
  const last = cols[cols.length - 1];
  $("#tm-tot").textContent = eur(last.tot); $("#tm-ap").textContent = eur(last.ap); $("#tm-in").textContent = eur(last.tot - last.ap);
}
Object.values(tm).forEach(i => i && i.addEventListener("input", calcTM)); calcTM();

/* ---------- vistazo al pasar por las lecciones ---------- */
const peek = $("#peek");
if (peek && matchMedia("(hover:hover)").matches && window.CAP && CAP.art) {
  let cur = null, px = 0, py = 0, x = 0, y = 0;
  $$("#lessons a").forEach(a => { a.addEventListener("pointerenter", () => { cur = a; peek.classList.add("on"); }); a.addEventListener("pointerleave", () => { cur = null; peek.classList.remove("on"); }); });
  addEventListener("pointermove", e => { px = e.clientX; py = e.clientY; }, { passive: true });
  const loop = now => { requestAnimationFrame(loop); x += (px - x) * .15; y += (py - y) * .15; peek.style.transform = `translate(${x + 40}px,${y - 100}px) rotate(${(px - x) * .05}deg) scale(${cur ? 1 : .6})`; if (cur) CAP.art(peek, cur.dataset.art, +cur.dataset.seed, now / 1000); };
  requestAnimationFrame(loop);
}

/* ---------- carta con inclinación ---------- */
const letter = $("#letter");
if (letter && !RM) { letter.addEventListener("pointermove", e => { const r = letter.getBoundingClientRect(); const dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5; letter.style.transform = `perspective(900px) rotateY(${dx * 10}deg) rotateX(${-dy * 10}deg) rotate(1deg)`; }); letter.addEventListener("pointerleave", () => letter.style.transform = ""); }

/* ---------- bucle de scroll ---------- */
const onScroll = () => { updStory(); updMani(); updRoute(); updInfl(); };
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", () => { sizeRoute(); onScroll(); calcTM(); });
sizeRoute(); onScroll();
addEventListener("load", () => { sizeRoute(); onScroll(); window.ScrollTrigger && ScrollTrigger.refresh(); });
initGL();
