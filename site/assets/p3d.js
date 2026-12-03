/* CAPITALIA — objeto 3D de cabecera (lecciones y páginas interiores) */
import { stage, models, thing, RM } from "./kit3d.js";
const cvs = [...document.querySelectorAll("canvas[data-3d]")];
if (cvs.length) {
  const M = await models().catch(() => null);
  if (M) cvs.forEach(cv => {
    const s = stage(cv, { pos: [0, .6, 7.2], target: [0, 0, 0], tilt: .5 }); if (!s) return;
    const o = thing(M, cv.dataset["3d"]); o.scale.multiplyScalar(1.25); const g = new s.THREE.Group(); g.add(o); s.root.add(g);
    g.rotation.set(.25, -.5, 0);
    s.on(t => { if (RM) return; g.rotation.y = -.5 + t * .35; g.position.y = Math.sin(t * 1.2) * .12; const p = Math.min(1, scrollY / innerHeight); g.position.x = p * .8; s.cam.position.z = 7.2 + p * 2; });
  });
}
