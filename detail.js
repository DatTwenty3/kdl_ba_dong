// Chi tiết cận cảnh: cây có tán lá, mặt tiền nhà, đường nhựa, xe cộ, cột điện.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const merge = a => mergeGeometries(a, false);
export const GL = { uT: { value: 0 }, uNight: { value: 0 } };
const NOISE = `
float hh(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x*p.y*4.); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.55+vn(p*2.3+7.)*.3+vn(p*5.1+3.)*.15; }`;

/* ---------------- foliage ---------------- */
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a);
function atlas() {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.lineCap = 'round';
  const g = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
  // A: casuarina crown from the side: ascending boughs carrying drooping needle tufts
  x.save(); x.beginPath(); x.rect(0, 0, 512, S); x.clip();
  x.strokeStyle = '#6d5a48'; x.lineWidth = 7; x.beginPath(); x.moveTo(256, S); x.lineTo(258, 60); x.stroke();
  const prof = t => 222 * Math.pow(Math.sin(Math.PI * Math.min(1, t * .74 + .03)), 1.05);
  for (let i = 0; i < 230; i++) {
    const t = Math.pow(R(), .9), y0 = 50 + t * 900, sd = R() < .5 ? -1 : 1, len = prof(t) * rr(.45, 1.02), rise = len * rr(.25, .6), sh = rr(-1, 1);
    const at = u => [256 + sd * len * u, y0 - rise * Math.sin(u * 1.9) * .9 + u * u * 26];
    x.strokeStyle = '#5f5142'; x.lineWidth = 2; x.beginPath(); x.moveTo(256, y0); for (let u = .1; u <= 1; u += .1) x.lineTo(...at(u)); x.stroke();
    for (let k = 0; k < 34; k++) { const u = rr(.12, 1), [px, py] = at(u), d = rr(16, 46); x.strokeStyle = g(rr(88, 112), rr(22, 38), 33 + sh * 8 + rr(-7, 9) + (1 - t) * 6); x.lineWidth = rr(1.4, 2.8); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + sd * rr(2, 14), py + d * .3, px + sd * rr(-4, 16), py + d); x.stroke(); }
  }
  x.restore();
  // B: broadleaf cluster
  for (let i = 0; i < 620; i++) { const a = R() * 7, q = Math.sqrt(R()), r = q * (205 + 28 * Math.sin(a * 5) + 14 * Math.sin(a * 11)), px = 768 + Math.cos(a) * r, py = 256 + Math.sin(a) * r;
    x.save(); x.translate(px, py); x.rotate(R() * 7); x.fillStyle = g(rr(84, 116), rr(32, 52), 36 + (i / 620) * 14 - (py - 256) * .035 + rr(-6, 6)); x.beginPath(); x.ellipse(0, 0, rr(11, 21), rr(5, 9), 0, 0, 7); x.fill(); x.restore(); }
  // C: palm frond, base on the left
  { x.strokeStyle = '#97a452'; x.lineWidth = 6; x.beginPath(); x.moveTo(520, 640); x.lineTo(1014, 640); x.stroke();
    for (let i = 0; i < 74; i++) { const u = i / 74, px = 530 + u * 480, L = 108 * Math.pow(Math.sin(Math.PI * Math.min(1, u * .86 + .12)), .6); for (const s of [-1, 1]) { x.strokeStyle = g(rr(78, 104), rr(36, 52), rr(34, 50)); x.lineWidth = rr(4, 6.5); x.beginPath(); x.moveTo(px, 640); x.quadraticCurveTo(px + L * .35, 640 + s * L * .7, Math.min(1016, px + L * .62), 640 + s * L); x.stroke(); } } }
  // D: casuarina bough whorl from above
  for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283 + rr(-.1, .1), L = rr(70, 118); for (let k = 0; k < 26; k++) { const q = rr(.05, 1) * L, px = 640 + Math.cos(a) * q, py = 896 + Math.sin(a) * q, b = a + rr(-1, 1), d = rr(8, 22); x.strokeStyle = g(rr(88, 112), rr(22, 38), rr(26, 48)); x.lineWidth = rr(1.4, 2.8); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * d, py + Math.sin(b) * d); x.stroke(); } }
  // E: plain patch for trunks
  x.fillStyle = '#fff'; x.fillRect(776, 776, 248, 248);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const RECT = { A: [0.004, 0.004, .496, .996], B: [.506, .506, .994, .994], C: [.506, .262, .994, .488], D: [.506, .006, .744, .244] };
function build() { const p = [], n = [], u = [], c = [];
  const o = {
    quad(P, r, col, N) { // P: 4 corners (0,0)(1,0)(1,1)(0,1)
      const [a, b, d, e] = RECT[r], U = [[a, b], [d, b], [d, e], [a, e]], k = new THREE.Color(col); for (const i of [0, 1, 2, 0, 2, 3]) { p.push(P[i].x, P[i].y, P[i].z); const q = N(P[i]); n.push(q.x, q.y, q.z); u.push(...U[i]); c.push(k.r, k.g, k.b); } },
    solid(g) { g = g.index ? g.toNonIndexed() : g; const a = g.attributes; for (let i = 0; i < a.position.count; i++) { p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); u.push(.88, .12); c.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)); } },
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; } };
  return o; }

