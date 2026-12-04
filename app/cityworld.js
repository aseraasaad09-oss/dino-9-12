// DINOSPEAR world map V01 (9/12) — every city as a little low-poly town on its own land (sea, desert, mountain, snow, forest),
// seen from above at an angle. Buildings, red roofs, trees and roads are made here from simple shapes (no downloads), one
// InstancedMesh per kind so even a phone keeps 60 fps. Shows the armies and plays: tanks driving to war, a siege ring,
// the nuclear bomb, tsunami, sandstorm, earthquake, blizzard, wildfire and the hunger revolt.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const TER = {
  sea: { g: '#7fbf6a', e: '#e9d8a6', w: 1 }, land: { g: '#8cc26b', e: '#6aa84f' }, desert: { g: '#e8c98a', e: '#d4a95f' },
  mountain: { g: '#9aa57a', e: '#7c7f6b' }, snow: { g: '#eef4fb', e: '#c9d6e6' }, forest: { g: '#4f9a4a', e: '#3d7a3a' }
};
let R, scene, cam, ctl, host, clock = new THREE.Clock(), water, cities = {}, fx = [], onPick = null, ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
const tmp = new THREE.Object3D(), col = new THREE.Color();

function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function windowTex() {   // one shared facade texture: rows of lit and dark windows
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#f3ead8'; x.fillRect(0, 0, 64, 128);
  for (let r = 0; r < 8; r++) for (let k = 0; k < 4; k++) { x.fillStyle = Math.random() < 0.25 ? '#fde68a' : '#5b6b82'; x.fillRect(6 + k * 15, 8 + r * 15, 9, 10); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
let WT;
const GEO = {};
function geos() {
  GEO.box = new THREE.BoxGeometry(1, 1, 1); GEO.box.translate(0, 0.5, 0);
  GEO.roof = new THREE.ConeGeometry(0.78, 0.6, 4); GEO.roof.rotateY(Math.PI / 4); GEO.roof.translate(0, 0.3, 0);
  GEO.trunk = new THREE.CylinderGeometry(0.06, 0.08, 0.35, 6); GEO.trunk.translate(0, 0.17, 0);
  GEO.crown = new THREE.IcosahedronGeometry(0.32, 0); GEO.crown.translate(0, 0.55, 0);
  GEO.pine = new THREE.ConeGeometry(0.3, 0.8, 7); GEO.pine.translate(0, 0.6, 0);
  GEO.tank = new THREE.BoxGeometry(0.5, 0.22, 0.34); GEO.tank.translate(0, 0.11, 0);
  GEO.turret = new THREE.CylinderGeometry(0.11, 0.13, 0.12, 8); GEO.turret.translate(0, 0.28, 0);
  GEO.spire = new THREE.ConeGeometry(0.25, 1.1, 8); GEO.spire.translate(0, 0.55, 0);
}
const M = {};
function mats() {
  WT = windowTex();
  M.wall = new THREE.MeshStandardMaterial({ color: '#f1e6d2', roughness: 0.9 });
  M.block = new THREE.MeshStandardMaterial({ map: WT, roughness: 0.8 });
  M.roof = new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.7, flatShading: true });
  M.roof2 = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.7, flatShading: true });
  M.trunk = new THREE.MeshStandardMaterial({ color: '#7c4a2d' });
  M.leaf = new THREE.MeshStandardMaterial({ color: '#4d9f3a', flatShading: true });
  M.pine = new THREE.MeshStandardMaterial({ color: '#2f6b3a', flatShading: true });
  M.road = new THREE.MeshStandardMaterial({ color: '#4b5563', roughness: 1 });
  M.plaza = new THREE.MeshStandardMaterial({ color: '#d6cfc2', roughness: 1 });
  M.tankA = new THREE.MeshStandardMaterial({ color: '#4d5d2a', flatShading: true });
  M.tankB = new THREE.MeshStandardMaterial({ color: '#7f1d1d', flatShading: true });
}

