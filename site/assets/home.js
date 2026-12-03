/* CAPITALIA — portada: escena 3D principal, capítulos, ruta, máquina del tiempo, inflación y carrusel */
import { THREE, stage, models, MAT, Bars3D, Carousel3D, RM, clamp, ease, nf, eur, short } from "./kit3d.js";

const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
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

/* ---------- escena principal ---------- */
function hero(M) {
  const s = stage($("#gl"), { fov: 34, pos: [0, 0, 13], tilt: .35, exposure: 1.1 });
  if (!s) { document.documentElement.classList.add("no-webgl"); return; }
  const { scene, cam, root, renderer } = s;
  const rim = new THREE.DirectionalLight(0xff7a5c, 2); rim.position.set(-6, -3, -4); scene.add(rim);
  const back = new THREE.PointLight(0x5d78ff, 30, 30); back.position.set(3, 2, -4); scene.add(back);

  const world = new THREE.Group(); root.add(world);
  const big = M.coin_hi.clone(true); big.traverse(m => { if (m.isMesh) m.material = MAT.chrome; });
  const bigWrap = new THREE.Group(), bigSpin = new THREE.Group(); big.rotation.x = Math.PI / 2; bigSpin.add(big); bigWrap.add(bigSpin); world.add(bigWrap);

  const N = innerWidth < 700 ? 260 : 420;
  const mesh = new THREE.InstancedMesh(M.coinGeo, MAT.chrome, N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const silver = new THREE.Color(0xffffff), copper = new THREE.Color(0xffa184), blue = new THREE.Color(0x9fb0ff);
  for (let i = 0; i < N; i++) mesh.setColorAt(i, i % 8 === 0 ? copper : i % 11 === 0 ? blue : silver);
  world.add(mesh);
  const dustN = 600, dg = new THREE.BufferGeometry(), dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { dp[i * 3] = (Math.random() - .5) * 26; dp[i * 3 + 1] = (Math.random() - .5) * 16; dp[i * 3 + 2] = (Math.random() - .5) * 14 - 2; }
  dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffc9b8, size: .035, transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const QF = e => new THREE.Quaternion().setFromEuler(e);
  const F = [[], [], [], []];
  const RINGS = [{ r: 3.0, tilt: new THREE.Euler(1.2, .2, 0), sp: .22 }, { r: 3.8, tilt: new THREE.Euler(.35, -.5, .3), sp: -.16 }, { r: 4.6, tilt: new THREE.Euler(-.9, .7, 0), sp: .11 }];
  const cnt = Math.ceil(N / 3);
  for (let i = 0; i < N; i++) { const k = Math.floor(i / 3); F[0].push({ ring: i % 3, a: k / cnt * Math.PI * 2, jitter: (rnd() - .5) * .35 }); }
  const flat = () => QF(new THREE.Euler((rnd() - .5) * .06, rnd() * 6.28, (rnd() - .5) * .06));
  const stacks = (cols, weights, spacing, y0, zDepth) => { const tot = weights.reduce((a, b) => a + b, 0); const out = []; let k = 0; weights.forEach((w, c) => { const n = c === weights.length - 1 ? N - k : Math.round(w / tot * N); for (let j = 0; j < n && k < N; j++, k++) { const row = Math.floor(c / cols), col = c % cols; out.push({ p: new THREE.Vector3((col - (cols - 1) / 2) * spacing, y0 + j * .088, (row - .5) * zDepth), q: flat() }); } }); return out; };
  F[1] = stacks(5, [14, 9, 18, 6, 11, 7, 16, 5, 12, 8], 1.3, -2.6, 1.7);
  const M4 = new THREE.Matrix4(), X90 = QF(new THREE.Euler(Math.PI / 2, 0, 0));
  for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; const p = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(3.1); M4.lookAt(p, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); F[2].push({ p, q: new THREE.Quaternion().setFromRotationMatrix(M4).multiply(X90) }); }
  F[3] = stacks(10, Array.from({ length: 10 }, (_, k) => Math.pow(1.38, k)), .82, -2.8, 0);
  const BIG = [[0, 0, 0, 1.55, 0], [0, 2.3, -1, .8, 1.2], [0, 0, 0, 1.05, 0], [3.7, 2.6, 0, .55, .3]];
  const delay = Array.from({ length: N }, () => rnd() * .45), spin = Array.from({ length: N }, () => (rnd() - .5) * 2);

  const size = () => { const mob = innerWidth < 800; world.position.set(mob ? 0 : 2.6, mob ? 1.5 : .1, 0); world.scale.setScalar(mob ? .62 : 1); };
  size(); addEventListener("resize", size);
  const P = new THREE.Vector3(), PA = new THREE.Vector3(), Q = new THREE.Quaternion(), QA = new THREE.Quaternion(), S1 = new THREE.Vector3(.52, .52, .52), ex = new THREE.Quaternion(), E = new THREE.Euler(), QZ = new THREE.Quaternion();
  const ringPos = (it, t) => { const R = RINGS[it.ring], a = it.a + t * R.sp; PA.set(Math.cos(a) * (R.r + it.jitter), Math.sin(a) * (R.r + it.jitter), 0).applyEuler(R.tilt); QA.setFromEuler(R.tilt).multiply(QZ.setFromEuler(E.set(0, 0, a))).multiply(X90); };
  let sm = 0;
  s.on((t, dt) => {
    sm += (clamp(storyP * 4 - .5, 0, 3) - sm) * (RM ? 1 : 1 - Math.pow(.02, dt));
    const sv = clamp(sm, 0, 3), i0 = Math.min(2, Math.floor(sv)), f = sv - i0;
    for (let i = 0; i < N; i++) {
      const fi = ease(clamp((f - delay[i]) / .55));
      let pa, qa; if (i0 === 0) { ringPos(F[0][i], t); pa = PA; qa = QA; } else { pa = F[i0][i].p; qa = F[i0][i].q; }
      const B = F[i0 + 1][i];
      P.lerpVectors(pa, B.p, fi); P.z += Math.sin(fi * Math.PI) * (1.6 + spin[i]);
      Q.slerpQuaternions(qa, B.q, fi);
      const w = Math.sin(fi * Math.PI) * spin[i]; ex.setFromEuler(E.set(t * .5 * w, t * .8 * w, 0)); Q.multiply(ex);
      P.y += Math.sin(t * 1.3 + i) * .025;
      M4.compose(P, Q, S1); mesh.setMatrixAt(i, M4);
    }
    mesh.instanceMatrix.needsUpdate = true;
    const A = BIG[i0], Bq = BIG[i0 + 1], k = ease(clamp(f * 1.2));
    bigWrap.position.set(A[0] + (Bq[0] - A[0]) * k, A[1] + (Bq[1] - A[1]) * k + Math.sin(t * 1.1) * .08, A[2] + (Bq[2] - A[2]) * k);
    bigWrap.scale.setScalar(A[3] + (Bq[3] - A[3]) * k);
    bigWrap.rotation.x = A[4] + (Bq[4] - A[4]) * k;
    bigSpin.rotation.y = RM ? .4 : t * .45 + Math.sin(t * .7) * .3;
    world.rotation.x = -.12 + (sv > .5 && sv < 1.5 ? .32 : sv > 2.5 ? .18 : 0);
    world.rotation.y = sv > 1.5 && sv < 2.5 ? t * .2 : (sv > 2.5 ? -.3 : 0);
    dust.rotation.y = t * .01; dust.position.y = Math.sin(t * .2) * .2;
  });
}