export function foliage(H) {
  const tex = atlas(), { cyl, ball } = H, F = {};
  const mat = () => { const m = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide });
    m.onBeforeCompile = s => { s.uniforms.uT = GL.uT;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        { float ph = instanceMatrix[3].x*.05 + instanceMatrix[3].z*.07, w = transformed.y*transformed.y*.0016; transformed.x += sin(uT*1.1+ph)*w + sin(uT*2.7+ph*3.+transformed.z)*w*.35; transformed.z += cos(uT*.9+ph)*w*.6; }
        #endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `{ vec4 t = texture2D(map, vMapUv); vec2 du = max(abs(dFdx(vMapUv)), abs(dFdy(vMapUv)))*1024.; float lod = max(0., log2(max(du.x, du.y))); vec3 lf = t.rgb/max(t.a, .08); if (vMapUv.x < .76 || vMapUv.y > .25) { lf = mix(vec3(dot(lf, vec3(.3,.6,.1))), lf, .66)*vec3(1.04,.94,.92); } diffuseColor.rgb *= lf; diffuseColor.a *= clamp(t.a*(1.+lod*.32), 0., 1.); }`)
        .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
    return m; };
  const up = (cx, cy, cz, k) => q => V3((q.x - cx) * k, 1 + (q.y - cy) * k * .5, (q.z - cz) * k).normalize();
  { const b = build(); b.solid(cyl(.09, .27, 9, 0, 0, 0, '#a08d78', 6)); const N = up(0, 6, 0, .34);
    for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + .2, w = 3.3 - i * .15, x = Math.cos(a) * w, z = Math.sin(a) * w; b.quad([V3(-x, 2.1, -z), V3(x, 2.1, z), V3(x, 15, z), V3(-x, 15, -z)], 'A', ['#ffffff', '#e6eedf', '#f3f6ea'][i], N); }
    [[4.6, 2.9], [6.8, 2.7], [9, 2.1], [11.4, 1.35]].forEach(([y, r], i) => { const t = (i % 2 ? .28 : -.28) * r, a = i * .9, cs = Math.cos(a), sn = Math.sin(a), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => V3((u * cs - v * sn) * r, y + u * t, (u * sn + v * cs) * r)); b.quad(P, 'D', ['#c9d3c0', '#dbe4d0', '#eef3e4', '#ffffff'][i], N); });
    F.casuarina = b.done(); }
  const broad = (b, cx, cy, cz, r, sy, n, col, size = 1.15) => { const N = q => V3(q.x - cx, (q.y - cy) / sy + r * .35, q.z - cz).normalize(), C0 = new THREE.Color(col);
    for (let i = 0; i < n; i++) { const yy = 1 - (i + .5) / n * 1.75, q = Math.sqrt(Math.max(0, 1 - yy * yy)), a = i * 2.39996 + cx, d = V3(Math.cos(a) * q, yy, Math.sin(a) * q), p = V3(cx + d.x * r * .62, cy + d.y * r * sy * .62, cz + d.z * r * .62);
      const f = d.clone().add(V3(rr(-.5, .5), rr(-.1, .7), rr(-.5, .5))).normalize(), ux = V3(0, 1, 0).cross(f); if (ux.length() < .1) ux.set(1, 0, 0); ux.normalize().multiplyScalar(r * size * .62); const uy = f.clone().cross(ux).normalize().multiplyScalar(r * size * .62);
      const sh = .72 + .3 * (yy * .5 + .5); b.quad([p.clone().sub(ux).sub(uy), p.clone().add(ux).sub(uy), p.clone().add(ux).add(uy), p.clone().sub(ux).add(uy)], 'B', C0.clone().multiplyScalar(sh), N); } };
  const mk = (f) => { const b = build(); f(b); return b.done(); };
  F.shade = mk(b => { b.solid(cyl(.2, .34, 4.6, 0, 0, 0, '#978470', 6)); broad(b, 0, 6.5, 0, 3.6, .8, 17, '#f0ffe0'); broad(b, 1.4, 7.9, .7, 2.3, .8, 8, '#ffffff'); });
  F.tree = mk(b => { b.solid(cyl(.17, .3, 3.6, 0, 0, 0, '#9a8773', 6)); broad(b, 0, 5.2, 0, 3, .85, 14, '#eaffd6'); broad(b, 1.1, 6.5, -.5, 2, .85, 7, '#ffffff'); });
  F.fruit = mk(b => { b.solid(cyl(.13, .2, 1.8, 0, 0, 0, '#75614e', 5)); broad(b, 0, 2.9, 0, 2.05, .8, 11, '#d8f5c4'); for (let i = 0; i < 5; i++) b.solid(ball(.17, Math.cos(i * 1.26) * 1.45, 2.3 + (i % 2) * .7, Math.sin(i * 1.26) * 1.45, '#e8a21c', 1, 0)); });
  F.bush = mk(b => { broad(b, 0, .65, 0, 1.25, .7, 6, '#f6ffd8', 1.3); });
  const roots = (b, n, y, r) => { for (let i = 0; i < n; i++) { const g = new THREE.CylinderGeometry(.035, .06, y * 1.2, 3); g.rotateZ(.55); g.translate(r, y * .5, 0); g.rotateY(i * 6.283 / n); const k = new THREE.Color('#7a6650'), a = new Float32Array(g.attributes.position.count * 3); for (let j = 0; j < a.length; j += 3) a.set([k.r, k.g, k.b], j); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); b.solid(g); } };
  F.mang = mk(b => { roots(b, 5, 1.7, .5); b.solid(cyl(.1, .15, 1.9, 0, 1.3, 0, '#6d5b48', 4)); broad(b, 0, 3.7, 0, 2.6, .66, 10, '#cfe8bf', 1.2); broad(b, 1.3, 3.3, .8, 1.7, .66, 4, '#bcd8ae', 1.25); });
  F.mangrove = mk(b => { roots(b, 4, 1.2, .35); broad(b, 0, 2.5, 0, 1.9, .72, 9, '#cfe8bf', 1.2); });
  F.palm = mk(b => { let px = 0, py = 0; for (let i = 0; i < 6; i++) { const g = new THREE.CylinderGeometry(.15 - i * .008, .19 - i * .012, 1.42, 7); g.rotateZ(-i * .035); g.translate(px, py + .7, 0); const k = new THREE.Color(i % 2 ? '#8f7f69' : '#a2917a'), a = new Float32Array(g.attributes.position.count * 3); for (let j = 0; j < a.length; j += 3) a.set([k.r, k.g, k.b], j); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); b.solid(g); px += Math.sin(i * .035) * 1.38 + .02; py += 1.36; }
    for (let i = 0; i < 6; i++) b.solid(ball(.17, px + Math.cos(i) * .3, py - .25, Math.sin(i) * .3, i % 2 ? '#8f9a45' : '#a9813f', 1, 0));
    const N = q => V3((q.x - px) * .22, 1, q.z * .22).normalize(); for (let i = 0; i < 15; i++) { const a = i * 2.39996, el = .95 - (i / 15) * 1.25, L = rr(3.5, 4.3), cs = Math.cos(a), sn = Math.sin(a), seg = 4, pt = []; let r = .05, y = py + .1, e = el; for (let k = 0; k <= seg; k++) { pt.push([r, y]); r += Math.cos(e) * L / seg; y += Math.sin(e) * L / seg; e -= .42; }
      const [u0, v0, u1, v1] = RECT.C; for (let k = 0; k < seg; k++) { const w = .85, A = pt[k], B = pt[k + 1], P = (q, s) => V3(px + q[0] * cs - s * w * sn, q[1] - Math.abs(s) * .22, q[0] * sn + s * w * cs), du = (u1 - u0) / seg, save = RECT.C; RECT.C = [u0 + du * k, v0, u0 + du * (k + 1), v1]; b.quad([P(A, -1), P(B, -1), P(B, 1), P(A, 1)], 'C', i % 5 === 4 ? '#d9cf9a' : '#f2ffdc', N); RECT.C = save; } } });
  return { F, mat };
}