export function init(el, pick) {
  host = el; onPick = pick; geos(); mats();
  R = new THREE.WebGLRenderer({ antialias: true }); R.setPixelRatio(Math.min(2, devicePixelRatio)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; host.appendChild(R.domElement);
  scene = new THREE.Scene(); scene.background = new THREE.Color('#9fd3f0'); scene.fog = new THREE.Fog('#9fd3f0', 60, 140);
  cam = new THREE.PerspectiveCamera(38, 1, 0.5, 400); cam.position.set(0, 46, 52);
  ctl = new OrbitControls(cam, R.domElement); ctl.enableDamping = true; ctl.maxPolarAngle = 1.15; ctl.minPolarAngle = 0.35; ctl.minDistance = 10; ctl.maxDistance = 110; ctl.target.set(0, 0, 0);
  scene.add(new THREE.HemisphereLight('#fff7e6', '#5b7a55', 1.1));
  const sun = new THREE.DirectionalLight('#fff1d6', 2.4); sun.position.set(-30, 50, 20); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 160 }); sun.shadow.bias = -0.0005; scene.add(sun);
  // the sea everywhere, gently moving
  const wg = new THREE.PlaneGeometry(400, 400, 80, 80); wg.rotateX(-Math.PI / 2);
  water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: '#2b8cc4', roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.92 })); water.position.y = -0.35; water.receiveShadow = true; scene.add(water);
  let down = null;
  R.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  R.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    const r = R.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam);
    const hit = ray.intersectObjects(Object.values(cities).map(c => c.land), false)[0]; if (hit && onPick) onPick(hit.object.userData.id);
  });
  const fit = () => { const w = host.clientWidth, h = host.clientHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  addEventListener('resize', fit); fit();
  R.setAnimationLoop(loop);
}

// where city number i sits (10 main cities on an inner ring, the rest outside)
function spot(i) { const ring = i < 10 ? 0 : 1, k = i < 10 ? i : i - 10, n = ring ? Math.max(10, 16) : 10, rad = ring ? 52 : 28, a = k / n * Math.PI * 2 + (ring ? 0.3 : 0); return new THREE.Vector3(Math.cos(a) * rad, 0, Math.sin(a) * rad); }

