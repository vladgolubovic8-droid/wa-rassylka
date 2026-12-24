import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial,
  MeshBasicMaterial, PlaneGeometry, BoxGeometry, CanvasTexture, SRGBColorSpace, PMREMGenerator,
  DirectionalLight, ACESFilmicToneMapping, Vector3, Color, RepeatWrapping,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const ACCENT = 0x5fe0a8;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;
const easeOut = (t) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 5);

// ---------- seeded random ----------
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------- procedural textures ----------
function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function noise(ctx, s, r, amt, light) {
  const img = ctx.getImageData(0, 0, s, s), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * amt;
    d[i] += n * (light ? 1 : 1); d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}
function marble(seed, base = '#dde1e7', vein = '96,106,124') {
  const r = rng(seed);
  return canvasTex(512, (ctx, s) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    const g = ctx.createRadialGradient(s * r(), s * r(), 0, s / 2, s / 2, s * 0.9);
    g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(200,206,216,0.18)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    for (let v = 0; v < 5; v++) {
      let x = -20, y = s * r(); const drift = (r() - 0.5) * 1.6, main = v < 2;
      ctx.beginPath(); ctx.moveTo(x, y);
      while (x < s + 20) { x += 10 + r() * 18; y += drift * 14 + (r() - 0.5) * 22; ctx.lineTo(x, y); }
      for (let pass = 0; pass < 3; pass++) {
        ctx.strokeStyle = `rgba(${vein},${main ? [0.05, 0.12, 0.35][pass] : [0.03, 0.07, 0.18][pass]})`;
        ctx.lineWidth = main ? [9, 4, 1.2][pass] : [5, 2, 0.7][pass];
        ctx.stroke();
      }
    }
    noise(ctx, s, r, 10);
  });
}
function slate(seed) {
  const r = rng(seed);
  return canvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#3a3f47'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 140; i++) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.02 + r() * 0.05})`;
      const y = r() * s; ctx.fillRect(0, y, s, 1 + r() * 6);
    }
    noise(ctx, s, r, 26);
  });
}
function glaze(seed, hex, vary = 0.08) {
  const r = rng(seed), c = new Color(hex);
  const k = 1 + (r() - 0.5) * vary * 2;
  const col = `rgb(${Math.min(255, c.r * 255 * k) | 0},${Math.min(255, c.g * 255 * k) | 0},${Math.min(255, c.b * 255 * k) | 0})`;
  return canvasTex(128, (ctx, s) => {
    ctx.fillStyle = col; ctx.fillRect(0, 0, s, s);
    const g = ctx.createRadialGradient(s * r(), s * r(), 2, s / 2, s / 2, s * 0.8);
    g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    noise(ctx, s, r, 12);
  });
}

function setupRenderer(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
  return renderer;
}
function envFor(renderer, scene, intensity) {
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = intensity;
}
function fit(renderer, camera, el) {
  const w = el.clientWidth, h = el.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
function visibleLoop(el, frame) {
  let on = false, raf = 0;
  const tick = (t) => { frame(t); if (on) raf = requestAnimationFrame(tick); };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) { on = true; raf = requestAnimationFrame(tick); }
    else if (!e.isIntersecting) { on = false; cancelAnimationFrame(raf); }
  }).observe(el);
}

