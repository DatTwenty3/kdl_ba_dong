import * as THREE from 'three';
import { grain } from './detail.js?v=3';

/* Google satellite tiles (mt0–mt3) draped on the VN-2000 local frame, quadtree LOD. */
const URL = (z, x, y) => `https://mt${(x + y) % 4}.google.com/vt/lyrs=s&x=${x}&y=${y}&z=${z}`;
const SEG = 8, ROOTZ = 11, MAXZ = 20, MAXLOAD = 10, KEEP = 800, IDLE = 90;

export class SatGround {
  constructor(scene, geo, { onFail, onProgress, onPause } = {}) {
    this.geo = geo; this.group = new THREE.Group(); this.group.name = 'sat'; scene.add(this.group);
    this.loader = new THREE.TextureLoader(); this.loader.setCrossOrigin('anonymous');
    this.queue = []; this.loading = 0; this.frame = 0; this.loaded = new Set(); this.okCount = 0; this.failCount = 0;
    this.onFail = onFail; this.onPause = onPause; this.streak = 0; this.holdUntil = 0; this.hold = 30000; this.onProgress = onProgress; this.bright = 1;
    this.anis = 8; this.keep = KEEP; this.maxLoad = MAXLOAD; this.px = 460; this.frustum = new THREE.Frustum(); this.pv = new THREE.Matrix4(); this.box = new THREE.Box3();
    // root tiles covering local box ±30 km
    const lat0 = geo.lat0 * Math.PI / 180, mLon = 111320 * Math.cos(lat0), mLat = 110574;
    const ll = (x, z) => [geo.lon0 + x / mLon, geo.lat0 - z / mLat];
    const [lonA, latA] = ll(-30000, -30000), [lonB, latB] = ll(30000, 30000);
    const [xa, ya] = tileOf(lonA, latA, ROOTZ), [xb, yb] = tileOf(lonB, latB, ROOTZ);
    this.roots = [];
    for (let x = Math.min(xa, xb); x <= Math.max(xa, xb); x++) for (let y = Math.min(ya, yb); y <= Math.max(ya, yb); y++) this.roots.push(this.node(ROOTZ, x, y));
  }
  fwd(lon, lat) {
    const u = (lon - this.geo.lon0) * 1000, v = (lat - this.geo.lat0) * 1000;
    const b = [1, u, v, u*u, u*v, v*v, u*u*u, u*u*v, u*v*v, v*v*v];
    let x = 0, z = 0; for (let i = 0; i < 10; i++) { x += this.geo.cx[i] * b[i]; z += this.geo.cz[i] * b[i]; }
    return [x, z];
  }
  node(z, x, y) {
    const n = 2 ** z, c = this.fwd(...lonlat((x + .5) / n, (y + .5) / n));
    const w = 40075016 * Math.cos(this.geo.lat0 * Math.PI / 180) / n;
    return { z, x, y, cx: c[0], cz: c[1], w, tex: null, mesh: null, kids: null, fail: false, req: false, vis: false, last: 0 };
  }
  buildMesh(nd) {
    const n = 2 ** nd.z, pos = [], uv = [], idx = [];
    for (let j = 0; j <= SEG; j++) for (let i = 0; i <= SEG; i++) {
      const [px, pz] = this.fwd(...lonlat((nd.x + i / SEG) / n, (nd.y + j / SEG) / n));
      pos.push(px, 0, pz); uv.push(i / SEG, 1 - j / SEG);
    }
    for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { const a = j * (SEG + 1) + i, b = a + 1, c = a + SEG + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(0).flatMap(() => [0, 1, 0]), 3));
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: nd.tex, color: new THREE.Color().setScalar(this.bright) })); m.material.onBeforeCompile = grain;
    m.receiveShadow = true; m.renderOrder = -2; m.visible = false; this.group.add(m); nd.mesh = m;
  }
  request(nd) {
    nd.want = this.frame; if (nd.req || nd.tex || nd.fail || (nd.retryAt && performance.now() < nd.retryAt)) return; nd.req = true; this.queue.push(nd);
  }
  pump(cam, quick) {
    if (!quick) this.queue = this.queue.filter(n => { if (n.want >= this.frame - 3) return true; n.req = false; return false; });
    // server is refusing tiles: wait, then ask for a single tile before resuming
    if (performance.now() < this.holdUntil) return;
    const room = this.streak >= 24 ? 1 : this.maxLoad;
    if (!this.queue.length || this.loading >= room) return;
    if (!quick) this.queue.sort((a, b) => pri(a, cam) - pri(b, cam));
    while (this.queue.length && this.loading < room) {
      const nd = this.queue.shift(); this.loading++;
      this.loader.load(URL(nd.z, nd.x, nd.y), t => {
        this.loading--; nd.req = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = this.anis; t.generateMipmaps = true;
        if (this.streak >= 24) { this.hold = 30000; this.onPause && this.onPause(false); } this.streak = 0; nd.tex = t; this.loaded.add(nd); this.okCount++; if (!nd.mesh) this.buildMesh(nd); else { nd.mesh.material.map = t; nd.mesh.material.needsUpdate = true; }
        this.onProgress && this.onProgress(this.okCount); this.pump(this.lastCam, true);
      }, undefined, () => {
        this.loading--; nd.req = false; nd.tries = (nd.tries || 0) + 1; this.failCount++; this.streak++;
        if (this.streak >= 24) { nd.tries = 0; if (performance.now() >= this.holdUntil) { this.holdUntil = performance.now() + this.hold; this.hold = Math.min(this.hold * 2, 600000); } this.onPause && this.onPause(true); }
        else if (nd.tries >= 4) nd.fail = true; else nd.retryAt = performance.now() + 600 * nd.tries;
        this.pump(this.lastCam, true);
        if (this.okCount === 0 && this.failCount >= 12 && this.onFail) { this.onFail(); this.onFail = null; }
      });
    }
  }
  update(camera, viewH) {
    if (!this.group.visible) return;
    this.frame++; if (this.frame % 3) { this.pump(camera.position, true); return; }
    const cam = camera.position; this.lastCam = cam;
    camera.updateMatrixWorld(); this.frustum.setFromProjectionMatrix(this.pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const inView = nd => { const h = nd.w * .6; this.box.min.set(nd.cx - h, -5, nd.cz - h); this.box.max.set(nd.cx + h, 60, nd.cz + h); return this.frustum.intersectsBox(this.box); }; const k = viewH / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / this.px;
    const visit = nd => {
      nd.last = this.frame;   // in use: every node on the path to a shown tile
      if (!nd.tex) { this.request(nd); }
      let split = false;
      if (nd.z < MAXZ && !nd.noKids) {
        const d = Math.max(1, Math.hypot(nd.cx - cam.x, cam.y, nd.cz - cam.z) - nd.w * .72);
        split = nd.w * k > d && (nd.z < ROOTZ + 2 || inView(nd));
      }
      if (split) {
        if (!nd.kids) { const z = nd.z + 1, x = nd.x * 2, y = nd.y * 2; nd.kids = [this.node(z, x, y), this.node(z, x + 1, y), this.node(z, x, y + 1), this.node(z, x + 1, y + 1)]; }
        nd.kids.forEach(c => { c.last = this.frame; if (!c.tex) this.request(c); });
        if (nd.kids.some(c => c.fail)) { nd.noKids = true; split = false; }
        else if (nd.kids.every(c => c.tex)) { this.show(nd, false); nd.kids.forEach(visit); return; }
      }
      if (nd.kids && !split) nd.kids.forEach(c => this.hideRec(c));
      else if (nd.kids) nd.kids.forEach(c => { if (c.kids) c.kids.forEach(g => this.hideRec(g)); this.show(c, false); });
      this.show(nd, !!nd.tex);
    };
    this.roots.forEach(visit);
    this.pump(cam);
    if (this.loaded.size > this.keep) this.evict();
  }
  show(nd, v) { if (nd.mesh) nd.mesh.visible = v; nd.vis = v; if (v) nd.last = this.frame; }
  hideRec(nd) { this.show(nd, false); if (nd.kids) nd.kids.forEach(c => this.hideRec(c)); }
  evict() {
    // only tiles the traversal has not touched for a while; never ancestors of what is on screen
    const c = [...this.loaded].filter(n => !n.vis && n.z > ROOTZ + 1 && n.last < this.frame - IDLE).sort((a, b) => a.last - b.last);
    for (const n of c.slice(0, this.loaded.size - this.keep + 80)) { n.tex.dispose(); n.tex = null; n.mesh.material.map = null; n.mesh.visible = false; this.loaded.delete(n); }
  }
  setBright(b) { this.bright = b; this.group.children.forEach(m => m.material.color.setScalar(b)); }
}
function lonlat(fx, fy) { return [fx * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * fy))) * 180 / Math.PI]; }
function tileOf(lon, lat, z) { const n = 2 ** z, r = lat * Math.PI / 180; return [Math.floor((lon + 180) / 360 * n), Math.floor((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * n)]; }
function pri(n, c) { return Math.max(1, Math.hypot(n.cx - c.x, c.y, n.cz - c.z) - n.w * .7) / n.w; }