/* ---------------- house walls and roofs ---------------- */
const local = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL, vNl; flat varying vec3 vS; flat varying float vId;').replace('#include <begin_vertex>', `#include <begin_vertex>
  #ifdef USE_INSTANCING
  vS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vId = fract(instanceMatrix[3].x*.0713+instanceMatrix[3].z*.0397);
  #endif
  vL = position*vS; vNl = normal;`); s.uniforms.uNight = GL.uNight; };
export function wallMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86 });
  m.onBeforeCompile = s => { local(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying vec3 vL, vNl; flat varying vec3 vS; flat varying float vId; float gLit = 0., gGls = 0.;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { bool fz = abs(vNl.z) > .5, wall = abs(vNl.y) < .5; float L = fz ? vS.x : vS.z, u = (fz ? vL.x : vL.z) + L*.5, v = vL.y, fw = fwidth(u) + fwidth(v), near = 1. - smoothstep(.12, .5, fw);
        if (wall) {
          float st = fb(vec2(u*.6 + vId*90., v*.35)), sk = fb(vec2(u*3. + vId*31., v*.18));
          diffuseColor.rgb *= .86 + .2*st; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33,.31,.26), smoothstep(.52, .8, sk)*.32);
          diffuseColor.rgb *= mix(.66, 1., smoothstep(.0, .7, v)) * mix(1., .68, smoothstep(vS.y-.55, vS.y, v));
          if (vS.y < 2.5) { diffuseColor.rgb = mix(vec3(.36,.38,.39), vec3(.38,.29,.2), step(.55, vId)) * (.85 + .3*st) * (1. - .28*near*(.5+.5*sin(u*28.))); }
          else {
            if (v < .4) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27,.25,.23), .75);
            float n = max(1., floor(L/3.3)), bw = L/n, id = floor(u/bw), q = (fract(u/bw)-.5)*bw, fl = floor(v/3.35), y = v - fl*3.35; float h = hh(vec2(id + fl*17. + (vNl.z>.5?3.:9.) + vNl.x*5., vId*977.));
            bool room = vS.y - fl*3.35 > 2.5, front = vNl.z > .5; vec3 trim = mix(vec3(.85), mix(vec3(.13,.3,.24), vec3(.33,.2,.11), step(.5, fract(vId*7.))), step(.35, fract(vId*13.)));
            if (room && front && fl < .5 && abs(id - floor(n*.5)) < .5) { float dw = min(1.35, bw*.42); if (abs(q) < dw && y < 2.4) { diffuseColor.rgb = (abs(q) > dw-.09 || y > 2.31) ? trim : trim*.55*(1. - .35*near*step(.86, fract(q*2.6))); gLit = .25*step(.45, h); } }
            else if (room && h > .22 && bw > 1.9) { float ww = .68, a = abs(q); if (a < ww && y > .95 && y < 2.2) { bool fr = a > ww-.075 || y < 1.03 || y > 2.12 || abs(a) < .035; diffuseColor.rgb = fr ? trim : vec3(.055,.085,.1)*(1.+1.4*smoothstep(1., 2.2, y+q*.4)); if (!fr) { gGls = 1.; gLit = step(.5, h); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5), near*.5*step(.86, fract(q*7.5))); } }
              else if (a < ww+.14 && ((y > .85 && y < .95) || (y > 2.2 && y < 2.32))) diffuseColor.rgb *= 1.14;
              else if (h > .72 && a > ww && a < ww+.55 && y > .95 && y < 2.2) diffuseColor.rgb = trim*(.8 - .3*near*step(.6, fract(y*9.))); }
            if (vS.y > 5. && abs(v - 3.35) < .16) diffuseColor.rgb *= 1.15;
          } } }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .12, gGls);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.,.66,.33)*gLit*uNight*1.1;'); };
  return m;
}
export function roofMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .08 });
  m.onBeforeCompile = s => { local(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL, vNl; flat varying vec3 vS; flat varying float vId;' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      if (vNl.y > .2) { float near = 1. - smoothstep(.05, .2, fwidth(vL.x) + fwidth(vL.z)), d = fb(vL.xz*.5 + vId*70.), k = step(.6, vId);
        diffuseColor.rgb *= .8 + .36*d; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24,.18,.13), smoothstep(.56, .8, fb(vec2(vL.x*1.6 + vId*40., vL.z*.25)))*.45);
        float wave = .5+.5*sin(vL.x*mix(26., 21., k)), row = smoothstep(0., .25, fract(vL.z*3.1)); diffuseColor.rgb *= mix(1., .74 + .34*wave, near) * mix(1., mix(1., .72 + .3*row, k), near);
        diffuseColor.rgb *= 1. - .35*(1. - smoothstep(.0, .22, abs(vL.z))); }
      else if (vNl.y < -.5) diffuseColor.rgb *= .35; else diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62,.58,.5), .7);`); };
  return m;
}