/* ---------- máquina del tiempo (pilas de monedas 3D) ---------- */
const tm = { m: $("#tm-m"), r: $("#tm-r"), y: $("#tm-y") }, viz = $("#tm-viz");
let tmChart = null;
function calcTM() {
  if (!viz) return;
  const m = +tm.m.value, r = +tm.r.value / 100 / 12, Y = +tm.y.value;
  $("#tm-mo").textContent = eur(m); $("#tm-ro").textContent = String(tm.r.value).replace(".", ",") + " %"; $("#tm-yo").textContent = Y + " años";
  const fv = n => r ? m * ((Math.pow(1 + r, n) - 1) / r) : m * n;
  const cols = []; for (let y = 5; y <= Y; y += 5) cols.push({ y, tot: fv(y * 12), ap: m * y * 12 });
  const max = Math.max(...cols.map(c => c.tot));
  if (!tmChart) {
    if (viz.children.length !== cols.length) viz.innerHTML = cols.map(c => `<div class="tm-col"><em></em><div class="i"></div><div class="a"></div><small>${c.y}a</small></div>`).join("");
    $$(".tm-col", viz).forEach((el, i) => { const c = cols[i]; el.querySelector(".a").style.height = (c.ap / max * 92) + "%"; el.querySelector(".i").style.height = ((c.tot - c.ap) / max * 92) + "%"; const em = el.querySelector("em"); em.textContent = short(c.tot); em.style.bottom = (c.tot / max * 92) + "%"; });
  } else tmChart.set(cols.map(c => c.y + " años"), [{ name: "Aportado", values: cols.map(c => c.ap), mat: MAT.chrome }, { name: "Intereses", values: cols.map(c => c.tot - c.ap), mat: MAT.copper }], { fmt: short });
  const last = cols[cols.length - 1];
  $("#tm-tot").textContent = eur(last.tot); $("#tm-ap").textContent = eur(last.ap); $("#tm-in").textContent = eur(last.tot - last.ap);
}
Object.values(tm).forEach(i => i && i.addEventListener("input", calcTM)); calcTM();

/* ---------- manifiesto palabra a palabra ---------- */
const mani = $("#mani"); let maniW = [];
if (mani) { mani.innerHTML = mani.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(" "); maniW = $$(".w", mani); }
function updMani() { if (!mani) return; const r = mani.getBoundingClientRect(); const p = clamp((innerHeight * .85 - r.top) / (r.height + innerHeight * .35)); const k = Math.round(p * maniW.length); maniW.forEach((w, i) => w.classList.toggle("on", i < k || RM)); }