function town(c, i) {
  const g = new THREE.Group(), r = rng(c.id * 97 + 13), t = TER[c.terrain] || TER.land, P = spot(i); g.position.copy(P);
  // land
  const lg = new THREE.CylinderGeometry(9, 10.5, 1, 9); lg.translate(0, 0.15, 0);
  const pos = lg.attributes.position; for (let k = 0; k < pos.count; k++) if (pos.getY(k) > 0.5) { pos.setX(k, pos.getX(k) * (0.9 + r() * 0.2)); pos.setZ(k, pos.getZ(k) * (0.9 + r() * 0.2)); }
  lg.computeVertexNormals();
  const land = new THREE.Mesh(lg, new THREE.MeshStandardMaterial({ color: t.g, roughness: 1, flatShading: true })); land.receiveShadow = true; land.userData.id = c.id; g.add(land);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(10.6, 11.2, 0.6, 9), new THREE.MeshStandardMaterial({ color: t.e, roughness: 1, flatShading: true })); rim.position.y = -0.3; g.add(rim);
  if (c.terrain === 'mountain') for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(2 + r() * 1.5, 4 + r() * 3, 6), new THREE.MeshStandardMaterial({ color: '#8b8f7a', flatShading: true })); m.position.set(-6 + k * 1.6, 2, -5 + r()); m.castShadow = true; g.add(m); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.3, 6), new THREE.MeshStandardMaterial({ color: '#fff' })); cap.position.set(m.position.x, m.position.y + 1.9 + (m.geometry.parameters.height - 4) / 2, m.position.z); g.add(cap); }
  // roads: a cross and a ring, plaza in the middle
  const road = (w, d, x, z, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), M.road); m.position.set(x, 0.66, z); m.rotation.y = ry || 0; m.receiveShadow = true; g.add(m); };
  road(15, 0.7, 0, 0); road(0.7, 15, 0, 0); road(9, 0.5, 0, 3.6); road(9, 0.5, 0, -3.6); road(0.5, 9, 3.6, 0); road(0.5, 9, -3.6, 0);
  const pl = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.07, 20), M.plaza); pl.position.y = 0.68; g.add(pl);
  // buildings: more players → a bigger town
  const n = Math.min(70, 22 + c.members * 3 + (c.is_main ? 8 : 0)), houses = [], blocks = [];
  for (let k = 0; k < n * 3 && houses.length + blocks.length < n; k++) {
    const x = (r() - 0.5) * 14, z = (r() - 0.5) * 14; if (Math.hypot(x, z) > 7.6 || Math.hypot(x, z) < 1.8) continue;
    if (Math.abs(x) < 0.7 || Math.abs(z) < 0.7 || Math.abs(Math.abs(x) - 3.6) < 0.45 || Math.abs(Math.abs(z) - 3.6) < 0.45) continue;   // not on the roads
    if (houses.concat(blocks).some(b => Math.hypot(b.x - x, b.z - z) < 1.05)) continue;
    const near = Math.hypot(x, z) < 4.2; (near && r() < 0.55 ? blocks : houses).push({ x, z, h: near ? 1.6 + r() * 2.8 : 0.6 + r() * 0.5, w: 0.75 + r() * 0.3, ry: (r() < 0.5 ? 0 : Math.PI / 2) });
  }
  const hm = new THREE.InstancedMesh(GEO.box, M.wall, houses.length), rm = new THREE.InstancedMesh(GEO.roof, M.roof, houses.length), bm = new THREE.InstancedMesh(GEO.box, M.block, blocks.length), br = new THREE.InstancedMesh(GEO.box, M.roof2, blocks.length);
  houses.forEach((b, k) => { tmp.position.set(b.x, 0.68, b.z); tmp.rotation.set(0, b.ry, 0); tmp.scale.set(b.w, b.h, b.w); tmp.updateMatrix(); hm.setMatrixAt(k, tmp.matrix); tmp.position.y = 0.68 + b.h; tmp.scale.set(b.w, 1, b.w); tmp.updateMatrix(); rm.setMatrixAt(k, tmp.matrix); col.set(['#f1e6d2', '#f5d0a9', '#e7e5e4', '#fde68a', '#fecaca'][k % 5]); hm.setColorAt(k, col); col.set(['#c2410c', '#b91c1c', '#9a3412', '#475569'][k % 4]); rm.setColorAt(k, col); });
  blocks.forEach((b, k) => { tmp.position.set(b.x, 0.68, b.z); tmp.rotation.set(0, b.ry, 0); tmp.scale.set(b.w * 1.1, b.h, b.w * 1.1); tmp.updateMatrix(); bm.setMatrixAt(k, tmp.matrix); tmp.position.y = 0.68 + b.h; tmp.scale.set(b.w * 1.15, 0.08, b.w * 1.15); tmp.updateMatrix(); br.setMatrixAt(k, tmp.matrix); });
  [hm, rm, bm, br].forEach(m => { m.castShadow = true; m.receiveShadow = true; g.add(m); });
  // a tower in the middle (town hall)
  const hall = new THREE.Mesh(GEO.box, M.wall); hall.scale.set(1.2, 2.2, 1.2); hall.position.set(0, 0.68, 0); hall.castShadow = true; g.add(hall);
  const sp = new THREE.Mesh(GEO.spire, M.roof); sp.position.set(0, 2.88, 0); sp.castShadow = true; g.add(sp);
  // trees
  const tr = [], pine = c.terrain === 'snow' || c.terrain === 'mountain' || c.terrain === 'forest';
  for (let k = 0; k < (c.terrain === 'forest' ? 70 : c.terrain === 'desert' ? 8 : 34); k++) { const a = r() * 6.28, d = 7.6 + r() * 1.6; tr.push([Math.cos(a) * d, Math.sin(a) * d, 0.7 + r() * 0.6]); }
  const tm = new THREE.InstancedMesh(GEO.trunk, M.trunk, tr.length), cm = new THREE.InstancedMesh(pine ? GEO.pine : GEO.crown, pine ? M.pine : M.leaf, tr.length);
  tr.forEach((p, k) => { tmp.position.set(p[0], 0.65, p[1]); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(p[2]); tmp.updateMatrix(); tm.setMatrixAt(k, tmp.matrix); cm.setMatrixAt(k, tmp.matrix); });
  tm.castShadow = cm.castShadow = true; g.add(tm, cm);
  if (c.terrain === 'snow') { const s = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, 0.02, 9), new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: 0.35 })); s.position.y = 0.7; g.add(s); }
  // the army standing outside the town
  const tanks = Math.min(24, Math.ceil((c.tanks || 0) / 5)), am = new THREE.InstancedMesh(GEO.tank, M.tankA, Math.max(1, tanks)), at = new THREE.InstancedMesh(GEO.turret, M.tankA, Math.max(1, tanks));
  for (let k = 0; k < tanks; k++) { const a = Math.PI * 1.25 + (k - tanks / 2) * 0.12; tmp.position.set(Math.cos(a) * 9.6, 0.62, Math.sin(a) * 9.6); tmp.rotation.set(0, -a, 0); tmp.scale.setScalar(1.3); tmp.updateMatrix(); am.setMatrixAt(k, tmp.matrix); at.setMatrixAt(k, tmp.matrix); }
  am.count = at.count = tanks; g.add(am, at);
  // name sign
  const sign = label(c); sign.position.set(0, 6.5, 0); g.add(sign);
  scene.add(g);
  return { g, land, sign, c };
}
function label(c) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const x = cv.getContext('2d');
  x.fillStyle = 'rgba(15,23,42,.82)'; x.beginPath(); x.roundRect(6, 6, 500, 148, 34); x.fill();
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '800 54px Cairo, system-ui'; x.fillText(c.name, 256, 66);
  x.font = '700 36px Cairo, system-ui'; x.fillStyle = '#fde68a'; x.fillText('⚔️ ' + (c.power || 0) + '  👥 ' + c.members + (c.occupied_by ? '  🏴' : '') + (c.sieged_by ? '  ⛓️' : ''), 256, 124);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(8, 2.5, 1); s.renderOrder = 10; return s;
}

