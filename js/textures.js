import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, nearest = false) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (nearest) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestMipmapLinearFilter;
  } else {
    tex.anisotropy = 8;
  }
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random for crisp repeatable procedural textures
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createSourceTextures() {
  const cache = {};

  // 1. Source-style gm_construct Grass
  cache.grass = (() => {
    const { canvas, ctx } = makeCanvas(512, 512);
    const rand = rng(101);
    ctx.fillStyle = '#5f7342';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 16000; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const v = rand();
      ctx.fillStyle = v > 0.65 ? '#6e834c' : v > 0.3 ? '#55683a' : '#4a5b32';
      ctx.fillRect(x, y, 2 + rand() * 2, 2 + rand() * 2);
    }
    // Subtle organic patches
    for (let i = 0; i < 40; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 18 + rand() * 35;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, rand() > 0.5 ? 'rgba(116,138,76,0.16)' : 'rgba(65,80,42,0.16)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return finalizeTexture(canvas, 140, 140);
  })();

  // 2. gm_construct Concrete Floor Tiles
  cache.concreteFloor = (() => {
    const { canvas, ctx } = makeCanvas(512, 512);
    const rand = rng(202);
    ctx.fillStyle = '#b6b4ad';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 12000; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const shade = 165 + Math.floor(rand() * 28);
      ctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 6})`;
      ctx.fillRect(x, y, 2, 2);
    }
    // Expansion joints (2x2 slabs)
    ctx.strokeStyle = 'rgba(72, 70, 66, 0.55)';
    ctx.lineWidth = 3;
    for (let p = 0; p <= 512; p += 256) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(235, 233, 226, 0.35)';
    ctx.lineWidth = 1.5;
    for (let p = 3; p <= 512; p += 256) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
    return finalizeTexture(canvas, 1, 1);
  })();

  // 3. Architectural Concrete Wall (gm_construct white/light grey tower concrete)
  cache.concreteWall = (() => {
    const { canvas, ctx } = makeCanvas(512, 512);
    const rand = rng(303);
    ctx.fillStyle = '#cbc9c2';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 10000; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const s = 186 + Math.floor(rand() * 26);
      ctx.fillStyle = `rgb(${s},${s - 1},${s - 4})`;
      ctx.fillRect(x, y, 2, 2);
    }
    // Formwork horizontal seams
    ctx.strokeStyle = 'rgba(110, 108, 100, 0.32)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    // Subtle tie holes
    ctx.fillStyle = 'rgba(95, 93, 86, 0.45)';
    for (let y = 64; y < 512; y += 128) {
      for (let x = 64; x < 512; x += 128) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return finalizeTexture(canvas, 1, 1);
  })();

  // 4. Red Brick Building (gm_construct brick/brickwall003a)
  cache.brickRed = (() => {
    const { canvas, ctx } = makeCanvas(512, 512);
    const rand = rng(404);
    ctx.fillStyle = '#8b857e'; // mortar
    ctx.fillRect(0, 0, 512, 512);

    const rows = 16;
    const cols = 8;
    const bh = 512 / rows;
    const bw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * bw + offset;
        const by = r * bh;
        const red = 128 + Math.floor(rand() * 38);
        const green = 54 + Math.floor(rand() * 22);
        const blue = 42 + Math.floor(rand() * 18);
        ctx.fillStyle = `rgb(${red},${green},${blue})`;
        ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);

        // Subtle brick grain
        ctx.fillStyle = 'rgba(0,0,0,0.1)';
        for (let g = 0; g < 6; g++) {
          ctx.fillRect(bx + 4 + rand() * (bw - 10), by + 4 + rand() * (bh - 10), 4, 2);
        }
      }
    }
    return finalizeTexture(canvas, 1, 1);
  })();

  // 5. HL2 Wooden Crate (props_junk/wood_crate001a)
  cache.woodCrate = (() => {
    const { canvas, ctx } = makeCanvas(256, 256);
    const rand = rng(505);
    ctx.fillStyle = '#9b7448';
    ctx.fillRect(0, 0, 256, 256);

    // Horizontal planks
    for (let i = 0; i < 5; i++) {
      const y = i * 51.2;
      ctx.fillStyle = i % 2 === 0 ? '#a67d4f' : '#946d43';
      ctx.fillRect(0, y, 256, 50);
      ctx.fillStyle = 'rgba(40,25,10,0.45)';
      ctx.fillRect(0, y + 49, 256, 2);
    }

    // Wood grain lines
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(65,42,20,0.16)' : 'rgba(210,170,120,0.12)';
      ctx.fillRect(rand() * 256, rand() * 256, 24 + rand() * 50, 2);
    }

    // Diagonal brace & border frame
    ctx.strokeStyle = '#6f4e2b';
    ctx.lineWidth = 22;
    ctx.strokeRect(11, 11, 234, 234);

    ctx.beginPath();
    ctx.moveTo(16, 16);
    ctx.lineTo(240, 240);
    ctx.lineWidth = 18;
    ctx.strokeStyle = '#7e5a34';
    ctx.stroke();

    // Outer dark bevel
    ctx.strokeStyle = '#473018';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 253, 253);

    // Nails
    ctx.fillStyle = '#333';
    for (const [nx, ny] of [[14, 14], [242, 14], [14, 242], [242, 242], [128, 14], [128, 242]]) {
      ctx.beginPath();
      ctx.arc(nx, ny, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return finalizeTexture(canvas, 1, 1);
  })();

  // 6. Red Explosive Barrel
  cache.barrelRed = (() => {
    const { canvas, ctx } = makeCanvas(256, 256);
    const rand = rng(606);
    ctx.fillStyle = '#b4231d';
    ctx.fillRect(0, 0, 256, 256);

    // Yellow hazard band
    // Iconic HL2 weathered rusty-red Explosive Drum with distressed white center band & red diamond FLAMMABLE placard
    ctx.fillStyle = '#8e2d1d';
    ctx.fillRect(0, 0, 256, 256);
    // Distressed white center band
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 82, 256, 92);
    // Heavy rust & weathering across drum + scratched white band
    for (let i = 0; i < 1600; i++) {
      const rx = rand() * 256;
      const ry = rand() * 256;
      const inBand = ry >= 82 && ry <= 174;
      ctx.fillStyle = inBand
        ? (rand() > 0.45 ? 'rgba(110,45,28,0.28)' : 'rgba(60,30,22,0.22)')
        : (rand() > 0.5 ? 'rgba(58,22,12,0.28)' : 'rgba(185,78,44,0.22)');
      ctx.fillRect(rx, ry, 3 + rand() * 14, 2 + rand() * 5);
    }
    // Red diamond FLAMMABLE hazard placard with white flame icon (front & back)
    for (const cx of [72, 200]) {
      ctx.save();
      ctx.translate(cx, 128);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-26, -26, 52, 52);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.strokeRect(-23, -23, 46, 46);
      ctx.restore();
      // White flame icon + FLAMMABLE text
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(cx, 102);
      ctx.quadraticCurveTo(cx + 9, 114, cx + 4, 121);
      ctx.quadraticCurveTo(cx, 118, cx - 4, 121);
      ctx.quadraticCurveTo(cx - 9, 114, cx, 102);
      ctx.fill();
      ctx.font = 'bold 9px Consolas, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FLAMMABLE', cx, 134);
    }
    // Drum ribs
    for (const ry of [78, 178]) {
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.fillRect(0, ry - 4, 256, 7);
      ctx.fillStyle = 'rgba(255,200,180,0.25)';
      ctx.fillRect(0, ry + 3, 256, 3);
    }
    return finalizeTexture(canvas, 1, 1);
  })();

  // 7. Blue Plastic Oil Drum (matte industrial HDPE blue with subtle scuffs)
  cache.barrelBlue = (() => {
    const { canvas, ctx } = makeCanvas(256, 256);
    const rand = rng(707);
    ctx.fillStyle = '#3b6ea5';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(15,28,48,0.11)';
      ctx.fillRect(rand() * 256, rand() * 256, 4 + rand() * 14, 2 + rand() * 4);
    }
    return finalizeTexture(canvas, 1, 1);
  })();

  // 8. Brushed Industrial Metal Plate
  cache.metalPlate = (() => {
    const { canvas, ctx } = makeCanvas(256, 256);
    const rand = rng(808);
    ctx.fillStyle = '#6c747e';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(rand() * 256, rand() * 256, 18 + rand() * 40, 1.5);
    }
    ctx.strokeStyle = 'rgba(30,34,40,0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 252, 252);
    // Rivets
    ctx.fillStyle = '#3c424a';
    for (let p = 16; p < 256; p += 56) {
      ctx.fillRect(p, 8, 4, 4);
      ctx.fillRect(p, 244, 4, 4);
    }
    return finalizeTexture(canvas, 1, 1);
  })();

  // 9. Iconic Source Missing Texture Checkerboard
  cache.missing = (() => {
    const { canvas, ctx } = makeCanvas(256, 256);
    const sz = 32;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#ff00ff' : '#080808';
        ctx.fillRect(x * sz, y * sz, sz, sz);
      }
    }
    return finalizeTexture(canvas, 1, 1, true);
  })();

  // 10. White Room Tile
  cache.whiteTile = (() => {
    const { canvas, ctx } = makeCanvas(256, 256);
    ctx.fillStyle = '#f5f6f8';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(200,205,212,0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
    return finalizeTexture(canvas, 2, 2);
  })();

  // 11. Dark Room Wall
  cache.darkWall = (() => {
    const { canvas, ctx } = makeCanvas(256, 256);
    ctx.fillStyle = '#121316';
    ctx.fillRect(0, 0, 256, 256);
    return finalizeTexture(canvas, 1, 1);
  })();

  // 12. Dark Recessed Source Window
  cache.windowDark = (() => {
    const { canvas, ctx } = makeCanvas(256, 256);
    ctx.fillStyle = '#1f262e';
    ctx.fillRect(0, 0, 256, 256);
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, 'rgba(130, 170, 210, 0.24)');
    grad.addColorStop(0.5, 'rgba(30, 40, 52, 0.1)');
    grad.addColorStop(1, 'rgba(95, 130, 165, 0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(10, 10, 236, 236);
    ctx.strokeStyle = '#3c434c';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 246);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(128, 0);
    ctx.lineTo(128, 256);
    ctx.stroke();
    return finalizeTexture(canvas, 1, 1);
  })();

  // 13. Pool Water Texture
  cache.water = (() => {
    const { canvas, ctx } = makeCanvas(256, 256);
    const rand = rng(909);
    ctx.fillStyle = '#2d7591';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 65; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const r = 12 + rand() * 26;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, 'rgba(145, 225, 245, 0.28)');
      g.addColorStop(1, 'rgba(45, 117, 145, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return finalizeTexture(canvas, 4, 4);
  })();

  // 14. Watermelon
  cache.watermelon = (() => {
    const { canvas, ctx } = makeCanvas(256, 256);
    ctx.fillStyle = '#3a7a32';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#1f4d1a';
    for (let x = 0; x < 256; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let y = 0; y <= 256; y += 16) {
        ctx.lineTo(x + Math.sin(y * 0.12) * 5, y);
      }
      ctx.lineTo(x + 12, 256);
      for (let y = 256; y >= 0; y -= 16) {
        ctx.lineTo(x + 12 + Math.sin(y * 0.12) * 5, y);
      }
      ctx.closePath();
      ctx.fill();
    }
    return finalizeTexture(canvas, 1, 1);
  })();

  // 15. City Asphalt Road
  cache.asphaltRoad = (() => {
    const { canvas, ctx } = makeCanvas(512, 512);
    const rand = rng(1515);
    ctx.fillStyle = '#31353b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14000; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const s = 38 + Math.floor(rand() * 28);
      ctx.fillStyle = `rgb(${s},${s + 2},${s + 5})`;
      ctx.fillRect(x, y, 2, 2);
    }
    // Subtle lane edges
    ctx.fillStyle = 'rgba(230, 234, 240, 0.55)';
    ctx.fillRect(10, 0, 6, 512);
    ctx.fillRect(496, 0, 6, 512);
    // Dashed center yellow line
    ctx.fillStyle = 'rgba(234, 179, 8, 0.85)';
    for (let y = 24; y < 512; y += 96) {
      ctx.fillRect(252, y, 8, 52);
    }
    return finalizeTexture(canvas, 1, 1);
  })();

  // 16. Tan / Sandstone Apartment Facade
  cache.tanBrick = (() => {
    const { canvas, ctx } = makeCanvas(512, 512);
    const rand = rng(1616);
    ctx.fillStyle = '#9c958b';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 16, cols = 8, bh = 32, bw = 64;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 32;
      for (let c = -1; c <= cols; c++) {
        const s = 158 + Math.floor(rand() * 34);
        ctx.fillStyle = `rgb(${s},${s - 12},${s - 28})`;
        ctx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
      }
    }
    return finalizeTexture(canvas, 1, 1);
  })();

  // 17. Dark Slate Modern Office Glass/Panel Facade
  cache.slateFacade = (() => {
    const { canvas, ctx } = makeCanvas(512, 512);
    ctx.fillStyle = '#2d3744';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#1b222b';
    ctx.lineWidth = 4;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
    }
    return finalizeTexture(canvas, 1, 1);
  })();

  // 18. Backrooms Level 0 Yellow Wallpaper
  cache.backroomsWall = (() => {
    const { canvas, ctx } = makeCanvas(256, 256);
    const rand = rng(1818);
    ctx.fillStyle = '#d6c46b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#bfa94f';
    for (let x = 16; x < 256; x += 48) {
      for (let y = 16; y < 256; y += 48) {
        ctx.fillRect(x, y, 6, 18);
        ctx.fillRect(x - 6, y + 6, 18, 6);
      }
    }
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = 'rgba(80,65,20,0.08)';
      ctx.fillRect(rand() * 256, rand() * 256, 3, 3);
    }
    return finalizeTexture(canvas, 1, 1);
  })();

  // 19. Backrooms Damp Carpet
  cache.backroomsCarpet = (() => {
    const { canvas, ctx } = makeCanvas(256, 256);
    const rand = rng(1919);
    ctx.fillStyle = '#8b7d42';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(170,155,85,0.2)' : 'rgba(65,55,20,0.22)';
      ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
    }
    return finalizeTexture(canvas, 1, 1);
  })();

  // 20. Desert Sand & Red Mesa Rock
  cache.desertSand = (() => {
    const { canvas, ctx } = makeCanvas(512, 512);
    const rand = rng(2020);
    ctx.fillStyle = '#c9a66b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 12000; i++) {
      const s = 175 + Math.floor(rand() * 45);
      ctx.fillStyle = `rgb(${s},${Math.round(s * 0.82)},${Math.round(s * 0.52)})`;
      ctx.fillRect(rand() * 512, rand() * 512, 3, 2);
    }
    return finalizeTexture(canvas, 90, 90);
  })();

  cache.mesaRock = (() => {
    const { canvas, ctx } = makeCanvas(256, 256);
    const rand = rng(2121);
    ctx.fillStyle = '#9e5034';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 20) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(130,55,30,0.35)' : 'rgba(210,120,75,0.22)';
      ctx.fillRect(0, y, 256, 10 + rand() * 10);
    }
    return finalizeTexture(canvas, 1, 1);
  })();

  // 21. Neon Nextbot Maze Zig-Zag (Green & Magenta like screenshot!)
  cache.neonZigzag = (() => {
    const { canvas, ctx } = makeCanvas(256, 256);
    ctx.fillStyle = '#06d63c';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#b1138d';
    ctx.beginPath();
    ctx.moveTo(0, 96);
    ctx.lineTo(64, 60);
    ctx.lineTo(128, 128);
    ctx.lineTo(192, 60);
    ctx.lineTo(256, 96);
    ctx.lineTo(256, 168);
    ctx.lineTo(192, 132);
    ctx.lineTo(128, 200);
    ctx.lineTo(64, 132);
    ctx.lineTo(0, 168);
    ctx.closePath();
    ctx.fill();
    return finalizeTexture(canvas, 1, 1);
  })();

  return cache;
}

export function createSkyDome() {
  const { canvas, ctx } = makeCanvas(1024, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  // Iconic gm_construct crisp pale blue sky fading to warm hazy horizon
  grad.addColorStop(0.0, '#4f85bd');
  grad.addColorStop(0.32, '#7fb0dc');
  grad.addColorStop(0.52, '#bcd4e8');
  grad.addColorStop(0.62, '#d8e3ec');
  grad.addColorStop(1.0, '#aeb9c4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft wispy clouds
  const rand = rng(1212);
  for (let i = 0; i < 45; i++) {
    const cx = rand() * 1024;
    const cy = 110 + rand() * 130;
    const rx = 45 + rand() * 90;
    const ry = 10 + rand() * 18;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.SphereGeometry(2000, 24, 14);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false });
  return new THREE.Mesh(geo, mat);
}