/* ---------- ruta horizontal ---------- */
const route = $("#ruta"), track = $(".route-track");
function sizeRoute() { if (!route) return; if (innerWidth <= 800) { route.style.height = ""; return; } route.style.height = (track.scrollWidth - innerWidth + innerHeight * 1.15) + "px"; }
function updRoute() { if (!route || innerWidth <= 800) return; const p = progressOf(route); track.style.transform = `translate3d(${-p * Math.max(0, track.scrollWidth - innerWidth)}px,0,0)`; }

/* ---------- inflación ---------- */
const infl = $("#inflacion"), ifv = $("#if-v"), ify = $("#if-y"); let inflV = 1;
function updInfl() { if (!infl) return; const p = progressOf(infl); const y = Math.round(p * 30); const v = 100 / Math.pow(1.03, y); inflV = v / 100; const c = $(".infl-coin"); if (c) c.style.setProperty("--s", (.35 + .65 * Math.sqrt(inflV)).toFixed(3)); ifv.textContent = nf.format(v) + " €"; ify.textContent = y === 0 ? "Hoy" : `En ${y} año${y === 1 ? "" : "s"}`; }
function inflation3D(M) {
  const cv = $("#if-cv"); if (!cv) return; const s = stage(cv, { pos: [0, 0, 8], tilt: .4, exposure: 1.7 }); if (!s) return;
  $(".infl-viz").classList.add("on3d");
  const c = M.coin_hi.clone(true); c.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(c); s.root.add(g);
  const lost = new THREE.InstancedMesh(M.coinGeo, MAT.copper, 30); s.root.add(lost); const D = new THREE.Object3D();
  let sc = 1;
  s.on(t => {
    sc += ((.3 + .7 * Math.sqrt(inflV)) * 1.9 - sc) * .12; g.scale.setScalar(sc);
    g.rotation.y = RM ? .3 : Math.sin(t * .6) * .5 + .2; g.rotation.x = Math.sin(t * .4) * .1;
    const n = Math.round((1 - inflV) * 30);
    for (let i = 0; i < 30; i++) { const a = i * 2.4, life = (t * .25 + i * .137) % 1; D.position.set(Math.cos(a) * (1 + life * 3), -life * 3.5 + 1, Math.sin(a) * (1 + life * 2) - 1); D.rotation.set(t + i, i, t * .7); D.scale.setScalar(i < n ? .28 * (1 - life * .6) : .0001); D.updateMatrix(); lost.setMatrixAt(i, D.matrix); }
    lost.instanceMatrix.needsUpdate = true;
  });
}

/* ---------- carrusel de simuladores ---------- */
const ITEMS = [
  { id: "compuesto", key: "stairs", label: "Interés compuesto", d: "Cuánto puede crecer tu ahorro con aportaciones periódicas." },
  { id: "inflacion", key: "tag", label: "Inflación", d: "Lo que pierde tu dinero parado con los años." },
  { id: "hipoteca", key: "house", label: "Hipoteca", d: "Cuota mensual, intereses totales y cuadro de amortización." },
  { id: "emergencia", key: "safe", label: "Fondo de emergencia", d: "Tu colchón ideal según tus gastos y tu situación." },
  { id: "presupuesto", key: "pie", label: "Presupuesto 50/30/20", d: "Reparte tu sueldo en necesidades, deseos y ahorro." },
  { id: "deuda", key: "chain", label: "Salir de deudas", d: "Cuánto tardas en liquidar una deuda y cuánto te cuesta." }];
function carousel(M) {
  const cv = $("#hsel"); if (!cv) return; const s = stage(cv, { pos: [0, 2.4, 11.5], target: [0, .1, 0], tilt: .15 }); if (!s) return;
  $(".home-sel").classList.add("on3d");
  const car = new Carousel3D(s, M, ITEMS, (i, user, same) => { const it = ITEMS[i]; $("#hs-t").textContent = it.label; $("#hs-d").textContent = it.d; $("#hs-a").href = "herramientas.html#" + it.id; if (user && same) location.href = "herramientas.html#" + it.id; });
  $$(".home-sel .sel-arrow").forEach(b => b.addEventListener("click", () => car.select(car.idx + +b.dataset.dir, true)));
}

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

/* ---------- scroll ---------- */
const onScroll = () => { updStory(); updMani(); updRoute(); updInfl(); };
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", () => { sizeRoute(); onScroll(); });
sizeRoute(); onScroll();
addEventListener("load", () => { sizeRoute(); onScroll(); window.ScrollTrigger && ScrollTrigger.refresh(); });

/* ---------- arranque 3D ---------- */
models().then(M => {
  hero(M); inflation3D(M); carousel(M);
  const tcv = $("#tm-cv");
  if (tcv) { const s = stage(tcv, { pos: [0, 3.4, 10], target: [0, 1.5, 0], tilt: .35 }); if (s) { tmChart = new Bars3D(s, M, { coins: true }); $(".tm-viz").classList.add("on3d"); calcTM(); } }
}).catch(e => { console.warn("3D no disponible", e); document.documentElement.classList.add("no-webgl"); });
