/* CAPITALIA — calculadoras (todo se calcula en el navegador) */
(() => {
const $ = id => document.getElementById(id);
const nf = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0, useGrouping: "always" });
const eur = n => nf.format(Math.round(n)) + " €";
const pct = v => String(v).replace(".", ",") + " %";
const v = id => +$(id).value;
const C = { coral: "#FF5A36", white: "#FFFFFF", mist: "#C3C9FA", cobalt: "#3D58F2", peach: "#FFB49F" };

/* gráfico de barras apiladas en SVG: series = [{color, values[]}], labels[] */
window.CAPDATA = window.CAPDATA || {};
const emit = (id, d) => { window.CAPDATA[id] = d; dispatchEvent(new CustomEvent("capdata", { detail: id })); };
function bars(host, labels, series, { every = 1, mats, coins = false } = {}) {
  emit(host.id, { type: "bars", labels, series: series.map((se, i) => ({ name: se.name, values: se.values, mat: (mats || [])[i] || "white" })), every, coins });
  const el = host.querySelector(".fb") || host;
  const W = 600, H = 220, pad = 24, n = labels.length, bw = (W - pad) / n;
  const tot = labels.map((_, i) => series.reduce((s, se) => s + Math.max(0, se.values[i]), 0));
  const max = Math.max(...tot, 1);
  let out = `<svg viewBox="0 0 ${W} ${H + 20}" preserveAspectRatio="none" aria-hidden="true">`;
  for (let k = 0; k <= 3; k++) { const y = H - (H - 10) * k / 3; out += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="#23264A"/>`; }
  labels.forEach((lab, i) => {
    let y = H; const x = pad / 2 + i * bw + bw * .12, w = bw * .76;
    series.forEach(se => { const h = Math.max(0, se.values[i]) / max * (H - 10); y -= h; out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${se.color}" rx="2"/>`; });
    if (i % every === 0 || i === n - 1) out += `<text x="${(x + w / 2).toFixed(1)}" y="${H + 16}" text-anchor="middle">${lab}</text>`;
  });
  el.innerHTML = out + "</svg>";
}
/* frase que explica el resultado, debajo de la cifra grande */
function sum(tool, html) {
  const r = document.querySelector("#" + tool + " .tool-r"); if (!r) return;
  let el = r.querySelector(".tool-sum"); if (!el) { el = document.createElement("p"); el.className = "tool-sum"; el.setAttribute("aria-live", "polite"); const ref = r.querySelector(".chart") || r.querySelector(".note"); r.insertBefore(el, ref); }
  el.innerHTML = html;
}
/* la cifra principal cuenta hasta su nuevo valor */
const RMq = matchMedia("(prefers-reduced-motion: reduce)").matches;
function countTo(el, val, fmt) {
  if (!el) return; const from = el._v == null ? val : el._v; el._v = val;
  if (RMq || from === val) { el.textContent = fmt(val); return; }
  cancelAnimationFrame(el._raf); const t0 = performance.now(), D = 420;
  const step = now => { const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (val - from) * e); if (k < 1) el._raf = requestAnimationFrame(step); };
  el._raf = requestAnimationFrame(step);
}
const outs = ids => ids.forEach(([id, f]) => { const o = $(id + "-o"); if (o) o.textContent = f(v(id)); });