/* ---------------- extra ground grain when the camera is near ---------------- */
export function grain(s) {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG; varying float vGd;').replace('#include <project_vertex>', '#include <project_vertex>\nvG = (modelMatrix*vec4(transformed,1.)).xz; vGd = -mvPosition.z;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG; varying float vGd;' + NOISE).replace('#include <map_fragment>', `#include <map_fragment>
    { float k = 1. - smoothstep(120., 620., vGd); if (k > 0.) { float a = fb(vG*.33), b = fb(vG*1.9+11.), c = vn(vG*9.); vec3 q = diffuseColor.rgb; float gr = smoothstep(0., .05, q.g - max(q.r, q.b)*.97);
      float m = (a-.5)*.42 + (b-.5)*.5 + (c-.5)*.3*(1.-smoothstep(20., 110., vGd)); diffuseColor.rgb *= 1. + m*k*(.75+.45*gr); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.8,1.1,.62), k*gr*smoothstep(.5, .72, b)*.5); } }`);
}

/* ---------------- roads ---------------- */
export const RC = { x: 1409, z: -2238.5, r: 17, isl: 7.5, q: 2.8 };           // roundabout on the quay
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lift = (x, z, on) => on && x > 1310 && z > -2264 && z < -2212 ? sst(1312, 1374, x) * (RC.q - .42) : 0;
const smooth = (c, step) => { if (c.length < 3) { const L = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]), n = Math.max(1, Math.ceil(L / step)); return Array.from({ length: n + 1 }, (_, i) => [c[0][0] + (c[1][0] - c[0][0]) * i / n, c[0][1] + (c[1][1] - c[0][1]) * i / n]); }
  const cv = new THREE.CatmullRomCurve3(c.map(([x, z]) => V3(x, 0, z)), false, 'centripetal'); cv.arcLengthDivisions = 600; return cv.getSpacedPoints(Math.ceil(cv.getLength() / step)).map(p => [p.x, p.z]); };
const nearest = (P, x, z) => { let b = 1e9, k = 0; for (let i = 0; i < P.length; i++) { const d = (P[i][0] - x) ** 2 + (P[i][1] - z) ** 2; if (d < b) { b = d; k = i; } } return [Math.sqrt(b), k]; };
const worldMat = (body, o = {}) => { const m = new THREE.MeshStandardMaterial({ roughness: .93, ...o }); m.customProgramCacheKey = () => body; m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rd; varying vec2 vRd; varying vec3 vW3;').replace('#include <project_vertex>', '#include <project_vertex>\nvRd = rd; vW3 = (modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRd; varying vec3 vW3;' + NOISE).replace('#include <color_fragment>', body); }; return m; };
export const asphalt = () => worldMat(`{ vec2 p = vW3.xz; float n = 1. - smoothstep(.06, .4, fwidth(p.x)+fwidth(p.y)), a = fb(p*.16), g = vn(p*14.), e = abs(vRd.x);   // rd.x: -1..1 across
  vec3 c = mix(vec3(.105,.108,.112), vec3(.165,.163,.158), a); c *= 1. + (g-.5)*.5*n; float tr = exp(-pow((e-.5)/.13, 2.)); c *= 1. + .16*tr; 
  float pt = step(.77, vn(floor(p*vec2(.21,.27))*3.7)); c *= 1. - .2*pt; float ck = abs(fb(p*.55)-.5); c *= 1. - .3*n*smoothstep(.55, .75, vn(p*.09+5.))*(1.-smoothstep(.0, .008, ck));
  c = mix(c, vec3(.34,.29,.21), smoothstep(.86, 1.03, e + (fb(p*.7)-.5)*.22)*.62); diffuseColor.rgb = c; }`);
export const pavers = () => worldMat(`{ vec2 p = vW3.xz; float f = fwidth(p.x)+fwidth(p.y), n = 1.-smoothstep(.05, .28, f); vec2 q = p/.5; q.x += .5*mod(floor(q.y), 2.); vec2 w = fract(q); float j = step(.05, w.x)*step(.05, w.y), t = hh(floor(q)*1.7);
  vec3 c = mix(vec3(.46,.42,.36), vec3(.53,.47,.39), fb(p*.2)); c *= 1. + (t-.5)*.22*n; c = mix(c, mix(c*.62, c, j), n); if (vRd.x > .5) c = vec3(.56,.55,.52)*(.85+.25*fb(p*1.3)); if (vRd.x > 1.5) c = vec3(.38,.33,.25)*(.8+.4*fb(vec2(p.x+p.y, vW3.y)*1.2)); diffuseColor.rgb = c; }`);

export function roads(ex, opt, H) {
  const G = new THREE.Group(), Y = .5, KB = .17, list = [];
  for (const [k, [w, c0]] of Object.entries(ex)) { let c = c0; if (opt && k === '913EW') c = [...c0.filter(p => p[0] < 1290), [1322, -2243.6], [1350, -2241.4], [1376, -2239.2], [RC.x - RC.r + 3, -2238.6]]; list.push({ k, w, P: smooth(c, 3) }); }
  const y = (x, z) => Y + lift(x, z, opt);
  // junctions: an end of one road lying on another
  const J = []; for (const r of list) for (const e of [r.P[0], r.P[r.P.length - 1]]) for (const o of list) { if (o === r) continue; const [d, i] = nearest(o.P, ...e); if (d > 13) continue; const p = o.P[i], R = Math.max(r.w, o.w) / 2 + 4.5, end = i < 6 || i > o.P.length - 7; const hit = J.find(j => Math.hypot(j.x - p[0], j.z - p[1]) < 14); if (hit) { hit.T ||= !end; hit.R = Math.max(hit.R, R); } else J.push({ x: p[0], z: p[1], R, T: !end }); }
  const inJ = (x, z, m = 0) => J.some(j => Math.hypot(j.x - x, j.z - z) < j.R + m), onOther = (r, x, z, m) => list.some(o => o !== r && nearest(o.P, x, z)[0] < o.w / 2 + m);
  const sink = () => ({ p: [], u: [], n: 0, q(a, b, c, d, r0, r1) { this.p.push(...a, ...b, ...c, ...b, ...d, ...c); this.u.push(...r0, ...r1, ...r0, ...r1, ...r1, ...r0); }, mesh(m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('rd', new THREE.Float32BufferAttribute(this.u, 2)); g.computeVertexNormals(); const q = new THREE.Mesh(g, m); q.receiveShadow = true; q.material.side = THREE.DoubleSide; return q; } });
  const A = sink(), S = sink(), M = sink(), poles = [], bank = sink();
  const F = r => r.P.map((p, i) => { const a = r.P[Math.max(0, i - 1)], b = r.P[Math.min(r.P.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0], p[1], (b[0] - a[0]) / n, (b[1] - a[1]) / n]; });
  const at = (f, o, h = 0) => { const X = f[0] - f[3] * o, Z = f[1] + f[2] * o; return [X, y(f[0], f[1]) + h, Z]; };
  for (const r of list) { const f = F(r), hw = r.w / 2; r.f = f;
    for (let i = 0; i < f.length - 1; i++) { const a = f[i], b = f[i + 1], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      for (const [o0, o1] of [[-hw, 0], [0, hw]]) { A.q(at(a, o0), at(a, o1), at(b, o0), at(b, o1), [o0 / hw, 0], [o1 / hw, 0]); }
      if (onOther(r, mx, mz, 1) && !opt) continue; const near = inJ(mx, mz, 1.5);
      if (r.w >= 7 && !near) { if (i % 4 < 2) M.q(at(a, -.07, .035), at(a, .07, .035), at(b, -.07, .035), at(b, .07, .035), [0, 0], [0, 0]); for (const s of [-1, 1]) M.q(at(a, s * (hw - .32), .035), at(a, s * (hw - .2), .035), at(b, s * (hw - .32), .035), at(b, s * (hw - .2), .035), [0, 0], [0, 0]); }
      const ramp = lift(mx, mz, opt) > 0;
      if (opt) for (const s of [-1, 1]) { const w1 = hw + .22, w2 = hw + 2.5, m = at([mx, mz, a[2], a[3]], s * (hw + 1.2)); if (inJ(m[0], m[2], -1) || onOther(r, m[0], m[2], .4)) continue;
        const v = (o, h) => [at(a, s * o, h), at(b, s * o, h)], [a0, b0] = v(hw, 0), [a1, b1] = v(hw, KB), [a2, b2] = v(w1, KB), [a3, b3] = v(w2, KB); S.q(a0, a1, b0, b1, [1, 0], [1, 0]); S.q(a1, a2, b1, b2, [1, 0], [1, 0]); S.q(a2, a3, b2, b3, [0, 0], [0, 0]);
        const a4 = [a3[0], -.4, a3[2]], b4 = [b3[0], -.4, b3[2]]; if (ramp) { const t = 1 + (a3[1] - .6) * 1.1, e = (q, d, F) => [q[0] - F[3] * s * d, -.4, q[2] + F[2] * s * d]; S.q(a3, e(a3, t, a), b3, e(b3, t, b), [2, 0], [2, 0]); } else S.q(a3, a4, b3, b4, [1, 0], [1, 0]); }
      else for (const s of [-1, 1]) { const m = at([mx, mz, a[2], a[3]], s * (hw + .7)); if (onOther(r, m[0], m[2], .2)) continue; S.q(at(a, s * hw, -.02), at(a, s * (hw + 1.6), -.5), at(b, s * hw, -.02), at(b, s * (hw + 1.6), -.5), [2, 0], [2, 0]); }
    }
    if (['913EW', '913NS', 'BAC', 'TAY', 'TAY2'].includes(r.k)) for (let i = 5; i < f.length; i += 13) { const o = at(f[i], hw + 3.1); if (onOther(r, o[0], o[2], 2) || o[0] > 1290) { poles.push(null); continue; } poles.push([o[0], o[2], Math.atan2(-f[i][3], f[i][2])]); } poles.push(null);
  }
  // rounded junction aprons, zebra crossings
  for (const j of J) { const n = 28, c = [j.x, y(j.x, j.z) - .004, j.z]; for (let i = 0; i < n; i++) { const e = k => { const t = k / n * 6.28319; return [j.x + Math.cos(t) * j.R, c[1], j.z + Math.sin(t) * j.R]; }; const a = e(i), b = e(i + 1); A.p.push(...c, ...b, ...a); A.u.push(0, 0, 0, 0, 0, 0); }
    if (!j.T || !opt) continue; for (const r of list) { const [d, i] = nearest(r.P, j.x, j.z); if (d > 7) continue; for (const s of [-1, 1]) { const f = r.f[i + s * Math.round((j.R + 2.6) / 3)]; if (!f) continue; const hw = r.w / 2 - .5; for (let o = -hw; o < hw - .2; o += .95) { const v = (l, q) => [f[0] + f[2] * l - f[3] * q, y(f[0], f[1]) + .04, f[1] + f[3] * l + f[2] * q]; M.q(v(-1.4, o), v(-1.4, o + .5), v(1.4, o), v(1.4, o + .5), [0, 0], [0, 0]); } } } }
  const asp = asphalt(); 
  if (opt) { // drop-off roundabout in front of the marina gate
    const { x, z, r, isl, q } = RC, yy = q + .085, n = 64, e = (R, k) => [x + Math.cos(k / n * 6.28319) * R, z + Math.sin(k / n * 6.28319) * R];
    const ring = (sk, r0, r1, h, a, b) => { for (let k = 0; k < n; k++) { const P = (R, kk) => { const g = e(R, kk); return [g[0], h, g[1]]; }; sk.q(P(r0, k + 1), P(r1, k + 1), P(r0, k), P(r1, k), a, b); } };
    ring(A, isl, (isl + r) / 2, yy, [-1, 0], [0, 0]); ring(A, (isl + r) / 2, r, yy, [0, 0], [1, 0]); for (let k = 0; k < n; k += 2) { const P = (R, kk) => { const g = e(R, kk); return [g[0], yy + .03, g[1]]; }, m = (isl + r) / 2; M.q(P(m - .07, k + 1), P(m + .07, k + 1), P(m - .07, k), P(m + .07, k), [0, 0], [0, 0]); }
    for (let k = 0; k < n; k++) { const a = e(isl, k), b = e(isl, k + 1), a2 = e(isl - .35, k), b2 = e(isl - .35, k + 1), t = yy + .28; S.q([a[0], yy, a[1]], [a[0], t, a[1]], [b[0], yy, b[1]], [b[0], t, b[1]], [1, 0], [1, 0]); S.q([a[0], t, a[1]], [a2[0], t, a2[1]], [b[0], t, b[1]], [b2[0], t, b2[1]], [1, 0], [1, 0]); }
    for (let k = 0; k < 9; k++) { const o = -4 + k * .95, u = .95 * 0; const cx = x + r + 1.6, cz = z + 9 + o; M.q([cx - 5.2 + u, yy + .035, cz], [cx - 5.2, yy + .035, cz + .5], [cx - 2.2, yy + .035, cz], [cx - 2.2, yy + .035, cz + .5], [0, 0], [0, 0]); }
    const { paint, cyl, ball } = H, L = [paint(new THREE.CylinderGeometry(isl - .35, isl - .35, .3, 48).translate(x, yy + .15, z), '#5f8a41'), cyl(3.1, 3.3, .7, x, yy + .2, z, '#e7e1d3', 32)];
    for (let k = 0; k < 46; k++) { const t = k / 46 * 6.283; L.push(ball(.42, x + Math.cos(t) * 5.6, yy + .45, z + Math.sin(t) * 5.6, ['#d8434e', '#f0b429', '#f4f1ea', '#c94f9a'][k % 4], .7, 0), ball(.4, x + Math.cos(t + .06) * 4.6, yy + .45, z + Math.sin(t + .06) * 4.6, '#6f9f48', .75, 0)); }
    for (let i = 0; i < 3; i++) { const a = i * 2.0944, h = 10 - i * 2, P = [], I = [], nn = 14; for (let k = 0; k <= nn; k++) { const t = k / nn, w = (1 - t) * 2.5 + .08, b = Math.sin(t * 2.4) * 1.5, cs = Math.cos(a), sn = Math.sin(a); for (const s of [-.1, 1]) { const lx = .5 + b * s + w * s * .5, lz = (s - .4) * w; P.push(x + lx * cs - lz * sn, yy + .9 + t * h, z + lx * sn + lz * cs); } if (k < nn) { const q = k * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2, q, q + 2, q + 1, q + 1, q + 2, q + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); L.push(paint(f, '#fbfaf5')); }
    const m = new THREE.Mesh(merge(L), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 })); m.castShadow = m.receiveShadow = true; G.add(m); }
  G.add(A.mesh(asp), S.mesh(pavers()), M.mesh(worldMat('{ float w = fb(vW3.xz*1.7); diffuseColor.rgb = mix(vec3(.72,.72,.69), vec3(.2), smoothstep(.55,.78,w)*.75); }')));
  // concrete power poles and sagging wires
  { const { cyl, box } = H, pg = merge([cyl(.13, .2, 9.2, 0, 0, 0, '#a9a69c', 7), box(.12, .12, 1.9, 0, 8.5, 0, '#77736a'), ...[-.8, 0, .8].map(z => cyl(.05, .07, .22, 0, 8.62, z, '#7c3f2c', 5))]), it = poles.filter(Boolean), im = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), it.length), o = new THREE.Object3D(), W = [];
    it.forEach(([x, z, a], i) => { o.position.set(x, 0, z); o.rotation.set(0, a, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = true; im.frustumCulled = false; G.add(im);
    for (let i = 1; i < poles.length; i++) { const a = poles[i - 1], b = poles[i]; if (!a || !b || Math.hypot(a[0] - b[0], a[1] - b[1]) > 60) continue; for (const s of [-.8, 0, .8]) { const A0 = [a[0] + Math.sin(a[2]) * s, a[1] + Math.cos(a[2]) * s], B0 = [b[0] + Math.sin(b[2]) * s, b[1] + Math.cos(b[2]) * s]; let pv = null; for (let k = 0; k <= 6; k++) { const t = k / 6, p = [A0[0] + (B0[0] - A0[0]) * t, 8.85 - Math.sin(t * Math.PI) * .75, A0[1] + (B0[1] - A0[1]) * t]; if (pv) W.push(...pv, ...p); pv = p; } } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); G.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2a2d2f, transparent: true, opacity: .55 }))); }
  return { group: G, list, y };
}

/* ---------------- vehicles ---------------- */
export function carGeo(H) {
  const { paint, cyl, box } = H, prof = (pts, w, col, y = 0) => { const s = new THREE.Shape(); pts.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelThickness: .07, bevelSize: .06, bevelSegments: 1, steps: 1 }); g.translate(0, y, -w / 2); return paint(g, col); };
  const wh = (x, z) => { const g = new THREE.CylinderGeometry(.33, .33, .22, 12); g.rotateX(Math.PI / 2); g.translate(x, .33, z); return paint(g, '#17191b'); }, hub = (x, z) => { const g = new THREE.CylinderGeometry(.18, .18, .24, 8); g.rotateX(Math.PI / 2); g.translate(x, .33, z); return paint(g, '#b9bec2'); };
  return merge([prof([[-2.15, .3], [2.15, .3], [2.2, .62], [2.05, .82], [.95, .95], [-1.9, 1], [-2.2, .9]], 1.62, '#ffffff'), prof([[.95, .95], [.25, 1.42], [-1.25, 1.44], [-1.85, .98]], 1.4, '#1d2830'), prof([[.2, 1.41], [.12, 1.5], [-1.2, 1.51], [-1.3, 1.42]], 1.34, '#ffffff'), ...[[1.35, .78], [1.35, -.78], [-1.35, .78], [-1.35, -.78]].flatMap(([x, z]) => [wh(x, z), hub(x, z)]), box(.08, .16, .34, 2.2, .62, .55, '#fff6d8'), box(.08, .16, .34, 2.2, .62, -.55, '#fff6d8'), box(.08, .14, .32, -2.24, .74, .55, '#a01818'), box(.08, .14, .32, -2.24, .74, -.55, '#a01818')]);
}
export function traffic(R, H, LITE) {
  const { paint, box, cyl, ball } = H, G = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .1 });
  const tor = x => paint(new THREE.TorusGeometry(.27, .06, 5, 12).translate(x, .32, 0), '#1a1a1a');
  const moto = merge([tor(.62), tor(-.62), box(1, .28, .24, 0, .45, 0, '#ffffff'), box(.62, .1, .28, -.25, .76, 0, '#22252a'), box(.1, .55, .1, .5, .55, 0, '#8a9095'), box(.07, .07, .62, .45, 1.06, 0, '#222'), box(.3, .62, .4, -.12, .84, 0, '#5a7ba8'), box(.5, .16, .36, .1, .72, 0, '#33383f'), box(.5, .1, .5, .14, 1.22, 0, '#c99b7a'), ball(.17, -.08, 1.62, 0, '#e8e8e8', 1, 1)]);
  const bus = merge([box(8.6, 2.35, 2.35, 0, .45, 0, '#f4f5f2'), box(8.64, .95, 2.39, 0, 1.45, 0, '#1d2c35'), box(8.7, .16, 2.42, 0, 1.02, 0, '#2f8f6a'), box(7.6, .28, 1.9, -.2, 2.8, 0, '#e5e8e6'), ...[-2.6, 2.7].flatMap(x => [1.06, -1.06].map(z => paint(new THREE.CylinderGeometry(.46, .46, .3, 14).rotateX(Math.PI / 2).translate(x, .46, z), '#17191b'))), ...[-3.2, -2, -.8, .4, 1.6, 2.8].map(x => box(.1, .97, 2.41, x, 1.44, 0, '#f4f5f2'))]);
  const kinds = [[moto, LITE ? 30 : 74, 9, .3, ['#c0392b', '#2b4c7e', '#1f1f1f', '#e8e8e8', '#7f8c8d']], [carGeo(H), LITE ? 12 : 26, 11, .28, ['#f2f2f0', '#2a2c30', '#9aa1a6', '#8e2f28', '#2f4f70']], [bus, 5, 8, .27, ['#ffffff']]];
  const rs = R.list.filter(r => r.w >= 7).map(r => { let L = 0; const s = r.f.map((p, i) => i ? L += Math.hypot(p[0] - r.f[i - 1][0], p[1] - r.f[i - 1][1]) : 0); return { ...r, s, L }; }), tot = rs.reduce((a, r) => a + r.L, 0);
  const pick = t => { let d = t * tot; for (const r of rs) { if (d < r.L) return r; d -= r.L; } return rs[0]; }, o = new THREE.Object3D(), cc = new THREE.Color();
  const sets = kinds.map(([g, n, v, off, cols], k) => { const im = new THREE.InstancedMesh(g, mat, n); im.castShadow = true; im.frustumCulled = false; const it = Array.from({ length: n }, (_, i) => { im.setColorAt(i, cc.set(cols[i % cols.length])); const r = k === 2 ? rs.find(q => q.k === (i % 2 ? '913NS' : '913EW')) : pick((i * .61803 + k * .37) % 1); return { r, d: i % 2 ? 1 : -1, s: ((i * .7548 + .13 * k) % 1) * r.L, v: v * (.8 + ((i * .317) % 1) * .5), off: r.w * off + (k ? 0 : ((i * .43) % 1) * .8) }; }); G.add(im); return { im, it }; });
  return { group: G, update(dt) { if (!G.visible) return; for (const { im, it } of sets) { it.forEach((c, i) => { c.s += c.v * c.d * dt; if (c.s > c.r.L) c.s -= c.r.L; if (c.s < 0) c.s += c.r.L; const S = c.r.s; let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; S[m] <= c.s ? a = m : b = m; }
        const f = c.r.f[a], h = c.r.f[b], t = (c.s - S[a]) / Math.max(.01, S[b] - S[a]), tx = f[2] * c.d, tz = f[3] * c.d, x = f[0] + (h[0] - f[0]) * t - tz * c.off, z = f[1] + (h[1] - f[1]) * t + tx * c.off, y0 = R.y(f[0], f[1]), y1 = R.y(h[0], h[1]);
        o.position.set(x, y0 + (y1 - y0) * t + .02, z); o.rotation.set(0, Math.atan2(-tz, tx), Math.atan((y1 - y0) / Math.max(.5, S[b] - S[a])) * c.d, 'YXZ'); o.scale.setScalar(Math.min(1, Math.min(c.s, c.r.L - c.s) / 8 + .001)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; } } };
}
