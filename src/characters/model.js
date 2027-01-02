// The fighter model, shadows and bone lookup
// ---------- Characters ----------

let MODEL = null;
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.3, '#fffa'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const ringGeo = new THREE.RingGeometry(.55, .75, 32).rotateX(-Math.PI / 2);
// soft contact shadow under each fighter: grounds them on every floor, shrinks and fades as they leave the ground
const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.45, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const blobGeo = new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2);
function blobTick(f) {
  const b = f.body; if (!b.blob) { b.blob = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: .5, polygonOffset: true, polygonOffsetFactor: -2 })); b.blob.renderOrder = 2; scene.add(b.blob); }
  const fl = f.floor || 0, h = Math.max(0, f.pos.y - fl), on = f.alive && f.burrow <= 0 && b.g.visible;
  b.blob.visible = on && h < 9; if (!b.blob.visible) return;
  const k = 1 / (1 + h * .35), sp = f.hv ? Math.hypot(f.hv.x, f.hv.z) : 0, st = Math.min(.42, sp * .036) * k, lk = f.landT > 0 ? (f.landK || 0) * Math.min(1, f.landT / (f.landMax || .16)) : 0, base = (.8 + .4 * k) * (f.boss ? 1.4 : 1) * (1 + lk * .35);
  if (sp > .6) { const ty = Math.atan2(f.hv.x, f.hv.z); let d = ty - b.blob.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); b.blob.rotation.y += d * Math.min(1, (f._dtA || .016) * 12); }
  const fx = Math.sin(b.blob.rotation.y), fz = Math.cos(b.blob.rotation.y); b.blob.position.set(f.pos.x + fx * st * .22, fl + .025, f.pos.z + fz * st * .22); b._bx = b.blob.position.x; b._bz = b.blob.position.z; b.blob.scale.set(base * (1 - st * .28), 1, base * (1 + st)); b.blob.material.opacity = .5 * k * (1 + lk * .3); // the contact shadow stretches out along the run and leans with the body, and spreads and darkens for a moment as the knees take a landing
}
function findBone(root, end) { let b = null; root.traverse(o => { if (!b && o.isBone && o.name.endsWith(end)) b = o; }); return b; }