// =====================================================
// Hero: a wall of stone-look tiles being set out under a cross-line laser
// =====================================================
function hero() {
  const wrap = document.querySelector('[data-hero-3d]');
  if (!wrap) return;
  const canvas = wrap.querySelector('canvas');
  let renderer;
  try { renderer = setupRenderer(canvas); } catch { wrap.classList.add('no-webgl'); return; }
  const scene = new Scene();
  envFor(renderer, scene, 0.38);
  const camera = new PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 15.5);

  const sun = new DirectionalLight(0xdfe7ff, 1.7); sun.position.set(-7, 9, 6); scene.add(sun);
  const fill = new DirectionalLight(0x9fb4d8, 0.35); fill.position.set(8, -4, 6); scene.add(fill);

  const COLS = 9, ROWS = 7, SIZE = 1.18, GAP = 0.035, P = SIZE + GAP;
  const wall = new Group(); scene.add(wall);
  const W = COLS * P - GAP, H = ROWS * P - GAP;

  // grout bed
  const grout = new Mesh(new PlaneGeometry(W + 0.02, H + 0.02), new MeshStandardMaterial({ color: 0x8d939d, roughness: 1 }));
  grout.position.z = -0.02; wall.add(grout);

  const geo = new RoundedBoxGeometry(SIZE, SIZE, 0.09, 3, 0.022);
  const mats = [11, 23, 37, 51, 64].map((s) => new MeshPhysicalMaterial({ map: marble(s), roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.12 }));
  const r = rng(7);
  const tiles = [];
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
    const m = new Mesh(geo, mats[(r() * mats.length) | 0]);
    const tx = -W / 2 + SIZE / 2 + col * P, ty = H / 2 - SIZE / 2 - row * P;
    m.rotation.z = ((r() * 4) | 0) * Math.PI / 2; // turn tiles to break up the veining
    const t = { m, tx, ty, rz: m.rotation.z, sx: tx + (r() - 0.5) * 0.6, sy: ty + 0.5 + r() * 0.6, sz: 2.2 + r() * 1.6,
      srx: (r() - 0.5) * 0.9, sry: (r() - 0.5) * 0.9, delay: 0.25 + col * 0.075 + row * 0.04 + r() * 0.05 };
    tiles.push(t); wall.add(m);
  }

  // cross-line laser: crisp core with a faint spread
  const laser = new Group(); wall.add(laser);
  const beam = (w, h, op) => new Mesh(new BoxGeometry(w, h, 0.002), new MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: op, depthWrite: false }));
  const levelY = H / 2 - 4 * P + GAP / 2, plumbX = -W / 2 + 6 * P - GAP / 2;
  const hCore = beam(W + 1.4, 0.014, 1), hSpread = beam(W + 1.4, 0.06, 0.18);
  const vCore = beam(0.014, H + 1.4, 1), vSpread = beam(0.06, H + 1.4, 0.18);
  [hCore, hSpread].forEach((b) => { b.position.set(0, levelY, 0.075); laser.add(b); });
  [vCore, vSpread].forEach((b) => { b.position.set(plumbX, 0, 0.075); laser.add(b); });
  laser.visible = false;

  // placement: wall sits to the right, angled into the room
  function layout() {
    const wide = wrap.clientWidth > 900;
    wall.position.set(wide ? 5.2 : 1.2, wide ? 0.1 : 4.2, wide ? -3 : -2);
    wall.rotation.set(0.06, wide ? -0.62 : -0.38, 0.0);
    camera.position.z = wide ? 19 : 30;
  }

  const label = document.querySelector('[data-laser-label]');
  const anchor = new Vector3();
  function placeLabel() {
    if (!label) return;
    anchor.set(plumbX + 0.18, levelY + 0.18, 0.08); wall.localToWorld(anchor); anchor.project(camera);
    const x = (anchor.x * 0.5 + 0.5) * wrap.clientWidth, y = (-anchor.y * 0.5 + 0.5) * wrap.clientHeight;
    label.style.transform = `translate(${x.toFixed(1)}px, ${(y - 36).toFixed(1)}px)`;
  }

  let target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  if (finePointer && !reduced) addEventListener('pointermove', (e) => { target.x = (e.clientY / innerHeight - 0.5) * 0.08; target.y = (e.clientX / innerWidth - 0.5) * 0.12; });

  const start = performance.now();
  const total = Math.max(...tiles.map((t) => t.delay)) + 1.1;
  function frame(now) {
    const el = reduced ? 99 : (now - start) / 1000;
    for (const t of tiles) {
      const k = easeOut((el - t.delay) / 1.0);
      t.m.position.set(t.sx + (t.tx - t.sx) * k, t.sy + (t.ty - t.sy) * k, t.sz * (1 - k));
      t.m.rotation.x = t.srx * (1 - k); t.m.rotation.y = t.sry * (1 - k);
      t.m.visible = el > t.delay - 0.05;
    }
    // laser switches on once most of the wall is set, beam opens from the cross
    const lk = easeOut((el - total + 0.6) / 0.6);
    laser.visible = lk > 0;
    hCore.scale.x = hSpread.scale.x = Math.max(lk, 0.001);
    vCore.scale.y = vSpread.scale.y = Math.max(lk, 0.001);
    if (label) label.classList.toggle('on', lk > 0.95);

    cur.x += (target.x - cur.x) * 0.06; cur.y += (target.y - cur.y) * 0.06;
    wall.rotation.x = 0.06 + cur.x; wall.rotation.y = (wrap.clientWidth > 900 ? -0.62 : -0.38) + cur.y;
    renderer.render(scene, camera);
    placeLabel();
  }
  const resize = () => { fit(renderer, camera, wrap); layout(); };
  addEventListener('resize', resize); resize();
  visibleLoop(wrap, frame);
}

// =====================================================
// Showroom: four finishes, each in its own setting-out pattern
// =====================================================
// running bond with cut tiles at both edges, the way a tiler finishes a run
function bond(g, W, rows, w, h, J, depth, bevel, mat) {
  const cache = new Map();
  const geoFor = (len) => { const k = len.toFixed(3); if (!cache.has(k)) cache.set(k, new RoundedBoxGeometry(len, h, depth, 3, bevel)); return cache.get(k); };
  for (let row = 0; row < rows; row++) {
    const off = row % 2 ? (w + J) / 2 : 0;
    for (let x = -W / 2 - off, i = 0; x < W / 2; x += w + J, i++) {
      const x0 = Math.max(x, -W / 2), x1 = Math.min(x + w, W / 2);
      if (x1 - x0 < 0.06) continue;
      const m = new Mesh(geoFor(x1 - x0), mat(row, i));
      m.position.set((x0 + x1) / 2, ((rows - 1) / 2 - row) * (h + J), 0); g.add(m);
    }
  }
  return rows * h + (rows - 1) * J;
}