export function setCities(list) {
  const keep = {};
  list.forEach((c, i) => {
    const key = c.id + '|' + c.members + '|' + c.tanks + '|' + c.power + '|' + c.terrain + '|' + !!c.occupied_by + '|' + !!c.sieged_by;
    keep[c.id] = 1;
    if (cities[c.id] && cities[c.id].key === key) return;
    if (cities[c.id]) { scene.remove(cities[c.id].g); dispose(cities[c.id].g); }
    cities[c.id] = town(c, i); cities[c.id].key = key; cities[c.id].i = i;
  });
  Object.keys(cities).forEach(id => { if (!keep[id]) { scene.remove(cities[id].g); dispose(cities[id].g); delete cities[id]; } });
  // sieges: a slow ring of enemy tanks
  fx = fx.filter(f => f.kind !== 'siege' || (f.done = true, false));
  list.forEach(c => { if (c.sieged_by && cities[c.id]) siege(cities[c.id].g.position); });
}
function dispose(o) { o.traverse(x => { if (x.geometry && !Object.values(GEO).includes(x.geometry)) x.geometry.dispose(); if (x.material && x.material.map && x.material.map !== WT) x.material.map.dispose(); }); }
export function focus(id) { const c = cities[id]; if (!c) return; ctl.target.copy(c.g.position); cam.position.set(c.g.position.x, 26, c.g.position.z + 26); }
export function overview() { ctl.target.set(0, 0, 0); cam.position.set(0, 46, 52); }

