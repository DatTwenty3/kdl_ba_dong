import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { foliage, wallMat, roofMat, grain, roads, traffic, carGeo, asphalt, pavers, GL } from './detail.js?v=3';
import { SatGround } from './sat.js?v=3';
import { createMarina } from './marina.js?v=6';

{
const $ = s => document.querySelector(s);
const lt = $('#lt'), lb = $('#lb');
const prog = (t, f) => { lt.textContent = t; lb.style.width = (f * 100).toFixed(0) + '%'; };

/* ---------------- zone + scenario text ---------------- */
let Z = {};   // zone names and colours come with the plan data
const SC = {
 HT:{t:'Hiện trạng',lead:'Giồng cát ven biển dài 9,5 km: vành đai rừng phi lao giữa ĐT.913 và kè biển, phía sau là vùng ao nuôi tôm dày đặc. Mọi đối tượng dựng từ bản vẽ hiện trạng 1/500 (v5).',
   figs:[['1.313,7 ha','diện tích trong ranh'],['152,5 ha','mặt biển trong ranh'],['1.276 ao','~282 ha nuôi tôm'],['7.929','điểm cây (~278 ha rừng)'],['973','nhà bán kiên cố, nhà tạm'],['166','bồn tròn lót bạt']]},
 PA1:{t:'PA1 · Rừng, Hồ và Làng Biển',lead:'Trục ĐT.913 chia hai nửa rõ ràng: phía Bắc trả lại cho rừng ngập mặn, phía Nam là trung tâm dịch vụ rồi đến chuỗi biệt thự quanh hồ, tựa lưng vào đai rừng dương. Vùng ao phía Tây vẫn nuôi tôm, thêm homestay và trải nghiệm.',
   nat:['Vuông tôm phía Bắc phá bờ từng đoạn cho nước triều vào, trồng đước và mắm; đường sàn gỗ men theo rạch cũ.','Hồ và biệt thự nằm trên dải đất rẫy giữa ĐT.913 và đai rừng dương; đai rừng chỉ có đường mòn, chòi ngắm và lều.','Vùng ao phía Tây giữ nguyên nghề nuôi tôm.'],
   road:['Trung tâm dịch vụ kẹp giữa ĐT.913 và đường Nguyễn Xí, không mở trục mới.','Biệt thự nối vào Nguyễn Xí và đường ngang ra biển bằng đường nội bộ 4,5 m.'],
   con:['Nước thải ao tôm nằm sát khu lưu trú: cần rạch thu gom riêng và ao lắng trước khi xả.','Biệt thự trải dài sau rừng, phải chừa lối ra biển công cộng.']},
 PA2:{t:'PA2 · Rừng Ngập Mặn Cửa Sông',lead:'Phương án nhiều rừng nhất: phục hồi rừng ngập mặn cả phía Bắc lẫn phía Tây, liền một dải từ sông Láng Chim xuống giữa khu. Lưu trú gom thành cụm thấp tầng dọc ĐT.913, thể thao và làng chài ở phía Nam.',
   nat:['Khoảng 620 ha rừng sinh thái liền mạch, ghép từ ao cũ và rạch cũ.','Ao cũ ở đoạn giữa thành hồ cảnh quan của cụm lưu trú, không lấp.','Đai rừng dương ven biển giữ nguyên, chỉ cắm trại và đi bộ.'],
   road:['Dân cư bám ĐT.913 và đường lên Hải Đăng giữ lại, chỉnh trang làm homestay, hàng quán.','Quảng trường biển nằm đúng chỗ ĐT.913 gặp đường ven biển.'],
   con:['Chuyển phần lớn ao tôm sang rừng: cần phương án sinh kế và lộ trình cho hộ nuôi.','Ít phòng nhất trong ba phương án nên thu hồi vốn chậm.']},
 PA3:{t:'PA3 · Vòng Sóng và Kênh Đón Gió',lead:'Phương án năng động nhất: trung tâm hội nghị, khách sạn sát ĐT.913, kênh đón gió ngăn với sân golf 9 hố ngắn và công viên chủ đề, phố đêm ở phía Nam. Mảng ao phía Tây giữ làm hành lang xanh.',
   nat:['Phía Bắc bảo tồn; khoảng 270 ha ao phía Tây giữ làm hành lang xanh, trữ nước và cắt lũ triều.','Golf chỉ dùng dải đất rẫy hẹp sau đai rừng dương, có hồ chứa mưa để tưới.','Kênh đón gió đưa gió biển vào giữa khu.'],
   road:['Khách sạn bám ĐT.913, Nguyễn Xí và đường song song phía Tây.','Sân golf nằm dọc ĐT.913, từ kênh đón gió đến đường vào Thiền viện; phố đêm tại nút KDL Biển Ba Động cũ.'],
   con:['Sân golf cần nhiều nước ngọt và dễ ảnh hưởng nước ngầm: chỉ nên làm khi tưới được bằng nước mưa và nước thải đã xử lý.','Mật độ công trình cao nhất, áp lực giao thông dồn lên ĐT.913.']}
};
const VIEWS = [
 ['Tổng thể',[3800,4600,5600],[150,0,200]],
 ['Bến du thuyền',[2060,185,-1950],[1590,0,-2240]],
 ['Dạo bến',[1466,13,-2196],[1640,3,-2226]],
 ['Rừng ngập mặn',[-420,300,-2280],[150,0,-3050]],
 ['Trung tâm',[1500,330,-1120],[930,0,-1720]],
 ['Hồ và lưu trú',[1420,300,400],[820,0,-260]],
 ['Quảng trường',[430,190,1830],[90,0,1530]],
 ['Phía Nam',[260,460,3750],[-700,0,3150]],
 ['Phía Tây',[-1250,420,-700],[-250,0,-1500]],
 ['Hải đăng',[1750,330,-2900],[860,0,-3520]]
];

/* ---------------- renderer / scene ---------------- */
const canvas = $('#c');
// phones and tablets: lighter render path, quality adapts to the measured frame rate (see loop)
const LITE = matchMedia('(pointer: coarse)').matches;
let PR = Math.min(devicePixelRatio, LITE ? 1.75 : 2);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true });
renderer.setPixelRatio(PR);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.55;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const lr = new CSS2DRenderer({ element: $('#labels') });
lr.setSize(innerWidth, innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 2, 60000);
const tall = () => innerWidth / innerHeight < .8;          // phone held upright
const fit = () => { camera.aspect = innerWidth / innerHeight; camera.fov = tall() ? 56 : 42; camera.updateProjectionMatrix(); }; fit();
camera.position.set(900, 24000, 26000);
const controls = new OrbitControls(camera, lr.domElement.parentElement === document.body ? canvas : canvas);
controls.target.set(...VIEWS[0][2]);
controls.enableDamping = true; controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI * 0.47; controls.minDistance = 25; controls.maxDistance = 30000;
controls.screenSpacePanning = false;

const sky = new Sky(); sky.scale.setScalar(50000); scene.add(sky);
const su = sky.material.uniforms;
su.turbidity.value = 6; su.rayleigh.value = 1.6; su.mieCoefficient.value = 0.005; su.mieDirectionalG.value = 0.8;
const sunDir = new THREE.Vector3();
const hemi = new THREE.HemisphereLight(0xdfeaf2, 0x5a5a3a, 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(LITE ? 2048 : 4096, LITE ? 2048 : 4096);
const sc = sun.shadow.camera; sc.left = -650; sc.right = 650; sc.top = 650; sc.bottom = -650; sc.near = 10; sc.far = 6000;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
scene.add(sun, sun.target);
const fogCol = new THREE.Color(0xc9d6db);
scene.fog = new THREE.Fog(fogCol, 7000, 34000);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth * PR, innerHeight * PR, { type: THREE.HalfFloatType, samples: LITE ? 0 : 4 }));
composer.setPixelRatio(PR); composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
// one invalid pixel would be smeared over the whole frame by the bloom blur: clean the image first
composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); bool ok = c.r >= 0. && c.g >= 0. && c.b >= 0. && c.r < 60000. && c.g < 60000. && c.b < 60000.; gl_FragColor = vec4(ok ? min(c.rgb, vec3(40.)) : vec3(.35), 1.); }' }));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .2, .55, .92); composer.addPass(bloom);
if (LITE) { bloom.enabled = false; $('#tFx').checked = false; renderer.shadowMap.autoUpdate = false; }
composer.addPass(new OutputPass());
let night = 0; const glowMats = [], flowMats = [];

