/* CAPITALIA — selector de simuladores: carrusel 3D con renders de Blender flotando */
(() => {
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
document.querySelectorAll("[data-cr]").forEach(cr => {
  const mode = cr.dataset.cr, items = [...cr.querySelectorAll(".cr-it")], N = items.length;
  const stage = cr.querySelector(".cr-stage"), nEl = cr.querySelector(".cr-n"), dEl = cr.querySelector(".cr-d"), go = cr.querySelector(".cr-go");
  const DESC = { compuesto: "Cuánto puede crecer tu ahorro con aportaciones periódicas y el paso del tiempo.", inflacion: "Lo que pierde tu dinero parado: poder de compra año a año.", hipoteca: "Cuota mensual, intereses totales y cuadro de amortización.", emergencia: "Tu colchón ideal según tus gastos y cuánto tardarás en reunirlo.", presupuesto: "Reparte tu sueldo en necesidades, deseos y ahorro.", deuda: "Cuánto tardas en liquidar una deuda y lo que te cuesta en intereses." };
  let idx = 0, pos = 0, vel = 0, drag = null, moved = 0, wheeling = false, wt = 0;
  const step = Math.PI * 2 / N;
  function info() {
    const it = items[idx], id = it.dataset.id;
    nEl.textContent = String(idx + 1).padStart(2, "0") + " / " + String(N).padStart(2, "0");
    dEl.textContent = DESC[id] || ""; go.href = it.getAttribute("href");
    items.forEach((x, i) => { x.classList.toggle("on", i === idx); x.setAttribute("aria-current", i === idx ? "true" : "false"); x.tabIndex = i === idx ? 0 : -1; });
  }
  function select(i, user) {
    idx = ((i % N) + N) % N; info(); kick();
    if (user && mode === "tools" && window.CAPshow) CAPshow(items[idx].dataset.id, { from: "car" });
  }
  function layout() {
    const W = stage.clientWidth, R = Math.min(W * .36, 460);
    items.forEach((el, i) => {
      let a = (i - pos) * step; a = Math.atan2(Math.sin(a), Math.cos(a));
      const z = Math.cos(a), x = Math.sin(a) * R, depth = (z + 1) / 2;
      const s = .42 + depth * .58;
      el.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), -50%, 0) scale(${s.toFixed(3)})`;
      el.style.zIndex = String(Math.round(depth * 100));
      el.style.opacity = Math.min(1, depth * 1.7).toFixed(2); el.classList.toggle("back", depth < .6);
    });
  }
  let last = performance.now(), running = false, lastPos = NaN;
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    let settled = false;
    if (!drag && !wheeling) {
      let d = idx - pos; d -= Math.round(d / N) * N;
      if (Math.abs(d) < .0005) { pos += d; settled = true; } else pos += d * (RM ? 1 : 1 - Math.pow(.002, dt));
    }
    if (pos !== lastPos) { layout(); lastPos = pos; }
    if (settled) running = false; else requestAnimationFrame(loop);
  }
  function kick() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
  /* interacción */
  stage.addEventListener("dragstart", e => e.preventDefault());
  stage.addEventListener("pointerdown", e => { drag = { x: e.clientX, p: pos }; moved = 0; stage.setPointerCapture(e.pointerId); kick(); });
  stage.addEventListener("pointermove", e => { if (!drag) return; const dx = e.clientX - drag.x, now = performance.now(); moved = Math.max(moved, Math.abs(dx)); const np = drag.p - dx / (stage.clientWidth * .45); if (drag.t) vel = vel * .6 + (np - pos) / Math.max(8, now - drag.t) * 1000 * .4; drag.t = now; pos = np; });
  stage.addEventListener("pointerup", e => { if (!drag) return; drag = null; if (moved > 6) { select(Math.round(pos + Math.max(-2, Math.min(2, vel * .18))), true); } vel = 0; });
  stage.addEventListener("pointercancel", () => { drag = null; select(Math.round(pos), false); });
  items.forEach((el, i) => el.addEventListener("click", e => {
    if (moved > 6) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (i !== idx) { e.preventDefault(); e.stopImmediatePropagation(); select(i, true); return; }
    if (mode === "tools") { e.preventDefault(); e.stopImmediatePropagation(); if (window.CAPshow) CAPshow(el.dataset.id, { from: "car", scroll: true }); }
  }, true));
  cr.addEventListener("wheel", e => {
    const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) * .8 ? e.deltaX : e.shiftKey ? e.deltaY : 0;
    if (!dx) return;
    e.preventDefault(); wheeling = true;
    pos += (e.deltaMode === 1 ? dx * 16 : dx) / Math.min(stage.clientWidth * .35, 420); kick();
    clearTimeout(wt); wt = setTimeout(() => { wheeling = false; select(Math.round(pos), true); }, 130);
  }, { passive: false });
  cr.querySelectorAll(".sel-arrow").forEach(b => b.addEventListener("click", () => select(idx + +b.dataset.dir, true)));
  cr.addEventListener("keydown", e => { if (e.key === "ArrowRight") { select(idx + 1, true); items[idx].focus(); } if (e.key === "ArrowLeft") { select(idx - 1, true); items[idx].focus(); } });
  if (mode === "tools") {
    go.addEventListener("click", e => { e.preventDefault(); e.stopImmediatePropagation(); if (window.CAPshow) CAPshow(items[idx].dataset.id, { from: "car", scroll: true }); }, true);
    addEventListener("captool", e => { if (e.detail.from === "car") return; const i = items.findIndex(x => x.dataset.id === e.detail.id); if (i >= 0 && i !== idx) select(i, false); });
    const i0 = items.findIndex(x => x.dataset.id === window.CAPTOOL); if (i0 > 0) { idx = i0; pos = i0; }
  }
  info(); layout(); addEventListener("resize", () => { lastPos = NaN; kick(); });
});
})();