/* 1 · interés compuesto */
function compuesto() {
  outs([["c-ini", eur], ["c-mes", eur], ["c-tasa", pct], ["c-anos", x => x + " años"]]);
  const P = v("c-ini"), m = v("c-mes"), r = v("c-tasa") / 100 / 12, Y = v("c-anos");
  const fv = n => r ? P * Math.pow(1 + r, n) + m * ((Math.pow(1 + r, n) - 1) / r) : P + m * n;
  const tot = fv(Y * 12), ap = P + m * Y * 12;
  countTo($("c-res"), tot, eur); $("c-ap").textContent = eur(ap); $("c-in").textContent = eur(tot - ap);
  const sh = tot > 0 ? Math.round((tot - ap) / tot * 100) : 0;
  sum("compuesto", `En <b>${Y} años</b> habrás puesto <b>${eur(ap)}</b> de tu bolsillo; el resto, <b>${eur(tot - ap)}</b> (${sh} % del total), lo pone el interés compuesto. Si empiezas 5 años más tarde, acabarías con <b>${eur(Y > 5 ? fv((Y - 5) * 12) : P)}</b>.`);
  const L = [], A = [], I = []; for (let y = 1; y <= Y; y++) { const t = fv(y * 12), a = P + m * y * 12; L.push(y); A.push(a); I.push(t - a); }
  bars($("c-chart"), L, [{ name: "Aportado", color: C.white, values: A }, { name: "Intereses", color: C.coral, values: I }], { every: Math.ceil(Y / 8), mats: ["chrome", "copper"], coins: true });
}
/* 2 · inflación */
function inflacion() {
  outs([["i-cap", eur], ["i-inf", pct], ["i-anos", x => x + " años"]]);
  const K = v("i-cap"), f = v("i-inf") / 100, Y = v("i-anos");
  const real = K / Math.pow(1 + f, Y);
  countTo($("i-res"), real, eur); $("i-loss").textContent = eur(K - real); $("i-need").textContent = eur(K * Math.pow(1 + f, Y));
  const half = f > 0 ? Math.ceil(Math.log(2) / Math.log(1 + f)) : 0;
  sum("inflacion", `Tus <b>${eur(K)}</b> seguirán siendo ${eur(K)} en la cuenta, pero dentro de ${Y} años solo comprarán lo que hoy <b>${eur(real)}</b>.${half ? ` Con un ${pct(v("i-inf"))} anual, el dinero parado pierde la mitad de su valor en unos <b>${half} años</b>.` : ""}`);
  const L = [], R = [], P = []; for (let y = 0; y <= Y; y++) { const r = K / Math.pow(1 + f, y); L.push(y); R.push(r); P.push(K - r); }
  bars($("i-chart"), L, [{ name: "Poder de compra", color: C.white, values: R }, { name: "Perdido", color: "rgba(255,90,54,.35)", values: P }], { every: Math.ceil(Y / 8), mats: ["white", "coralGhost"] });
}
/* 3 · hipoteca (sistema francés) */
function hipoteca() {
  outs([["h-cap", eur], ["h-tipo", x => pct(x.toFixed(2))], ["h-anos", x => x + " años"]]);
  const K = v("h-cap"), i = v("h-tipo") / 100 / 12, n = v("h-anos") * 12;
  const q = i ? K * i / (1 - Math.pow(1 + i, -n)) : K / n;
  countTo($("h-res"), q, eur); $("h-int").textContent = eur(q * n - K); $("h-tot").textContent = eur(q * n);
  const i2 = (v("h-tipo") + 1) / 100 / 12, q2 = K * i2 / (1 - Math.pow(1 + i2, -n));
  sum("hipoteca", `Por cada euro que te prestan devolverás <b>${(q * n / K).toFixed(2).replace(".", ",")} €</b>. Si el tipo fuera un punto más alto, pagarías <b>${eur(q2 - q)} más al mes</b> (${eur((q2 - q) * n)} en total).`);
  let pend = K; const L = [], Int = [], Cap = []; let rows = "";
  for (let y = 1; y <= n / 12; y++) { let ia = 0, ca = 0; for (let k = 0; k < 12; k++) { const it = pend * i, ct = q - it; ia += it; ca += ct; pend -= ct; } pend = Math.max(0, pend); L.push(y); Int.push(ia); Cap.push(ca); rows += `<tr><td>${y}</td><td class="n">${eur(q * 12)}</td><td class="n">${eur(ia)}</td><td class="n">${eur(ca)}</td><td class="n">${eur(pend)}</td></tr>`; }
  $("h-tab").innerHTML = rows;
  bars($("h-chart"), L, [{ name: "Capital", color: C.white, values: Cap }, { name: "Intereses", color: C.coral, values: Int }], { every: Math.ceil(L.length / 8), mats: ["white", "coral"] });
}
/* 4 · fondo de emergencia */
function emergencia() {
  outs([["e-gas", eur], ["e-mes", x => x + " meses"], ["e-aho", eur], ["e-ya", eur]]);
  const obj = v("e-gas") * v("e-mes"), ya = v("e-ya"), falta = Math.max(0, obj - ya), m = Math.ceil(falta / v("e-aho"));
  countTo($("e-res"), obj, eur); $("e-falta").textContent = eur(falta);
  sum("emergencia", falta === 0 ? `Ya cubres <b>${v("e-mes")} meses</b> de gastos esenciales. A partir de aquí, lo que ahorres puede ir a objetivos a más largo plazo.` : `Ahora mismo cubres <b>${(ya / v("e-gas")).toFixed(1).replace(".", ",")} meses</b> de gastos. Ahorrando ${eur(v("e-aho"))} al mes llegarás a tu colchón; con ${eur(v("e-aho") + 50)} lo harías en <b>${Math.ceil(falta / (v("e-aho") + 50))} meses</b>.`);
  $("e-t").textContent = falta === 0 ? "¡ya lo tienes!" : m < 12 ? `${m} mes${m === 1 ? "" : "es"}` : `${Math.floor(m / 12)} año${m >= 24 ? "s" : ""}${m % 12 ? " y " + (m % 12) + " mes" + (m % 12 === 1 ? "" : "es") : ""}`;
  $("e-bar").style.width = Math.min(100, ya / obj * 100) + "%";
  emit("e-chart", { type: "jar", fill: Math.min(1, ya / obj) });
}
/* 5 · presupuesto 50/30/20 */
function presupuesto() {
  let nec = v("p-nec"), aho = v("p-aho");
  if (nec + aho > 95) { aho = 95 - nec; $("p-aho").value = aho; $("p-aho").dispatchEvent(new Event("input")); return; }
  const ing = v("p-ing"), des = 100 - nec - aho;
  outs([["p-ing", eur], ["p-nec", x => x + " %"], ["p-aho", x => x + " %"]]);
  const parts = [["Necesidades", nec, C.white], ["Deseos", des, C.mist], ["Ahorro", aho, C.coral]];
  let a = -Math.PI / 2, svg = "";
  parts.forEach(([, p, col]) => { const b = a + p / 100 * Math.PI * 2; const big = b - a > Math.PI ? 1 : 0; const x1 = 100 + 90 * Math.cos(a), y1 = 100 + 90 * Math.sin(a), x2 = 100 + 90 * Math.cos(b), y2 = 100 + 90 * Math.sin(b); svg += `<path d="M100 100L${x1.toFixed(2)} ${y1.toFixed(2)}A90 90 0 ${big} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}Z" fill="${col}"/>`; a = b; });
  emit("p-chart", { type: "donut", parts: parts.map(([n, p, col], i) => ({ label: n, v: p, mat: ["white", "mist", "coral"][i] })) });
  $("p-pie").innerHTML = svg + `<circle cx="100" cy="100" r="44" fill="#07081A"/>`;
  sum("presupuesto", `Con <b>${eur(ing)}</b> al mes: <b>${eur(ing * nec / 100)}</b> para lo imprescindible, <b>${eur(ing * des / 100)}</b> para tus caprichos y <b>${eur(ing * aho / 100)}</b> para tu yo del futuro: <b>${eur(ing * aho / 100 * 12)}</b> al año.`);
  $("p-kv").innerHTML = parts.map(([n, p, col]) => `<div><span><i style="background:${col}"></i>${n} · ${p} %</span><b>${eur(ing * p / 100)}</b></div>`).join("");
}
/* 6 · deudas */
function deuda() {
  outs([["d-cap", eur], ["d-tae", pct], ["d-cuota", eur]]);
  let s = v("d-cap"); const i = v("d-tae") / 100 / 12, q = v("d-cuota");
  if (q <= s * i) { $("d-res").textContent = "Nunca"; $("d-int").textContent = "∞"; $("d-tot").textContent = "∞"; emit("d-chart", { type: "none" }); sum("deuda", `Con esta cuota la deuda <b>crece cada mes</b>. Necesitas pagar más de <b>${eur(s * i)}</b> al mes solo para que deje de crecer.`); $("d-chart").querySelector(".fb").innerHTML = `<p style="color:#FFB49F;margin:0">La cuota (${eur(q)}) no cubre ni los intereses del primer mes (${eur(s * i)}). Sube la cuota o negocia el tipo.</p>`; return; }
  let n = 0, int = 0; const L = [], Sd = [];
  while (s > 0.005 && n < 1200) { const it = s * i; int += it; s = s + it - q; n++; if (n % 12 === 0 || s <= 0) { L.push(Math.ceil(n / 12)); Sd.push(Math.max(0, s)); } }
  $("d-res").textContent = n < 12 ? `${n} meses` : `${Math.floor(n / 12)} años${n % 12 ? " y " + (n % 12) + " meses" : ""}`;
  $("d-int").textContent = eur(int); $("d-tot").textContent = eur(v("d-cap") + int);
  { let s2 = v("d-cap"), n2 = 0, int2 = 0; const q2 = q + 50; while (s2 > .005 && n2 < 1200) { const it = s2 * i; int2 += it; s2 = s2 + it - q2; n2++; }
    sum("deuda", `De cada euro que pagas, <b>${Math.round(int / (v("d-cap") + int) * 100)} céntimos</b> son intereses. Si subes la cuota a ${eur(q2)}, terminarías <b>${n - n2} meses antes</b> y te ahorrarías <b>${eur(int - int2)}</b>.`); }
  bars($("d-chart"), ["0", ...L.map(String)], [{ name: "Pendiente", color: C.coral, values: [v("d-cap"), ...Sd] }], { every: Math.ceil(L.length / 8), mats: ["coral"] });
}