const FINISHES = {
  calacatta: () => {
    const g = new Group(), S = 1.4, J = 0.03;
    const geo = new RoundedBoxGeometry(S, S, 0.1, 3, 0.02);
    for (let i = 0; i < 4; i++) {
      const m = new Mesh(geo, new MeshPhysicalMaterial({ map: marble(101 + i), roughness: 0.16, clearcoat: 0.8, clearcoatRoughness: 0.08 }));
      m.position.set((i % 2 - 0.5) * (S + J), (0.5 - (i >> 1)) * (S + J), 0); m.rotation.z = i * Math.PI / 2; g.add(m);
    }
    return { g, grout: 0x9a9fa8, w: 2 * S + J, h: 2 * S + J };
  },
  slate: () => {
    const g = new Group(), W = 2.9; let k = 0;
    const h = bond(g, W, 4, 1.4, 0.7, 0.04, 0.12, 0.015, () => new MeshStandardMaterial({ map: slate(200 + k++), roughness: 0.82 }));
    return { g, grout: 0x2a2e35, w: W, h };
  },
  zellige: () => {
    const g = new Group(), S = 0.68, J = 0.035, r = rng(5);
    const geo = new RoundedBoxGeometry(S, S, 0.1, 2, 0.04);
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const m = new Mesh(geo, new MeshPhysicalMaterial({ map: glaze(300 + row * 4 + col, '#b4603d', 0.14), roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.18 }));
      m.position.set((col - 1.5) * (S + J), (1.5 - row) * (S + J), (r() - 0.5) * 0.03);
      m.rotation.set((r() - 0.5) * 0.05, (r() - 0.5) * 0.05, (r() - 0.5) * 0.02); // handmade, never quite flat
      g.add(m);
    }
    return { g, grout: 0xd9d2c7, w: 4 * S + 3 * J, h: 4 * S + 3 * J };
  },
  metro: () => {
    const g = new Group(), W = 2.9; let k = 0;
    const h = bond(g, W, 9, 0.92, 0.31, 0.03, 0.1, 0.045, () => new MeshPhysicalMaterial({ map: glaze(400 + k++, '#97b0a0', 0.05), roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }));
    return { g, grout: 0xe8ebee, w: W, h };
  },
};

function showroom() {
  const wrap = document.querySelector('[data-showroom-3d]');
  if (!wrap) return;
  const canvas = wrap.querySelector('canvas');
  let renderer;
  try { renderer = setupRenderer(canvas); } catch { wrap.classList.add('no-webgl'); return; }
  const scene = new Scene();
  envFor(renderer, scene, 0.7);
  const camera = new PerspectiveCamera(30, 1, 0.1, 50); camera.position.set(0, 0, 8.6);
  const key = new DirectionalLight(0xe6edff, 2.4); key.position.set(-4, 6, 7); scene.add(key);
  const rim = new DirectionalLight(0x9db2d6, 0.6); rim.position.set(5, -3, 4); scene.add(rim);

  const holder = new Group(); scene.add(holder);
  let current = null;
  const rest = { x: -0.2, y: 0.45 };
  let rot = { ...rest }, vel = { x: 0, y: 0 }, drag = null;

  function show(name) {
    if (current) {
      holder.remove(current);
      const seen = new Set();
      current.traverse((o) => { if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); } if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
    }
    const f = FINISHES[name]();
    const panel = new Group();
    const bed = new Mesh(new PlaneGeometry(f.w + 0.04, f.h + 0.04), new MeshStandardMaterial({ color: f.grout, roughness: 1 }));
    bed.position.z = -0.04; panel.add(bed); panel.add(f.g);
    holder.add(panel); current = panel;
    rot = { ...rest };
  }

  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('grabbing'); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    vel.y = (e.clientX - drag.x) * 0.006; vel.x = (e.clientY - drag.y) * 0.006;
    rot.y += vel.y; rot.x = Math.max(-0.9, Math.min(0.9, rot.x + vel.x));
    drag = { x: e.clientX, y: e.clientY };
  });
  const end = () => { drag = null; canvas.classList.remove('grabbing'); };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  function frame() {
    if (!drag) { vel.x *= 0.9; vel.y *= 0.9; rot.y += vel.y; rot.x = Math.max(-0.9, Math.min(0.9, rot.x + vel.x)); }
    holder.rotation.x += (rot.x - holder.rotation.x) * 0.18;
    holder.rotation.y += (rot.y - holder.rotation.y) * 0.18;
    renderer.render(scene, camera);
  }
  const resize = () => fit(renderer, camera, wrap);
  addEventListener('resize', resize); resize();

  const buttons = document.querySelectorAll('[data-finish]');
  const info = document.querySelectorAll('[data-finish-info]');
  const pick = (name) => {
    buttons.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.finish === name)));
    info.forEach((x) => { x.hidden = x.dataset.finishInfo !== name; });
    show(name);
  };
  buttons.forEach((b) => b.addEventListener('click', () => pick(b.dataset.finish)));
  pick('calacatta');
  visibleLoop(wrap, frame);
}

hero();
showroom();