/* ---------------- geometry helpers (vertex coloured, merged) ---------------- */
const C = c => new THREE.Color(c);
function paint(g, col) {
  g = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const n = g.attributes.position.count, a = new Float32Array(n * 3), c = C(col);
  for (let i = 0; i < n; i++) { a[i*3] = c.r; a[i*3+1] = c.g; a[i*3+2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const box = (w,h,d,x,y,z,col,ry=0) => { const g = new THREE.BoxGeometry(w,h,d); if (ry) g.rotateY(ry); g.translate(x,y+h/2,z); return paint(g,col); };
const cyl = (rt,rb,h,x,y,z,col,s=8) => { const g = new THREE.CylinderGeometry(rt,rb,h,s); g.translate(x,y+h/2,z); return paint(g,col); };
const cone = (r,h,x,y,z,col,s=8,ry=0) => { const g = new THREE.ConeGeometry(r,h,s); if (ry) g.rotateY(ry); g.translate(x,y+h/2,z); return paint(g,col); };
const ball = (r,x,y,z,col,sy=1,d=1) => { const g = new THREE.IcosahedronGeometry(r,d); g.scale(1,sy,1); g.translate(x,y,z); return paint(g,col); };
function gable(w,d,h,x,y,z,col) { // ridge along x
  const W=w/2,D=d/2, v=[-W,0,-D, W,0,-D, W,h,0, -W,0,-D, W,h,0, -W,h,0,  -W,0,D, -W,h,0, W,h,0, -W,0,D, W,h,0, W,0,D,  -W,0,-D, -W,h,0, -W,0,D,  W,0,-D, W,0,D, W,h,0, -W,0,-D, -W,0,D, W,0,D, -W,0,-D, W,0,D, W,0,-D];
  for (let i = 0; i < v.length; i += 9) { // wind every face outward (centre of the prism at y = h/3)
    const [ax,ay,az,bx,by,bz,cx,cy,cz] = v.slice(i, i + 9), ux = bx-ax, uy = by-ay, uz = bz-az, wx = cx-ax, wy = cy-ay, wz = cz-az;
    const nx = uy*wz - uz*wy, ny = uz*wx - ux*wz, nz = ux*wy - uy*wx, mx = (ax+bx+cx)/3, my = (ay+by+cy)/3 - h/3, mz = (az+bz+cz)/3;
    if (nx*mx + ny*my + nz*mz < 0) for (let k = 0; k < 3; k++) [v[i+3+k], v[i+6+k]] = [v[i+6+k], v[i+3+k]];
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v,3)); g.computeVertexNormals(); g.translate(x,y,z); return paint(g,col);
}
const merge = a => mergeGeometries(a, false);
const vmat = (o={}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, ...o });

/* buildings whose dark glass lights up room by room after sunset */
const uNightG = { value: 0 }, LIT = new Set(['hotel', 'conf', 'shop', 'villa', 'club', 'visitor', 'cafe', 'spa']);
function litMat() {
  const m = vmat(); m.onBeforeCompile = sh => { sh.uniforms.uNightG = uNightG;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 wp = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwp = instanceMatrix*wp;\n#endif\nvWp = (modelMatrix*wp).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNightG; varying vec3 vWp;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float isWin = step(vColor.r*1.5, vColor.b)*step(vColor.b, .4); vec3 q = floor(vec3((vWp.x+vWp.z)/3.4, vWp.y/3.4, (vWp.x-vWp.z)/9.)); float on = step(.38, fract(sin(dot(q, vec3(12.99, 78.2, 37.7)))*43758.5));
      totalEmissiveRadiance += uNightG*isWin*mix(.12, 1.5, on)*vec3(1., .68, .34);`); };
  return m;
}

/* models */
const M = {};
M.casuarina = merge([cyl(.16,.3,7,0,0,0,'#6b5440',6), cone(2.5,6.5,0,4.6,0,'#2e4a2b',7), cone(2.0,5.2,0,7.8,0,'#35552f',7), cone(1.3,4.2,0,10.6,0,'#3b5d33',7)]);
M.shade = merge([cyl(.25,.35,4,0,0,0,'#5b4636',6), ball(3.4,0,6.6,0,'#4f7d3a',.8,1), ball(2.4,1.5,7.8,.8,'#5d8c43',.8,1)]);
M.bush = merge([ball(1.3,0,.7,0,'#7da34d',.65,0), ball(.9,.9,.6,.4,'#8bb158',.7,0)]);
M.mangrove = merge([cyl(.12,.2,1.4,0,0,0,'#5a4a3a',5), ball(1.9,0,2.6,0,'#2f5b33',.75,1), ball(1.3,1.1,2.2,.6,'#3b6b3a',.8,0)]);
M.villa = merge([
  ...[[-3.6,-3.6],[3.6,-3.6],[-3.6,3.6],[3.6,3.6],[0,-3.6],[0,3.6]].map(([x,z]) => cyl(.18,.18,1.8,x,0,z,'#5c4330',6)),
  box(9,.3,9,0,1.8,0,'#8a6a48'), box(6.4,3,6.4,-.6,2.1,0,'#9b6b3f'), box(2.2,.15,7,3.6,2.1,0,'#a07b52'),
  box(.12,2,1.8,2.6,2.6,0,'#2a3a40'), gable(8.6,8.8,3.6,-.6,5.1,0,'#b89c5e')]);
M.bungalow = merge([...[[-2,-2],[2,-2],[-2,2],[2,2]].map(([x,z]) => cyl(.14,.14,1.2,x,0,z,'#5c4330',5)),
  box(5,.25,5.4,0,1.2,0,'#a3854f'), box(4,2.5,4,0,1.45,-.3,'#c9a46a'), cone(3.8,3.4,0,3.95,-.3,'#8a7b45',4,Math.PI/4)]);
M.hotel = merge([box(42,1,15,0,0,0,'#d9d4c7'),
  ...[0,1,2].flatMap(i => [box(40,2.6,13,0,1+i*3.4,0,'#56717c'), box(42,.8,15,0,3.6+i*3.4,0,'#ebe6da'), box(42,.9,.2,0,3.6+i*3.4,7.6,'#cfc8b6')]),
  box(40,.6,13,0,11.2,0,'#6f8f4e'), box(8,2.2,6,-12,11.8,0,'#ebe6da')]);
M.pavilion = merge([box(18,.4,13,0,0,0,'#b49a73'), ...[[-8,-5.6],[8,-5.6],[-8,5.6],[8,5.6],[0,-5.6],[0,5.6],[-8,0],[8,0]].map(([x,z]) => cyl(.25,.25,3.6,x,.4,z,'#6b4a2f',6)),
  box(10,2.8,7,0,.4,0,'#a87b4f'), cone(13.5,5.2,0,4,0,'#6e5a3a',4,Math.PI/4)]);
M.pavilion.scale(1,1,.72); M.pavilion.computeVertexNormals();
M.tent = merge([cone(2.4,2.6,0,0,0,'#f2efe6',4,Math.PI/4), box(5,.1,5,0,0,0,'#9c8b62')]);
M.umbrella = merge([cyl(.06,.06,2.6,0,0,0,'#eeeeee',5), cone(2.1,.8,0,2.3,0,'#ffffff',10), box(.8,.35,1.9,1.4,0,0,'#f4efe2')]);
M.hut = merge([...[[-2,-2],[2,-2],[-2,2],[2,2]].map(([x,z]) => cyl(.12,.12,2.2,x,-1,z,'#5c4330',5)), box(5,.2,5,0,1.2,0,'#9c7c50'), box(3.4,2.2,3.4,0,1.4,0,'#b88d58'), cone(3.3,2.4,0,3.6,0,'#7f6b3c',4,Math.PI/4), box(1.2,.15,14,0,1.1,9,'#9c7c50')]);
M.tower = merge([...[[-1.5,-1.5],[1.5,-1.5],[-1.5,1.5],[1.5,1.5]].map(([x,z]) => cyl(.2,.25,11,x,0,z,'#6b4a2f',5)), box(4.4,.3,4.4,0,11,0,'#8a6a48'), cone(3.6,2.6,0,12.5,0,'#7a6a40',4,Math.PI/4)]);
M.lamp = merge([cyl(.08,.12,5.5,0,0,0,'#3c3f42',6), box(.7,.25,.7,0,5.5,0,'#3c3f42')]);
M.car = merge([box(4.3,.9,1.8,0,.3,0,'#ffffff'), box(2.4,.7,1.65,-.2,1.2,0,'#2b3640')]);
M.court0 = merge([box(18,.08,9,0,0,0,'#e6d3a3'), cyl(.07,.07,2.4,0,0,-4.6,'#ddd',5), cyl(.07,.07,2.4,0,0,4.6,'#ddd',5), box(.05,1,9.2,0,1.4,0,'#f5f5f5')]);
M.house = paint(new THREE.BoxGeometry(1,1,1).translate(0,.5,0),'#ffffff');
/* ---- plan models (zones) ---- */
M.palm = (() => { const L = []; let x = 0, y = 0;
  for (let i = 0; i < 5; i++) { const g = new THREE.CylinderGeometry(.2, .26, 2.1, 6); g.rotateZ(-.05 * i); g.translate(x, y + 1.05, 0); L.push(paint(g, '#8a7458')); x += .12 * i; y += 2.05; }
  for (let k = 0; k < 8; k++) { const g = new THREE.BoxGeometry(4.6, .08, .9); g.translate(2.3, 0, 0); g.rotateZ(-.35 - (k % 2) * .25); g.rotateY(k / 8 * Math.PI * 2); g.translate(x, y, 0); L.push(paint(g, k % 2 ? '#4f8a3a' : '#5f9c45')); }
  L.push(ball(.55, x + .3, y - .3, .2, '#7a6a2a', 1, 0)); return merge(L); })();
M.tree = merge([cyl(.22, .32, 3.2, 0, 0, 0, '#6b5440', 6), ball(2.9, 0, 5.2, 0, '#4d8a3e', .85, 1), ball(2.1, 1.3, 6.3, .6, '#5c9b48', .85, 1), ball(1.9, -1.1, 6.1, -.7, '#43803a', .85, 1)]);
M.fruit = merge([cyl(.15, .2, 1.6, 0, 0, 0, '#6b5440', 5), ball(1.9, 0, 2.9, 0, '#3f7d34', .8, 1), ball(.25, 1.2, 2.4, .9, '#e0a020', 1, 0), ball(.25, -1, 2.6, -1, '#e0a020', 1, 0)]);
M.reed = merge([0, 1, 2, 3, 4].map(i => cone(.25, 1.6 + i * .15, Math.cos(i * 1.3) * .5, 0, Math.sin(i * 1.3) * .5, i % 2 ? '#a9b86a' : '#8fa35a', 4)));
M.club = merge([box(26, .6, 16, 0, 0, 0, '#d9d1bf'), box(20, 4.5, 11, -1, .6, 0, '#efe6d2'), box(.3, 3.2, 9, 9.2, .6, 0, '#6e8f9e'),
  gable(24, 15, 4.2, -1, 5.1, 0, '#7b5a3a'), ...[[-11, -7], [11, -7], [-11, 7], [11, 7]].map(([x, z]) => cyl(.25, .25, 4.5, x, .6, z, '#6b4a2f', 6))]);
M.shop = merge([box(12, 3.6, 20, 0, 0, 0, '#efe3c8'), box(12.4, .3, 20.4, 0, 3.6, 0, '#cfc4ad'), box(11, 3, 19, .4, 3.9, 0, '#e8d4b0'),
  gable(20.5, 12.6, 3, 0, 6.9, 0, '#a64b32'), box(.1, 2.4, 18, -6.05, .6, 0, '#4a6470'), box(3, .2, 19, -7.4, 3.2, 0, '#c0392b')]);
{ const g = M.shop; g.rotateY(Math.PI / 2); }
M.cafe = merge([cyl(.05, .05, 2.4, 0, 0, 0, '#ddd', 4), cone(1.6, .6, 0, 2.2, 0, '#ffffff', 8), cyl(.6, .6, .1, 0, .75, 0, '#8a6a48', 8), box(.4, .45, .4, 1, 0, 0, '#5a4632'), box(.4, .45, .4, -1, 0, 0, '#5a4632')]);
M.visitor = merge([box(44, .6, 24, 0, 0, 0, '#d7d2c4'), box(36, 5.5, 16, 0, .6, 0, '#7fa7b8'), box(48, .7, 28, 0, 6.1, 0, '#f2f0ea'),
  ...[[-22, -12], [22, -12], [-22, 12], [22, 12], [0, -12], [0, 12]].map(([x, z]) => cyl(.3, .3, 5.5, x, .6, z, '#e6e3dc', 8)), box(14, .2, 10, 0, 6.8, 0, '#6f9a4f')]);
M.gate = merge([box(2.4, 11, 2.4, -10, 0, 0, '#e9e2d2'), box(2.4, 11, 2.4, 10, 0, 0, '#e9e2d2'), box(24, 1.6, 3.4, 0, 9.4, 0, '#8a5a30'),
  gable(26, 5, 2.6, 0, 11, 0, '#a64b32'), box(12, 1.6, .3, 0, 7.4, 1.8, '#1f4a5a')]);
M.bus = merge([box(12, 2.8, 2.5, 0, .4, 0, '#f4f4f0'), box(11.6, .9, 2.56, 0, 1.8, 0, '#2c4b5a'), box(12.1, .3, 2.6, 0, 3.2, 0, '#e67e22')]);
M.tankr = merge([cyl(12, 12, 4, 0, 0, 0, '#c9c6bd', 32), cyl(11.3, 11.3, .2, 0, 3.9, 0, '#5d7f6a', 32), box(23, .4, 1, 0, 4.2, 0, '#777')]);
M.basin = merge([box(1, .3, 1, 0, 0, 0, '#cfcabe'), box(.92, .32, .92, 0, 0, 0, '#5c8a6a')]);
M.pool = merge([box(1, .28, 1, 0, 0, 0, '#f2efe6'), box(.9, .3, .9, 0, 0, 0, '#2fb7d4')]);
M.shed = merge([box(20, 6, 12, 0, 0, 0, '#d0d3d6'), box(21, .5, 13, 0, 6, 0, '#7b8a95')]);
M.solar = merge([cyl(.06, .06, 1.2, 0, 0, -.6, '#777', 4), cyl(.06, .06, .5, 0, 0, .6, '#777', 4), (() => { const g = new THREE.BoxGeometry(4.8, .06, 2.4); g.rotateX(-.4); g.translate(0, 1, 0); return paint(g, '#203a5c'); })()]);
M.fountain = merge([cyl(9, 9.2, .7, 0, 0, 0, '#e3ddd0', 32), cyl(8.4, 8.4, .1, 0, .7, 0, '#3fb3cf', 32), cyl(2.4, 2.8, 1.6, 0, .7, 0, '#e3ddd0', 16), cyl(3.4, 3.4, .25, 0, 2.3, 0, '#e3ddd0', 16), cone(.9, 5, 0, 2.5, 0, '#eaf7fb', 10)]);
M.flag = merge([cyl(.08, .08, 9, 0, 0, 0, '#dddddd', 5), box(.05, 1.6, 2.6, 0, 7.2, 1.3, '#ffffff')]);
M.fire = merge([new THREE.TorusGeometry(1.6, .35, 5, 12).rotateX(Math.PI / 2).translate(0, .3, 0)].map(g => paint(g, '#77706a')).concat([cone(.8, 1.2, 0, .2, 0, '#ff8a2a', 6)]).concat([0, 1, 2, 3, 4, 5].map(i => box(2.2, .45, .5, Math.cos(i) * 4.2, 0, Math.sin(i) * 4.2, '#8a6a48', -i))));
M.yoga = merge([cyl(6, 6, .5, 0, 0, 0, '#a3825c', 20), ...[0, 1, 2, 3, 4, 5].map(i => cyl(.12, .12, 3, Math.cos(i) * 5.6, .5, Math.sin(i) * 5.6, '#6b4a2f', 5)), cone(6.6, 1.6, 0, 3.5, 0, '#d8c79a', 20)]);
M.spa = merge([box(22, .5, 14, 0, 0, 0, '#cbb58e'), box(14, 3.2, 8, 0, .5, 0, '#efe6d2'), cone(13, 4.4, 0, 3.7, 0, '#6e5a3a', 4, Math.PI / 4)]);
M.aerator = merge([box(1.6, .6, 5, 0, .1, 0, '#f1c40f'), ...[-1.6, -.5, .5, 1.6].map(z => cyl(.9, .9, .25, 1.6, .2, z, '#2c3e50', 8)), ...[-1.6, -.5, .5, 1.6].map(z => cyl(.9, .9, .25, -1.6, .2, z, '#2c3e50', 8)), cone(1.2, .8, 0, .7, 0, '#e74c3c', 6)]);
M.guard = merge([...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => cyl(.08, .1, 3, x, 0, z, '#f4f4f4', 4)), box(2.6, .2, 2.6, 0, 3, 0, '#c0392b'), box(.4, 3, 1.4, 1.5, 0, 0, '#ddd'), cone(1.8, .7, 0, 4.9, 0, '#e74c3c', 8), cyl(.05, .05, 1.8, 0, 3.2, 0, '#ddd', 4)]);
M.kiosk = merge([box(8, .3, 8, 0, 0, 0, '#a3825c'), ...[0, 1, 2, 3, 4, 5].map(i => cyl(.15, .15, 2.8, Math.cos(i * 1.047) * 3.4, .3, Math.sin(i * 1.047) * 3.4, '#6b4a2f', 5)), cone(4.8, 2.4, 0, 3.1, 0, '#8a7b45', 6)]);
M.kayak = merge([box(4.2, .35, .8, 0, 0, 0, '#ffffff'), box(.8, .25, .5, 0, .3, 0, '#2c3e50')]);
M.lounger = merge([box(1.9, .35, .7, 0, 0, 0, '#f4efe2'), (() => { const g = new THREE.BoxGeometry(.7, .08, .7); g.rotateZ(.7); g.translate(-.8, .55, 0); return paint(g, '#f4efe2'); })()]);
M.net = merge([cyl(.06, .06, 2.5, 0, 0, -5, '#ddd', 4), cyl(.06, .06, 2.5, 0, 0, 5, '#ddd', 4), box(.03, .9, 10, 0, 1.5, 0, '#f5f5f5')]);
M.slide = (() => { const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * Math.PI * 3.2; pts.push(new THREE.Vector3(Math.cos(a) * 7, 13 - t * 12.4, Math.sin(a) * 7)); }
  return merge([paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 1.1, 8), '#f39c12'), box(4, 13, 4, 7, 0, 0, '#2e86c1'), box(5, .4, 5, 7, 13, 0, '#f4f4f4')]); })();
M.raft = merge([
  ...[-4.2, -1.4, 1.4, 4.2].flatMap(x => [-3.2, 3.2].map(z => { const g = new THREE.CylinderGeometry(.5, .5, 3.2, 10); g.rotateX(Math.PI / 2); g.translate(x, .15, z * .55); return paint(g, '#2e6da4'); })),
  box(12, .25, 9, 0, .6, 0, '#c9a45c'), ...[-5.8, 5.8].map(x => box(.12, .9, 9, x, .85, 0, '#a5823f')), ...[-4.4, 4.4].map(z => box(12, .12, .12, 0, 1.7, z, '#a5823f')),
  box(6.4, 2.6, 5, -1.2, .85, 0, '#d8bd7f'), box(.08, 1.4, 1.4, 2.01, 1.1, 0, '#5a4632'), box(.08, .9, 1.2, -1.2, 1.9, 2.51, '#3d5a66'),
  gable(7.6, 6.4, 2.4, -1.2, 3.45, 0, '#8a7140'), box(3, .12, 5, 3.6, 2.6, 0, '#9c8550'), ...[[5, -2.3], [5, 2.3]].map(([x, z]) => cyl(.07, .07, 1.8, x, .85, z, '#a5823f', 5)),
  box(.6, .5, .6, 4.4, .85, -3.6, '#5d4a2e'), cyl(.35, .35, .6, 3.6, .85, 3.4, '#2e86c1', 8)]);
M.fishdeck = merge([box(4.5, .2, 3, 1.2, .9, 0, '#b8975a'), ...[[-1, -1.3], [-1, 1.3], [3.4, -1.3], [3.4, 1.3]].map(([x, z]) => cyl(.08, .08, 1.4, x, -.4, z, '#8a6a3a', 5)),
  ...[[-1, -1.3], [-1, 1.3], [3.4, -1.3], [3.4, 1.3]].map(([x, z]) => cyl(.05, .05, 2.2, x, 1, z, '#a5823f', 4)), cone(3.2, 1.2, 1.2, 3.2, 0, '#9c8550', 4, Math.PI / 4)]);
M.angler = merge([cyl(.22, .25, .55, 0, .9, 0, '#34495e', 6), cyl(.24, .2, .65, 0, 1.45, 0, '#ffffff', 6), ball(.16, 0, 2.25, 0, '#d9a77b', 1, 1), cone(.42, .22, 0, 2.38, 0, '#e8d28a', 8),
  (() => { const g = new THREE.CylinderGeometry(.015, .025, 3.6, 4); g.translate(0, 1.8, 0); g.rotateZ(-1.0); g.translate(.2, 1.4, .1); return paint(g, '#3a2a1a'); })()]);
M.pitch = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
M.court = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
M.roof = gable(1,1,1,0,0,0,'#ffffff');
const FOL = foliage({ cyl, ball }), leafMat = FOL.mat(); Object.assign(M, FOL.F); const LEAF = new Set(['palm', 'tree', 'fruit', 'mang', 'mangrove', 'shade']);
M.car = carGeo({ paint, box, cyl });
{ const L = [M.hotel]; for (let f = 0; f < 3; f++) { const y = 1 + f * 3.4; for (let i = 0; i <= 10; i++) { const x = -20 + i * 4; for (const s of [-1, 1]) L.push(box(.22, 2.6, 1.1, x, y, s * 7, '#e3ddd0')); }
    for (const s of [-1, 1]) { L.push(box(41.6, .07, .07, 0, y + 1, s * 7.45, '#8b8f90'), box(41.6, .75, .03, 0, y + .15, s * 7.45, '#9fb9bf')); for (let i = 0; i < 10; i++) L.push(box(.08, 2.3, .06, -18 + i * 4, y, s * 6.54, '#f2efe8'), box(1.2, .5, .5, -17.2 + i * 4, y, s * 6.95, i % 3 ? '#5f8f49' : '#7ba65a')); } }
  for (let i = 0; i < 6; i++) L.push(box(1.7, .9, .9, 2 + i * 2.8, 11.8, -3, '#c9cdcf'), box(3.4, .1, 1.8, 1 + i * 3.6, 12.1, 2.6, '#22384e')); L.push(box(9, .35, 6, 0, 3.9, 10.2, '#f2efe8'), ...[-4, 4].map(x => cyl(.18, .18, 3, x, .9, 12.6, '#d9d4c7', 8))); M.hotel = merge(L); }

/* models added with the new plans */
M.mang = merge([...[0, 1, 2].map(i => { const g = new THREE.CylinderGeometry(.05, .09, 1.9, 3); g.rotateZ(.5); g.translate(.55, .8, 0); g.rotateY(i * 2.1); return paint(g, '#6a5846'); }), cyl(.13, .17, 1.6, 0, 1.2, 0, '#5a4a3a', 4), ball(2.7, 0, 3.7, 0, '#2f6236', .68, 0), ball(1.9, 1.5, 3.2, .8, '#3f7a40', .7, 0), ball(1.7, -1.2, 3.1, -1, '#356b39', .7, 0)]);
const hullG = (L, B, h, col) => { const s = new THREE.Shape(); s.moveTo(-L / 2, 0); s.quadraticCurveTo(-L * .25, -B / 2, 0, -B / 2); s.quadraticCurveTo(L * .3, -B / 2, L / 2, 0); s.quadraticCurveTo(L * .3, B / 2, 0, B / 2); s.quadraticCurveTo(-L * .25, B / 2, -L / 2, 0); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return paint(g, col); };
M.sampan = merge([hullG(7.5, 1.7, .55, '#7a5434'), hullG(6.6, 1.3, .58, '#a67c4d'), box(.5, .12, 1.2, -.9, .5, 0, '#c89b62'), box(.5, .12, 1.2, .9, .5, 0, '#c89b62'), ...[-1, 1.1].flatMap(x => [cyl(.2, .24, .6, x, .6, 0, x < 0 ? '#e4573d' : '#2f80b5', 6), ball(.15, x, 1.35, 0, '#d9a77b', 1, 1), cone(.42, .24, x, 1.45, 0, '#e8d28a', 8)]), cyl(.24, .24, .6, -2.8, .6, 0, '#30475e', 6), ball(.15, -2.8, 1.35, 0, '#d9a77b', 1, 1), cone(.42, .24, -2.8, 1.45, 0, '#e8d28a', 8)]);
M.khmer = merge([...[-4, 0, 4].flatMap(x => [-3, 3].map(z => cyl(.2, .22, 2.2, x, 0, z, '#5c4330', 6))), box(10.5, .3, 8, 0, 2.2, 0, '#8a6a48'), box(8, 3, 5.6, -.6, 2.5, 0, '#c08a52'), box(.1, 2, 1.4, 3.42, 2.6, 0, '#3a2c20'), ...[-1.7, 1.7].map(z => box(.1, 1.1, .9, 3.42, 3.4, z, '#2a3a40')),
  gable(11, 9.4, 2.4, -.3, 5.4, 0, '#b5532f'), gable(8.6, 6.4, 2.6, -.3, 6.5, 0, '#c4622f'), ...[-4.6, 4].map(x => cone(.22, 1.9, x, 8.7, 0, '#e2b13c', 5)), box(3, .16, 1.6, 6.4, 1.1, 0, '#8a6a48')]);
M.stall = merge([box(3.6, .9, 2, 0, 0, 0, '#a9794a'), ...[[-1.8, -1.6], [1.8, -1.6], [-1.8, 1.6], [1.8, 1.6]].map(([x, z]) => cyl(.05, .05, 2.6, x, 0, z, '#ddd', 4)), gable(4.4, 4.2, .9, 0, 2.6, 0, '#ffffff'), box(3, .25, 1.4, 0, .9, 0, '#d98b3a')]);
M.market = merge([box(14, .3, 18, 0, 0, 0, '#d9d1bf'), ...[-7.5, 0, 7.5].flatMap(z => [-5.5, 5.5].map(x => cyl(.22, .22, 4.4, x, .3, z, '#e9e2d2', 7))), box(9, 2.4, 14, -1, .3, 0, '#efe3c8'), gable(19.5, 15, 3.4, 0, 0, 0, '#a64b32').rotateY(Math.PI / 2).translate(0, 4.7, 0), gable(12, 7, 1.6, 0, 0, 0, '#c4622f').rotateY(Math.PI / 2).translate(0, 7.3, 0)]);
M.amphi = (() => { const L = [cyl(9, 9, 1.1, 12, 0, 0, '#8d6840', 28), box(1.2, 7, 15, 20, 0, 0, '#e9e2d2')]; for (let k = 0; k < 7; k++) { const r0 = 15 + k * 3.1, g = new THREE.RingGeometry(r0, r0 + 3.1, 40, 1, Math.PI * .62, Math.PI * .76), h = .5 + k * .62; g.rotateX(-Math.PI / 2); g.translate(12, h, 0); L.push(paint(g, k % 2 ? '#d8d0bf' : '#c9bfa9')); const f = new THREE.CylinderGeometry(r0, r0, h, 40, 1, true, Math.PI * 1.12, Math.PI * .76); f.translate(12, h / 2, 0); f.scale(1, 1, 1); L.push(paint(f, '#b3a88f')); }
  const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20 * Math.PI; pts.push(new THREE.Vector3(18, 1 + Math.sin(t) * 13, Math.cos(t) * 14)); } L.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .6, 8), '#f7f7f2')); return merge(L); })();
M.conf = (() => { const L = [box(78, 1, 46, 0, 0, 0, '#e4dccb')], N = 40, f = (r, y0, h, col, w = 0) => { const s = new THREE.Shape(); for (let i = 0; i <= N; i++) { const t = i / N * Math.PI * 2, q = 1 + .16 * Math.cos(t * 2 + .5) + .07 * Math.sin(t * 3 + w), x = Math.cos(t) * r * 1.55 * q, z = Math.sin(t) * r * .92 * q; i ? s.lineTo(x, z) : s.moveTo(x, z); } const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); L.push(paint(g, col)); };
  f(21, 1, 5.4, '#5d8292'); f(23, 6.4, .9, '#f5f4ef'); f(17.5, 7.3, 4, '#6b90a0', .6); f(20, 11.3, .9, '#f5f4ef', .6); f(12.5, 12.2, 3, '#7ba0ae', 1.2); f(15, 15.2, .8, '#f5f4ef', 1.2); f(9, 16, .25, '#6f9a4f', 1.2); for (let i = 0; i < 9; i++) L.push(cyl(.25, .25, 5.4, 30 - i * 7.5, 1, 22.5, '#f5f4ef', 8)); return merge(L); })();
M.zip = merge([...[[-2, -2], [2, -2], [-2, 2], [2, 2]].map(([x, z]) => cyl(.22, .34, 21, x, 0, z, '#6b4a2f', 6)), ...[5, 10, 15].flatMap(y => [box(4.4, .2, .2, 0, y, 2, '#8a6a48'), box(4.4, .2, .2, 0, y, -2, '#8a6a48'), box(.2, .2, 4.4, 2, y, 0, '#8a6a48'), box(.2, .2, 4.4, -2, y, 0, '#8a6a48')]), box(6, .35, 6, 0, 18, 0, '#a3825c'), cone(5, 2.6, 0, 21, 0, '#8a7b45', 4, Math.PI / 4)]);
M.jetty = merge([box(62, .3, 3, 30, 1.5, 0, '#a7794c'), box(18, .3, 34, 66, .75, 0, '#b48a5a'), ...Array.from({ length: 9 }, (_, i) => [-1.2, 1.2].map(z => cyl(.16, .16, 3.4, 4 + i * 7, -1.8, z, '#4a4038', 6))).flat(), ...[-14, 14].flatMap(z => [-6, 6].map(x => cyl(.2, .2, 4.6, 66 + x, -1.6, z, '#4a4038', 6))),
  ...[-13, -8, -3, 3, 8, 13].flatMap((z, i) => [hullG(5, 1, .4, brightCol(i)).translate(78, .1, z)]), ...[-10, 0, 10].map(z => hullG(7, 2.2, .8, '#f6f6f4').translate(52, -.2, z + (z ? 0 : 13.8))), ...[-9, 9].map(z => cone(3.4, 1.6, 66, 3.4, z, '#f2a65a', 6)), ...[-9, 9].map(z => cyl(.08, .08, 2.6, 66, 1, z, '#ddd', 5))]);
M.pin = merge([cyl(.04, .04, 2.6, 0, 0, 0, '#f4f4f4', 5), box(.9, .55, .04, .45, 2, 0, '#e4333a'), cyl(.12, .12, .05, 0, .02, 0, '#222', 10)]);
function brightCol(i) { return ['#e74c3c', '#f39c12', '#f4d03f', '#2e86c1', '#16a085', '#ffffff'][i % 6]; }
M.wheel = (() => { const L = []; for (const z of [-1.2, 1.2]) { L.push(paint(new THREE.TorusGeometry(19, .28, 6, 64).translate(0, 0, z), '#f4f5f2'), paint(new THREE.TorusGeometry(14, .16, 5, 56).translate(0, 0, z), '#dfe4e6')); } for (let i = 0; i < 20; i++) { const g = new THREE.CylinderGeometry(.09, .09, 19, 4); g.translate(0, 9.5, 0); g.rotateZ(i / 20 * Math.PI * 2); L.push(paint(g, '#dfe4e6')); } const h = new THREE.CylinderGeometry(1.3, 1.3, 4, 16); h.rotateX(Math.PI / 2); L.push(paint(h, '#e4573d')); return merge(L); })();
M.wheelLeg = merge([-3.4, 3.4].flatMap(z => [-9, 9].map(x => { const a = new THREE.Vector3(x, 0, z * 1.5), b = new THREE.Vector3(0, 23, z * .7), d = b.clone().sub(a), g = new THREE.CylinderGeometry(.35, .5, d.length(), 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, 11.5, (a.z + b.z) / 2); return paint(g, '#f4f5f2'); })).concat([box(24, .8, 13, 0, 0, 0, '#d7d2c4')]));
M.cabin = merge([cyl(1.25, 1, 1.9, 0, -2.5, 0, '#ffffff', 10), cone(1.35, .7, 0, -.6, 0, '#ffffff', 10)]);

const rnd = (s => () => (s = Math.imul(s ^ s >>> 15, s | 1), s ^= s + Math.imul(s ^ s >>> 7, s | 61), ((s ^ s >>> 14) >>> 0) / 4294967296))(20241216);
const hash = i => { let x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };

function inst(geo, items, mat, f, opts = {}) {
  const m = new THREE.InstancedMesh(geo, mat, items.length);
  const o = new THREE.Object3D(), col = new THREE.Color();
  items.forEach((it, i) => { f(o, it, i, col); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (opts.color) m.setColorAt(i, col); });
  m.castShadow = opts.cast !== false; m.receiveShadow = true; m.frustumCulled = false;
  return m;
}
function hideSet(mesh, base, hidden) { // base: array of matrices
  const z = new THREE.Matrix4().makeScale(0,0,0);
  for (let i = 0; i < base.length; i++) mesh.setMatrixAt(i, hidden.has(i) ? z : base[i]);
  mesh.instanceMatrix.needsUpdate = true;
}
const grab = m => { const a = []; for (let i = 0; i < m.count; i++) { const x = new THREE.Matrix4(); m.getMatrixAt(i, x); a.push(x); } return a; };
function poly2shape(pts) { const s = new THREE.Shape(); pts.forEach(([x,z],i) => i ? s.lineTo(x,-z) : s.moveTo(x,-z)); return s; }
function along(pts, step, f) { // walk polyline
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0,z0] = pts[i], [x1,z1] = pts[i+1], L = Math.hypot(x1-x0, z1-z0), a = Math.atan2(-(z1-z0), x1-x0);
    for (let d = 0; d < L; d += step) f(x0 + (x1-x0)*d/L, z0 + (z1-z0)*d/L, a, L, i);
  }
}
function segBoxes(pts, w, h, y, col, list) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0,z0] = pts[i], [x1,z1] = pts[i+1], L = Math.hypot(x1-x0, z1-z0); if (L < .5) continue;
    const g = new THREE.BoxGeometry(L + .4, h, w); g.rotateY(Math.atan2(-(z1-z0), x1-x0)); g.translate((x0+x1)/2, y + h/2, (z0+z1)/2); list.push(paint(g, col));
  }
}
function label(text, x, y, z, cls = '', color) {
  const d = document.createElement('div'); d.className = 'lab ' + cls; d.textContent = text; if (color) d.style.setProperty('--c', color);
  const o = new CSS2DObject(d); o.position.set(x, y, z); return o;
}

/* ---------------- water shaders ---------------- */
const waterCommon = `
uniform float uTime; uniform vec3 uSun; uniform vec3 uSky; uniform vec3 uFog; uniform float uFogN, uFogF;
varying vec3 vW; varying float vD;
vec2 wv(vec2 p, float t){ return vec2(
  sin(p.x*.031+t*.9)*.5 + sin(p.y*.047-t*1.3)*.4 + sin((p.x+p.y)*.11+t*2.1)*.18 + sin((p.x*.7-p.y)*.23-t*2.7)*.08,
  cos(p.y*.029-t*.7)*.5 + cos(p.x*.053+t*1.1)*.4 + cos((p.x-p.y)*.13-t*1.9)*.18 + cos((p.y*.6+p.x)*.27+t*2.5)*.08); }
vec3 shade(vec3 base, float rough){
  vec2 g = wv(vW.xz, uTime)*rough; vec3 n = normalize(vec3(-g.x*.18, 1., -g.y*.18));
  vec3 v = normalize(cameraPosition - vW); float fr = pow(1.-max(dot(n,v),0.),4.);
  vec3 h = normalize(uSun + v); float sp = pow(max(dot(n,h),0.), 220.)*2.2*smoothstep(-.05,.15,uSun.y);
  vec3 c = mix(base, uSky, fr*.32) + vec3(1.,.93,.8)*sp;
  return mix(c, uFog, smoothstep(uFogN, uFogF, vD));
}`;
const waterVert = `varying vec3 vW; varying float vD; varying vec2 vUv;
void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vUv = uv; vec4 mv = viewMatrix*w; vD = -mv.z; gl_Position = projectionMatrix*mv;
#include <logdepthbuf_vertex>
}`;
const logF = `#include <logdepthbuf_pars_fragment>`;
function seaMat(shoreTex, rect) {
  return new THREE.ShaderMaterial({ uniforms: { uTime:{value:0}, uSun:{value:sunDir}, uSky:{value:new THREE.Color()}, uFog:{value:fogCol}, uFogN:{value:7000}, uFogF:{value:34000}, uShore:{value:shoreTex}, uRect:{value:rect} },
    vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\n` + waterVert,
    fragmentShader: logF + waterCommon + `
uniform sampler2D uShore; uniform vec4 uRect;
void main(){
  #include <logdepthbuf_fragment>
  vec2 uv = vec2((vW.x-uRect.x)/uRect.z, 1.-(vW.z-uRect.y)/uRect.w);
  float s = texture2D(uShore, uv).r;
  vec3 deep = vec3(.07,.24,.31), mid = vec3(.24,.33,.30), mud = vec3(.43,.35,.22);
  vec3 base = mix(deep, mid, smoothstep(.0,.35,s)); base = mix(base, mud, smoothstep(.3,.85,s));
  vec3 c = shade(base, .8+s*.6);
  float foam = smoothstep(.86,.97,s) * smoothstep(.35,1., .5+.5*sin(s*260.-uTime*1.6 + sin(vW.x*.02+vW.z*.015)*3.));
  c = mix(c, vec3(.92,.9,.84), foam*.75);
  gl_FragColor = vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
}
function pondMat(mask, ground) {
  return new THREE.ShaderMaterial({ uniforms: { uTime:{value:0}, uSun:{value:sunDir}, uSky:{value:new THREE.Color()}, uFog:{value:fogCol}, uFogN:{value:7000}, uFogF:{value:34000}, uMask:{value:mask}, uG:{value:ground} },
    vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\n` + waterVert,
    fragmentShader: logF + waterCommon + `
uniform sampler2D uMask, uG; varying vec2 vUv;
void main(){
  #include <logdepthbuf_fragment>
  float m = texture2D(uMask, vUv).r; if (m < .3) discard;
  vec3 g = texture2D(uG, vUv).rgb; g = pow(g, vec3(2.2));
  vec3 base = m < .7 ? vec3(.02,.05,.07) : g*.75 + vec3(.0,.02,.03);
  gl_FragColor = vec4(shade(base, .25), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
}

/* ---------------- load ---------------- */
async function getJSON(url) {
  const r = await fetch(url); const total = +r.headers.get('Content-Length') || 0;
  const rd = r.body.getReader(); let got = 0; const parts = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; prog(`Đang tải dữ liệu bản vẽ… ${(got/1024).toFixed(0)} KB`, total ? got/total*.4 : Math.min(.4, got/520000*.4)); }
  return JSON.parse(new TextDecoder().decode(await new Blob(parts).arrayBuffer()));
}
const tl = new THREE.TextureLoader();
const tex = u => new Promise(res => tl.load(u, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); res(t); }));

const data = await getJSON('data/site.json?v=12'); Z = data.Z;
prog('Đang tải bản đồ nền…', .45);
const T = {}; let k = 0;
for (const n of ['HT','PA1','PA2','PA3']) { T[n] = await tex(`data/ground_${n}.jpg?v=12`); prog('Đang tải bản đồ nền…', .45 + (++k)*.08); }
const WM = { HT: await tex('data/water_HT.png') };
for (const t of Object.values(WM)) t.colorSpace = THREE.NoColorSpace;
const ZT = {}; for (const n of ['PA1','PA2','PA3']) ZT[n] = await tex(`data/zone_${n}.png?v=12`);
prog('Đang dựng mô hình…', .8);

const [tx0, tz0, tx1, tz1] = data.tex;

/* ground */
const gGeo = new THREE.ShapeGeometry(poly2shape(data.land)); gGeo.rotateX(-Math.PI/2);
{ const p = gGeo.attributes.position, uv = new Float32Array(p.count*2);
  for (let i = 0; i < p.count; i++) { uv[i*2] = (p.getX(i)-tx0)/(tx1-tx0); uv[i*2+1] = 1-(p.getZ(i)-tz0)/(tz1-tz0); }
  gGeo.setAttribute('uv', new THREE.BufferAttribute(uv,2)); }
const gMat = new THREE.MeshStandardMaterial({ map: T.HT, roughness: .96 });
const ground = new THREE.Mesh(gGeo, gMat); ground.receiveShadow = true; scene.add(ground);

/* shore distance texture for sea colour */
const RECT = new THREE.Vector4(-16000, -20000, 32000, 40000);
const sc2 = document.createElement('canvas'); sc2.width = 512; sc2.height = 640;
{ const x = sc2.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0,0,512,640); x.filter = 'blur(22px)'; x.fillStyle = '#fff';
  const P = ([px,pz]) => [(px-RECT.x)/RECT.z*512, (pz-RECT.y)/RECT.w*640];
  x.beginPath(); data.land.forEach((q,i) => { const [a,b] = P(q); i ? x.lineTo(a,b) : x.moveTo(a,b); }); x.closePath(); x.fill(); x.fill(); }
const shoreT = new THREE.CanvasTexture(sc2);
const sea = new THREE.Mesh(new THREE.PlaneGeometry(RECT.z, RECT.w).rotateX(-Math.PI/2).translate(0,-.7,0), seaMat(shoreT, RECT));
scene.add(sea);

/* ponds */
const pGeo = new THREE.PlaneGeometry(tx1-tx0, tz1-tz0).rotateX(-Math.PI/2).translate((tx0+tx1)/2, .18, (tz0+tz1)/2);
const pMat = pondMat(WM.HT, T.HT); const ponds = new THREE.Mesh(pGeo, pMat); scene.add(ponds);

/* satellite basemap + zone overlay */
let base = 'sat';
const sat = new SatGround(scene, data.geo, {
  onFail: () => { $('#satNote').textContent = 'Không tải được ảnh vệ tinh (mạng hoặc trang chặn máy chủ ảnh): đang dùng nền dựng từ bản vẽ.'; setBase('cad'); },
  onPause: p => { $('#satNote').textContent = p ? 'Máy chủ ảnh vệ tinh đang từ chối yêu cầu: chỗ chưa có ảnh nét sẽ mờ, có thể chuyển sang nền Bản vẽ.' : ''; },
  onProgress: n => { if (n === 1) $('#satNote').textContent = ''; }
});
if (location.search.includes('debug')) setInterval(() => { document.body.dataset.sat = [sat.loaded.size, sat.okCount, sat.group.children.filter(m => m.visible).length].join('/'); }, 250);
sat.anis = renderer.capabilities.getMaxAnisotropy();
if (LITE) { sat.anis = Math.min(4, sat.anis); sat.keep = 260; sat.maxLoad = 6; }
const [zr0, zr1, zr2, zr3] = data.geo.zoneRect;
const zoneMat = new THREE.MeshLambertMaterial({ map: ZT.PA1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
const zoneMesh = new THREE.Mesh(new THREE.PlaneGeometry(zr2 - zr0, zr3 - zr1).rotateX(-Math.PI/2).translate((zr0+zr2)/2, .16, (zr1+zr3)/2), zoneMat);
zoneMat.customProgramCacheKey = () => 'zone'; zoneMat.onBeforeCompile = s => { grain(s);   // the planning tint fades as the camera comes down, so close views show real ground
  s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', 'diffuseColor.a *= mix(.12, 1., smoothstep(260., 1500., vGd));\n#include <alphatest_fragment>'); }; zoneMesh.renderOrder = -1; zoneMesh.receiveShadow = true; scene.add(zoneMesh);
function setBase(b) {
  base = b; document.querySelectorAll('#base button').forEach(x => x.setAttribute('aria-pressed', x.dataset.b === b));
  sat.group.visible = b === 'sat'; ground.visible = ponds.visible = b === 'cad'; if (typeof applyGround === 'function' && cur) applyGround();
}

/* glowing flow line: ĐT.913 axis -> pier, and boundary */
function flowMat(col, dash, speed, base0, gain = 3) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uLen: { value: 1 }, uNight: { value: 0 }, uCol: { value: new THREE.Color(col) }, uDash: { value: dash }, uSp: { value: speed }, uBase: { value: base0 }, uGain: { value: gain } },
    vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: `#include <logdepthbuf_pars_fragment>\nuniform float uTime,uLen,uNight,uDash,uSp,uBase,uGain; uniform vec3 uCol; varying vec2 vUv;
void main(){
  #include <logdepthbuf_fragment>
  float s = fract(vUv.x*uLen/uDash - uTime*uSp);
  float a = uBase + smoothstep(0.,.08,s)*smoothstep(.55,.1,s);
  gl_FragColor = vec4(uCol*(1.2+uGain*uNight)*a*(1.-.45*uNight*step(uGain,1.)), 1.);
}` });
  flowMats.push(m); return m;
}
function tubeAlong(pts, y, r, mat, closed) {
  const path = new THREE.CurvePath(); const V = pts.map(([x,z]) => new THREE.Vector3(x, y, z)); if (closed) V.push(V[0].clone());
  let L = 0; for (let i = 0; i < V.length - 1; i++) { if (V[i].distanceTo(V[i+1]) < .01) continue; path.add(new THREE.LineCurve3(V[i], V[i+1])); L += V[i].distanceTo(V[i+1]); }
  const g = new THREE.TubeGeometry(path, Math.min(6000, Math.ceil(L / 6)), r, 6, false); mat.uniforms.uLen.value = L;
  const m = new THREE.Mesh(g, mat); m.renderOrder = 5; return m;
}
const bndGlow = tubeAlong(data.bnd, 2.2, 1.6, flowMat('#ff5a3c', 70, .08, .3, .6), true); scene.add(bndGlow);
// options: same boundary, left open where it would cut through the marina basin
const bndGlowP = (() => { const pts = []; along([...data.bnd, data.bnd[0]], 12, (x, z) => pts.push([x, z])); const hit = ([x, z]) => x > 1395 && z > -2440 && z < -1992, i0 = pts.findIndex((p, i) => hit(pts[(i + pts.length - 1) % pts.length]) && !hit(p));
  return tubeAlong(pts.map((_, i) => pts[(i + i0) % pts.length]).filter(p => !hit(p)), 2.2, 1.6, flowMat('#ff5a3c', 70, .08, .3, .6)); })(); bndGlowP.visible = false; scene.add(bndGlowP);

/* boundary */
const bndLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(data.bnd.map(([x,z]) => new THREE.Vector3(x,3,z))), new THREE.LineDashedMaterial({ color: 0xff3b2f, dashSize: 30, gapSize: 16 }));
bndLine.computeLineDistances(); scene.add(bndLine); bndLine.visible = false;

/* kè */
const keHT = new THREE.Group(); scene.add(keHT);
data.ke.forEach(p0 => { let p = p0; if (p0.some(([x, z]) => x > 1255 && z < -2100)) { p = p0.filter(([x]) => x > 1380); if (p.length < 2) return; }   // only the sea-facing run; the other run lies on the carriageway
  const L = []; segBoxes(p, 3.5, 1.6, 0, '#b9b6ab', L); segBoxes(p, .5, .7, 1.6, '#a4a196', L); const ke = new THREE.Mesh(merge(L), vmat()); ke.castShadow = ke.receiveShadow = true;
  (p.some(([x, z]) => x > 1255 && z < -2100) ? keHT : scene).add(ke); });   // the two short walls at the end of ĐT.913 give way to the marina approach

/* trees: 2 per CAD symbol, jittered */
const TPS = 3, treeItems = []; data.trees.forEach(([x,z], i) => { for (let j = 0; j < TPS; j++) treeItems.push(j ? [x + (hash(i*3+j)-.5)*15, z + (hash(i*5+j+7)-.5)*15, i] : [x,z,i]); });
// extra stems around a CAD symbol never stand on a road, a house or a pond bank
const blockG = new Map(), bk = (x, z) => Math.floor(x / 12) + ',' + Math.floor(z / 12), block = (x, z, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = bk(x + i * 12, z + j * 12); (blockG.get(k) || blockG.set(k, []).get(k)).push([x, z, r]); } };
Object.values(data.ex).forEach(([w, c]) => along(c, 5, (x, z) => block(x, z, w / 2 + 3.4))); data.houses.forEach(([x, z, l, w, a]) => { const n = Math.max(1, Math.ceil(l / w)); for (let i = 0; i < n; i++) { const d = ((i + .5) / n - .5) * l; block(x + Math.cos(a) * d, z + Math.sin(a) * d, Math.min(12, w * .62 + 1.2)); } });
const blocked = (x, z) => (blockG.get(bk(x, z)) || []).some(([a, b, r]) => Math.hypot(a - x, b - z) < r);
const trees = inst(M.casuarina, treeItems, leafMat, (o,[x,z],i,c) => { const s = .95 + hash(i*3.1)*.6; o.position.set(x + (hash(i*1.7)-.5)*5, 0, z + (hash(i*2.3)-.5)*5); o.scale.set(s, s*(.9+hash(i)*.3), s); if (blocked(o.position.x, o.position.z)) o.scale.setScalar(.0001); o.rotation.y = hash(i)*6; c.setHSL(.2 + hash(i*5)*.09, .22, .72 + hash(i*9)*.24); }, { color: true });
// casuarina belt filled in to the density of the satellite photo, identical in every scene (not counted as surveyed trees)
const belt = inst(M.casuarina, LITE ? data.belt.filter((_, i) => i % 2) : data.belt, leafMat, (o,[x,z],i,c) => { const s = .9 + hash(i*2.9)*.5; o.position.set(x, 0, z); o.scale.set(s, s*(.9+hash(i)*.3), s); o.rotation.y = hash(i)*6; c.setHSL(.2 + hash(i*5)*.09, .22, .7 + hash(i*9)*.24); }, { color: true });
scene.add(trees, belt); const treeBase = grab(trees);
const crops = inst(M.bush, data.crops.flatMap(([x,z],i) => [[x,z],[x+(hash(i)-.5)*12, z+(hash(i+3)-.5)*12]]), leafMat, (o,[x,z],i,c) => { o.position.set(x,0,z); const s = .7 + hash(i)*.7; o.scale.setScalar(blocked(x, z) ? .0001 : s); c.setHSL(.18 + hash(i*4)*.1, .4, .74 + hash(i)*.2); }, { color: true, cast: false });
scene.add(crops);

/* houses from CAD footprints */
const wallC = ['#efe9da','#e6dcc4','#d3e0dd','#f2e2b8','#e6cdb4','#cfd9de','#dfe6c8','#eed3c2','#bcd3cf','#f4f1ea'], roofC = ['#a8583f','#8f4a35','#4a7396','#7f8d93','#b46a3f','#8b9499','#9a4634','#4f7f74','#a39d92'];
const roadPts = []; Object.values(data.ex).forEach(([, c]) => along(c, 12, (x, z) => roadPts.push([x, z])));
const H = data.houses.map(([x,z,l,w,a,t],i) => { const two = t === 0 && hash(i*7.7) > .8 && l*w > 60 && l < 26; let b = 1e9, q = null; for (const p of roadPts) { const d = (p[0]-x)**2 + (p[1]-z)**2; if (d < b) { b = d; q = p; } }
  let A = -a; if ((q[0]-x)*Math.sin(A) + (q[1]-z)*Math.cos(A) < 0) A += Math.PI;   // front door looks to the nearest road
  return { x,z,l,w,a:A,t,i, h: t ? 2.7 : (two ? 6.9 : 3.6 + hash(i)*.9), r: t ? .8 : Math.min(2.6, w*.3) }; });
const roadN = []; Object.values(data.ex).forEach(([w, c]) => along(c, 4, (x, z) => roadN.push([x, z, w/2 + 3.2])));
const at2 = (h, lx, lz) => [h.x + Math.cos(h.a)*lx + Math.sin(h.a)*lz, h.z - Math.sin(h.a)*lx + Math.cos(h.a)*lz];
const houses = inst(M.house, H, wallMat(), (o,h,i,c) => { o.position.set(h.x,0,h.z); o.rotation.y = h.a; o.scale.set(h.l, Math.max(.5, h.h - .25), h.w); c.set(wallC[Math.floor(hash(i*4.7) * wallC.length)]); }, { color: true });
const roofs = inst(M.roof, H, roofMat(), (o,h,i,c) => { o.position.set(h.x,h.h - .3,h.z); o.rotation.y = h.a; o.scale.set(h.l + 1, h.r, h.w + 1.3); c.set(roofC[Math.floor(hash(i*2.9 + 1) * roofC.length)]); }, { color: true });
// front veranda, stainless water tank
const vg = merge([(() => { const g = new THREE.BoxGeometry(1, .07, 2.7); g.rotateX(.13); g.translate(0, 2.72, 1.3); return paint(g, '#ffffff'); })(), ...[-.47, -.16, .16, .47].map(x => box(.008, 2.5, .1, x, 0, 2.45, '#d9d4c8')), box(1, .16, 2.9, 0, 0, 1.35, '#b9b0a0')]);
const veranda = inst(vg, H, vmat({ roughness: .7 }), (o,h,i,c) => { const [x, z] = at2(h, 0, h.w/2 + .1); o.position.set(x, 0, z); o.rotation.y = h.a; const [fx, fz] = at2(h, 0, h.w/2 + 2.8); o.scale.setScalar(h.t || h.l < 6 || hash(i*3.7) < .22 || roadN.some(p => Math.hypot(p[0]-fx, p[1]-fz) < p[2] + 1) ? .0001 : 1); if (o.scale.x === 1) o.scale.x = Math.min(h.l*.86, 15); c.set(['#9fb0b8','#b5796a','#7d9fae','#c9c2b2'][i % 4]); }, { color: true });
const tk = merge([...[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]].map(([x,z]) => cyl(.05,.05,3.4,x,0,z,'#6d7274',4)), box(1.3,.08,1.3,0,3.4,0,'#6d7274'), (() => { const g = new THREE.CylinderGeometry(.55, .55, 1.5, 14); g.rotateZ(Math.PI/2); g.translate(0, 4.05, 0); return paint(g, '#d5dadd'); })()]);
const tankR = inst(tk, H, vmat({ roughness: .25, metalness: .75 }), (o,h,i) => { const [x, z] = at2(h, h.l/2 + 1.1, -h.w/2 + 1); o.position.set(x, 0, z); o.rotation.y = h.a; o.scale.setScalar(h.t || h.l*h.w < 45 || hash(i*8.3) > .42 ? .0001 : 1); });
scene.add(houses, roofs, veranda, tankR); const houseBase = grab(houses), roofBase = grab(roofs), verB = grab(veranda), tkB = grab(tankR);

/* round shrimp tanks: rims */
{ const L = data.tanks.map(([x,z,r]) => { const g = new THREE.TorusGeometry(r, .35, 4, 24); g.rotateX(Math.PI/2); g.translate(x,.5,z); return paint(g,'#3a4d58'); });
  const m = new THREE.Mesh(merge(L), vmat()); scene.add(m); }

/* landmarks from CAD POIs */
const poi = n => data.poi.find(p => p[0].includes(n));
function landmark(n, build) { const p = poi(n); if (!p) return; const g = build(); const m = new THREE.Mesh(g, vmat()); m.position.set(p[1],0,p[2]); m.castShadow = m.receiveShadow = true; scene.add(m); }
landmark('Hải Đăng', () => merge([cyl(4.5,5.5,4,0,0,0,'#d9d4c7',10), ...[0,1,2,3,4,5].map(i => cyl(3.4-i*.25,3.6-i*.25,5,0,4+i*5,0,i%2?'#c0392b':'#f4f1ea',12)), cyl(2.2,2.2,3,0,34,0,'#2b3640',12), cone(2.6,2.4,0,37,0,'#c0392b',12), box(7,.4,7,0,33.6,0,'#444',0)]));
landmark('Quán Thế Âm', () => merge([box(16,3,16,0,0,0,'#d7d2c4'), box(10,4,10,0,3,0,'#e9e5da'), cyl(2.2,3.4,18,0,7,0,'#f4f2ec',16), ball(2.1,0,26.6,0,'#f4f2ec',1.1,2), cone(3.6,2,0,9,0,'#f4f2ec',16)]));
landmark('Thiền Viện', () => merge([box(34,1,24,0,0,0,'#cfc6b2'), box(26,6,16,0,1,0,'#e8d9b5'), gable(32,22,7,0,7,0,'#b0472c'), box(10,4,8,0,14,0,'#e8d9b5'), gable(14,11,4,0,18,0,'#b0472c'), box(14,5,10,-28,0,8,'#e8d9b5'), gable(18,13,4,-28,5,8,'#b0472c')]));
landmark('Thánh thất', () => merge([box(24,8,14,0,0,0,'#f1e6c8'), gable(26,16,5,0,8,0,'#3e6a8c'), cyl(2.2,2.2,16,-10,0,0,'#f1e6c8',8), cone(2.8,4,-10,16,0,'#3e6a8c',8)]));
landmark('Nhà Cúng Biển', () => merge([box(14,.8,10,0,0,0,'#cfc6b2'), box(10,4.5,7,0,.8,0,'#d9b56a'), gable(13,10,4,0,5.3,0,'#b0472c')]));
landmark('Đồn Biên Phòng', () => merge([box(40,7,14,0,0,0,'#e6e0b8'), gable(42,16,3,0,7,0,'#7a3b2a'), cyl(.15,.15,18,24,0,0,'#ccc',6), box(.1,2,3,24,15.5,1.6,'#d42a20')]));
landmark('Trường THCS', () => merge([box(46,7,12,0,0,0,'#f2e3b3'), gable(48,14,3,0,7,0,'#a3543b')]));

/* turbines (illustrative) */
const rotors = [];
{ const towerG = merge([cyl(1.6,2.6,85,0,0,0,'#eef0f0',16), cyl(4,4,6,0,-6,0,'#c8c8c0',16), box(10,3.8,4,1.5,85,0,'#f4f5f5')]);
  const blade = merge([0,1,2].map(i => { const g = new THREE.BoxGeometry(1.4,52,.35); g.translate(0,27,0); g.rotateZ(i*Math.PI*2/3); return paint(g,'#f4f5f5'); }).concat([ball(1.6,0,0,0,'#e9e9e9',1,1)]));
  const tm = vmat({ roughness: .5 });
  data.turbines.forEach(([x,z],i) => { const t = new THREE.Mesh(towerG, tm); t.position.set(x,0,z); t.castShadow = true; scene.add(t);
    const r = new THREE.Mesh(blade, tm); r.position.set(x-1.2, 87, z); r.rotation.y = Math.PI/2 - .35; r.userData.sp = .55 + hash(i)*.25; r.castShadow = true; scene.add(r); rotors.push(r); }); }

/* fishing boats (existing, offshore) */
const boatG = (() => { const s = new THREE.Shape(); s.moveTo(-6,-1.6); s.lineTo(4,-1.7); s.quadraticCurveTo(7,-.6,7.5,0); s.quadraticCurveTo(7,.6,4,1.7); s.lineTo(-6,1.6); s.lineTo(-6.2,0); s.closePath();
  const h = new THREE.ExtrudeGeometry(s, { depth: 1.8, bevelEnabled: false }); h.rotateX(-Math.PI/2); h.translate(0,-.6,0);
  return merge([paint(h,'#2d5d9f'), box(13,.25,3.6,0,1.2,0,'#c0392b'), box(3.2,2,2.6,-2.5,1.4,0,'#f2efe6'), box(3.6,.25,3,-2.5,3.4,0,'#2d5d9f')]); })();
const boats = [];
function addBoat(x,z,a,grp) { const b = new THREE.Mesh(boatG, vmat()); b.position.set(x,0,z); b.rotation.y = a; b.castShadow = true; b.userData.ph = rnd()*6; (grp||scene).add(b); boats.push(b); return b; }
for (let i = 0; i < 14; i++) { const t = rnd(); const z = -3600 + t*7600; const cz = data.coast.reduce((b,p) => Math.abs(p[1]-z) < Math.abs(b[1]-z) ? p : b); addBoat(cz[0] + 400 + rnd()*1800, z, rnd()*6); }

/* labels (common) */
const labCommon = new THREE.Group(); scene.add(labCommon);
const keyPoi = ['Hải Đăng Ba Động','Thiền Viện Trúc Lâm Trà Vinh','Thánh Tượng Bồ Tát Quán Thế Âm Đông Hải','Nhà Cúng Biển','Đồn Biên Phòng Cửa Khẩu Trường Long Hòa','Thánh thất Trường Long Hòa','Khu Du Lịch Biển Ba Động','Ba Động Camping','Công ty CP Thủy sản Thông Thuận Trà Vinh','Trạm Chụp Ảnh','Trường THCS Trường Long Hòa','Bãi Chụp Ảnh Ba Động','Cafe Mái Lá'];
data.poi.filter(p => keyPoi.includes(p[0])).forEach(([n,x,z]) => labCommon.add(label(n.replace('Thánh Tượng Bồ Tát ','Tượng ').replace(' Trà Vinh','').replace('Công ty CP Thủy sản','Cty TS'), x, 30, z)));
data.roadnames.forEach(([n,x,z]) => labCommon.add(label(n, x, 8, z, 'r')));

/* ---------------- scenario groups ---------------- */
const G = { HT: new THREE.Group() };
const glowGeo = new THREE.SphereGeometry(.9, 8, 6);
function addGlow(g, pts) {
  if (!pts || !pts.length) return; const m = new THREE.MeshBasicMaterial({ color: 0xffc070, fog: false }); glowMats.push(m);
  const im = inst(glowGeo, pts, m, (o,[x,y,z]) => o.position.set(x,y,z), { cast: false }); im.visible = false; im.userData.glow = true; g.add(im);
}
function buildAxis(g) { const m = tubeAlong(data.axis.filter(p => p[0] < 1290), .75, .14, flowMat('#ffb347', 36, .55, .25)); m.userData.glow = true; g.add(m); }
function boardwalk(g, lines) {
  const L = [], posts = [];
  lines.forEach(p => { segBoxes(p, 3, .3, 3.2, '#9a7650', L); along(p, 9, (x,z) => posts.push([x,z])); });
  if (L.length) { const m = new THREE.Mesh(merge(L), vmat()); m.castShadow = m.receiveShadow = true; g.add(m); }
  g.add(inst(paint(new THREE.CylinderGeometry(.12,.12,3.2,5).translate(0,1.6,0),'#5c4330'), posts, vmat(), (o,[x,z]) => o.position.set(x,0,z), { cast: false }));
}
const P = (g, geo, items, f, mo) => { if (items && items.length) g.add(inst(geo, items, vmat(mo), f, { color: true })); };
const face = (o,[x,z,a]) => { o.position.set(x,0,z); o.rotation.y = a; };
const brightC = ['#e74c3c','#f39c12','#2e86c1','#16a085','#f4d03f','#ffffff','#8e44ad'];
/* ---------------- zone plans: surfaces, roads, objects ---------------- */
function cvTex(px, draw, rep) {
  const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'); draw(x, px);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.rep = rep; return t;
}
function noise(x, n, base, vary, k = 900, r = 3) { x.fillStyle = base; x.fillRect(0, 0, n, n); for (let i = 0; i < k; i++) { const c = new THREE.Color(base).offsetHSL(0, 0, (Math.random() - .5) * vary); x.fillStyle = '#' + c.getHexString(); x.globalAlpha = .5; x.beginPath(); x.arc(Math.random() * n, Math.random() * n, Math.random() * r + .5, 0, 7); x.fill(); } x.globalAlpha = 1; }
const STEX = {
  lawn: cvTex(256, (x, n) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#6aa845' : '#5f9a3e'; x.fillRect(0, i * n / 8, n, n / 8); } x.globalAlpha = .35; noise(x, n, '#64a142', .12, 600, 2); }, 32),
  garden: cvTex(256, (x, n) => noise(x, n, '#6f9a4f', .18, 1400, 5), 24),
  meadow: cvTex(256, (x, n) => noise(x, n, '#97a862', .16, 1400, 5), 30),
  marsh: cvTex(256, (x, n) => noise(x, n, '#6d8a55', .2, 1400, 6), 26),
  pave: cvTex(256, (x, n) => { x.fillStyle = '#d6d0c2'; x.fillRect(0, 0, n, n); x.strokeStyle = '#b9b2a2'; x.lineWidth = 2; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * n / 8, 0); x.lineTo(i * n / 8, n); x.moveTo(0, i * n / 8); x.lineTo(n, i * n / 8); x.stroke(); } }, 6),
  pave2: cvTex(256, (x, n) => { x.fillStyle = '#e2cfa8'; x.fillRect(0, 0, n, n); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#d9c39a' : '#e8d6b2'; x.fillRect(i * n / 8 + 1, j * n / 8 + 1, n / 8 - 2, n / 8 - 2); } }, 5),
  plaza: cvTex(512, (x, n) => { x.fillStyle = '#cdb69a'; x.fillRect(0, 0, n, n); const s = n / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#bfa384' : '#d8c4a8'; x.fillRect(i * s + 3, j * s + 3, s - 6, s - 6); } x.strokeStyle = '#9a6e4e'; x.lineWidth = 8; x.strokeRect(0, 0, n, n); }, 16),
  asphalt: cvTex(256, (x, n) => noise(x, n, '#4a4c4f', .08, 2000, 1.5), 10),
  gravel: cvTex(256, (x, n) => noise(x, n, '#b0a690', .15, 2000, 2), 8),
  sand: cvTex(256, (x, n) => noise(x, n, '#e8d6a6', .08, 1500, 2), 10),
  deck: cvTex(256, (x, n) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#a27a52' : '#94704a'; x.fillRect(0, i * n / 16, n, n / 16 - 1); } }, 4),
};
STEX.fair = cvTex(256, (x, n) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#7fbf52' : '#72b148'; x.fillRect(0, i * n / 8, n, n / 8); } }, 44); STEX.green = cvTex(128, (x, n) => noise(x, n, '#9bd566', .05, 300, 2), 12);
const pitchTex = cvTex(512, (x, n) => { const h = n * 68 / 105; for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? '#3f9a3a' : '#48a640'; x.fillRect(i * n / 10, 0, n / 10, n); }
  x.strokeStyle = '#fff'; x.lineWidth = 3; const y0 = (n - h) / 2; x.strokeRect(4, y0 + 4, n - 8, h - 8); x.beginPath(); x.moveTo(n / 2, y0 + 4); x.lineTo(n / 2, y0 + h - 4); x.stroke(); x.beginPath(); x.arc(n / 2, n / 2, 45, 0, 7); x.stroke(); x.strokeRect(4, n / 2 - 100, 80, 200); x.strokeRect(n - 84, n / 2 - 100, 80, 200); }, 1);
pitchTex.wrapS = pitchTex.wrapT = THREE.ClampToEdgeWrapping; pitchTex.repeat.set(1, 68 / 105); pitchTex.offset.set(0, (1 - 68 / 105) / 2);
const courtTex = cvTex(256, (x, n) => { x.fillStyle = '#5a8f6a'; x.fillRect(0, 0, n, n); x.fillStyle = '#3d6fa8'; x.fillRect(n * .14, n * .2, n * .72, n * .6); x.strokeStyle = '#fff'; x.lineWidth = 2; x.strokeRect(n * .14, n * .2, n * .72, n * .6); x.beginPath(); x.moveTo(n / 2, n * .2); x.lineTo(n / 2, n * .8); x.moveTo(n * .3, n / 2); x.lineTo(n * .7, n / 2); x.stroke(); x.strokeRect(n * .14, n * .27, n * .72, n * .46); }, 1);
courtTex.wrapS = courtTex.wrapT = THREE.ClampToEdgeWrapping;
const SURF_Y = { meadow: .22, garden: .22, marsh: .22, lawn: .26, gravel: .26, asphalt: .3, pave: .32, pave2: .32, plaza: .34, sand: .34, deck: .5, water: .4, creek: .4, pondw: .4, pool: .55, fair: .28, green: .31 };
const SMAT = {};
for (const [k, t] of Object.entries(STEX)) SMAT[k] = new THREE.MeshStandardMaterial({ map: t, roughness: k === 'asphalt' ? .8 : .95, polygonOffset: true, polygonOffsetFactor: -1 - (SURF_Y[k] || .2) * 10, polygonOffsetUnits: -4 });
for (const k of ['marsh', 'garden', 'meadow']) Object.assign(SMAT[k], { transparent: true, opacity: k === 'marsh' ? .38 : .62, depthWrite: false });   // satellite photo stays readable below
function lakeMat(col, rough) {
  const m = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uSun: { value: sunDir }, uSky: { value: new THREE.Color(.5, .6, .7) }, uFog: { value: fogCol }, uFogN: { value: 7000 }, uFogF: { value: 34000 }, uCol: { value: new THREE.Color(col) }, uR: { value: rough } },
    vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\n` + waterVert,
    fragmentShader: logF + waterCommon + `uniform vec3 uCol; uniform float uR;
void main(){
  #include <logdepthbuf_fragment>
  gl_FragColor = vec4(shade(uCol, uR), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  lakeMats.push(m); return m;
}
const lakeMats = [];
const WMAT = { water: lakeMat('#1d5a63', .35), creek: lakeMat('#2f5f52', .35), pondw: lakeMat('#2c5a50', .4), pool: lakeMat('#2bb4cf', .15) };
function surfGeo(polys, rep) {
  const gs = [];
  for (const [ext, ...holes] of polys) {
    const s = poly2shape(ext); holes.forEach(h => s.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z)))));
    const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / rep; uv[i * 2 + 1] = p.getZ(i) / rep; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.deleteAttribute('normal'); gs.push(g);
  }
  const g = mergeGeometries(gs, false); g.computeVertexNormals(); return g;
}
function ribbon(c, w, y) {
  const pos = [], idx = [], uv = []; let d = 0;
  for (let i = 0; i < c.length; i++) {
    const p = c[i], a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1]; const n = Math.hypot(tx, tz) || 1; tx /= n; tz /= n;
    if (i) d += Math.hypot(p[0] - c[i - 1][0], p[1] - c[i - 1][1]);
    pos.push(p[0] - tz * w / 2, y, p[1] + tx * w / 2, p[0] + tz * w / 2, y, p[1] - tx * w / 2); uv.push(0, d / w, 1, d / w);
    if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const RMAT = { road: ['#3e4043', .6], lane: ['#d8d2c4', .62], path: ['#cbb293', .64], trail: ['#b39a6e', .6], mark: ['#f4f4f4', .7] };
const RM = {}; for (const [k, [c]] of Object.entries(RMAT)) RM[k] = new THREE.MeshStandardMaterial({ color: c, roughness: .9, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }); RM.road = asphalt(); RM.lane = pavers();
const PLAN_COL = { umbrella: brightC, cafe: ['#ffffff', '#e74c3c', '#f4d03f', '#16a085'], tent: ['#ffffff', '#f6d7a7', '#e9a36b', '#cfe3d6'], car: ['#e8e8e8', '#2b2b2b', '#b03a2e', '#5d6d7e', '#f4f6f6', '#1f618d', '#a9a9a9'], kayak: ['#e74c3c', '#f39c12', '#f4d03f', '#2e86c1'], flag: ['#d42a20', '#f4d03f', '#2e86c1'], angler: ['#ffffff', '#f6e3b4', '#d6eaf8', '#fadbd8'], stall: ['#ffffff', '#ffd7a0', '#ffb4a2', '#bfe6e0'], shop: ['#ffffff', '#fff3e0', '#f2fbff', '#fff8f0'] };
const PLAN_MODEL = { raft: 'raft', fishdeck: 'fishdeck', angler: 'angler', villa: 'villa', bungalow: 'bungalow', hotel: 'hotel', pavilion: 'pavilion', tent: 'tent', umbrella: 'umbrella', hut: 'hut', mangrove: 'mangrove', tower: 'tower', lamp: 'lamp', car: 'car', palm: 'palm', tree: 'tree', fruit: 'fruit', reed: 'reed', shade: 'shade', club: 'club', shop: 'shop', cafe: 'cafe', visitor: 'visitor', gate: 'gate', bus: 'bus', tankr: 'tankr', basin: 'basin', pool: 'pool', shed: 'shed', solar: 'solar', fountain: 'fountain', flag: 'flag', fire: 'fire', yoga: 'yoga', spa: 'spa', aerator: 'aerator', guard: 'guard', kiosk: 'kiosk', kayak: 'kayak', lounger: 'lounger', net: 'net', slide: 'slide', mang: 'mang', sampan: 'sampan', khmer: 'khmer', stall: 'stall', market: 'market', amphi: 'amphi', conf: 'conf', zip: 'zip', jetty: 'jetty', pin: 'pin' };
const NATURE = new Set(['palm', 'tree', 'fruit', 'reed', 'mangrove', 'mang', 'shade']);
const planTrees = [];
function bambooBridge(g, list) {
  const L = [], posts = [];
  for (const [w, c] of list) {
    const [x0, z0] = c[0], [x1, z1] = c[c.length - 1], len = Math.hypot(x1 - x0, z1 - z0); if (len < 2) continue;
    const ux = (x1 - x0) / len, uz = (z1 - z0) / len, ang = Math.atan2(-(z1 - z0), x1 - x0), rise = Math.min(1.6, len * .06);
    const n = Math.max(2, Math.ceil(len / 1.6)), Y = t => .9 + Math.sin(Math.PI * t) * rise;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, xa = x0 + ux * len * t0, za = z0 + uz * len * t0, xb = x0 + ux * len * t1, zb = z0 + uz * len * t1;
      const ya = Y(t0), yb = Y(t1), seg = Math.hypot(len / n, yb - ya), pitch = Math.atan2(yb - ya, len / n);
      const mk = (dy, wd, h, col, off) => { const gg = new THREE.BoxGeometry(seg + .05, h, wd); gg.rotateZ(pitch); gg.rotateY(ang); gg.translate((xa + xb) / 2 - uz * off, (ya + yb) / 2 + dy, (za + zb) / 2 + ux * off); L.push(paint(gg, col)); };
      mk(0, w, .14, i % 2 ? '#c9a45c' : '#bf9a52', 0);
      for (const sd of [-1, 1]) mk(.95, .07, .07, '#9c7a3a', sd * w / 2);
      for (const sd of [-1, 1]) posts.push([xa - uz * sd * w / 2, za + ux * sd * w / 2, ya]);
    }
  }
  if (!L.length) return;
  const m = new THREE.Mesh(merge(L), vmat()); m.castShadow = m.receiveShadow = true; g.add(m);
  g.add(inst(paint(new THREE.CylinderGeometry(.06, .07, 1, 5).translate(0, .5, 0), '#8a6a3a'), posts, vmat(), (o, [x, z, y]) => { o.position.set(x, -.3, z); o.scale.set(1, y + 1.3, 1); }, { cast: false }));
}
const wheels = [], riders = [];
function ferris(g, [x, z, a]) {
  const f = new THREE.Group(), w = new THREE.Mesh(M.wheel, vmat({ roughness: .5 })), n = 20, cab = inst(M.cabin, Array.from({ length: n }, (_, i) => i), vmat({ roughness: .4 }), (o, i, k, c) => { o.position.set(0, 0, 0); c.set(brightC[k % 7]); }, { color: true }), leg = new THREE.Mesh(M.wheelLeg, vmat());
  w.position.y = cab.position.y = 23; w.castShadow = leg.castShadow = true; f.add(w, cab, leg); f.position.set(x, 0, z); f.rotation.y = a; g.add(f); wheels.push({ g, w, cab, n });
  const rim = tubeAlong(Array.from({ length: 48 }, (_, i) => [Math.cos(i / 48 * 6.2832) * 19.4, Math.sin(i / 48 * 6.2832) * 19.4]), 0, .16, flowMat('#ff7ad9', 14, .5, .35), true); rim.rotation.x = Math.PI / 2; w.add(rim);
}
function zipline(g, [a, b]) {
  const A = new THREE.Vector3(a[0], 20, a[1]), B = new THREE.Vector3(b[0], 14, b[1]), at = u => A.clone().lerp(B, u).setY(20 - 6 * u - Math.sin(u * Math.PI) * 6);
  g.add(new THREE.Mesh(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => at(i / 16))), 40, .07, 4), '#333333'), vmat()));
  const m = new THREE.Mesh(merge([cyl(.22, .24, .8, 0, -1.9, 0, '#e4573d', 6), ball(.2, 0, -.9, 0, '#f4d03f', 1, 1), box(.05, .9, .05, 0, -1, 0, '#222'), box(.7, .2, .2, .3, -2.1, 0, '#30475e')]), vmat()); g.add(m); riders.push({ g, m, at, ph: a[0] });
}
function buildPlan(g, s) {
  const P = data.plan && data.plan[s]; if (!P) return;
  for (const [t, polys] of Object.entries(P.surf)) {
    if (!polys.length) continue;
    const isW = !!WMAT[t], geo = surfGeo(polys, isW ? 1 : STEX[t].userData.rep);
    const m = new THREE.Mesh(geo, isW ? WMAT[t] : SMAT[t]); m.position.y = SURF_Y[t] || .25; m.receiveShadow = !isW; m.renderOrder = -1; g.add(m);
  }
  const RG = {}; const boards = [];
  const bamboos = [];
  for (const [t, w, c] of P.roads) { if (t === 'board') { boards.push(c); continue; } if (t === 'bamboo') { bamboos.push([w, c]); continue; } if (t === 'zipline') { zipline(g, c); continue; } (RG[t] = RG[t] || []).push(ribbon(c, w, 0)); }
  for (const [t, gs] of Object.entries(RG)) { const m = new THREE.Mesh(mergeGeometries(gs, false), RM[t]); m.position.y = RMAT[t][1]; m.receiveShadow = true; m.renderOrder = -1; g.add(m); }
  if (boards.length) boardwalk(g, boards);
  if (bamboos.length) bambooBridge(g, bamboos);
  for (const [t, all] of Object.entries(P.obj)) {
    const rows = LITE && t === 'mang' ? all.filter((_, i) => i % 5 < 3) : t === 'shade' || t === 'lamp' || t === 'palm' || t === 'tree' ? all.filter(r => !(r[0] > 1296 && r[1] > -2262 && r[1] < -2222)) : t === 'fruit' ? all.filter(r => !blocked(r[0], r[1])) : all; if (!rows.length) continue;
    if (t === 'ferris') { rows.forEach(r => ferris(g, r)); continue; }
    if (t === 'pitch' || t === 'court') {
      const m = new THREE.InstancedMesh(M[t], new THREE.MeshStandardMaterial({ map: t === 'pitch' ? pitchTex : courtTex, roughness: .9, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10 }), rows.length);
      const o = new THREE.Object3D(); rows.forEach((r, i) => { o.position.set(r[0], .6, r[1]); o.rotation.set(0, r[2], 0); o.scale.set(r[3], 1, r[4]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
      m.receiveShadow = true; m.frustumCulled = false; g.add(m); continue;
    }
    const geo = M[PLAN_MODEL[t]]; if (!geo) { console.warn('no model', t); continue; }
    const pal = PLAN_COL[t];
    const im = inst(geo, rows, LEAF.has(t) ? leafMat : LIT.has(t) ? litMat() : vmat(t === 'pool' || t === 'basin' ? { roughness: .2 } : {}), (o, r, i, c) => {
      o.position.set(r[0], t === 'kayak' || t === 'sampan' ? .45 : t === 'aerator' ? .35 : 0, r[1]); o.rotation.y = r[2];
      if (r.length > 3) { if (NATURE.has(t)) o.scale.setScalar(r[3]); else o.scale.set(r[3], 1, r[4]); }
      if (t === 'shop') o.rotation.y += Math.PI / 2;
      if (pal) c.set(pal[i % pal.length]); else if (NATURE.has(t)) c.setHSL(.19 + hash(i * 3.3) * .1, .3, .74 + hash(i) * .22); else c.set('#ffffff');
    }, { color: true, cast: !['reed', 'pool', 'basin', 'pin', 'yoga'].includes(t) && !(LITE && t === 'mang') });
    g.add(im); if (NATURE.has(t)) planTrees.push(im);
    if (t === 'lamp') addGlow(g, rows.map(r => [r[0], 5.2, r[1]]));
    if (t === 'fire') addGlow(g, rows.map(r => [r[0], .9, r[1]]));
  }
}
const MAR = createMarina({ scene, renderer, LITE, H: { paint, box, cyl, cone, ball, gable, hash, segBoxes }, leafMat, label, addGlow, tubeAlong, flowMat, waterCommon, waterVert, sunDir, fogCol, M, vmat });
/* existing road network: kept on its CAD alignment in every option, resurfaced and lit */
const HB = { paint, box, cyl, ball }, RD = { HT: roads(data.ex, false, HB), PA: roads(data.ex, true, HB) }, TR = { HT: traffic(RD.HT, HB, true), PA: traffic(RD.PA, HB, LITE) };
for (const k of ['HT', 'PA']) { RD[k].group.add(TR[k].group); scene.add(RD[k].group); }
for (const s of ['PA1','PA2','PA3']) {
  const g = new THREE.Group(), O = data.opts[s]; G[s] = g;
  buildAxis(g); data.kpi[s].berths = MAR.build(s, g).berths; buildPlan(g, s);
  O.labels.forEach(([kz,x,z,a]) => { const lb = label(`${Z[kz][0]} · ${String(a).replace('.',',')} ha`, x, 18, z, 'z', Z[kz][1]); lb.element.title = 'Bấm để bay tới khu này'; lb.element.onclick = () => flyTo(x, z, Math.max(220, Math.sqrt(a) * 55)); g.add(lb); });
  O.spots.forEach(([n,x,z]) => { const lb = label(n, x, 34, z, 'k'); lb.element.title = 'Bấm để bay tới đây'; lb.element.onclick = () => flyTo(x, z, 260); g.add(lb); });
  scene.add(g); g.visible = false;
}

/* ---------------- UI ---------------- */
let cur = 'HT';
const side = $('#side');
const nf = v => String(v).replace('.', ',');
function renderSide(s) {
  const d = SC[s]; if (s !== 'HT') { const k = data.kpi[s]; d.figs = [[nf(Math.round(data.stats[s][2])) + ' ha', 'rừng ngập mặn, rừng dương sinh thái'], [nf(k.treeKept) + '%', 'điểm cây hiện có giữ lại'], [k.roadOld >= 18 ? nf(k.roadOld) + ' km' : nf(k.roadOld) + ' km', 'đường hiện hữu làm khung'], [nf(k.roadNew) + ' km', 'đường nội bộ mở thêm'], [`${k.houseKept}/973`, 'nhà dân giữ lại'], [k.units.toLocaleString('vi-VN'), 'phòng, căn lưu trú (minh họa)']]; } let h = `<h2>${d.t}</h2><p class="lead">${d.lead}</p><div class="figs">${d.figs.map(([b,t]) => `<div><b>${b}</b><span>${t}</span></div>`).join('')}</div>`;
  if (s === 'HT') {
    h += `<h3>Lớp dữ liệu từ bản vẽ</h3><div class="leg">${[['#5e7a45','Rừng, cây lâu năm (KYHIEU rungcaybui)'],['#9fb468','Hoa màu, cỏ (HOAMAU)'],['#56705a','Ao nuôi (MUONG AO)'],['#22313a','Bồn tròn lót bạt'],['#4b4b4b','Đường nhựa'],['#bdbab0','Đường bê tông, kè biển'],['#b39a6b','Đường đất'],['#f1ece0','Nhà (NHA BKC, NHA TAM)'],['#ff3b2f','Ranh giới KDL']].map(([c,n]) => `<i style="background:${c}"></i><span>${n}</span><span></span>`).join('')}</div>`;
  } else {
    const li = a => `<ul class="pts">${a.map(t => `<li>${t}</li>`).join('')}</ul>`;
    h += `<h3>Nương theo thiên nhiên</h3>${li(d.nat)}<h3>Bám đường hiện hữu</h3>${li(d.road)}<h3>Điểm còn phải giải quyết</h3>${li([...d.con, 'Bến du thuyền ' + data.kpi[s].berths + ' chỗ neo là quy mô minh họa: bản vẽ chưa có độ sâu nước, bờ ở đây nhiều phù sa nên phải khảo sát bồi lắng và nạo vét.'])}`;
    const st = data.stats[s]; const rows = Object.entries(st).map(([k,v]) => [+k, v]).sort((a,b) => b[1]-a[1]); const mx = rows[0][1];
    h += `<h3>Cơ cấu sử dụng đất (ha)</h3><div class="leg">${rows.map(([k,v]) => `<i style="background:${Z[k][1]}"></i><span>${Z[k][0]}</span><b>${v.toFixed(1).replace('.',',')}</b><span class="bar"><u style="width:${v/mx*100}%;background:${Z[k][1]}"></u></span>`).join('')}</div>`;
  }
  side.innerHTML = h;
}
function showBnd() { const on = $('#tBnd').checked; bndGlow.visible = on && cur === 'HT'; bndGlowP.visible = on && cur !== 'HT'; }
function setScene(s) {
  cur = s; showBnd();
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === s));
  for (const k in G) G[k].visible = k === s;
  RD.HT.group.visible = TR.HT.group.visible = keHT.visible = s === 'HT'; RD.PA.group.visible = TR.PA.group.visible = s !== 'HT'; MAR.show(s);
  applyGround();
  pMat.uniforms.uMask.value = WM.HT;
  const O = data.opts[s];
  hideSet(trees, treeBase, new Set(O ? O.treeRemove.flatMap(i => [i*3, i*3+1, i*3+2]) : []));
  const hr = new Set(O ? O.houseRemove : []); hideSet(houses, houseBase, hr); hideSet(roofs, roofBase, hr); hideSet(veranda, verB, hr); hideSet(tankR, tkB, hr);
  renderSide(s);
}
function applyGround() { const t = base !== 'sat' && $('#tZone').checked && cur !== 'HT' ? T[cur] : T.HT; gMat.map = t; pMat.uniforms.uG.value = t; gMat.needsUpdate = true;
  zoneMesh.visible = base === 'sat' && cur !== 'HT' && $('#tZone').checked; if (ZT[cur]) zoneMat.map = ZT[cur]; zoneMat.needsUpdate = true; }
document.querySelectorAll('#base button').forEach(b => b.onclick = () => setBase(b.dataset.b));
$('#tFx').onchange = e => { bloom.enabled = e.target.checked; };
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => setScene(b.dataset.s));
$('#tZone').onchange = applyGround;
$('#tLab').onchange = e => { $('#labels').style.display = e.target.checked ? '' : 'none'; };
$('#tTree').onchange = e => { trees.visible = belt.visible = crops.visible = e.target.checked; planTrees.forEach(m => m.visible = e.target.checked); };
$('#tBnd').onchange = e => { showBnd(); };
$('#tShadow').onchange = e => { renderer.shadowMap.enabled = e.target.checked; renderer.shadowMap.needsUpdate = true; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); };
$('#hide').onclick = () => { const c = document.body.classList.toggle('clean'); $('#hide').setAttribute('aria-pressed', c); $('#hide').setAttribute('aria-label', c ? 'Hiện bảng điều khiển' : 'Ẩn bảng điều khiển'); };

