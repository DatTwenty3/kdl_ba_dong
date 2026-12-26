// Bến du thuyền Ba Động: thay cho cầu tàu, đặt trên trục ĐT.913 (z = -2220).
// Đơn vị: mét, x = đông, z = nam. Quy mô, kích thước là ý tưởng minh họa.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const AX = -2220, WL = .35, DECK = 1.05, Q = 2.8;      // axis z, water level, pontoon deck, quay level
const N_ARM = [[1366, -2430], [1500, -2442], [1690, -2434], [1830, -2388], [1908, -2296], [1926, -2200], [1908, -2122]];
const S_ARM = [[1394, -2004], [1560, -2000], [1720, -2006], [1836, -2032]];

export function createMarina(ctx) {
  const { scene, renderer, LITE, H, leafMat, label, addGlow, tubeAlong, flowMat, waterCommon, waterVert, sunDir, fogCol, M, vmat } = ctx;
  const { paint, box, cyl, cone, ball, gable, hash } = H;
  const lerp = THREE.MathUtils.lerp;
  const merge = a => mergeGeometries(a, false);
  const tf = (g, x, y, z, ry = 0) => { if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
  const rod = (p, q, r, col, s = 4) => { // straight tube between two points
    const d = q.clone().sub(p), g = new THREE.CylinderGeometry(r, r, d.length(), s, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); return paint(g, col); };
  const tube = (pts, r, col, n = 24, s = 4) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, s, false), col);

  /* ---------- materials ---------- */
  // small sky dome used only for reflections on hulls and glass
  const env = (() => {
    const s = new THREE.Scene(), g = new THREE.SphereGeometry(50, 32, 24), p = g.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 50; y > 0 ? k.set('#e9f1f5').lerp(new THREE.Color('#4f86b8'), Math.pow(y, .55)) : k.set('#8aa0a3').lerp(new THREE.Color('#27454d'), Math.min(1, -y * 2.5)); c.set([k.r, k.g, k.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const sunB = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 12, 9) })); sunB.position.set(24, 26, 22); s.add(sunB);
    const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, .02).texture; pm.dispose(); return t;
  })();
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const hullMat = std({ roughness: .16, metalness: .05, envMap: env, side: THREE.DoubleSide });
  const gloss = std({ roughness: .3, envMap: env, side: THREE.DoubleSide });
  const metal = std({ roughness: .28, metalness: .85, envMap: env });
  const matte = std({ roughness: .82 });
  const glass = std({ roughness: .06, metalness: .35, envMap: env, emissive: 0xffc27a, emissiveIntensity: 0 });
  const windowM = std({ roughness: .08, metalness: .3, envMap: env, emissive: 0xffbd6e, emissiveIntensity: 0 });
  const cloth = std({ roughness: .9, side: THREE.DoubleSide });
  // plank / paving pattern from world position; fades out before it would shimmer
  function patterned(kind) {
    const m = std({ roughness: kind === 'wood' ? .78 : .9 });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPw; varying vec3 vPn;').replace('#include <project_vertex>', '#include <project_vertex>\nvPw = (modelMatrix * vec4(transformed, 1.)).xyz; vPn = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPw; varying vec3 vPn; float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }')
        .replace('#include <color_fragment>', `#include <color_fragment>
        if (vPn.y > .7) { ` + (kind === 'wood' ? `
          float u = vPw.x / .24, w = fwidth(u), id = floor(u), k = 1. - smoothstep(.25, .8, w);
          float gap = smoothstep(.0, .07 + w, fract(u)) * smoothstep(.0, .07 + w, 1. - fract(u));
          float seg = floor((vPw.z + h2(vec2(id, 3.)) * 4.) / 4.);
          diffuseColor.rgb *= mix(1., (.55 + .45 * gap) * (.84 + .3 * h2(vec2(id, seg))), k);` : `
          vec2 u = vPw.xz / vec2(1.6, .8); u.x += .5 * mod(floor(u.y), 2.); vec2 f = fract(u), w = fwidth(u); float k = 1. - smoothstep(.25, .8, max(w.x, w.y));
          float j = smoothstep(0., .03 + w.x, f.x) * smoothstep(0., .06 + w.y, f.y);
          diffuseColor.rgb *= mix(1., (.72 + .28 * j) * (.88 + .2 * h2(floor(u))), k);`) + ' }');
    };
    m.customProgramCacheKey = () => 'mar-' + kind; return m;
  }
  const wood = patterned('wood'), stone = patterned('stone');
  const MATS = { hull: hullMat, gloss, metal, matte, glass, cloth, wood, stone, window: windowM };
  const mesh = (parts, g) => { for (const k in parts) if (parts[k].length) { const m = new THREE.Mesh(merge(parts[k]), MATS[k]); m.castShadow = m.receiveShadow = true; g.add(m); } };

  /* ---------- boats: lofted hulls ---------- */
  function loft({ L, B, F, D = .7, tw = .8, sheer = .3, rake = .12, full = .42, anti = '#23303c' }) {
    const nS = 20, yr = [0, .5, 1, 2, 3, 4, 5], G = [];   // rows: keel, bilge, waterline, boot stripe, topsides
    const half = t => B / 2 * (t < full ? lerp(tw, 1, Math.sin(t / full * Math.PI / 2)) : Math.pow(Math.max(0, 1 - Math.pow((t - full) / (1 - full), 2.3)), .85));
    const hd = t => F * (1 + sheer * t * t), dr = t => D * (1 - Math.pow(t, 5));
    const pos = [], idx = [], rows = yr.length;
    for (let i = 0; i <= nS; i++) { const t = i / nS, d = dr(t), h = hd(t), p = lerp(.34, .85, t);
      const ys = [-d, -d * .45, .06, .26, lerp(.26, h, .4), lerp(.26, h, .75), h];
      for (const s of [1, -1]) for (let j = 0; j < rows; j++) { const v = (ys[j] + d) / (h + d); pos.push(-L / 2 + L * t - rake * L * (1 - v) * Math.pow(t, 3), ys[j], s * Math.max(.015, half(t)) * Math.pow(v, p)); } }
    for (let i = 0; i < nS; i++) for (let s = 0; s < 2; s++) for (let j = 0; j < rows - 1; j++) { const a = (i * 2 + s) * rows + j, b = a + rows * 2; s ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1); }
    for (let j = 0; j < rows - 1; j++) idx.push(j, j + rows, j + 1, j + rows, j + rows + 1, j + 1);
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g = g.toNonIndexed();
    const P = g.attributes.position, col = new Float32Array(P.count * 3), a = new THREE.Color(anti), w = new THREE.Color('#ffffff'), b = new THREE.Color('#c9a35a');
    for (let i = 0; i < P.count; i += 3) { const y = Math.max(P.getY(i), P.getY(i + 1), P.getY(i + 2)), c = y <= .07 ? a : y <= .27 ? b : w; for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // deck
    const dp = [], n = 20; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, x0 = -L / 2 + L * t0, x1 = -L / 2 + L * t1, y0 = hd(t0) - .1, y1 = hd(t1) - .1, a0 = half(t0) * .985, a1 = half(t1) * .985; dp.push(x0, y0, -a0, x0, y0, a0, x1, y1, a1, x0, y0, -a0, x1, y1, a1, x1, y1, -a1); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); dg.computeVertexNormals();
    const edge = (s, off, from = 0, to = .97, m = 14) => Array.from({ length: m + 1 }, (_, i) => { const t = lerp(from, to, i / m); return V3(-L / 2 + L * t, hd(t) + off, s * half(t) * .95); });
    return { hull: g, deck: dg, edge, hd, half };
  }
  // side profile extruded across the beam, narrowing upward and toward the bow
  function prism(pr, w, col, taper = .12, nose = .3) {
    const s = new THREE.Shape(); pr.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: w, steps: 1, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 1 }); g.translate(0, 0, -w / 2);
    const xs = pr.map(p => p[0]), ys = pr.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const fx = (p.getX(i) - x0) / (x1 - x0), fy = (p.getY(i) - y0) / (y1 - y0); p.setZ(i, p.getZ(i) * (1 - taper * fy) * (1 - nose * fx * fx)); }
    g.computeVertexNormals(); return paint(g, col);
  }
  const rails = (h, parts, y, from, to) => { for (const s of [1, -1]) { const e = h.edge(s, y, from, to), lo = h.edge(s, 0, from, to); parts.metal.push(tube(e, .03, '#e8ecee', 18, 4), tube(h.edge(s, y * .5, from, to), .015, '#cfd5d8', 18, 3)); for (let i = 0; i < e.length; i += 2) parts.metal.push(rod(lo[i], e[i], .022, '#dfe4e6', 4)); } };
  const P0 = () => ({ hull: [], gloss: [], metal: [], matte: [], glass: [], cloth: [] });
  const TEAK = '#b98d5b', WHITE = '#f6f7f5', DARK = '#13222b';

  function sail(up) {
    const p = P0(), h = loft({ L: 12.4, B: 3.9, F: 1.15, D: .55, tw: .72, sheer: .28, rake: .07 }); p.hull.push(h.hull); p.matte.push(paint(h.deck, TEAK));
    p.gloss.push(prism([[-1.6, 1], [3.6, 1.2], [2.6, 1.62], [-1.5, 1.72]], 2.3, WHITE, .18, .45)); p.glass.push(prism([[-1.2, 1.3], [2.7, 1.36], [2.4, 1.54], [-1.2, 1.56]], 2.36, DARK, .1, .45));
    p.gloss.push(box(3.4, .42, .28, -3.7, 1.05, 1.2, WHITE), box(3.4, .42, .28, -3.7, 1.05, -1.2, WHITE), box(.35, .9, .4, -4.3, 1.05, 0, WHITE)); p.matte.push(box(3.2, .06, .5, -3.6, 1.42, .95, TEAK), box(3.2, .06, .5, -3.6, 1.42, -.95, TEAK));
    p.metal.push(paint(tf(new THREE.TorusGeometry(.55, .03, 5, 20).rotateY(Math.PI / 2), -4.6, 1.95, 0), '#dfe5e8'));
    p.cloth.push(prism([[-2.4, 1.7], [-.9, 1.75], [-1.3, 2.5], [-2.4, 2.65]], 2.2, '#27475e', .15, 0));                       // sprayhood
    const mx = 1.1, H0 = 1.6, H1 = 17.8; p.metal.push(paint(tf(new THREE.CylinderGeometry(.07, .1, H1 - H0, 8), mx, (H0 + H1) / 2, 0), '#e3e7e9'), rod(V3(mx, 2.75, 0), V3(-4.3, 2.85, 0), .08, '#d5dadd', 6));
    for (const y of [7, 12]) p.metal.push(rod(V3(mx, y, -1.05 + y * .03), V3(mx, y, 1.05 - y * .03), .035, '#d5dadd', 4));
    const L = (a, b) => p.metal.push(rod(a, b, .018, '#aeb6ba', 3));
    for (const s of [1, -1]) { L(V3(mx - .2, 1.15, 1.85 * s), V3(mx, 7, .84 * s)); L(V3(mx, 7, .84 * s), V3(mx, 12, .69 * s)); L(V3(mx, 12, .69 * s), V3(mx, H1 - .3, 0)); } L(V3(-6, 1.2, 0), V3(mx, H1, 0));
    rails(h, p, .62, .02, .97);
    if (up) {
      const sheet = (A, B, C, belly, col, seams) => { const n = 10, pos = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const v = i / n, u = j / n, a = A.clone().lerp(C, v), b = B.clone().lerp(C, v), q = a.lerp(b, u); q.z += Math.sin(u * Math.PI) * (1 - v * .7) * belly; pos.push(q.x, q.y, q.z); if (i < n && j < n) { const k = i * (n + 1) + j; ix.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return paint(g, col); };
      p.cloth.push(sheet(V3(mx - .1, 2.9, 0), V3(-4.2, 3, .9), V3(mx - .1, H1 - .4, 0), .8, '#fbfaf5'), sheet(V3(5.9, 1.7, 0), V3(-.2, 2.2, 1.5), V3(mx + .2, H1 - 2, 0), 1, '#f4f2ea'));
    } else { p.cloth.push(rod(V3(mx - .1, 3, 0), V3(-4.1, 3.05, 0), .2, '#2d5673', 7), rod(V3(5.9, 1.7, 0), V3(mx + .3, H1 - 1.6, 0), .085, '#e9e6dc', 5)); }
    return { parts: p, L: 12.4, B: 3.9 };
  }
  function motor() {
    const p = P0(), h = loft({ L: 16, B: 4.8, F: 1.65, D: .6, tw: .92, sheer: .42, rake: .14, full: .5 }); p.hull.push(h.hull); p.matte.push(paint(h.deck, '#c39a68'));
    p.glass.push(prism([[-3, .95], [4.4, 1.1], [3.8, 1.42], [-3, 1.32]], 4.86, DARK, 0, .34));                                             // hull windows
    p.gloss.push(prism([[-4.6, 1.55], [5.2, 1.9], [2.2, 3.62], [-6.4, 3.75], [-6.4, 3.55], [-4.6, 3.45]], 4, WHITE, .1, .36));
    p.glass.push(prism([[-4.3, 2.2], [4.05, 2.55], [2.35, 3.42], [-4.3, 3.35]], 4.06, DARK, .07, .34));
    p.gloss.push(prism([[-6.3, 3.7], [1.6, 3.65], [.7, 4.55], [-5.8, 4.2]], 3.5, WHITE, .06, .3), box(3.6, .16, 3.2, -2.9, 5.85, 0, WHITE)); p.glass.push(prism([[.5, 4.4], [1.1, 4.3], [.2, 5.1], [-.05, 5.1]], 2.7, DARK, .1, .1));
    for (const s of [1, -1]) p.gloss.push(rod(V3(-5, 4.1, 1.4 * s), V3(-4.2, 5.9, 1.3 * s), .11, WHITE, 6), rod(V3(-.9, 4.3, 1.35 * s), V3(-1.5, 5.9, 1.3 * s), .08, WHITE, 6));
    p.matte.push(box(2.1, .4, 2.6, -3.6, 4.2, 0, '#e8dcc6'), box(2.3, .22, 2, 4.4, 2.15, 0, '#ece3d0'), box(1.3, .14, 4.2, -8.5, .32, 0, '#a67c4d'), box(.6, .5, 2.8, -5.9, 1.55, 0, '#e8dcc6'));
    p.gloss.push(cyl(.35, .35, .28, -3.4, 6, 0, WHITE, 12), ball(.32, -2.3, 6.3, .7, WHITE, 1, 1)); p.metal.push(rod(V3(-3.8, 6, .4), V3(-4.1, 8.4, .4), .025, '#ddd', 4));
    rails(h, p, .75, .42, .985); return { parts: p, L: 16, B: 4.8 };
  }
  function speed() {
    const p = P0(), h = loft({ L: 7.6, B: 2.5, F: .85, D: .4, tw: .9, sheer: .25, rake: .15, full: .5 }); p.hull.push(h.hull); p.matte.push(paint(h.deck, '#e9e3d6'));
    p.glass.push(prism([[.9, .85], [1.6, .9], [.4, 1.5], [.2, 1.5]], 1.9, '#22404d', .1, 0)); p.gloss.push(box(.8, .5, .7, .1, .78, .45, WHITE));
    p.matte.push(box(.6, .5, .6, -.8, .78, .45, '#c8663d'), box(.6, .5, .6, -.8, .78, -.45, '#c8663d'), box(.6, .45, 1.9, -2.7, .78, 0, '#c8663d'), box(1.4, .15, 1.3, 2.1, .9, 0, '#c8663d'));
    p.gloss.push(box(.55, 1.1, .5, -4, .3, 0, '#20262b'), box(.7, .35, .55, -4, 1.3, 0, '#20262b')); rails(h, p, .28, .55, .97); return { parts: p, L: 7.6, B: 2.5 };
  }
  function cat() {
    const p = P0(), h = loft({ L: 13.4, B: 1.75, F: 1.6, D: .5, tw: .75, sheer: .15, rake: .05 });
    for (const s of [1, -1]) { p.hull.push(h.hull.clone().translate(0, 0, 2.95 * s)); p.matte.push(paint(h.deck.clone().translate(0, 0, 2.95 * s), '#e6e2d8')); p.glass.push(box(3.8, .28, .02, .4, .95, s * 3.84, DARK)); }
    p.gloss.push(box(8.6, .75, 5, -1.4, .85, 0, WHITE), prism([[-4.8, 1.6], [2.9, 1.6], [1.3, 2.9], [-5.6, 3.1], [-5.6, 2.9], [-3, 2.85]], 5, WHITE, .1, .25)); p.glass.push(prism([[-2.8, 2], [2.3, 2], [1.35, 2.72], [-2.8, 2.72]], 5.06, DARK, .07, .24));
    p.cloth.push(box(2.8, .04, 4, 4.4, 1.5, 0, '#5d6a70')); p.matte.push(box(2, .1, 4.4, -4.7, 1.6, 0, TEAK)); p.metal.push(rod(V3(6, 1.55, -2.9), V3(6, 1.55, 2.9), .09, '#dde2e5', 6), rod(V3(.6, 2.8, 0), V3(.6, 19.5, 0), .1, '#e3e7e9', 8), rod(V3(.6, 4.2, 0), V3(-5, 4.3, 0), .1, '#d5dadd', 6));
    p.cloth.push(rod(V3(.4, 4.55, 0), V3(-4.8, 4.6, 0), .24, '#2f6f7d', 7), rod(V3(5.9, 1.7, 0), V3(.9, 18, 0), .09, '#e9e6dc', 5));
    for (const s of [1, -1]) p.metal.push(rod(V3(-.6, 1.6, 3.6 * s), V3(.6, 17.5, 0), .02, '#aeb6ba', 3)); return { parts: p, L: 13.4, B: 7.6 };
  }
  function superY() {
    const L = 46, p = P0(), h = loft({ L, B: 9, F: 3.1, D: 1.6, tw: .86, sheer: .5, rake: .13, full: .5 }); p.hull.push(h.hull); p.matte.push(paint(h.deck, '#c29a69'));
    p.glass.push(prism([[-12, 1.75], [12, 2.05], [11, 2.5], [-12, 2.2]], 9.06, DARK, 0, .22));
    const t2 = (x0, x1, y, w, nose) => { const hh = 2.7; p.gloss.push(prism([[x0, y], [x1, y], [x1 - 3.4, y + hh], [x0 - 3.2, y + hh], [x0 - 3.2, y + hh - .22], [x0, y + hh - .28]], w, WHITE, .06, nose)); p.glass.push(prism([[x0 + .5, y + .85], [x1 - 1.4, y + .85], [x1 - 2.95, y + 2.05], [x0 + .5, y + 2.05]], w + .08, DARK, .04, nose)); p.matte.push(box(5.6, .06, w * .84, x0 - .4, y + hh + .07, 0, TEAK));
      for (const s of [1, -1]) { p.metal.push(rod(V3(x0 - 3.1, y + hh + .95, s * w * .42), V3(x0 + 3, y + hh + .95, s * w * .42), .035, '#e8ecee', 4)); for (let i = 0; i < 5; i++) p.metal.push(rod(V3(x0 - 3.1 + i * 1.5, y + hh, s * w * .42), V3(x0 - 3.1 + i * 1.5, y + hh + .95, s * w * .42), .025, '#dfe4e6', 4)); } p.metal.push(rod(V3(x0 - 3.1, y + hh + .95, -w * .42), V3(x0 - 3.1, y + hh + .95, w * .42), .035, '#e8ecee', 4)); };
    t2(-11, 11.5, 3.1, 7.8, .34); t2(-8, 8, 5.85, 6.8, .32); t2(-4.5, 4, 8.6, 5.2, .28);
    p.gloss.push(prism([[-4, 11.3], [-1, 11.3], [-2.4, 14], [-4, 14]], 1.6, WHITE, .3, 0), ball(.8, -.6, 12.2, 1.4, WHITE, 1, 2), ball(.8, -.6, 12.2, -1.4, WHITE, 1, 2)); p.metal.push(rod(V3(-3.2, 14, 0), V3(-3.4, 17.5, 0), .05, '#e6e6e6', 5), rod(V3(-3.2, 14.6, -1.8), V3(-3.2, 14.6, 1.8), .1, '#e6e6e6', 5));
    p.matte.push(box(2.4, .18, 7.4, -24, .45, 0, TEAK), cyl(3.3, 3.3, .06, 14.6, 3.55, 0, '#6f7c83', 28), box(4.6, .5, 3.6, -17.5, 3, 0, '#eadfca')); p.glass.push(box(3.6, .1, 2.6, -17.5, 3.48, 0, '#1a93b0'));
    p.gloss.push(paint(new THREE.TorusGeometry(2.5, .07, 4, 32).rotateX(Math.PI / 2).translate(14.6, 3.64, 0), '#ffffff')); rails(h, p, 1, .04, .985); return { parts: p, L, B: 9 };
  }
  function fisher() { // tàu cá gỗ
    const p = P0(), h = loft({ L: 14, B: 4.2, F: 1.25, D: .7, tw: .8, sheer: .9, rake: .1, full: .45, anti: '#7a2a22' }); p.hull.push(h.hull); p.matte.push(paint(h.deck, '#9a6f44'));
    for (const s of [1, -1]) p.matte.push(tube(h.edge(s, .06), .1, '#c0392b', 20, 5), tube(h.edge(s, -.28), .06, '#f0c23b', 20, 4), paint(tf(new THREE.CylinderGeometry(.24, .24, .06, 14).rotateX(Math.PI / 2), 5.4, 1.62, s * 1.02), '#ffffff'), paint(tf(new THREE.CylinderGeometry(.11, .11, .1, 10).rotateX(Math.PI / 2), 5.4, 1.62, s * 1.04), '#111111'));
    p.matte.push(box(3.6, 2.2, 2.7, -3.4, 1.2, 0, '#e9e1c8'), box(4.6, .16, 3.3, -3.4, 3.4, 0, '#2d6d9f'), box(3.8, .14, 3, 1, 3, 0, '#3b7ba8')); p.glass.push(box(3, .7, 2.76, -3.4, 2.3, 0, DARK), box(.1, .7, 2.2, -1.58, 2.3, 0, DARK));
    for (const s of [1, -1]) { p.metal.push(rod(V3(2.6, 1.2, 1.3 * s), V3(2.6, 3, 1.3 * s), .05, '#8a6a48', 5), rod(V3(-1.5, 3.9, 1.5 * s), V3(4.6, 3.9, 1.3 * s), .03, '#777777', 4)); for (let i = 0; i < 6; i++) p.gloss.push(ball(.14, -1 + i, 3.75, (1.48 - i * .03) * s, '#fff6d5', 1.3, 0)); }
    p.metal.push(rod(V3(-1.2, 3.5, 0), V3(-1.2, 7.4, 0), .06, '#8a6a48', 5), rod(V3(-1.2, 7, 0), V3(5.6, 2.4, 0), .015, '#666666', 3)); p.cloth.push(box(.03, .7, 1.05, -1.2, 6.6, .55, '#d42a20'), ball(.6, 3.4, 1.5, .4, '#3f8a6d', .5, 1), ball(.5, 2.6, 1.5, -.5, '#3c7f9b', .5, 1)); return { parts: p, L: 14, B: 4.2 };
  }
  const lib = { sail: sail(false), sailUp: sail(true), motor: motor(), speed: speed(), cat: cat(), super: superY(), fisher: fisher() };
  const geo = {}; for (const k in lib) { geo[k] = {}; for (const m in lib[k].parts) if (lib[k].parts[m].length) geo[k][m] = merge(lib[k].parts[m]); }

  // instanced fleet; all parts of a model share one matrix buffer
  const fleets = [], o3 = new THREE.Object3D(), cc = new THREE.Color();
  function fleet(parts, items, g, opt = {}) {
    if (!items.length) return; const attr = new THREE.InstancedBufferAttribute(new Float32Array(items.length * 16), 16); attr.setUsage(THREE.DynamicDrawUsage); let first;
    for (const k in parts) { const m = new THREE.InstancedMesh(parts[k], MATS[k], items.length); m.instanceMatrix = attr; m.castShadow = k !== 'metal' || !LITE; m.receiveShadow = true;
      if (k === (opt.tint || 'hull')) items.forEach((it, i) => m.setColorAt(i, cc.set(it.col || '#ffffff'))); g.add(m); (first ||= []).push(m); }
    const f = { g, items, attr, bob: opt.bob, step: opt.step }; place(f, 0); first.forEach(m => m.computeBoundingSphere()); fleets.push(f); return f;
  }
  function place(f, t) {
    f.items.forEach((it, i) => { if (f.step) f.step(it, t); const k = f.bob && !it.dry ? 1 : 0, ph = it.ph || 0, s = it.s || 1;
      o3.position.set(it.x, it.y + k * Math.sin(t * 1.1 + ph) * .07, it.z); o3.rotation.set(k * Math.sin(t * .9 + ph * 1.7) * (it.roll || .022), it.ry || 0, k * Math.sin(t * .75 + ph) * .008, 'YXZ'); o3.scale.set(s, s * (it.sy || 1), s); o3.updateMatrix(); o3.matrix.toArray(f.attr.array, i * 16); }); f.attr.needsUpdate = true;
  }

  /* ---------- shared: breakwaters, basin water, quay, lights, traffic ---------- */
  const common = new THREE.Group(); common.visible = false; scene.add(common);
  const curve = pts => new THREE.CatmullRomCurve3(pts.map(([x, z]) => V3(x, 0, z)), false, 'centripetal');
  const cN = curve(N_ARM), cS = curve(S_ARM), rocks = [], tetra = [], C = { hull: [], gloss: [], metal: [], matte: [], glass: [], cloth: [], wood: [], stone: [], window: [] };
  const inner = [], beacons = [];
  [[cN, 1], [cS, -1]].forEach(([c, sea], ai) => { // sea = side of the open water (+1: left of travel direction)
    const L = c.getLength(), n = Math.round(L / 6), pr = [[-12.5, -1.2], [-4.6, 3.9], [4.6, 3.9], [12.5, -1.2]], pos = [], ix = [], foam = [], fuv = [], fi = [], wall = [], lamp = [];
    for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), nx = t.z * sea, nz = -t.x * sea; // outward normal
      pr.forEach(([d, y]) => pos.push(p.x + nx * d, y, p.z + nz * d)); inner[ai] ||= []; inner[ai].push([p.x - nx * 9, p.z - nz * 9]); wall.push([p.x + nx * 3.9, p.z + nz * 3.9]); if (i % 4 === 2) lamp.push([p.x - nx * 3.8, 8.2, p.z - nz * 3.8]);
      [9, 26].forEach((d, k) => { foam.push(p.x + nx * d, .45, p.z + nz * d); fuv.push(i * 6, k); });
      if (i < n) { for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 4; ix.push(a, b, a + 1, b, b + 1, a + 1); } const a = i * 2; fi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const core = new THREE.BufferGeometry(); core.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); core.setIndex(ix); core.computeVertexNormals(); if (core.attributes.normal.getY(1) < 0) { core.setIndex(ix.map((_, k) => ix[k - k % 3 + [0, 2, 1][k % 3]])); core.computeVertexNormals(); } C.stone.push(paint(core, '#a39d92'));
    H.segBoxes(wall, 1, 1.5, 3.9, '#bdb7aa', C.stone); lamp.forEach(([x, , z]) => C.metal.push(cyl(.07, .1, 4.4, x, 3.9, z, '#3a4248', 6), box(.6, .14, .6, x, 8.2, z, '#3a4248'))); addGlow(common, lamp);
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(foam, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fuv, 2)); fg.setIndex(fi); const fm = new THREE.Mesh(fg, foamMat()); fm.renderOrder = 3; common.add(fm);
    const st = LITE ? 3.6 : 2.2, m = Math.floor(L / st);
    for (let i = 0; i < m; i++) { const p = c.getPointAt((i + .5) / m), t = c.getTangentAt((i + .5) / m), nx = t.z * sea, nz = -t.x * sea; for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const q = i * 8 + k + (s > 0 ? 4 : 0) + ai * 9999, d = s * (5.7 + k * 2 + (hash(q) - .5) * 1.1), al = (hash(q + .3) - .5) * st; rocks.push([p.x + nx * d + t.x * al, 3.5 - k * 1.35 + (hash(q + .6) - .5) * .5, p.z + nz * d + t.z * al, 1.05 + hash(q + .9) * .75, q, k]); }
      if (i % 2 === 0) { const q = i * 3.7 + ai * 77; for (let r = 0; r < 2; r++) tetra.push([p.x + nx * (12.2 + r * 2.6), .7 - r * .9, p.z + nz * (12.2 + r * 2.6), q + r * 13]); } }
    // roundhead with its light: green on the north arm, red on the south arm (IALA region A, entering from sea)
    const e = c.getPointAt(1), col = ai ? '#c8281e' : '#1c8a4c'; C.stone.push(cyl(6.2, 13, 5.1, e.x, -1.2, e.z, '#a39d92', 28));
    for (let i = 0; i < (LITE ? 46 : 90); i++) { const a = i * 2.4, k = i % 4, q = i + 500 + ai * 300; rocks.push([e.x + Math.cos(a) * (7 + k * 2), 3.3 - k * 1.3, e.z + Math.sin(a) * (7 + k * 2), 1.1 + hash(q) * .8, q, k]); }
    C.stone.push(cyl(3, 3.4, 1.2, e.x, 3.9, e.z, '#cfc9bc', 20)); C.gloss.push(cyl(1.3, 1.9, 9, e.x, 5.1, e.z, '#f5f4ef', 20), cyl(1.72, 1.8, 2, e.x, 7, e.z, col, 20), cyl(1.42, 1.52, 2, e.x, 11.2, e.z, col, 20), cyl(2.1, 1.9, .35, e.x, 14.1, e.z, '#e9e7df', 20), cone(1.5, 1.2, e.x, 16.3, e.z, col, 16)); C.glass.push(cyl(1, 1, 1.9, e.x, 14.4, e.z, '#2b3d45', 12));
    const b = new THREE.Mesh(new THREE.SphereGeometry(.75, 12, 8), new THREE.MeshBasicMaterial({ color: ai ? 0xff2a1a : 0x22ff7a, fog: false })); b.position.set(e.x, 15.3, e.z); b.userData.ph = ai * 1.7; common.add(b); beacons.push(b);
  });
  function foamMat() { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U({}), vertexShader: waterHead + waterVert, fragmentShader: `#include <logdepthbuf_pars_fragment>\nuniform float uTime, uDay; varying vec2 vUv; varying vec3 vW;
    float n(vec2 p){ return sin(p.x*.9+sin(p.y*1.3))*.5+sin(p.y*.7-p.x*.35)*.5; }
    void main(){
    #include <logdepthbuf_fragment>
    float d = vUv.y, s = sin(vUv.x*.05)*.5 + sin(vUv.x*.021+1.7)*.5, wave = sin((d*2.2 + uTime*.42 + s*.8)*6.283)*.5+.5;
    float a = smoothstep(.55,.98,wave)*(1.-d)*.75 + smoothstep(.3,0.,d)*.55; a *= .55+.45*n(vW.xz*1.1+uTime*.4);
    gl_FragColor = vec4(vec3(.95,.95,.9)*uDay, clamp(a,0.,1.)*smoothstep(1.,.75,d));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }); return m; }
  mesh(C, common);
  // rocks and tetrapods
  { const g0 = new THREE.IcosahedronGeometry(1, 0), p = g0.attributes.position; for (let i = 0; i < p.count; i++) { const k = .8 + hash(Math.round((p.getX(i) + 2) * 31 + (p.getY(i) + 2) * 57 + (p.getZ(i) + 2) * 83)) * .4; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g0.computeVertexNormals();
    const add = (g, arr, f) => { const m = new THREE.InstancedMesh(g, matte, arr.length); arr.forEach((a, i) => { f(a); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); m.setColorAt(i, cc); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); common.add(m); };
    add(paint(g0, '#ffffff'), rocks, ([x, y, z, s, q, k]) => { o3.position.set(x, y, z); o3.rotation.set(hash(q * 1.3) * 6, hash(q * 2.1) * 6, hash(q * 3.7) * 6); o3.scale.set(s * 1.25, s * .85, s); cc.setHSL(.09, .07 + hash(q * 5) * .07, (k > 2 ? .2 : .36) + hash(q * 7) * .16); });
    const leg = d => { const g = new THREE.CylinderGeometry(.42, .62, 1.9, 7); g.translate(0, .95, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); return paint(g, '#ffffff'); };
    add(merge([leg(V3(0, 1, 0)), leg(V3(.94, -.33, 0)), leg(V3(-.47, -.33, .82)), leg(V3(-.47, -.33, -.82))]), tetra, ([x, y, z, q]) => { o3.position.set(x, y, z); o3.rotation.set(hash(q) * 6, hash(q + 1) * 6, hash(q + 2) * 6); o3.scale.setScalar(1.15); cc.setHSL(.1, .04, .5 + hash(q * 3) * .14); }); }

  function U(o) { const u = { uTime: SH.time, uDay: SH.day, uSun: { value: sunDir }, uSky: SH.sky, uFog: { value: fogCol }, uFogN: { value: 7000 }, uFogF: { value: 34000 }, ...o }; return u; }

  // basin water: calmer and clearer than the sea, fades into it at the entrance
  { const A = inner[0], B = inner[1].slice().reverse(), s = new THREE.Shape(); [...A, ...B, [1440, -2004], [1440, -2430]].forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z));
    const g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), e0 = cN.getPointAt(1), e1 = cS.getPointAt(1), nl = V3(-(e1.z - e0.z), 0, e1.x - e0.x).normalize(); if (nl.x * (1600 - e0.x) + nl.z * (AX - e0.z) < 0) nl.negate();
    const m = new THREE.ShaderMaterial({ transparent: true, uniforms: U({ uE: { value: new THREE.Vector4(e0.x, e0.z, nl.x, nl.z) } }), vertexShader: waterHead + waterVert, fragmentShader: '#include <logdepthbuf_pars_fragment>\n' + waterCommon + `
      uniform vec4 uE; uniform float uDay;
      void main(){
      #include <logdepthbuf_fragment>
      float d = dot(vW.xz - uE.xy, uE.zw); float a = smoothstep(4., 95., d);
      vec2 p = vW.xz; vec2 g = vec2(sin(p.x*.9+uTime*1.3)+sin((p.x+p.y)*1.7-uTime*1.9)*.6, cos(p.y*.8-uTime*1.1)+cos((p.x-p.y)*1.9+uTime*2.1)*.6) * (1. - smoothstep(60., 420., vD));
      vec3 n = normalize(vec3(-g.x*.035, 1., -g.y*.035)), v = normalize(cameraPosition - vW); float fr = pow(1. - max(dot(n, v), 0.), 3.);
      vec3 base = mix(vec3(.20,.20,.15), vec3(.025,.16,.19), smoothstep(0., 170., d)) * uDay;
      vec3 c = shade(base, .35); c = mix(c, uSky * (.8 + .25 * n.x * 8.), fr * .55);
      vec3 h = normalize(uSun + v); c += vec3(1.,.9,.72) * pow(max(dot(n, h), 0.), 380.) * 3. * step(0., uSun.y);
      c += vec3(1.,.62,.28) * (1. - uDay) * .10 * (.5 + .5 * sin(p.y * .5 + sin(p.x * .7 + uTime))) * smoothstep(1700., 1460., p.x);
      gl_FragColor = vec4(c, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    const w = new THREE.Mesh(g, m); w.position.y = WL; w.renderOrder = 2; common.add(w); }

  // quay (reclaimed strip in front of the sea wall), ramp from ĐT.913
  { const p = { stone: [], matte: [], metal: [], gloss: [], cloth: [], wood: [] }, s = new THREE.Shape(); [[1364, -2432], [1374, -2250], [1380, -2190], [1386, -2000], [1448, -2000], [1448, -2038], [1470, -2038], [1470, -2046], [1448, -2046], [1448, -2053], [1470, -2053], [1470, -2061], [1448, -2061], [1448, -2434]].forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z));
    const g = new THREE.ExtrudeGeometry(s, { depth: Q + 1.2, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -1.2, 0); p.stone.push(paint(g, '#cdc3b0'));
    H.segBoxes([[1447.4, -2433], [1447.4, -2062]], 1.2, .35, Q, '#e8e2d4', p.stone);
    // palms, planters, benches, lamps, umbrellas
    const palms = [], glow = []; for (let z = -2418; z < -2068; z += 13) { if (Math.abs(z - AX) < 16) continue; palms.push([1437, z]); p.stone.push(cyl(1.5, 1.7, .6, 1437, Q, z, '#e6dfd0', 12)); p.wood.push(box(.6, .45, 3, 1441.5, Q, z + 6.5, '#a9794a')); p.metal.push(cyl(.06, .09, 4.6, 1444.6, Q, z + 6.5, '#353c41', 6), box(.9, .12, .3, 1444.3, Q + 4.6, z + 6.5, '#353c41')); glow.push([1444.1, Q + 4.4, z + 6.5]); }
    addGlow(common, glow); const pm = new THREE.InstancedMesh(M.palm, leafMat, palms.length); palms.forEach(([x, z], i) => { o3.position.set(x, Q + .5, z); o3.rotation.set(0, hash(i * 3.3) * 6, 0); o3.scale.setScalar(.85 + hash(i) * .35); o3.updateMatrix(); pm.setMatrixAt(i, o3.matrix); }); pm.castShadow = true; pm.computeBoundingSphere(); common.add(pm);
    // boatyard: travel lift, cradles, workshop
    const bl = '#1f6fb2', X = 1458, Z = -2049.5; for (const dz of [-7.6, 7.6]) { p.gloss.push(box(9, .7, .7, X, Q + 1, Z + dz * .55, bl)); for (const dx of [-4, 4]) p.gloss.push(box(.6, 8.4, .6, X + dx, Q + 1, Z + dz * .55, bl)); for (const dx of [-4, 4]) p.matte.push(paint(tf(new THREE.CylinderGeometry(.75, .75, .6, 14).rotateX(Math.PI / 2), X + dx, Q + .75, Z + dz * .55), '#1c1f22')); p.gloss.push(box(9, .7, .7, X, Q + 9, Z + dz * .55, bl)); } p.gloss.push(box(.7, .7, 8.6, X - 4, Q + 9.3, Z, bl));
    p.cloth.push(box(.5, .1, 8, X - 2, Q + 2.2, Z, '#e0b12a'), box(.5, .1, 8, X + 2, Q + 2.2, Z, '#e0b12a')); for (const dx of [-2, 2]) for (const dz of [-4, 4]) p.metal.push(rod(V3(X + dx, Q + 2.2, Z + dz), V3(X + dx, Q + 9, Z + dz), .05, '#444444', 4));
    p.matte.push(box(20, 7.5, 13, 1403, Q, -2014, '#dfe3e4'), tf(gable(21.5, 14.5, 2.6, 0, 0, 0, '#5a7d92'), 1403, Q + 7.5, -2014)); p.metal.push(box(.12, 5.6, 8, 1413.1, Q, -2014, '#8fa1ab'));
    const mm = { ...p }; mesh(mm, common);
    const dry = []; [[1424, -2028, 'motor'], [1424, -2040, 'sail'], [1424, -2052, 'motor'], [1424, -2064, 'speed']].forEach(([x, z, k], i) => dry.push({ k, x, y: Q + (k === 'speed' ? 1 : 1.5), z, ry: Math.PI, dry: 1, col: ['#f6f6f4', '#1e3854', '#8a96a0', '#f6f6f4'][i] })); dry.push({ k: 'motor', x: X, y: Q + 3, z: Z, ry: 0, dry: 1, col: '#f6f6f4' });
    for (const k of ['motor', 'sail', 'speed']) fleet(geo[k], dry.filter(d => d.k === k), common);
    const st = []; dry.slice(0, 4).forEach(d => { for (const dx of [-3, 0, 3]) for (const s of [1, -1]) st.push(rod(V3(d.x + dx * .8, Q, d.z + 1.6 * s), V3(d.x + dx * .8, Q + 1.5, d.z + 1.1 * s), .07, '#c94f2d', 5)); st.push(box(7, .8, .5, d.x, Q, d.z, '#6b5138')); }); mesh({ matte: st }, common);
  }

  // channel buoys
  const buoy = col => { const b = new THREE.Mesh(merge([cyl(1.3, 1.1, 1.1, 0, -.2, 0, col, 14), cone(.9, 3, 0, .9, 0, col, 6), cyl(.12, .12, .8, 0, 3.8, 0, '#dddddd', 6)]), gloss); b.castShadow = true; common.add(b); return b; };
  const buoys = []; [[1960, -2048, 0], [1890, -1975, 1], [2030, -1978, 0], [1960, -1905, 1]].forEach(([x, z, r], i) => { const b = buoy(r ? '#d02f22' : '#1f9a56'); b.position.set(x, .2, z); b.userData.ph = i * 1.4; buoys.push(b); });

  // traffic under way, each with a wake
  const wakeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U({}), vertexShader: waterHead + waterVert, fragmentShader: `#include <logdepthbuf_pars_fragment>\nuniform float uTime, uDay; varying vec2 vUv;
    void main(){
    #include <logdepthbuf_fragment>
    float u = 1. - vUv.x, v = abs(vUv.y - .5) * 2.; float arm = smoothstep(.10, 0., abs(v - u * .92 - .03)) * (.65 + .35 * sin(u * 70. - uTime * 9.)); float mid = smoothstep(.17 + u * .08, 0., v) * (.6 + .4 * sin(u * 55. + v * 30. + uTime * 7.));
    gl_FragColor = vec4(vec3(.95,.97,.96) * uDay, clamp(arm * .8 + mid * .7, 0., 1.) * pow(1. - u, 1.5) * smoothstep(0., .03, u + .02));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
  const movers = [];
  function mover(k, pts, v, u0, col, heel = 0) {
    const m = new THREE.Group(), c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V3(x, .2, z)), true, 'centripetal'), L = lib[k].L, hm = hullMat.clone(); hm.color.set(col); c.arcLengthDivisions = 600;
    for (const p in geo[k]) { const q = new THREE.Mesh(geo[k][p], p === 'hull' ? hm : MATS[p]); q.castShadow = !LITE; q.receiveShadow = true; m.add(q); }
    const wl = 16 + v * 5, w = new THREE.Mesh(new THREE.PlaneGeometry(wl, lib[k].B * 1.3 + v * 1.7).rotateX(-Math.PI / 2).translate(-wl / 2 + L * .3, .3, 0), wakeMat); w.renderOrder = 4; const g = new THREE.Group(); g.add(m, w); common.add(g); movers.push({ g, m, c, len: c.getLength(), v, s: u0, heel, ph: u0 * 9 });
  }
  const IN = [[2090, -1850], [1975, -1985], [1884, -2066], [1850, -2140], [1856, -2250], [1826, -2336], [1764, -2376], [1700, -2372], [1696, -2348], [1770, -2336], [1822, -2270], [1824, -2150], [1856, -2088], [1920, -1995], [1990, -1880]];
  mover('motor', IN, 3.6, .05, '#f7f7f5'); mover('sail', IN, 2.6, .55, '#20405f');
  mover('speed', [[1990, -2060], [2160, -1790], [2310, -2180], [2170, -2640], [1990, -2560], [1968, -2330]], 13, .2, '#d8452f'); mover('sailUp', [[2050, -2760], [2320, -2420], [2260, -1700], [2010, -1480], [1760, -1660], [1960, -1950], [2010, -2380]], 3.4, .1, '#ffffff', .16);
  mover('sailUp', [[2050, -2760], [2320, -2420], [2260, -1700], [2010, -1480], [1760, -1660], [1960, -1950], [2010, -2380]], 3.1, .46, '#1d3c5c', .13); mover('cat', [[2130, -2900], [2330, -2600], [2230, -2320], [2040, -2560]], 3, .3, '#ffffff', .03);

  // gulls
  const gull = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([.35, 0, 0, -.25, 0, 0, 0, .28, .75, .2, 0, 0, 0, .28, .75, -.25, .1, 1.5, .35, 0, 0, 0, .28, -.75, -.25, 0, 0, .2, 0, 0, -.25, .1, -1.5, 0, .28, -.75, .5, 0, 0, -.6, .03, .12, -.6, .03, -.12], 3)); g.computeVertexNormals(); return { cloth: paint(g, '#f4f4f2') }; })();
  fleet(gull, Array.from({ length: LITE ? 14 : 26 }, (_, i) => ({ i, x: 0, y: 0, z: 0, s: 1.5 })), common, { step: (b, t) => { const c = b.i % 3, a = t * (.16 + hash(b.i) * .1) + b.i * 2.1, r = 35 + hash(b.i * 7) * 70; b.x = [1560, 1700, 1880][c] + Math.cos(a) * r; b.z = [-2220, -2110, -2150][c] + Math.sin(a) * r * .8; b.y = 24 + hash(b.i * 3) * 26 + Math.sin(t * .4 + b.i) * 4; b.ry = -a - Math.PI / 2; b.sy = Math.sin(t * 7 + b.i * 1.9) * (Math.sin(t * .5 + b.i) > 0 ? 2.2 : .3) + .8; } });
  fleets[fleets.length - 1].live = true;

  /* ---------- per scenario: pier, pontoons, berths, terminal ---------- */
  const human = { cloth: merge([cyl(.2, .24, .62, 0, .82, 0, '#ffffff', 7)]), matte: merge([cyl(.1, .1, .84, 0, 0, .1, '#33404d', 5), cyl(.1, .1, .84, 0, 0, -.1, '#33404d', 5), ball(.15, 0, 1.6, 0, '#c99b76', 1.1, 1)]) };
  const COL = { PA1: ['#f7f7f5', '#f7f7f5', '#dfe4e2', '#234a3d'], PA2: ['#f7f7f5', '#f7f7f5', '#1f4f86', '#a8322a'], PA3: ['#f7f7f5', '#f7f7f5', '#152f4a', '#8b98a3'] };
  function build(s, g) {
    const p = { gloss: [], metal: [], matte: [], glass: [], cloth: [], wood: [], stone: [], window: [] }, piles = [], boatsB = [], ppl = [], glow = [], led = [];
    const xs = s === 'PA1' ? [1500, 1562] : [1492, 1553, 1614], len = s === 'PA1' ? 100 : 128, occ = (s === 'PA1' ? .58 : .74) * (LITE ? .7 : 1), end = s === 'PA3' ? 1648 : 1698, W = 13;
    // promenade on the axis
    p.wood.push(box(end - 1446, .5, W, (1446 + end) / 2, Q - .5, AX, '#b48a5a')); p.stone.push(box(end - 1446, .7, 1, (1446 + end) / 2, Q - .75, AX - W / 2 - .3, '#d9d3c5'), box(end - 1446, .7, 1, (1446 + end) / 2, Q - .75, AX + W / 2 + .3, '#d9d3c5'));
    const nearDock = x => xs.some(d => Math.abs(d - x) < 2.4);
    for (const sd of [1, -1]) { const z = AX + sd * (W / 2 - .1);
      for (let x = 1450; x < end - 1; x += 2) { if (nearDock(x)) continue; p.metal.push(cyl(.035, .035, 1.05, x, Q, z, '#c4ccd0', 5)); if (!nearDock(x + 2) && x + 2 < end) for (const h of [.35, .7, 1.05]) p.metal.push(rod(V3(x, Q + h, z), V3(x + 2, Q + h, z), h > 1 ? .045 : .014, h > 1 ? '#a77a4b' : '#c4ccd0', h > 1 ? 5 : 3)); }
      for (let x = 1452; x < end; x += 9) piles.push([x, Q - 1, AX + sd * 5, 0]);
      for (let x = 1462; x < end - 4; x += 18) { if (nearDock(x)) continue; const zz = AX + sd * (W / 2 - 1.3); p.metal.push(cyl(.07, .1, 5, x, Q, zz, '#30383d', 6), rod(V3(x, Q + 5, zz), V3(x, Q + 5.2, zz - sd * 1.6), .05, '#30383d', 5), box(.35, .12, .9, x, Q + 5.1, zz - sd * 1.7, '#30383d')); glow.push([x, Q + 4.9, zz - sd * 1.7]);
        p.wood.push(box(3.2, .5, 1.1, x + 7, Q, zz, '#8d6840')); p.matte.push(ball(.75, x + 6.3, Q + .75, zz, '#5e9143', .8, 1), ball(.7, x + 7.6, Q + .72, zz, '#6fa04c', .8, 1)); p.wood.push(box(2, .42, .55, x + 3, Q, zz, '#a9794a')); }
      g.add(tubeAlong([[1448, AX + sd * (W / 2 + .75)], [end, AX + sd * (W / 2 + .75)]], Q - .5, .1, flowMat(s === 'PA3' ? '#5fe3ff' : '#ffb347', 30, .3, .6))); }
    // gateway
    { const c = s === 'PA3' ? '#f7f7f2' : s === 'PA2' ? '#efe3c8' : '#9b6b3f'; for (const sd of [1, -1]) p.gloss.push(box(1.1, 8, 1.1, 1444, Q, AX + sd * 7.6, c)); if (s === 'PA3') p.gloss.push(tube(Array.from({ length: 17 }, (_, i) => V3(1444, Q + 8 + Math.sin(i / 16 * Math.PI * 2) * 1.2, AX - 9 + i * 1.125)), .55, c, 40, 8)); else p.matte.push(box(1.6, .9, 18, 1444, Q + 8, 0 + AX, c), tf(gable(19, 3.4, 1.7, 0, 0, 0, s === 'PA2' ? '#a64b32' : '#6e5a3a'), 1444, Q + 8.9, AX, Math.PI / 2)); }
    // floating docks with finger piers
    let berths = 0; const PITCH = 6.7;
    xs.forEach((dx, di) => { for (const sd of [1, -1]) {
      const z0 = AX + sd * (W / 2 + 13), nB = Math.floor((len - 14) / PITCH), Ld = nB * PITCH + 3, zc = z0 + sd * Ld / 2; // gangway takes the first 13 m
      const a = V3(dx, Q, AX + sd * (W / 2)), b = V3(dx, DECK + .05, z0 + sd * 1.5), gl = a.distanceTo(b), gw = new THREE.BoxGeometry(1.7, .12, gl); gw.rotateX(Math.atan2((Q - DECK - .05) * sd, Math.abs(b.z - a.z)) ); gw.translate(dx, (a.y + b.y) / 2, (a.z + b.z) / 2); p.wood.push(paint(gw, '#9a9c9a'));
      for (const e of [-.85, .85]) { p.metal.push(rod(V3(dx + e, a.y + 1, a.z), V3(dx + e, b.y + 1, b.z), .05, '#cfd6da', 5)); for (let i = 0; i <= 8; i++) { const q = a.clone().lerp(b, i / 8), r = a.clone().lerp(b, Math.min(1, (i + 1) / 8)); p.metal.push(rod(V3(dx + e, q.y, q.z), V3(dx + e, q.y + 1, q.z), .03, '#cfd6da', 4)); if (i < 8) p.metal.push(rod(V3(dx + e, q.y, q.z), V3(dx + e, r.y + 1, r.z), .02, '#cfd6da', 3)); } }
      p.wood.push(box(3, .16, Ld, dx, DECK - .16, zc, '#c09a6c')); for (const e of [-1.55, 1.55]) p.matte.push(box(.12, .28, Ld, dx + e, DECK - .26, zc, '#e9e7e0'));
      for (let z = 2; z < Ld; z += 4.6) p.stone.push(box(2.5, .8, 3.8, dx, .1, z0 + sd * z, '#b9b6ad'));
      for (let i = 0; i <= nB; i++) { const z = z0 + sd * (1.5 + i * PITCH);
        for (const e of [-1, 1]) {
          const Lb = di === xs.length - 1 && s !== 'PA3' ? 17 : 14;
          if (i % 2 === 0) { p.wood.push(box(Lb - 3, .14, 1.1, dx + e * (1.5 + (Lb - 3) / 2), DECK - .15, z, '#c09a6c')); for (let k = 0; k < 3; k++) p.stone.push(box(2.6, .7, .9, dx + e * (3.4 + k * 3.8), .15, z, '#b9b6ad')); piles.push([dx + e * (Lb - 1.4), DECK + 2.6, z, 1]); }
          if (i === nB) continue; berths++;
          const q = di * 1000 + i * 7 + (e > 0 ? 3 : 0) + (sd > 0 ? 500 : 0) + (s === 'PA2' ? 91 : s === 'PA3' ? 37 : 0), zz = z + sd * PITCH / 2;
          if (i % 2) { p.gloss.push(box(.3, 1, .3, dx + e * 1.2, DECK, zz, '#f2f2ee')); led.push([dx + e * 1.2, DECK + 1.15, zz]); } else p.gloss.push(box(1.1, .55, .55, dx + e * 1.05, DECK, zz, '#f4f4f0')); p.metal.push(box(.12, .14, .5, dx + e * 1.4, DECK, zz + 1.2, '#59636a'));
          if (hash(q * 1.37) > occ) continue; const r = hash(q * 2.91), k = s === 'PA2' && di === 0 ? (r < .6 ? 'fisher' : r < .85 ? 'speed' : 'sail') : s === 'PA1' ? (r < .66 ? 'sail' : r < .86 ? 'speed' : 'motor') : r < .46 ? 'sail' : r < .83 ? 'motor' : 'speed';
          const l = lib[k].L, sc = .9 + hash(q * 5.3) * .16; boatsB.push({ k, x: dx + e * (2.1 + l * sc / 2 + .3), y: WL, z: zz + (hash(q) - .5) * .4, ry: (hash(q * 3.3) > .35 ? (e > 0 ? Math.PI : 0) : (e > 0 ? 0 : Math.PI)), s: sc, ph: hash(q * 8) * 6, roll: k === 'sail' ? .035 : .02, col: k === 'fisher' ? ['#2f74ad', '#2f8a72', '#b5452e'][q % 3] : COL[s][Math.floor(hash(q * 6.1) * 4)] });
        } }
      // end tie: T-head with a catamaran
      const ze = z0 + sd * (Ld + 1); p.wood.push(box(16, .16, 3, dx, DECK - .16, ze, '#c09a6c')); p.stone.push(box(15, .8, 2.5, dx, .1, ze, '#b9b6ad')); piles.push([dx - 8.3, DECK + 2.6, ze, 1], [dx + 8.3, DECK + 2.6, ze, 1]); berths++; if (s !== 'PA1' || di) boatsB.push({ k: 'cat', x: dx, y: WL, z: ze + sd * 5.8, ry: hash(di + sd) > .5 ? 0 : Math.PI, ph: di * 2 + sd, col: '#ffffff', s: .95 });
      for (let i = 0; i < 5; i++) ppl.push({ x: dx + (hash(di * 9 + i * 3 + sd) - .5) * 2, y: DECK, z: z0 + sd * (4 + hash(di * 5 + i * 1.7 + sd * 3) * (Ld - 8)), ry: hash(i * 7 + di) * 6 });
    } });
    // pier head
    if (s !== 'PA3') {
      p.wood.push(box(16, .5, 74, end + 6, Q - .5, AX, '#b48a5a')); for (let z = -34; z <= 34; z += 8.5) piles.push([end, Q - 1, AX + z, 0], [end + 12, Q - 1, AX + z, 0]);
      for (let z = -36; z <= 36; z += 2) { p.metal.push(cyl(.035, .035, 1.05, end - 1.8, Q, AX + z, '#c4ccd0', 5)); if (z < 36 && Math.abs(z + 1) > 7) p.metal.push(rod(V3(end - 1.8, Q + 1.05, AX + z), V3(end - 1.8, Q + 1.05, AX + z + 2), .045, '#a77a4b', 5)); }
      for (let z = -32; z <= 32; z += 8) { p.matte.push(cyl(.45, .45, 1.6, end + 14.4, Q - 1.7, AX + z, '#1b1e21', 10)); p.metal.push(cyl(.2, .28, .45, end + 13, Q, AX + z + 2, '#454d52', 10)); }
      const kc = s === 'PA2' ? '#a64b32' : '#6e5a3a'; for (const z of [-24, 24]) { for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) p.wood.push(cyl(.16, .16, 3.4, end + 5 + dx, Q, AX + z + dz, '#7c5836', 7)); p.matte.push(cone(7.6, 2.8, end + 5, Q + 3.4, AX + z, kc, 4, Math.PI / 4), cone(3, 1.6, end + 5, Q + 5.6, AX + z, kc, 4, Math.PI / 4)); p.wood.push(box(5, .45, .6, end + 5, Q, AX + z + 2.8, '#a9794a'), box(5, .45, .6, end + 5, Q, AX + z - 2.8, '#a9794a')); glow.push([end + 5, Q + 3, AX + z]); }
      boatsB.push({ k: 'super', x: end + 19.6, y: WL, z: AX, ry: Math.PI / 2, s: s === 'PA1' ? .62 : .9, ph: 1, roll: .008, col: '#f7f7f5' }); berths++;
    } else ring(p, piles, boatsB, ppl, glow, g);
    terminal(s, p, glow, g, g);
    // terrace, cafe umbrellas
    for (let i = 0; i < 14; i++) { const x = 1431 - (i % 2) * 5, z = AX + 20 + Math.floor(i / 2) * 6.5; p.metal.push(cyl(.05, .05, 2.6, x, Q, z, '#dddddd', 5)); p.cloth.push(cone(1.9, .7, x, Q + 2.3, z, ['#ffffff', '#f2a65a', '#ffffff', '#3f8fa8'][i % 4], 8)); p.wood.push(cyl(.55, .55, .08, x, Q + .72, z, '#a9794a', 10)); p.matte.push(cyl(.05, .3, .72, x, Q, z, '#444444', 6)); for (const d of [0, 2.1, 4.2]) p.wood.push(box(.45, .46, .45, x + Math.cos(d) * 1.1, Q, z + Math.sin(d) * 1.1, '#8d6840')); }
    mesh(p, g); addGlow(g, glow);
    { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(.34, .1, .34), ledMat, led.length); led.forEach(([x, y, z], i) => { m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y - .1, z)); }); m.computeBoundingSphere(); g.add(m); }
    { const m = new THREE.InstancedMesh(paint(new THREE.CylinderGeometry(.3, .3, 1, 10).translate(0, -.5, 0), '#5b5148'), matte, piles.length), h = piles.filter(q => q[3]), cap = new THREE.InstancedMesh(paint(new THREE.ConeGeometry(.36, .45, 10).translate(0, .2, 0), '#f4f4f0'), gloss, h.length || 1);
      piles.forEach(([x, y, z, k], i) => { o3.position.set(x, y, z); o3.rotation.set(0, 0, 0); o3.scale.set(k ? .85 : 1.3, y + 1.5, k ? .85 : 1.3); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); }); h.forEach(([x, y, z], i) => cap.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, z))); m.castShadow = true; m.computeBoundingSphere(); cap.computeBoundingSphere(); g.add(m, cap); }
    for (const k in lib) fleet(geo[k], boatsB.filter(b => b.k === k), g, { bob: true });
    // people standing, sitting out and strolling along the promenade
    const shirt = ['#ffffff', '#e4573d', '#2f80b5', '#f0c04a', '#3f9c79', '#d98cb3', '#30475e']; for (let i = 0; i < 26; i++) ppl.push({ x: 1395 + hash(i * 2.2) * 50, y: Q, z: AX + (hash(i * 4.4) > .5 ? 1 : -1) * (12 + hash(i * 6.6) * 80), ry: hash(i) * 6 }); ppl.forEach((q, i) => { q.col = shirt[i % 7]; q.s = .94 + hash(i * 1.9) * .14; }); fleet(human, ppl, g, { tint: 'cloth' });
    fleet(human, Array.from({ length: 34 }, (_, i) => ({ i, x: 0, y: Q, z: 0, col: shirt[(i * 3) % 7] })), g, { tint: 'cloth', step: (w, t) => { const R = end - 1452, v = .9 + hash(w.i * 3) * .5, d = (t * v + hash(w.i * 5) * R * 2) % (R * 2), back = d > R; w.x = 1450 + (back ? 2 * R - d : d); w.z = AX + (back ? 1 : -1) * (1 + hash(w.i * 9) * 2.6); w.ry = back ? Math.PI : 0; w.y = Q + Math.abs(Math.sin(t * v * 4 + w.i)) * .04; } }); fleets[fleets.length - 1].live = true;
    g.add(label(`Bến du thuyền · ${berths} chỗ neo`, 1560, 30, AX, 'k')); return { berths };
  }
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x6fd6ff });

  const fountains = [];
  function ring(p, piles, boatsB, ppl, glow, g) { // PA3: Vòng Sóng, sàn vòng tròn Ø152 m quanh mặt nước
    const cx = 1720, cz = AX, sh = new THREE.Shape(); sh.absarc(0, 0, 76, 0, Math.PI * 2); const ho = new THREE.Path(); ho.absarc(0, 0, 64, 0, Math.PI * 2, true); sh.holes.push(ho);
    p.wood.push(paint(new THREE.ExtrudeGeometry(sh, { depth: .6, bevelEnabled: false, curveSegments: 96 }).rotateX(-Math.PI / 2).translate(cx, Q - .6, cz), '#b48a5a'));
    for (let i = 0; i < 56; i++) { const t = i / 56 * Math.PI * 2; piles.push([cx + Math.cos(t) * 66, Q - .6, cz + Math.sin(t) * 66, 0], [cx + Math.cos(t) * 74, Q - .6, cz + Math.sin(t) * 74, 0]); }
    for (const [r, n] of [[64.2, 150], [75.8, 178]]) { const at = i => { const t = i / n * Math.PI * 2; return V3(cx + Math.cos(t) * r, Q, cz + Math.sin(t) * r); }; for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1); if (r > 70 && Math.abs(a.z - cz) < 7 && a.x < cx) continue; p.metal.push(rod(a, V3(a.x, Q + 1.05, a.z), .035, '#c4ccd0', 4), rod(V3(a.x, Q + 1.05, a.z), V3(b.x, Q + 1.05, b.z), .045, '#e6eaec', 5), rod(V3(a.x, Q + .5, a.z), V3(b.x, Q + .5, b.z), .014, '#c4ccd0', 3)); } }
    for (let i = 0; i < 5; i++) { const t0 = i / 5 * Math.PI * 2 + .5; for (let k = 0; k < 9; k++) { const pts = []; for (let s = 0; s <= 24; s++) { const u = s / 24, ang = t0 + u * 1.05 + k * .012, r = 70 - Math.sin(u * Math.PI) * (8 + k * .7) + (k - 4) * .5; pts.push(V3(cx + Math.cos(ang) * r, Q + Math.sin(u * Math.PI) * (30 - k * 2 - Math.abs(u - .62) * 8), cz + Math.sin(ang) * r)); } p.gloss.push(tube(pts, k ? .28 : .95, '#fafaf6', 48, 8)); } }
    const rp = Array.from({ length: 64 }, (_, i) => [cx + Math.cos(i / 64 * Math.PI * 2) * 76.5, cz + Math.sin(i / 64 * Math.PI * 2) * 76.5]); g.add(tubeAlong(rp, Q - .3, .3, flowMat('#5fe3ff', 24, .35, .5), true));
    for (let i = 0; i < 22; i++) { const t = (i + .5) / 22 * Math.PI * 2; if (Math.abs(t - Math.PI) < .15) continue; p.metal.push(cyl(.06, .09, 4, cx + Math.cos(t) * 74.6, Q, cz + Math.sin(t) * 74.6, '#dfe4e6', 6)); glow.push([cx + Math.cos(t) * 74.6, Q + 4.1, cz + Math.sin(t) * 74.6]); }
    for (let i = 0; i < 30; i++) { const t = i * 2.4; ppl.push({ x: cx + Math.cos(t) * (66 + hash(i) * 8), y: Q, z: cz + Math.sin(t) * (66 + hash(i) * 8), ry: t }); }
    for (const [sd, sc] of [[1, 1], [-1, .84]]) { boatsB.push({ k: 'super', x: cx, y: WL, z: cz + sd * 83.5, ry: sd > 0 ? 0 : Math.PI, s: sc, ph: sd * 2, roll: .008, col: sd > 0 ? '#f7f7f5' : '#17324d' }); p.matte.push(box(9, .5, 5, cx, Q - .5, cz + sd * 76.5, '#b48a5a')); }
    for (let i = 0; i < 5; i++) boatsB.push({ k: 'speed', x: cx + Math.cos(i * 1.257) * 52, y: WL, z: cz + Math.sin(i * 1.257) * 52, ry: -i * 1.257 + Math.PI / 2, ph: i, col: ['#ffffff', '#d8452f', '#1f4f86'][i % 3] });
    // musical fountain
    const n = LITE ? 1400 : 3600, a = new Float32Array(n * 3), b = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const j = i % 25, an = j < 24 ? j / 24 * Math.PI * 2 : 0, r = j < 24 ? (j % 2 ? 26 : 15) : 0; a.set([cx + Math.cos(an) * r, WL, cz + Math.sin(an) * r], i * 3); b.set([hash(i * 1.1), hash(i * 2.3), j < 24 ? an : 9], i * 3); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(a, 3)); fg.setAttribute('aS', new THREE.BufferAttribute(b, 3)); fg.boundingSphere = new THREE.Sphere(V3(cx, 15, cz), 45);
    const f = new THREE.Points(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U({ uPx: { value: 1 } }), vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec3 aS; uniform float uTime, uPx; varying float vA; varying float vH;
      void main(){ float l = fract(uTime*.42 + aS.x), T = l*3.2, main = step(8., aS.z); float pw = main > .5 ? 20.5 : 11.5 + 4.*sin(uTime*.8 + aS.z*2.); vec3 q = position; float sp = (aS.y-.5);
      q.y += max(0., pw*T - 6.4*T*T); q.x += (main > .5 ? sp*2.2 : -cos(aS.z)*2.6 + sp*.6)*T; q.z += (main > .5 ? (fract(aS.y*7.)-.5)*2.2 : -sin(aS.z)*2.6 + sp*.6)*T; vA = (pw*T - 6.4*T*T > 0. ? 1. : 0.)*(1.-l*.6); vH = q.y;
      vec4 m = modelViewMatrix*vec4(q,1.); gl_Position = projectionMatrix*m; gl_PointSize = clamp(uPx*260./-m.z, 1., 7.*uPx);
      #include <logdepthbuf_vertex>
      }`, fragmentShader: `#include <logdepthbuf_pars_fragment>\nuniform float uDay, uTime; varying float vA, vH; void main(){
      #include <logdepthbuf_fragment>
      vec2 c = gl_PointCoord-.5; float a = smoothstep(.5,.1,length(c))*vA*.5; vec3 lit = .5+.5*cos(uTime*.5+vH*.12+vec3(0.,2.1,4.2)); gl_FragColor = vec4(mix(lit*1.8, vec3(.93,.97,1.), smoothstep(.1,.6,uDay)), a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); f.renderOrder = 6; f.material.uniforms.uPx.value = Math.min(devicePixelRatio, 2); g.add(f); fountains.push(f);
  }

  function terminal(s, p, glow, g, G) { // marina terminal north of the axis, long side facing the basin
    const x = 1408, z = -2318, W = 26, D = 74;
    const glaz = (cx, cz, w, h, d, y, step = 3.2) => { p.window.push(box(w, h, d, cx, y, cz, '#48636e')); for (let k = -d / 2; k <= d / 2 + .01; k += step) for (const e of [-1, 1]) p.gloss.push(box(.14, h, .14, cx + e * (w / 2 + .03), y, cz + k, '#e9ebe9')); for (let k = -w / 2; k <= w / 2 + .01; k += step) for (const e of [-1, 1]) p.gloss.push(box(.14, h, .14, cx + k, y, cz + e * (d / 2 + .03), '#e9ebe9')); };
    p.stone.push(box(W + 12, .3, D + 10, x + 2, Q, z, '#e4dccb')); const y0 = Q + .3;
    if (s === 'PA1') { // timber lodge, deep eaves, planted roof
      for (const [dz, l] of [[-22, 28], [10, 36]]) { glaz(x, z + dz, 15, 4, l, y0); p.wood.push(box(16.4, .35, l + 2, x, y0 + 4, z + dz, '#a67a4b')); glaz(x - 1, z + dz, 10, 3, l - 6, y0 + 4.35); p.matte.push(tf(gable(l + 7, 23, 6, 0, 0, 0, '#6f5b3d'), x, y0 + 7.2, z + dz, Math.PI / 2)); for (let k = -l / 2; k <= l / 2; k += 5.5) for (const e of [-9.8, 9.8]) p.wood.push(rod(V3(x + e, y0, z + dz + k), V3(x + e, y0 + 7.6, z + dz + k), .2, '#8a5f38', 8)); for (let k = -l / 2; k < l / 2; k += .9) p.wood.push(box(.1, 2.9, .22, x + 5.2, y0 + 4.4, z + dz + k, '#b07f4d')); }
      p.wood.push(box(9, .3, 14, x, y0 + 4, z - 8, '#a67a4b'));
    } else if (s === 'PA2') { // three tiled gables with Khmer-style tiers and an arcade
      for (const [dz, k] of [[-25, .85], [0, 1.15], [25, .85]]) { const w = 17 * k, d = 19 * k, h = 5.2 * k; p.matte.push(box(w, h, d, x, y0, z + dz, '#f3e8cf')); p.window.push(box(w + .1, h * .55, d * .8, x, y0 + h * .2, z + dz, '#4a6470')); for (let i = 0; i <= 6; i++) p.matte.push(box(w + .3, h * .6, .5, x, y0 + h * .18, z + dz - d * .4 + i * d * .8 / 6, '#f3e8cf'));
        for (let t = 0; t < 3; t++) p.matte.push(tf(gable((w + 7) * (1 - t * .2), (d + 4) * (1 - t * .26), 5.2 * k, 0, 0, 0, ['#b5532f', '#c4622f', '#a8452b'][t]), x, y0 + h + t * 1.9 * k, z + dz)); for (const e of [-1, 1]) p.gloss.push(cone(.4, 3.4, x + e * (w + 7) * .3, y0 + h + 8.4 * k, z + dz, '#e2b13c', 6)); for (let i = 0; i < 5; i++) p.gloss.push(cyl(.32, .38, h, x + w / 2 + 3, y0, z + dz - d / 2 + 1 + i * (d - 2) / 4, '#fbf3df', 10)); }
      for (const dz of [-13, 13]) glaz(x, z + dz, 9, 3.6, 8, y0);
    } else { // wave roof over a glass hall
      glaz(x - 1, z, 18, 5, D - 12, y0); p.gloss.push(box(20, .4, D - 9, x - 1, y0 + 5, z, '#f4f3ee')); glaz(x - 2, z, 14, 3.6, D - 26, y0 + 5.4);
      const nx = 14, nz = 60, f = (u, v) => y0 + 11.4 + Math.sin(v * Math.PI * 3.2) * 2.6 * (.55 + u * .6) + Math.sin(u * Math.PI) * 1.6 + u * 2; for (const [dy, col] of [[0, '#fbfbf8'], [-.45, '#e3d3b8']]) { const pos = [], ix = []; for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) { const u = j / nx, v = i / nz; pos.push(x - 15 + u * 34, f(u, v) + dy, z - D / 2 - 4 + v * (D + 8)); if (i < nz && j < nx) { const a = i * (nx + 1) + j; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); r.setIndex(ix); r.computeVertexNormals(); p.gloss.push(paint(r, col)); }
      for (let i = 0; i <= 8; i++) { const v = .06 + i * .11; for (const e of [-1, 1]) p.gloss.push(rod(V3(x + 14, y0, z - D / 2 - 4 + v * (D + 8)), V3(x + 14 + e * 2, f((29 + e * 2) / 34, v) - .3, z - D / 2 - 4 + (v + e * .025) * (D + 8)), .16, '#f4f3ee', 7)); }
    }
    for (let i = 0; i < 9; i++) glow.push([x + 14, y0 + 3.4, z - 32 + i * 8]);
    // harbour control tower
    const tx = 1432, tz = -2404; p.gloss.push(cyl(1.7, 2.3, 17, tx, Q, tz, s === 'PA1' ? '#a67a4b' : '#f3f1ea', 20), cyl(4.4, 3.2, 1.2, tx, Q + 17, tz, '#e9e7df', 20), cyl(4.6, 4.6, .5, tx, Q + 21.4, tz, '#e9e7df', 20)); p.window.push(cyl(4.3, 3.8, 3.2, tx, Q + 18.2, tz, '#3b5560', 16)); p.metal.push(cyl(.08, .14, 7, tx, Q + 21.9, tz, '#dddddd', 6), rod(V3(tx - 1.6, Q + 23.6, tz), V3(tx + 1.6, Q + 23.6, tz), .12, '#dddddd', 5));
    // flags at the terminal
    for (let i = 0; i < 7; i++) { p.metal.push(cyl(.05, .08, 10, 1440, Q, -2264 + i * 4.6 - 14, '#e4e8ea', 6)); p.cloth.push(box(.04, 1.5, 2.5, 1440, Q + 8.2, -2264 + i * 4.6 - 12.7, i === 3 ? '#d42a20' : ['#2e86c1', '#ffffff', '#f2a65a'][i % 3])); }
    // arrival court: parking bays, planters, seats
    { const put = (g, mt, list, col) => { const im = new THREE.InstancedMesh(g, mt, list.length), o = new THREE.Object3D(), k = new THREE.Color(); list.forEach(([x, z, r = 0, sc = 1, y = Q + .03], i) => { o.position.set(x, y, z); o.rotation.y = r; o.scale.setScalar(sc); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (col) im.setColorAt(i, k.set(col[i % col.length])); }); im.castShadow = im.receiveShadow = true; G.add(im); };
      const cars = [], bush = []; for (let i = 0; i < 8; i++) { const z = -2224 + i * 2.9; p.stone.push(box(5.2, .04, .12, 1382, Q + .02, z - 1.45, '#ffffff')); if (i % 4 !== 2) cars.push([1382, z, i % 3 ? 0 : Math.PI]); }
      p.stone.push(box(5.4, .03, 23.4, 1382, Q, -2213.8, '#6d6e6c')); for (let i = 0; i < 5; i++) { const z = -2214 + i * 3.4; p.stone.push(box(1.7, .62, 2.6, 1390, Q, z, '#efebe0')); for (let j = -1; j < 2; j++) bush.push([1390, z + j * .75, j, .55, Q + .5]); }
      for (const z of [-2262, -2215]) for (let i = 0; i < 3; i++) { p.stone.push(box(4.4, .5, 1.5, 1398 + i * 7, Q, z, '#efebe0')); for (let j = -1; j < 2; j++) bush.push([1398 + i * 7 + j * 1.35, z, j, .55, Q + .4]); }
      for (let i = 0; i < 8; i++) { const t = (i + .5) / 8 * Math.PI * 2, x = 1409 + Math.cos(t) * 18.6, z = -2238.5 + Math.sin(t) * 18.6; p.metal.push(cyl(.07, .11, 6.4, x, Q, z, '#3a4147', 7), box(.9, .14, .34, x, Q + 6.4, z, '#3a4147')); glow.push([x, Q + 6.3, z]); }
      if (s === 'PA3') for (let i = 0; i < 4; i++) { const z = -2186 + i * 24; for (let r = 0; r < 4; r++) p.gloss.push(box(2.6, .1, 14.5, 1397 + r * 3.3, Q + 4.55, z, '#1d3148')); p.metal.push(box(1.8, 1, 1.8, 1410, Q + 4.35, z - 6.5, '#c3c8ca'), box(1.8, 1, 1.8, 1410, Q + 4.35, z - 3.8, '#c3c8ca')); }
      put(M.car, matte, cars, ['#f3f3f1', '#30343a', '#9da4a8', '#8d2f28', '#31547a']); put(M.bush, leafMat, bush, ['#f2f6dc', '#ffe6c8']); }
    // restaurants south of the axis
    for (let i = 0; i < 4; i++) { const cz = -2186 + i * 24, c = 1402; p.stone.push(box(18, .25, 20, c + 2, Q, cz, '#e4dccb')); glaz(c - 1, cz, 12, 3.6, 15, Q + .25, 3); s === 'PA3' ? p.gloss.push(box(17, .45, 18.5, c + 1, Q + 3.9, cz, '#f6f5f0')) : p.matte.push(tf(gable(19, 16, 3.6, 0, 0, 0, s === 'PA2' ? '#b5532f' : '#6f5b3d'), c, Q + 3.9, cz, Math.PI / 2)); for (const e of [-7.5, 7.5]) p.wood.push(cyl(.16, .16, 3.7, c + 8.4, Q + .25, cz + e, '#8a5f38', 7)); glow.push([c + 8, Q + 3.2, cz]); }
  }

  return {
    common, build, fisher: geo.fisher, MATS,
    show(s) { common.visible = s !== 'HT'; },
    setNight(night, day) { glass.emissiveIntensity = night * .28; windowM.emissiveIntensity = night * .85; const e = .12 + day * .78; for (const m of [hullMat, gloss, metal, glass, windowM]) m.envMapIntensity = e; movers.forEach(m => { m.m.children.forEach(c => { if (c.material.envMapIntensity !== undefined) c.material.envMapIntensity = e; }); }); SH.day.value = .16 + day * .84; SH.sky.value.setHSL(.56, .3, .06 + day * .5); beacons.forEach(b => b.userData.n = night); },
    update(t, dt, camera) {
      SH.time.value = t; if (!common.visible) return; const far = Math.hypot(camera.position.x - 1650, camera.position.y, camera.position.z - AX); if (far > 4500) return;
      movers.forEach(m => { m.s = (m.s + dt * m.v / m.len) % 1; const p = m.c.getPointAt(m.s), q = m.c.getTangentAt(m.s); m.g.position.copy(p); m.g.rotation.y = Math.atan2(-q.z, q.x); m.m.rotation.x = m.heel + Math.sin(t * .9 + m.ph) * .03; m.m.rotation.z = Math.sin(t * 1.1 + m.ph) * .012 + (m.v > 9 ? .05 : 0); m.m.position.y = Math.sin(t * 1.2 + m.ph) * .1; });
      buoys.forEach(b => { b.rotation.x = Math.sin(t * 1.1 + b.userData.ph) * .12; b.rotation.z = Math.cos(t * .9 + b.userData.ph) * .1; b.position.y = .2 + Math.sin(t * 1.3 + b.userData.ph) * .18; });
      beacons.forEach(b => { b.scale.setScalar(Math.sin(t * 2 + b.userData.ph) > .2 ? 1 + (b.userData.n || 0) * .9 : .25); });
      const near = far < 1400; fleets.forEach(f => { if (f.g.visible && (f.live || (near && f.bob))) place(f, t); });
    }
  };
}
const SH = { time: { value: 0 }, day: { value: 1 }, sky: { value: new THREE.Color() } };
const waterHead = '#include <common>\n#include <logdepthbuf_pars_vertex>\n';