const map = { c: compuesto, i: inflacion, h: hipoteca, e: emergencia, p: presupuesto, d: deuda };
document.querySelectorAll(".tool input[type=range]").forEach(r => r.addEventListener("input", () => map[r.id[0]]()));
Object.values(map).forEach(f => f());

/* escenarios rápidos */
const PRESETS = { "c-tasa": [["Prudente", 3], ["Moderado", 5], ["Ambicioso", 7]], "i-inf": [["Objetivo BCE", 2], ["Media histórica", 3], ["Inflación alta", 6]], "h-tipo": [["Tipo bajo", 2], ["Tipo medio", 3.5], ["Tipo alto", 5]], "d-tae": [["Préstamo personal", 8], ["Tarjeta", 20], ["Revolving", 26]] };
Object.entries(PRESETS).forEach(([id, ps]) => {
  const inp = $(id); if (!inp) return; const box = document.createElement("div"); box.className = "presets";
  box.innerHTML = ps.map(([t, val]) => `<button type="button" data-v="${val}">${t} · ${String(val).replace(".", ",")} %</button>`).join("");
  inp.closest(".field").after(box);
  const mark = () => box.querySelectorAll("button").forEach(b => b.classList.toggle("on", +b.dataset.v === +inp.value));
  box.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; inp.value = b.dataset.v; inp.dispatchEvent(new Event("input", { bubbles: true })); });
  inp.addEventListener("input", mark); mark();
});
/* escribir un valor exacto pulsando sobre la cifra */
document.querySelectorAll(".tool .field output").forEach(o => {
  const inp = $(o.id.slice(0, -2)); if (!inp) return;
  o.tabIndex = 0; o.title = "Pulsa para escribir un valor";
  const edit = () => {
    const f = document.createElement("input"); f.type = "number"; f.className = "num"; f.min = inp.min; f.max = inp.max; f.step = inp.step; f.value = inp.value; f.setAttribute("aria-label", inp.labels[0] ? inp.labels[0].firstChild.textContent.trim() : "Valor");
    o.hidden = true; o.after(f); f.focus(); f.select();
    let fin = false; const done = ok => { if (fin) return; fin = true; if (ok && f.value !== "") { inp.value = Math.min(+inp.max, Math.max(+inp.min, +f.value)); inp.dispatchEvent(new Event("input", { bubbles: true })); } f.remove(); o.hidden = false; };
    f.addEventListener("keydown", e => { if (e.key === "Enter") done(true); if (e.key === "Escape") done(false); });
    f.addEventListener("blur", () => done(true));
  };
  o.addEventListener("click", edit); o.addEventListener("keydown", e => { if (e.key === "Enter") edit(); });
});
/* selector de objetos: compacto cuando queda fijo arriba */
const tnav = document.querySelector(".tool-nav"), calcMark = $("calc");
if (tnav && calcMark) new IntersectionObserver(es => tnav.classList.toggle("mini", !es[0].isIntersecting && es[0].boundingClientRect.top < 0)).observe(calcMark);