/* sun */
function setSun(hh) {
  $('#hv').textContent = `${Math.floor(hh)}:${String(Math.round((hh%1)*60)).padStart(2,'0')}`;
  const el = Math.sin((hh-6)/12*Math.PI) * 62, az = 70 - (hh-6)/12*140; // theta from +z(south) toward +x(east): ESE at dawn, S at noon, WSW at dusk
  const phi = THREE.MathUtils.degToRad(90 - el), th = THREE.MathUtils.degToRad(az);
  sunDir.setFromSphericalCoords(1, phi, th); sunDir.set(sunDir.x, sunDir.y, sunDir.z);
  su.sunPosition.value.copy(sunDir);
  const day = THREE.MathUtils.clamp(el/25, 0, 1); night = THREE.MathUtils.clamp((4 - el)/12, 0, 1);
  sun.intensity = .3 + day*2.4; sun.color.setHSL(.09, .6, .55 + day*.35);
  hemi.intensity = .45 + day*.55; hemi.color.setHSL(.6, .45 - day*.25, .5 + day*.4);
  sat.setBright(1.55 + night*1.6);
  bloom.strength = .18 + night*.6; bloom.threshold = .92 - night*.3; bloom.radius = .55 + night*.2;
  uNightG.value = GL.uNight.value = night; glowMats.forEach(m => m.color.setRGB(1, .72, .38).multiplyScalar(1 + night*2.6));
  scene.traverse(o => { if (o.userData.glow) o.visible = night > .02; });
  flowMats.forEach(m => m.uniforms.uNight.value = night); MAR.setNight(night, day);
  renderer.toneMappingExposure = .5 + day*.4;
  fogCol.setHSL(.55, .2 + (1-day)*.1, .35 + day*.45); scene.fog.color.copy(fogCol);
  const skyC = new THREE.Color().setHSL(.56, .3, .3 + day*.22); sea.material.uniforms.uSky.value.copy(skyC); pMat.uniforms.uSky.value.copy(skyC);
}
$('#tSun').oninput = e => setSun(+e.target.value);