// ---------- effects ----------
function add(kind, obj, life, upd) { scene.add(obj); fx.push({ kind, obj, t: 0, life, upd }); }
function siege(P) {
  const g = new THREE.Group(); g.position.copy(P);
  for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, t = new THREE.Mesh(GEO.tank, M.tankB), tu = new THREE.Mesh(GEO.turret, M.tankB); const s = new THREE.Group(); s.add(t, tu); s.position.set(Math.cos(a) * 12.5, 0.1, Math.sin(a) * 12.5); s.rotation.y = -a; s.scale.setScalar(1.6); g.add(s); }
  add('siege', g, 1e9, (f, dt) => { g.rotation.y += dt * 0.05; });
}
export function war(fromId, toId) {
  const A = cities[fromId], B = cities[toId]; if (!A || !B) return;
  const a = A.g.position, b = B.g.position, dir = new THREE.Vector3().subVectors(b, a), len = dir.length(); dir.normalize();
  for (let k = 0; k < 10; k++) {
    const t = new THREE.Group(); t.add(new THREE.Mesh(GEO.tank, M.tankA), new THREE.Mesh(GEO.turret, M.tankA)); t.scale.setScalar(1.6);
    const side = (k % 5 - 2) * 0.9, row = Math.floor(k / 5) * 1.4, off = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(side);
    t.lookAt(t.position.clone().add(dir)); t.rotateY(-Math.PI / 2);
    add('tank', t, 9, (f) => { const p = Math.min(1, f.t / 7); t.position.copy(a).addScaledVector(dir, 10 + (len - 20) * p - row).add(off); t.position.y = 0.2; if (p >= 1 && Math.random() < 0.08) boom(B.g.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 12, 0.8, (Math.random() - 0.5) * 12)), 1); });
  }
}
function boom(P, s) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.6 * s, 12, 8), new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true }));
  m.position.copy(P); add('boom', m, 0.7, (f) => { const k = f.t / 0.7; m.scale.setScalar(1 + k * 3); m.material.opacity = 1 - k; m.material.color.set(k < 0.3 ? '#fde68a' : '#f97316'); });
}
export function nuke(toId) {
  const B = cities[toId]; if (!B) return; const P = B.g.position.clone();
  const rocket = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.6, 8), new THREE.MeshStandardMaterial({ color: '#e5e7eb', emissive: '#ef4444', emissiveIntensity: 0.4 }));
  add('rocket', rocket, 2.2, (f) => { const k = Math.min(1, f.t / 2); rocket.position.set(P.x - 40 * (1 - k), 2 + 40 * Math.sin(Math.PI * k) * (1 - k * 0.2), P.z); rocket.rotation.z = -Math.PI / 2 + Math.PI * k * 0.9; if (f.t >= 2 && !f.hit) { f.hit = 1; flash(P); } });
}
function flash(P) {
  const fl = new THREE.PointLight('#fff7cc', 4000, 120); fl.position.set(P.x, 8, P.z); add('fl', fl, 1.5, (f) => { fl.intensity = 4000 * (1 - f.t / 1.5); });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(3, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff7cc', transparent: true })); ball.position.set(P.x, 2, P.z);
  add('ball', ball, 2, (f) => { const k = f.t / 2; ball.scale.setScalar(1 + k * 3); ball.material.opacity = 1 - k; });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.6, 48), new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(P.x, 0.9, P.z);
  add('ring', ring, 2.5, (f) => { const k = f.t / 2.5; ring.scale.setScalar(1 + k * 18); ring.material.opacity = 1 - k; });
  // the mushroom cloud: a stem and a cap made of puffs
  const cloud = new THREE.Group(), pm = new THREE.MeshStandardMaterial({ color: '#a8a29e', roughness: 1, transparent: true, emissive: '#7c2d12', emissiveIntensity: 0.6 });
  for (let k = 0; k < 12; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), pm); s.position.set((Math.random() - 0.5) * 1.2, k * 0.9, (Math.random() - 0.5) * 1.2); s.scale.setScalar(0.9 + k * 0.05); cloud.add(s); }
  for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283, s = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 1), pm); s.position.set(Math.cos(a) * 3.2, 11 + Math.sin(k) * 0.6, Math.sin(a) * 3.2); cloud.add(s); }
  cloud.position.set(P.x, 0.5, P.z);
  add('cloud', cloud, 9, (f) => { const k = Math.min(1, f.t / 3); cloud.scale.set(0.3 + k * 0.9, 0.2 + k, 0.3 + k * 0.9); pm.emissiveIntensity = 0.8 * (1 - f.t / 9); pm.opacity = f.t > 6 ? 1 - (f.t - 6) / 3 : 1; cloud.rotation.y += 0.002; });
  shake(1.2);
}
let shakeT = 0, shakeK = 0; function shake(s) { shakeT = s; shakeK = s; }
export function disaster(id, kind) {
  const C = cities[id]; if (!C) return; const P = C.g.position.clone();
  if (kind === 'tsunami') {
    const wave = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 3, 40, 1, true, -0.9, 1.8), new THREE.MeshStandardMaterial({ color: '#38bdf8', transparent: true, opacity: 0.85, side: THREE.DoubleSide, roughness: 0.2 }));
    const foam = new THREE.Mesh(new THREE.TorusGeometry(14, 0.35, 6, 40, 1.8), new THREE.MeshBasicMaterial({ color: '#fff' })); foam.rotation.x = Math.PI / 2; foam.rotation.z = -0.9; foam.position.y = 1.5;
    const g = new THREE.Group(); g.add(wave, foam); g.position.copy(P);
    add('tsunami', g, 6, (f) => { const k = f.t / 6; const r = 1.6 - k * 1.5; g.scale.set(r, 1 + Math.sin(k * Math.PI) * 1.5, r); g.position.y = 0.4; wave.material.opacity = 0.85 * (1 - Math.max(0, k - 0.8) / 0.2); });
    shake(0.6);
  } else if (kind === 'earthquake') { shake(2.5); for (let k = 0; k < 6; k++) setTimeout(() => boom(P.clone().add(new THREE.Vector3((Math.random() - 0.5) * 12, 0.8, (Math.random() - 0.5) * 12)), 1.2), k * 300); }
  else { // sandstorm / blizzard / wildfire / revolt: particles over the town
    const n = 500, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let k = 0; k < n; k++) { p[k * 3] = (Math.random() - 0.5) * 22; p[k * 3 + 1] = Math.random() * 8; p[k * 3 + 2] = (Math.random() - 0.5) * 22; } g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const c = { sandstorm: '#d6a756', blizzard: '#ffffff', wildfire: '#f97316', revolt: '#ef4444' }[kind] || '#fff';
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: c, size: kind === 'wildfire' || kind === 'revolt' ? 0.45 : 0.3, transparent: true })); pts.position.copy(P);
    add(kind, pts, 6, (f, dt) => { const a = g.attributes.position.array; for (let k = 0; k < n; k++) { if (kind === 'wildfire' || kind === 'revolt') { a[k * 3 + 1] += dt * 3; if (a[k * 3 + 1] > 7) a[k * 3 + 1] = 0.6; } else { a[k * 3] += dt * (kind === 'blizzard' ? 2 : 9); a[k * 3 + 1] -= dt * (kind === 'blizzard' ? 1.5 : 0.3); if (a[k * 3] > 11) a[k * 3] = -11; if (a[k * 3 + 1] < 0.6) a[k * 3 + 1] = 8; } } g.attributes.position.needsUpdate = true; pts.material.opacity = f.t > 5 ? 6 - f.t : 1; });
    if (kind === 'wildfire' || kind === 'revolt') for (let k = 0; k < 5; k++) setTimeout(() => boom(P.clone().add(new THREE.Vector3((Math.random() - 0.5) * 10, 1, (Math.random() - 0.5) * 10)), 1), k * 700);
  }
}

function loop() {
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
  if (!host || !host.isConnected || document.hidden) return;
  const a = water.geometry.attributes.position.array; for (let k = 0; k < a.length; k += 3) a[k + 1] = Math.sin(a[k] * 0.15 + t * 1.2) * 0.12 + Math.cos(a[k + 2] * 0.18 + t) * 0.1;
  water.geometry.attributes.position.needsUpdate = true;
  for (let k = fx.length - 1; k >= 0; k--) { const f = fx[k]; f.t += dt; if (f.upd) f.upd(f, dt); if (f.t > f.life || f.done) { scene.remove(f.obj); fx.splice(k, 1); } }
  ctl.update();
  if (shakeT > 0) { shakeT -= dt; const s = 0.25 * shakeK * Math.max(0, shakeT); cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s; }
  R.render(scene, cam);
}
window.CityWorld = { init, setCities, focus, overview, war, nuke, disaster };