/* carril lateral: los seis simuladores en fila; se cambia deslizando (trackpad, dedo o arrastrando con el ratón) */
const links = [...document.querySelectorAll(".tool-nav a")], tools = [...document.querySelectorAll(".tool")];
const track = $("tool-track");
const IDS = tools.map(t => t.id);
const H0 = location.hash.slice(1);
const RMt = matchMedia("(prefers-reduced-motion: reduce)").matches;
let curId = "";
function mark(id, from) {
  if (id === curId) return; curId = id;
  links.forEach(a => { const on = a.getAttribute("href") === "#" + id; a.classList.toggle("on", on); a.setAttribute("aria-current", on ? "true" : "false"); if (on && tnav) { const r = a.getBoundingClientRect(), n = tnav.getBoundingClientRect(); if (r.left < n.left || r.right > n.right) tnav.scrollTo({ left: a.offsetLeft - n.width / 2 + r.width / 2, behavior: "smooth" }); } });
  tools.forEach(t => t.setAttribute("aria-hidden", t.id === id ? "false" : "true"));
  tools.forEach(t => t.inert = t.id !== id);
  if (location.hash !== "#" + id && (H0 || from)) history.replaceState(null, "", "#" + id);
  window.CAPTOOL = id;
  fit();
  dispatchEvent(new CustomEvent("captool", { detail: { id, from } }));
}
/* el carril toma la altura del simulador visible */
function fit() { const t = $(curId); if (t && track) track.style.height = t.offsetHeight + "px"; }
if (window.ResizeObserver) new ResizeObserver(fit).observe(document.body);
function show(id, { scroll = false, from = "" } = {}) {
  if (!IDS.includes(id)) id = IDS[0];
  const i = IDS.indexOf(id);
  if (track) track.scrollTo({ left: i * track.clientWidth, behavior: from && !RMt ? "smooth" : "auto" });
  mark(id, from);
  if (scroll && window.CAP && CAP.scrollTo) CAP.scrollTo("#calc", 0);
}
if (track) {
  let st = 0;
  track.addEventListener("scroll", () => { cancelAnimationFrame(st); st = requestAnimationFrame(() => { const i = Math.round(track.scrollLeft / track.clientWidth); if (IDS[i]) mark(IDS[i], "swipe"); }); }, { passive: true });
  // arrastrar con el ratón (en táctil y trackpad el deslizamiento es nativo)
  let drag = null;
  track.addEventListener("pointerdown", e => {
    if (e.pointerType !== "mouse" || e.button !== 0 || e.target.closest("input,button,a,select,summary,output,label,.num,table")) return;
    drag = { x: e.clientX, l: track.scrollLeft, moved: 0 };
  });
  addEventListener("pointermove", e => {
    if (!drag) return; const dx = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(dx));
    if (drag.moved > 6) { track.classList.add("dragging"); track.scrollLeft = drag.l - dx; }
  });
  addEventListener("pointerup", e => {
    if (!drag) return; const d = drag; drag = null; if (d.moved <= 6) return;
    const w = track.clientWidth, dx = e.clientX - d.x; let i = Math.round(d.l / w); if (Math.abs(dx) > w * .12) i += dx < 0 ? 1 : -1;
    i = Math.max(0, Math.min(IDS.length - 1, i)); track.classList.remove("dragging"); show(IDS[i], { from: "swipe" });
  });
  // flechas del selector y del teclado
  document.querySelectorAll(".tn-arr").forEach(b => b.addEventListener("click", () => { const i = Math.max(0, Math.min(IDS.length - 1, IDS.indexOf(curId) + +b.dataset.dir)); show(IDS[i], { from: "nav" }); }));
  track.addEventListener("keydown", e => { if (e.target.closest("input")) return; if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const i = Math.max(0, Math.min(IDS.length - 1, IDS.indexOf(curId) + (e.key === "ArrowRight" ? 1 : -1))); show(IDS[i], { from: "nav" }); } });
  addEventListener("resize", () => { track.scrollTo({ left: IDS.indexOf(curId) * track.clientWidth }); fit(); });
}
window.CAPshow = show;
links.forEach(a => a.addEventListener("click", e => { e.preventDefault(); e.stopImmediatePropagation(); show(a.getAttribute("href").slice(1), { scroll: true, from: "nav" }); }, true));
document.querySelectorAll('a[href="#calc"]').forEach(a => a.addEventListener("click", e => { e.preventDefault(); e.stopImmediatePropagation(); CAP.scrollTo && CAP.scrollTo("#calc", 0); }, true));
addEventListener("hashchange", () => show(location.hash.slice(1), { scroll: true }));
show(H0, { scroll: false });
if (IDS.includes(H0)) setTimeout(() => CAP.scrollTo && CAP.scrollTo("#calc", 0), 700);
})();