/* shadow map follows the view in whole texels, so shadow edges do not swim while the camera moves */
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _t = new THREE.Vector3();
function snapShadow(tg) {
  const tex = (sc.right - sc.left) / sun.shadow.mapSize.x;
  _f.copy(sunDir).negate().normalize(); _r.crossVectors(_f, THREE.Object3D.DEFAULT_UP).normalize(); _u.crossVectors(_r, _f);
  const a = tg.dot(_r), b = tg.dot(_u);
  return _t.copy(tg).addScaledVector(_r, Math.round(a / tex) * tex - a).addScaledVector(_u, Math.round(b / tex) * tex - b);
}
/* camera fly */
let fly = null;
function flyTo(x, z, d) { tour = null; if (tall()) d *= 1.15; fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(x + d * .55, d * .62, z + d * .8), t1: new THREE.Vector3(x, 0, z), s: performance.now(), d: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 2600 }; }
// upright phones: overview looks along the coast so the 9.5 km strip fits the tall screen; other views step back
const viewPose = i => { let [,p,t] = VIEWS[i]; if (tall()) { if (i === 0) return [[-2900, 7600, 8300], [100, 0, 350]]; p = p.map((v, k) => t[k] + (v - t[k]) * 1.25); } return [p, t]; };
function goView(i, dur = 2600) { const [p,t] = viewPose(i); fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...p), t1: new THREE.Vector3(...t), s: performance.now(), d: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : dur }; }
const views = $('#views');
views.innerHTML = VIEWS.map(([n],i) => `<button class="btn" data-v="${i}">${n}</button>`).join('') + '<button class="btn play" id="tour">▶ Tour</button>';
views.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { tour = null; goView(+b.dataset.v); });
let tour = null;
$('#tour').onclick = () => { if (tour) { tour = null; $('#tour').textContent = '▶ Tour'; return; } tour = { i: 0, next: 0 }; $('#tour').textContent = '■ Dừng tour'; };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; const n = +e.key; if (n >= 1 && n <= 4) setScene(['HT','PA1','PA2','PA3'][n-1]); if (e.key === 'ArrowRight') goView((VIEWS.findIndex(v => v === lastV) + 1) % VIEWS.length); });
let lastV = VIEWS[0];
controls.addEventListener('start', () => { fly = null; });

