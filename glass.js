// Liquid glass for plain DOM, after rdev/liquid-glass-react (MIT):
// a backdrop layer blurred + refracted by an SVG displacement filter whose map is
// generated per element from its rounded-rect SDF, chromatic aberration at the rim,
// mouse-following specular rims and an elastic pull toward the pointer.
const NS = 'http://www.w3.org/2000/svg';
const defs = document.createElementNS(NS, 'svg');
defs.setAttribute('aria-hidden', 'true');
defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
document.body.prepend(defs);
// refraction is skipped on touch devices: it costs frame rate and iOS cannot draw it
const svgSupport = !/firefox/i.test(navigator.userAgent) && !matchMedia('(pointer: coarse)').matches && CSS.supports('backdrop-filter', 'blur(2px)');
let uid = 0;
const items = [];

function mapURL(w, h, r, bezel) {
  // displacement map: inward normal * falloff near the rim (a convex lens edge)
  const k = Math.min(1, 220 / Math.max(w, h)), W = Math.max(8, Math.round(w * k)), H = Math.max(8, Math.round(h * k));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d'), img = cx.createImageData(W, H), d = img.data;
  const hw = w / 2, hh = h / 2, rr = Math.min(r, hw, hh);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const px = (i + .5) / W * w - hw, py = (j + .5) / H * h - hh;
    const qx = Math.abs(px) - (hw - rr), qy = Math.abs(py) - (hh - rr);
    let nx, ny, dist;
    if (qx > 0 && qy > 0) { const L = Math.hypot(qx, qy) || 1; nx = qx / L; ny = qy / L; dist = rr - L; }
    else if (qx > qy) { nx = 1; ny = 0; dist = rr - qx; } else { nx = 0; ny = 1; dist = rr - qy; }
    nx *= -Math.sign(px) || 0; ny *= -Math.sign(py) || 0;          // inward
    const t = Math.max(0, 1 - Math.max(0, dist) / bezel), m = t * t * (3 - 2 * t);
    const o = (j * W + i) * 4;
    d[o] = 128 + nx * m * 127; d[o + 1] = 128 + ny * m * 127; d[o + 2] = 128; d[o + 3] = 255;
  }
  cx.putImageData(img, 0, 0);
  return cv.toDataURL();
}

function filterFor(it) {
  const { el, id } = it, w = el.offsetWidth, h = el.offsetHeight;
  if (!w || !h || (w === it.w && h === it.h)) return;
  it.w = w; it.h = h;
  const r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
  const bezel = Math.min(it.bezel, Math.min(w, h) / 2);
  const s = it.scale, a = it.aberr;
  it.filter.innerHTML = `
    <feImage x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" href="${mapURL(w, h, r, bezel)}" result="M"/>
    <feDisplacementMap in="SourceGraphic" in2="M" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="DR"/>
    <feColorMatrix in="DR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="R"/>
    <feDisplacementMap in="SourceGraphic" in2="M" scale="${s * (1 + a * .05)}" xChannelSelector="R" yChannelSelector="G" result="DG"/>
    <feColorMatrix in="DG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="G"/>
    <feDisplacementMap in="SourceGraphic" in2="M" scale="${s * (1 + a * .1)}" xChannelSelector="R" yChannelSelector="G" result="DB"/>
    <feColorMatrix in="DB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="B"/>
    <feBlend in="G" in2="B" mode="screen" result="GB"/><feBlend in="R" in2="GB" mode="screen"/>`;
  it.filter.setAttribute('width', w); it.filter.setAttribute('height', h);
}

export function glassify(el, { scale = 46, aberr = 2, bezel = 26, elastic = 0 } = {}) {
  if (el._glass) return el._glass;
  const id = 'lg' + (++uid);
  const f = document.createElementNS(NS, 'filter');
  f.id = id; f.setAttribute('x', 0); f.setAttribute('y', 0); f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('color-interpolation-filters', 'sRGB');
  defs.append(f);
  const layer = (c) => { const s = document.createElement('span'); s.className = c; s.setAttribute('aria-hidden', 'true'); el.prepend(s); return s; };
  layer('lg-shine'); layer('lg-rim lg-rim2'); layer('lg-rim'); const warp = layer('lg-warp');
  if (svgSupport) warp.style.filter = `url(#${id})`;
  el.classList.add('lg-on');
  const it = { el, id, filter: f, scale, aberr, bezel, elastic, w: 0, h: 0 };
  items.push(it); el._glass = it;
  filterFor(it);
  new ResizeObserver(() => filterFor(it)).observe(el);
  return it;
}

// pointer: rim angle/intensity everywhere, elastic pull on small pills
let mx = -1e4, my = -1e4, raf = 0;
addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
document.addEventListener('pointerleave', () => { mx = my = -1e4; if (!raf) raf = requestAnimationFrame(tick); });
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function tick() {
  raf = 0;
  for (const it of items) {
    const el = it.el; if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
    const b = el.getBoundingClientRect(); if (!b.width) continue;
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    const ox = (mx - cx) / b.width * 100, oy = (my - cy) / b.height * 100;
    const ex = Math.max(0, Math.abs(mx - cx) - b.width / 2), ey = Math.max(0, Math.abs(my - cy) - b.height / 2);
    const fade = Math.max(0, 1 - Math.hypot(ex, ey) / 200);
    el.style.setProperty('--rim-a', `${135 + Math.max(-60, Math.min(60, ox)) * 1.2 * fade}deg`);
    el.style.setProperty('--rim-k', (fade * Math.min(1, Math.abs(ox) / 60)).toFixed(3));
    el.style.setProperty('--mx', `${Math.max(0, Math.min(100, 50 + ox))}%`);
    if (it.elastic && !reduce) {
      const dist = Math.hypot(mx - cx, my - cy) || 1, st = Math.min(dist / 300, 1) * it.elastic * fade;
      const nx = Math.abs(mx - cx) / dist, ny = Math.abs(my - cy) / dist;
      const sx = Math.max(.9, 1 + nx * st * .3 - ny * st * .15), sy = Math.max(.9, 1 + ny * st * .3 - nx * st * .15);
      el.style.setProperty('--el', `translate(${((mx - cx) * it.elastic * .1 * fade).toFixed(2)}px, ${((my - cy) * it.elastic * .1 * fade).toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`);
    }
  }
}

// sliding glass thumb inside a segmented control: follows the [aria-pressed=true] button
export function segmented(root) {
  const thumb = document.createElement('span'); thumb.className = 'seg-thumb'; root.prepend(thumb);
  glassify(thumb, { scale: 30, bezel: 14, aberr: 3 });
  const place = () => {
    const a = root.querySelector('button[aria-pressed=true]'); if (!a) return;
    thumb.style.width = a.offsetWidth + 'px'; thumb.style.height = a.offsetHeight + 'px';
    thumb.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
  };
  new MutationObserver(place).observe(root, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  new ResizeObserver(place).observe(root);
  place(); requestAnimationFrame(place);
  return place;
}
