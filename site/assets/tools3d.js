/* CAPITALIA — herramientas en 3D: selector y gráficos */
import { stage, models, MAT, Bars3D, Donut3D, Jar3D, short } from "./kit3d.js";
const $ = s => document.querySelector(s);
const ITEMS = [
  { id: "compuesto", key: "stairs", label: "Interés compuesto", d: "Cuánto puede crecer tu ahorro con aportaciones periódicas y el paso del tiempo." },
  { id: "inflacion", key: "tag", label: "Inflación", d: "Lo que pierde tu dinero parado: poder de compra año a año." },
  { id: "hipoteca", key: "house", label: "Hipoteca", d: "Cuota mensual, intereses totales y cuadro de amortización." },
  { id: "emergencia", key: "safe", label: "Fondo de emergencia", d: "Tu colchón ideal según tus gastos y cuánto tardarás en reunirlo." },
  { id: "presupuesto", key: "pie", label: "Presupuesto 50/30/20", d: "Reparte tu sueldo en necesidades, deseos y ahorro." },
  { id: "deuda", key: "chain", label: "Salir de deudas", d: "Cuánto tardas en liquidar una deuda y lo que te cuesta en intereses." },
];
const M = await models().catch(() => null);
if (!M) document.documentElement.classList.add("no3d");
if (M) {
  document.documentElement.classList.add("has3d");
  /* gráficos */
  const charts = {};
  const mats = d => d.series.map(se => ({ ...se, mat: MAT[se.mat] || MAT.white }));
  function render(id) {
    const d = (window.CAPDATA || {})[id], host = document.getElementById(id); if (!d || !host) return;
    if (!charts[id] && (host.closest(".tool") || {}).id !== (window.CAPTOOL || "compuesto")) return; /* un contexto 3D solo cuando el simulador está a la vista */
    if (!charts[id]) {
      const cv = host.querySelector("canvas"); if (!cv) return;
      const type = d.type === "none" ? "bars" : d.type;
      const s = stage(cv, type === "donut" ? { pos: [-2.5, 6.5, 7], target: [0, .2, 0], tilt: .25 } : type === "jar" ? { pos: [-3, 3.2, 8.5], target: [0, -.2, 0], tilt: .25 } : { pos: [-4.6, 5.2, 9.2], target: [0, 1.5, 0], tilt: .3 });
      if (!s) return;
      host.classList.add("on3d");
      charts[id] = type === "donut" ? new Donut3D(s) : type === "jar" ? new Jar3D(s, M) : new Bars3D(s, M, { coins: !!d.coins });
    }
    const c = charts[id];
    host.classList.toggle("off3d", d.type === "none");
    if (d.type === "bars") c.set(d.labels.map(String).map(l => l.length < 3 ? l + "a" : l), mats(d), { every: d.every, fmt: short });
    else if (d.type === "donut") c.set(d.parts.map(p => ({ ...p, mat: MAT[p.mat] })));
    else if (d.type === "jar") c.set(d.fill);
  }
  addEventListener("capdata", e => render(e.detail));
  addEventListener("captool", () => Object.keys(window.CAPDATA || {}).forEach(render));
  Object.keys(window.CAPDATA || {}).forEach(render);
}