let wasTall = tall();
addEventListener('resize', () => { fit(); if (tall() !== wasTall) { wasTall = tall(); if (camera.position.y > 3000) goView(0, 900); } renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); bloom.setSize(innerWidth, innerHeight); lr.setSize(innerWidth, innerHeight); });

setScene('HT'); setBase('sat'); setSun(8);
if (location.search.includes('debug')) window.DBG = { camera, controls, setScene, setSun, renderer, look: (p, t) => { fly = null; tour = null; camera.position.set(...p); controls.target.set(...t); controls.update(); } };
prog('Sẵn sàng', 1);
setTimeout(() => { $('#load').style.opacity = 0; setTimeout(() => $('#load').remove(), 700); goView(0, 6500); }, 250);

/* small screens: hide labels that would overlap a more important one */
let labAt = 0;
const rank = c => c.contains('k') ? 0 : c.contains('z') ? 1 : c.contains('r') ? 3 : 2;
function declutter() {
  const els = [...$('#labels').children].filter(e => e.style.display !== 'none');
  const it = els.map(e => ({ e, r: e.getBoundingClientRect(), k: rank(e.classList) })).sort((a, b) => a.k - b.k || b.r.top - a.r.top), kept = [];
  for (const o of it) { const r = o.r, hit = r.left < 2 || r.right > innerWidth - 2 || kept.some(q => r.left < q.right + 6 && r.right > q.left - 6 && r.top < q.bottom + 5 && r.bottom > q.top - 5);
    o.e.classList.toggle('off', hit); if (!hit) kept.push(r); }
}
/* touch devices: shadows redraw only when the view or sun moved; resolution follows the frame rate */
const shKey = [0, 0, 0, 0, 0, 0]; let shN = 0, fpsN = 0, fpsT = performance.now(), slow = 0;
function lite(tg, ext) {
  const k = [Math.round(tg.x / 4), Math.round(tg.z / 4), ext | 0, sunDir.x, sunDir.y, G[cur] ? cur : 0]; shN++;
  if (shN % 4 === 0 && (shN < 240 || k.some((v, i) => v !== shKey[i]))) { k.forEach((v, i) => shKey[i] = v); renderer.shadowMap.needsUpdate = true; }
  fpsN++; const now = performance.now(); if (now - fpsT < 2500) return;
  const fps = fpsN * 1000 / (now - fpsT), gap = now - fpsT > 4000; fpsN = 0; fpsT = now; if (gap || document.hidden) return;
  slow = fps < 26 ? slow + 1 : 0;
  if (slow >= 2 && PR > 1) { slow = 0; PR = Math.max(1, PR - .25); renderer.setPixelRatio(PR); composer.setPixelRatio(PR); }
  else if (slow >= 3 && $('#tShadow').checked) { slow = 0; $('#tShadow').click(); }
}

