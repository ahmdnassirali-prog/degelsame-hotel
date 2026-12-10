/* Degelsame Hotel: the 3D towers.
   A stylised model of the real building, measured from the exterior photo:
   six faceted towers in plum tile and gold mirror glass, white floor bands,
   white crowns with plum caps, and an antenna on the tallest tower.
   Scroll (p, 0 → 1) turns dusk into night, lights the floors from the bottom up,
   and flies the camera to the main entrance. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const L = (a, b, t) => a + (b - a) * t;
const C = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const SS = (a, b, v) => { const t = C((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

/* Towers, left to right as seen from the street (units ≈ metres). */
const TOWERS = [
  { x: -10.6, z: -1.2, r: 2.7, h: 20.8, type: 'plum', sides: 8 },
  { x: -6.3,  z: 0.2,  r: 2.3, h: 22.6, type: 'gold', sides: 12 },
  { x: 0,     z: 1.0,  r: 4.4, h: 26.6, type: 'plum', sides: 8, main: true },
  { x: 5.0,   z: -1.7, r: 2.0, h: 22.0, type: 'plum', sides: 8 },
  { x: 8.8,   z: 0.2,  r: 2.9, h: 22.6, type: 'gold', sides: 12 },
  { x: 14.2,  z: -1.2, r: 2.7, h: 21.4, type: 'plum', sides: 8 },
];
const FLOOR = 3.1, BASE = 2.2, CROWN = 2.6;