/* ---------------- loop ---------------- */
const _m = new THREE.Matrix4(); const clock = new THREE.Clock(); const tmp = new THREE.Vector3();
const ease = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .1), t = clock.elapsedTime;
  if (tour && t > tour.next) { goView(tour.i % VIEWS.length, 3800); lastV = VIEWS[tour.i % VIEWS.length]; if (tour.i % VIEWS.length === VIEWS.length-1 && cur !== 'HT') {} tour.i++; tour.next = t + 8; }
  if (fly) { const u = Math.min(1, (performance.now() - fly.s) / fly.d), e = ease(u);
    camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e);
    if (u < 1) camera.position.y += Math.sin(u*Math.PI) * fly.p0.distanceTo(fly.p1) * .12; else fly = null; }
  controls.update();
  sea.material.uniforms.uTime.value = t; pMat.uniforms.uTime.value = t; flowMats.forEach(m => m.uniforms.uTime.value = t); lakeMats.forEach(m => m.uniforms.uTime.value = t);
  sat.update(camera, innerHeight);
  MAR.update(t, dt, camera);
  wheels.forEach(({ g, w, cab, n }) => { if (!g.visible) return; const a = t * .07; w.rotation.z = a; for (let i = 0; i < n; i++) { const q = a + i / n * Math.PI * 2; _m.makeTranslation(Math.cos(q) * 19, Math.sin(q) * 19, 0); cab.setMatrixAt(i, _m); } cab.instanceMatrix.needsUpdate = true; });
  riders.forEach(({ g, m, at, ph }) => { if (g.visible) m.position.copy(at((t * .07 + ph) % 1)); });
  rotors.forEach(r => r.rotation.x += dt * r.userData.sp);
  boats.forEach(b => { b.position.y = Math.sin(t*1.3 + b.userData.ph)*.35; b.rotation.z = Math.sin(t*1.1 + b.userData.ph)*.04; });
  GL.uT.value = t; TR.HT.update(dt); TR.PA.update(dt);
  // shadow follows focus
  const tg = snapShadow(controls.target); sun.target.position.copy(tg); sun.position.copy(tg).addScaledVector(sunDir, 3000); sun.target.updateMatrixWorld();
  const dist = camera.position.distanceTo(tg); const ext = THREE.MathUtils.clamp(dist*.55, 250, 1400);
  if (Math.abs(sc.right - ext) > 20) { sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.updateProjectionMatrix(); }
  if (LITE) lite(tg, sc.right);
  if (bloom.enabled) composer.render(); else renderer.render(scene, camera); lr.render(scene, camera);
  if (t - labAt > .25) { labAt = t; declutter(); }
});
}