export function createTowers(canvas, opts = {}) {
  const mobile = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !mobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x2a1d28, 70, 280);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const cam = new THREE.PerspectiveCamera(32, 1, 0.5, 900);

  /* ---------- textures & materials ---------- */
  const plumTex = tex(128, 128, (g, w, h) => {
    g.fillStyle = '#5c0f3a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      g.fillStyle = `hsl(328,66%,${19 + rnd() * 5}%)`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30);
    }
    g.fillStyle = 'rgba(20,0,10,.38)';
    for (let i = 0; i <= 4; i++) { g.fillRect(i * 32 - 1, 0, 2, h); g.fillRect(0, i * 32 - 1, w, 2); }
  });
  const goldTex = tex(64, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#fff0c4'); gr.addColorStop(.45, '#ffffff'); gr.addColorStop(1, '#ffe6a8');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(90,60,0,.45)'; g.fillRect(0, 0, 2, h); g.fillRect(0, 0, w, 3);
  });
  const crownTex = tex(256, 64, (g, w, h) => {
    g.fillStyle = '#efeae1'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5a1236'; g.fillRect(0, 38, w, 3);
    for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 44); g.lineTo(x + 8, 56); g.lineTo(x + 16, 44); g.fill(); }
  });
  const glowSprite = tex(32, 32, (g) => {
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,220,160,.7)'); r.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  });

  const doorTex = tex(128, 160, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h * 0.55, 4, w / 2, h * 0.55, h * 0.7);
    r.addColorStop(0, '#fff1cc'); r.addColorStop(0.45, '#ffc163'); r.addColorStop(1, '#9a5a1c');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(70,35,8,.85)'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 4);
    g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w / 2, h); g.stroke();
    g.strokeStyle = 'rgba(120,70,15,.55)'; g.lineWidth = 2;
    [[14, 16, w / 2 - 24, h * 0.42], [w / 2 + 10, 16, w / 2 - 24, h * 0.42], [14, h * 0.52, w / 2 - 24, h * 0.42], [w / 2 + 10, h * 0.52, w / 2 - 24, h * 0.42]].forEach(a => g.strokeRect(...a));
    g.fillStyle = '#f7d27a'; g.fillRect(w / 2 - 9, h * 0.5, 4, 22); g.fillRect(w / 2 + 5, h * 0.5, 4, 22);
  });
  const white = new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.55, metalness: 0.05 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x4e0f30, roughness: 0.5, metalness: 0.1 });
  const goldBase = new THREE.MeshStandardMaterial({ color: 0xffbf2e, metalness: 0.8, roughness: 0.16, emissive: 0xffa21f, emissiveIntensity: 0.22 });

  const lightables = []; // { mat, order, kind }
  const doorGlows = [];
  const root = new THREE.Group(); scene.add(root);

  const shadowy = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

  TOWERS.forEach((t, ti) => {
    const g = new THREE.Group();
    g.position.set(t.x, 0, t.z);
    g.rotation.y = Math.PI / t.sides; // a flat face looks at the street
    root.add(g);
    const bodyH = t.h - CROWN, shaftH = bodyH - BASE;
    const floors = Math.max(3, Math.round(shaftH / FLOOR)), fh = shaftH / floors;
    const stagger = ti * 0.06;

    // white ground-floor base
    const base = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(t.r * 1.05, t.r * 1.07, BASE, t.sides), white));
    base.position.y = BASE / 2; g.add(base);

    if (t.type === 'gold') {
      const map = goldTex.clone(); map.needsUpdate = true; map.repeat.set(t.sides * 1.5, 1);
      for (let f = 0; f < floors; f++) {
        const m = goldBase.clone(); m.map = map;
        const seg = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(t.r, t.r, fh, t.sides, 1, true), m));
        seg.position.y = BASE + fh * (f + 0.5); g.add(seg);
        lightables.push({ mat: m, order: f / floors + stagger, kind: 'gold' });
      }
    } else {
      const map = plumTex.clone(); map.needsUpdate = true; map.repeat.set(t.sides * 1.6, shaftH / 2.4);
      const body = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(t.r, t.r, shaftH, t.sides),
        new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.18 })));
      body.position.y = BASE + shaftH / 2; g.add(body);
      // gold glass strip on the front-right face, one segment per floor so it can light up
      const strip = goldTex.clone(); strip.needsUpdate = true; strip.repeat.set(3, 1);
      for (let f = 0; f < floors; f++) {
        const m = goldBase.clone(); m.map = strip;
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(t.r * 1.012, t.r * 1.012, fh, 24, 1, true, 0.15, 0.85), m);
        seg.position.y = BASE + fh * (f + 0.5); g.add(seg);
        lightables.push({ mat: m, order: f / floors + stagger, kind: 'gold' });
      }
      // a ring of warm window light per floor, visible at night
      for (let f = 0; f < floors; f++) {
        const m = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(t.r * 1.006, t.r * 1.006, 0.5, t.sides, 1, true), m);
        ring.position.y = BASE + fh * (f + 0.55); g.add(ring);
        lightables.push({ mat: m, order: f / floors + stagger, kind: 'win' });
      }
    }

    // white floor bands
    for (let y = BASE + 5.6; y < bodyH - 1; y += 5.6) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(t.r * 1.035, t.r * 1.035, 0.34, t.sides), white);
      band.position.y = y; g.add(band);
    }
    // crown + plum cap
    const cm = new THREE.MeshStandardMaterial({ map: (() => { const m = crownTex.clone(); m.needsUpdate = true; m.repeat.set(t.sides, 1); return m; })(), roughness: 0.6 });
    const crown = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(t.r * 1.09, t.r * 1.09, CROWN - 0.45, t.sides), cm));
    crown.position.y = bodyH + (CROWN - 0.45) / 2; g.add(crown);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(t.r * 1.13, t.r * 1.13, 0.45, t.sides), capMat);
    cap.position.y = t.h - 0.22; g.add(cap);

    // entrances: canopy, teal sign, glowing doorway
    if (t.type === 'gold' || t.main) {
      const front = t.r * Math.cos(Math.PI / t.sides);
      const w = t.main ? 3.4 : 1.8;
      const dm = new THREE.MeshBasicMaterial({ map: doorTex, transparent: true, opacity: 0.35 });
      const door = new THREE.Mesh(new THREE.PlaneGeometry(w, t.main ? 3.4 : 2.6), dm);
      door.position.set(t.x, t.main ? 1.75 + 1.4 : 1.35 + 0.1, t.z + front * 1.06 + 0.04);
      root.add(door); doorGlows.push(dm);
      if (!t.main) {
        const canopy = shadowy(new THREE.Mesh(new THREE.BoxGeometry(t.r * 1.7, 0.32, 2.2), white));
        canopy.position.set(t.x, 3.4, t.z + front + 1.0); root.add(canopy);
        const sign = new THREE.Mesh(new THREE.BoxGeometry(t.r * 1.6, 0.45, 0.1), new THREE.MeshStandardMaterial({ color: 0x22a39b, emissive: 0x22a39b, emissiveIntensity: 0.25 }));
        sign.position.set(t.x, 3.05, t.z + front + 2.1); root.add(sign);
      } else {
        for (let k = 0; k < 4; k++) { // steps up to the main door
          const s = shadowy(new THREE.Mesh(new THREE.BoxGeometry(6.4 - k * 0.5, 0.35, 0.8), white));
          s.position.set(0, 0.175 + k * 0.35, t.z + front + 3.2 - k * 0.8); root.add(s);
        }
      }
    }
  });

  // podium joining the towers
  const podium = shadowy(new THREE.Mesh(new THREE.BoxGeometry(29, 1.6, 6), new THREE.MeshStandardMaterial({ color: 0xd6cfc4, roughness: 0.7 })));
  podium.position.set(1.8, 0.8, -1.2); root.add(podium);

  // antenna on the main tower
  const top = TOWERS[2].h;
  const grey = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.6, roughness: 0.4 });
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.5, 10, 4, 6, true), new THREE.MeshBasicMaterial({ color: 0x8d939a, wireframe: true }));
  mast.position.set(0, top + 5, 1); root.add(mast);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 11.5, 6), grey); pole.position.set(0, top + 5.75, 1); root.add(pole);
  [0, 2.1, 4.2].forEach(a => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.7, 0.16), white); p.position.set(Math.sin(a) * 0.55, top + 9.4, 1 + Math.cos(a) * 0.55); p.rotation.y = a; root.add(p); });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), new THREE.MeshBasicMaterial({ color: 0xff3b2f }));
  beacon.position.set(0, top + 11.6, 1); root.add(beacon);
  const beaconGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSprite, color: 0xff5040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  beaconGlow.scale.set(3, 3, 1); beaconGlow.position.copy(beacon.position); root.add(beaconGlow);

  /* ---------- ground & city ---------- */
  const ground = new THREE.Mesh(new THREE.CircleGeometry(420, 64), new THREE.MeshStandardMaterial({ color: 0x4a3b2e, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(16, 300), new THREE.MeshStandardMaterial({ color: 0x2c2723, roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, 150); scene.add(road);

  const box = new THREE.BoxGeometry(1, 1, 1);
  const palette = ['#8a7863', '#7d6c5a', '#958169', '#6f604f', '#8b7258', '#665848', '#917a60', '#73644f'].map(c => new THREE.Color(c));
  const CITY = mobile ? 70 : 130;
  const city = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: 0.95 }), CITY);
  const M = new THREE.Matrix4(), lights = [];
  let n = 0;
  while (n < CITY) {
    const a = rnd() * Math.PI * 2, d = 26 + rnd() * 150, x = Math.sin(a) * d, z = Math.cos(a) * d;
    if (z > 2 && Math.abs(x) < 18) continue; // keep the street in front of the hotel clear
    if (z > 0 && Math.abs(Math.atan2(x, z)) < 1.0 && d < 145) continue; // and the camera's orbit path
    const w = 3 + rnd() * 6, dd = 3 + rnd() * 6, h = 2 + rnd() * (d < 60 ? 7 : 11);
    M.compose(new THREE.Vector3(x, h / 2, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 0.6), new THREE.Vector3(w, h, dd));
    city.setMatrixAt(n, M); city.setColorAt(n, palette[n % palette.length]);
    for (let k = 0; k < 4; k++) lights.push(x + (rnd() - 0.5) * w * 1.2, 0.8 + rnd() * h, z + (rnd() - 0.5) * dd * 1.2);
    n++;
  }
  city.castShadow = true; city.receiveShadow = true; scene.add(city);

  const pts = (arr, size, color, atten = true) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const mat = new THREE.PointsMaterial({ size, map: glowSprite, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: atten });
    const p = new THREE.Points(geo, mat); scene.add(p); return mat;
  };
  const cityLights = pts(lights, 1.6, 0xffc27a);
  const stars = []; for (let i = 0; i < 500; i++) { const a = rnd() * Math.PI * 2, e = 0.12 + rnd() * 1.3, R = 600; stars.push(Math.cos(e) * Math.sin(a) * R, Math.sin(e) * R, Math.cos(e) * Math.cos(a) * R); }
  const starMat = pts(stars, 2.2, 0xfff4dc, false);
  starMat.fog = false; cityLights.fog = true;

  /* ---------- painted sky: gradient dome + high-resolution cloud backdrop ---------- */
  // Sky colour by elevation (degrees above the horizon), shared by the dome and the backdrop.
  const STOPS = [[-90, [42, 29, 28]], [-4, [122, 82, 70]], [0, [248, 196, 128]], [2, [240, 162, 106]], [6, [205, 126, 110]],
    [12, [146, 96, 128]], [21, [84, 66, 122]], [38, [40, 50, 104]], [90, [14, 21, 46]]];
  const skyAt = (e) => {
    for (let i = 1; i < STOPS.length; i++) if (e <= STOPS[i][0]) {
      const [e0, c0] = STOPS[i - 1], [e1, c1] = STOPS[i], t = (e - e0) / (e1 - e0);
      return c0.map((v, k) => Math.round(v + (c1[k] - v) * t));
    }
    return STOPS[STOPS.length - 1][1];
  };
  const DOME_H = 256;
  const domeTex = tex(8, DOME_H, (g, W, H) => {
    for (let y = 0; y < H; y++) { const [r, gg, bb] = skyAt(90 - (y / H) * 180); g.fillStyle = `rgb(${r},${gg},${bb})`; g.fillRect(0, y, W, 1); }
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(780, 32, 16),
    new THREE.MeshBasicMaterial({ map: domeTex, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  dome.renderOrder = -2; scene.add(dome);

  // The backdrop: a cylinder arc 150° wide, from 6° below to 42° above the horizon, behind the hotel.
  const BR = 700, ARC = (150 * Math.PI) / 180, E0 = -6, E1 = 42;
  const yAt = (e) => BR * Math.tan((e * Math.PI) / 180);
  const BW = mobile ? 1536 : 2560, BH = mobile ? 640 : 1024;
  const eAtRow = (row) => (Math.atan(L(yAt(E1), yAt(E0), row / BH) / BR) * 180) / Math.PI;
  const rowAtE = (e) => ((yAt(E1) - yAt(e)) / (yAt(E1) - yAt(E0))) * BH;
  const pxPerDeg = BW / 150;
  const cloudTex = tex(BW, BH, (g, W, H) => {
    for (let y = 0; y < H; y++) { const [r, gg, bb] = skyAt(eAtRow(y)); g.fillStyle = `rgb(${r},${gg},${bb})`; g.fillRect(0, y, W, 1); }
    const sunX = 0.62 * W, sunY = rowAtE(1.2);
    const sg = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, H * 0.55);
    sg.addColorStop(0, 'rgba(255,236,190,1)'); sg.addColorStop(0.05, 'rgba(255,214,150,.85)'); sg.addColorStop(0.3, 'rgba(255,170,110,.28)'); sg.addColorStop(1, 'rgba(255,150,100,0)');
    g.fillStyle = sg; g.fillRect(0, 0, W, H);
    const blob = (x, y, rx, ry, rgba) => {
      const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      r.addColorStop(0, `rgba(${rgba[0]},${rgba[1]},${rgba[2]},${rgba[3]})`); r.addColorStop(0.6, `rgba(${rgba[0]},${rgba[1]},${rgba[2]},${rgba[3] * 0.55})`); r.addColorStop(1, `rgba(${rgba[0]},${rgba[1]},${rgba[2]},0)`);
      g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
    };
    const N = mobile ? 30 : 46;
    for (let c = 0; c < N; c++) {
      const e = 2.5 + Math.pow(rnd(), 1.4) * 30;          // more clouds low in the sky, as in a real sunset
      const cx = (0.04 + rnd() * 0.92) * W, cy = rowAtE(e);
      const size = (0.45 + e / 26) * pxPerDeg;            // higher clouds look bigger (closer)
      const len = size * (5 + rnd() * 9), thick = size * (0.7 + rnd() * 0.8);
      const sun = Math.max(0, 1 - Math.hypot((cx - sunX) / (W * 0.32), (cy - sunY) / (H * 0.9)));
      const puffs = 8 + (len / size) * 1.6 | 0;
      for (let i = 0; i < puffs; i++) {                    // shadowed body: cool plum-grey, darker on top
        const x = cx + (rnd() - 0.5) * len, y = cy - rnd() * thick * 0.6;
        const rx = size * (1.2 + rnd() * 2.2), ry = rx * (0.32 + rnd() * 0.2);
        blob(x, y, rx, ry, [112 + e, 82 + e * 0.6, 126 + e * 0.8 | 0, 0.36]);
      }
      for (let i = 0; i < puffs * 0.8; i++) {              // sunlit underside: gold near the sun, rose further away
        const x = cx + (rnd() - 0.5) * len * 0.95, y = cy + thick * (0.05 + rnd() * 0.25);
        const rx = size * (0.8 + rnd() * 1.6), ry = rx * (0.18 + rnd() * 0.12);
        blob(x, y, rx, ry, [255, 150 + sun * 80 | 0, 110 + sun * 40 | 0, Math.min(0.85, 0.25 + sun * 0.55)]);
      }
      for (let i = 0; i < 3; i++) {                        // bright rim catching the last light
        const x = cx + (rnd() - 0.5) * len * 0.6, y = cy + thick * 0.28;
        blob(x, y, size * (1 + rnd()), size * 0.14, [255, 226 + sun * 20 | 0, 180, 0.2 + sun * 0.5]);
      }
    }
    // fade the left and right edges into the dome
    g.globalCompositeOperation = 'destination-in';
    const fade = g.createLinearGradient(0, 0, W, 0);
    fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(0.1, 'rgba(0,0,0,1)'); fade.addColorStop(0.9, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fade; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  });
  cloudTex.wrapS = THREE.ClampToEdgeWrapping;
  const backdrop = new THREE.Mesh(
    new THREE.CylinderGeometry(BR, BR, yAt(E1) - yAt(E0), 96, 1, true, Math.PI - ARC / 2, ARC),
    new THREE.MeshBasicMaterial({ map: cloudTex, side: THREE.BackSide, transparent: true, fog: false, depthWrite: false, toneMapped: false }));
  backdrop.geometry.translate(0, (yAt(E1) + yAt(E0)) / 2, 0);
  backdrop.renderOrder = -1; scene.add(backdrop);
  const sky = { materials: [dome.material, backdrop.material], follow(c) { dome.position.copy(c.position); backdrop.position.set(c.position.x, c.position.y, c.position.z); } };

  /* ---------- lights ---------- */
  const hemi = new THREE.HemisphereLight(0xffe4c2, 0x3a2a24, 1.4); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffbd80, 3.2); sun.position.set(-55, 38, 60); scene.add(sun);
  sun.castShadow = !mobile; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -10, near: 10, far: 200 });
  sun.shadow.bias = -0.0006;
  const moon = new THREE.DirectionalLight(0x8ea2ff, 0); moon.position.set(40, 70, 40); scene.add(moon);
  const ups = [[-6.3, 0.6, 5], [0, 0.6, 9], [8.8, 0.6, 5], [-10.6, 0.6, 3.5], [14.2, 0.6, 3.5]].map(([x, y, z]) => {
    const l = new THREE.PointLight(0xffb15a, 0, 34, 1.4); l.position.set(x, y, z); scene.add(l); return l;
  });

  /* ---------- camera path ---------- */
  const keys = (wide) => [
    { p: 0,    az: 28,  el: 8,   d: wide ? 92 : 132, tx: wide ? -10 : 1.8, ty: wide ? 17 : -4 },
    { p: 0.55, az: -22, el: 28,  d: wide ? 70 : 102, tx: wide ? -2 : 1.8, ty: wide ? 17 : 5 },
    { p: 1,    az: 0,   el: 4.2, d: 12.5,            tx: 0,               ty: 4.4 },
  ];
  let K = keys(true);
  const tgt = new THREE.Vector3();
  function place(p, t, mx, my) {
    let i = p < K[1].p ? 0 : 1;
    const a = K[i], b = K[i + 1], s = SS(0, 1, (p - a.p) / (b.p - a.p));
    const live = 1 - p;
    const az = (L(a.az, b.az, s) + Math.sin(t * 0.18) * 3 * live + mx * 4 * live) * Math.PI / 180;
    const d = L(a.d, b.d, s), el = L(a.el, b.el, s) + my * 2 * live;
    tgt.set(L(a.tx, b.tx, s), L(a.ty, b.ty, s), 0);
    cam.position.set(tgt.x + Math.sin(az) * d, el, Math.cos(az) * d);
    cam.lookAt(tgt);
  }

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.fov = cam.aspect < 0.8 ? 42 : 32; cam.updateProjectionMatrix();
    K = keys(cam.aspect >= 0.8);
  }
  resize();

  function update(p, t, mx = 0, my = 0) {
    const night = SS(0.12, 0.6, p);
    hemi.intensity = L(1.4, 0.22, night);
    sun.intensity = L(3.2, 0.12, night);
    moon.intensity = L(0, 0.35, night);
    scene.environmentIntensity = L(1, 0.4, night);
    renderer.toneMappingExposure = L(1.0, 1.15, night);
    scene.fog.color.setRGB(L(0.42, 0.035, night), L(0.25, 0.035, night), L(0.2, 0.07, night));
    sky.materials.forEach(m => m.color.setRGB(L(1, 0.12, night), L(1, 0.14, night), L(1, 0.3, night)));
    ups.forEach(l => (l.intensity = L(0, 40, night)));
    for (const o of lightables) {
      const lit = C((night * 1.35 - o.order * 0.9 - 0.08) * 5);
      if (o.kind === 'gold') o.mat.emissiveIntensity = L(0.22, 0.12, night) + lit * 0.5;
      else o.mat.opacity = lit * 0.45;
    }
    doorGlows.forEach(m => (m.opacity = L(0.35, 1, night)));
    cityLights.opacity = night * 0.95;
    starMat.opacity = night * 0.9;
    const blink = (Math.sin(t * 3) > 0.2) ? 1 : 0.15;
    beaconGlow.material.opacity = blink * L(0.35, 1, night);
    place(p, t, mx, my);
    sky.follow(cam);
    renderer.render(scene, cam);
  }

  return { update, resize, renderer, scene, cam };
}
