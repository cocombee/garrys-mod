import * as THREE from 'three';
import { renderNextbotFaceCanvas } from './nextbot_faces.js';

// =====================================================================
// 50 GARRY'S MOD NEXTBOTS
// =====================================================================
const NEXTBOT_SPECS = [
  // Classic Memes (10)
  ['Obunga', 'Classic Memes', '#1e293b', '#f8fafc', 'wide', 'obunga'],
  ['Sanic', 'Classic Memes', '#1d4ed8', '#93c5fd', 'grin'],
  ['Selene Delgado', 'Classic Memes', '#09090b', '#e4e4e7', 'hollow', 'selene'],
  ['Angry Munci', 'Classic Memes', '#450a0a', '#fca5a5', 'rage', 'munci'],
  ['Nico Smile', 'Classic Memes', '#18181b', '#fef08a', 'wide', 'nico_smile'],
  ['Ao Oni', 'Classic Memes', '#4c1d95', '#ddd6fe', 'wide', 'ao_oni'],
  ['Trollge', 'Classic Memes', '#0f172a', '#e2e8f0', 'grin', 'trollge'],
  ['Jerma Sus', 'Classic Memes', '#7f1d1d', '#fecaca', 'grin', 'jerma'],
  ['Rosalia Bizcochito', 'Classic Memes', '#b91c1c', '#f472b6', 'smirk', 'bizcochito'],

  // Analog & Horror (10)
  ['Yoshie', 'Analog & Horror', '#0a0a0a', '#cbd5e1', 'hollow', 'yoshie'],
  ["You're an Idiot", 'Analog & Horror', '#111827', '#ffffff', 'wide', 'idiot'],
  ['Pinhead', 'Analog & Horror', '#3b0764', '#f5d0fe', 'rage', 'pinhead'],
  ['Backrooms Bacteria', 'Analog & Horror', '#422006', '#fde047', 'hollow', 'bacteria'],
  ['The Intruder', 'Analog & Horror', '#020617', '#f1f5f9', 'wide', 'intruder'],
  ['Alternate', 'Analog & Horror', '#1c1917', '#d6d3d1', 'hollow', 'alternate'],
  ['Shadow Lurker', 'Analog & Horror', '#030712', '#ef4444', 'rage', 'shadow_lurker'],
  ['Void Watcher', 'Analog & Horror', '#000000', '#38bdf8', 'hollow'],
  ['Red Mist', 'Analog & Horror', '#450a0a', '#f87171', 'rage'],

  // Cursed Faces (10)
  ['SpongeBob', 'Cursed Faces', '#854d0e', '#fef08a', 'rage', 'spongebob'],
  ['Big Chungus', 'Cursed Faces', '#334155', '#f8fafc', 'smirk', 'chungus'],
  ['Kermit Stare', 'Cursed Faces', '#14532d', '#86efac', 'wide'],
  ['Walter Dog', 'Cursed Faces', '#57534e', '#fafaf9', 'wide', 'walter'],
  ['Baller', 'Cursed Faces', '#991b1b', '#fde047', 'smirk', 'baller'],
  ['Bingus', 'Cursed Faces', '#831843', '#fbcfe8', 'wide'],
  ['Maxwell Cat', 'Cursed Faces', '#1f2937', '#f9fafb', 'smirk', 'maxwell'],
  ['Popcat', 'Cursed Faces', '#78350f', '#fde68a', 'wide', 'popcat'],
  ['Gigachad', 'Cursed Faces', '#27272a', '#e4e4e7', 'smirk', 'gigachad'],
  ['Blue Lobster', 'Cursed Faces', '#1e3a8a', '#60a5fa', 'rage', 'blue_lobster'],

  // Arcade & HL2 (10)
  ['Fazbear', 'Arcade & HL2', '#451a03', '#fbbf24', 'wide', 'fazbear'],
  ['Huggy Stare', 'Arcade & HL2', '#1e40af', '#ef4444', 'grin', 'huggy'],
  ['Amogus', 'Arcade & HL2', '#b91c1c', '#bae6fd', 'smirk', 'amogus'],
  ['Shrek Stare', 'Arcade & HL2', '#365314', '#bef264', 'smirk', 'shrek'],
  ['Heavy TF2', 'Arcade & HL2', '#7f1d1d', '#fed7aa', 'rage', 'heavy_tf2'],
  ['Kleiner Scream', 'Arcade & HL2', '#1e3a5f', '#fef3c7', 'wide', 'kleiner'],
  ['Gordon Stare', 'Arcade & HL2', '#7c2d12', '#fb923c', 'smirk', 'gordon'],
  ['Barney Stare', 'Arcade & HL2', '#1e293b', '#7dd3fc', 'wide', 'barney'],
  ['Combine Bot', 'Arcade & HL2', '#0f172a', '#38bdf8', 'rage', 'combine_bot'],
  ['Headcrab PNG', 'Arcade & HL2', '#713f12', '#fca5a5', 'rage', 'headcrab'],

  // Chaos & Bosses (10)
  ['Speed Demon', 'Chaos & Bosses', '#312e81', '#f43f5e', 'rage', 'speed_demon'],
  ['Static Entity', 'Chaos & Bosses', '#27272a', '#a1a1aa', 'hollow', 'static_entity'],
  ['Glitch Skull', 'Chaos & Bosses', '#3b0764', '#22d3ee', 'grin', 'glitch_skull'],
  ['Missing PNG', 'Chaos & Bosses', '#ff00ff', '#000000', 'wide', 'missing_png'],
  ['Skibidi Head', 'Chaos & Bosses', '#3f3f46', '#f4f4f5', 'grin', 'skibidi'],
  ['Dababy Car', 'Chaos & Bosses', '#4c0519', '#fda4af', 'grin', 'dababy'],
  ['Neon Reaper', 'Chaos & Bosses', '#042f2e', '#2dd4bf', 'rage', 'neon_reaper'],
  ['Cyber Watcher', 'Chaos & Bosses', '#0c4a6e', '#7dd3fc', 'hollow', 'cyber_watcher'],
  ['Golden Obunga', 'Chaos & Bosses', '#713f12', '#facc15', 'wide', 'golden_obunga'],
  ['Omega ERROR', 'Chaos & Bosses', '#991b1b', '#ff3b3b', 'rage']
];

export const NEXTBOT_CATALOG = NEXTBOT_SPECS.map(([name, category, bg, fg, style, music = null], i) => ({
  id: `nb_${i + 1}`,
  name,
  category,
  tab: 'npcs',
  kind: 'nextbot',
  bg,
  fg,
  style,
  music,
  seed: (i + 1) * 97,
  hp: 1500,
  speed: 21.2 // Matches PlayerController sprint speed!
}));

const nextbotTexCache = new Map();
const nextbotThumbCache = new Map();

export function getNextbotTexture(nb) {
  if (nextbotTexCache.has(nb.id)) {
    return {
      texture: nextbotTexCache.get(nb.id),
      thumb: nextbotThumbCache.get(nb.id)
    };
  }

  const canvas = renderNextbotFaceCanvas(nb);
  const thumb = canvas.toDataURL('image/png');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  nextbotTexCache.set(nb.id, tex);
  nextbotThumbCache.set(nb.id, thumb);

  // Load exact uploaded & fetched full-frame images
  const fullImageMap = {
    'Obunga': 'assets/obunga.jpg',
    'Omega ERROR': 'assets/omega_error.jpg',
    'Nico Smile': 'assets/nico_smile.png',
    'Jerma Sus': 'assets/jerma.png',
    'Kermit Stare': 'assets/kermit.jpg',
    'Gigachad': 'assets/gigachad.jpg',
    'Blue Lobster': 'assets/blue_lobster.jpg',
    'Fazbear': 'assets/fazbear.jpg',
    'Huggy Stare': 'assets/huggy.jpg',
    'Amogus': 'assets/amogus.jpg',
    'Shrek Stare': 'assets/shrek.jpg',
    'Heavy TF2': 'assets/heavy_tf2.jpg',
    'Kleiner Scream': 'assets/kleiner.jpg',
    'Gordon Stare': 'assets/gordon.jpg',
    'Barney Stare': 'assets/barney.jpg',
    'Combine Bot': 'assets/combine_bot.jpg',
    'Headcrab PNG': 'assets/headcrab.jpg',
    'Speed Demon': 'assets/speed_demon.jpg',
    'Static Entity': 'assets/static_entity.jpg',
    'Glitch Skull': 'assets/glitch_skull.jpg',
    'Missing PNG': 'assets/missing_png.jpg',
    'Skibidi Head': 'assets/skibidi.jpg',
    'Dababy Car': 'assets/dababy.jpg',
    'Neon Reaper': 'assets/neon_reaper.jpg',
    'Cyber Watcher': 'assets/cyber_watcher.jpg',
    'Golden Obunga': 'assets/golden_obunga.jpg'
  };
  if (fullImageMap[nb.name] && typeof Image !== 'undefined') {
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      tex.needsUpdate = true;
      nextbotThumbCache.set(nb.id, canvas.toDataURL('image/png'));
      const thumbImg = document.querySelector(`img[data-nb-id="${nb.id}"]`);
      if (thumbImg) thumbImg.src = nextbotThumbCache.get(nb.id);
    };
    img.src = fullImageMap[nb.name];
  }

  // Load exact uploaded cutout images (keying outer white to alpha; all-white for wire-frame silhouettes like bacteria)
  const cutoutMap = { bizcochito: 'assets/bizcochito.jpg', selene: 'assets/selene.png', munci: 'assets/munci.png', ao_oni: 'assets/ao_oni.png', trollge: 'assets/trollge.png', yoshie: 'assets/yoshie.png', idiot: 'assets/idiot.png', pinhead: 'assets/pinhead.png', bacteria: 'assets/bacteria.png', intruder: 'assets/intruder.png', alternate: 'assets/alternate.jpg', shadow_lurker: 'assets/shadow_lurker.png', 'Void Watcher': 'assets/void_watcher.png', 'Red Mist': 'assets/red_mist.png', spongebob: 'assets/spongebob.jpg', chungus: 'assets/chungus.png', walter: 'assets/walter.jpg', baller: 'assets/baller.png', 'Bingus': 'assets/bingus.jpg', maxwell: 'assets/maxwell.png', popcat: 'assets/popcat.png' };
  const allWhiteKey = new Set(['bacteria']);
  const cutoutSrc = cutoutMap[nb.music] || cutoutMap[nb.name];
  if (cutoutSrc && typeof Image !== 'undefined') {
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const idata = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = idata.data;
      const w = canvas.width;
      const h = canvas.height;
      if (allWhiteKey.has(nb.music)) {
        for (let p = 0; p < d.length; p += 4) {
          if (d[p] > 218 && d[p + 1] > 218 && d[p + 2] > 218) d[p + 3] = 0;
        }
      } else {
        const visited = new Uint8Array(w * h);
        const stack = [];
        for (let x = 0; x < w; x++) {
          stack.push(x, (h - 1) * w + x);
        }
        for (let y = 0; y < h; y++) {
          stack.push(y * w, y * w + (w - 1));
        }
        while (stack.length > 0) {
          const idx = stack.pop();
          if (visited[idx]) continue;
          visited[idx] = 1;
          const p = idx * 4;
          if (d[p] > 218 && d[p + 1] > 218 && d[p + 2] > 218) {
            d[p + 3] = 0;
            const x = idx % w;
            const y = (idx - x) / w;
            if (x > 0) stack.push(idx - 1);
            if (x < w - 1) stack.push(idx + 1);
            if (y > 0) stack.push(idx - w);
            if (y < h - 1) stack.push(idx + w);
          }
        }
      }
      ctx.putImageData(idata, 0, 0);
      tex.needsUpdate = true;
      nextbotThumbCache.set(nb.id, canvas.toDataURL('image/png'));
      const thumbImg = document.querySelector(`img[data-nb-id="${nb.id}"]`);
      if (thumbImg) thumbImg.src = nextbotThumbCache.get(nb.id);
    };
    img.src = cutoutSrc;
  }

  return { texture: tex, thumb };
}

// =====================================================================
// 50 GARRY'S MOD GUNS / WEAPONS
// =====================================================================
// Archetypes: pistol, smg, shotgun, rifle, sniper, heavy, scifi
export const GUN_CATALOG = [
  // Pistols (8)
  { id: 'gun_usp', name: '9mm Pistol', category: 'Pistols', arch: 'pistol', dmg: 28, rpm: 400, pellets: 1, spread: 0.012, impulse: 165, ammo: '18', auto: false, tracer: 0xfef08a, bodyColor: 0x94a3b8, accent: 0x1e293b, pitch: 190 },
  { id: 'gun_usps', name: 'USP Tactical', category: 'Pistols', arch: 'pistol', dmg: 32, rpm: 420, pellets: 1, spread: 0.008, impulse: 150, ammo: '12', auto: false, tracer: 0xfef9c3, bodyColor: 0x334155, accent: 0x0f172a, silenced: true, pitch: 420 },
  { id: 'gun_357', name: '.357 Magnum', category: 'Pistols', arch: 'pistol', dmg: 68, rpm: 140, pellets: 1, spread: 0.006, impulse: 340, ammo: '6', auto: false, tracer: 0xfde047, bodyColor: 0xcbd5e1, accent: 0x451a03, pitch: 115 },
  { id: 'gun_deagle', name: 'Desert Eagle', category: 'Pistols', arch: 'pistol', dmg: 62, rpm: 180, pellets: 1, spread: 0.01, impulse: 310, ammo: '7', auto: false, tracer: 0xfacc15, bodyColor: 0x64748b, accent: 0x1e293b, pitch: 125 },
  { id: 'gun_glock18', name: 'Glock 18 Auto', category: 'Pistols', arch: 'pistol', dmg: 18, rpm: 850, pellets: 1, spread: 0.032, impulse: 110, ammo: '20', auto: true, tracer: 0xfef08a, bodyColor: 0x1f2937, accent: 0x111827, pitch: 230 },
  { id: 'gun_p228', name: 'P228 Compact', category: 'Pistols', arch: 'pistol', dmg: 26, rpm: 450, pellets: 1, spread: 0.014, impulse: 145, ammo: '13', auto: false, tracer: 0xfef08a, bodyColor: 0x475569, accent: 0x1e293b, pitch: 210 },
  { id: 'gun_dualies', name: 'Dual Berettas', category: 'Pistols', arch: 'pistol', dmg: 24, rpm: 650, pellets: 2, spread: 0.028, impulse: 160, ammo: '30', auto: false, tracer: 0xfde047, bodyColor: 0x94a3b8, accent: 0x27272a, pitch: 205 },
  { id: 'gun_golddeagle', name: 'Golden Deagle', category: 'Pistols', arch: 'pistol', dmg: 95, rpm: 190, pellets: 1, spread: 0.005, impulse: 440, ammo: '7', auto: false, tracer: 0xfbbf24, bodyColor: 0xf59e0b, accent: 0x78350f, pitch: 110 },

  // SMGs (7)
  { id: 'gun_mp7', name: 'HL2 MP7 SMG', category: 'SMGs', arch: 'smg', dmg: 20, rpm: 780, pellets: 1, spread: 0.024, impulse: 120, ammo: '45', auto: true, tracer: 0xfef08a, bodyColor: 0x374151, accent: 0x111827, pitch: 250 },
  { id: 'gun_mp5', name: 'MP5 Navy', category: 'SMGs', arch: 'smg', dmg: 22, rpm: 720, pellets: 1, spread: 0.02, impulse: 130, ammo: '30', auto: true, tracer: 0xfef08a, bodyColor: 0x1f2937, accent: 0x0f172a, pitch: 240 },
  { id: 'gun_p90', name: 'FN P90 PDW', category: 'SMGs', arch: 'smg', dmg: 19, rpm: 900, pellets: 1, spread: 0.026, impulse: 115, ammo: '50', auto: true, tracer: 0xfde047, bodyColor: 0x3f3f46, accent: 0x18181b, pitch: 270 },
  { id: 'gun_ump45', name: 'UMP-45', category: 'SMGs', arch: 'smg', dmg: 29, rpm: 580, pellets: 1, spread: 0.018, impulse: 165, ammo: '25', auto: true, tracer: 0xfef08a, bodyColor: 0x27272a, accent: 0x09090b, pitch: 185 },
  { id: 'gun_vector', name: 'Kriss Vector', category: 'SMGs', arch: 'smg', dmg: 21, rpm: 1050, pellets: 1, spread: 0.022, impulse: 120, ammo: '33', auto: true, tracer: 0xfde047, bodyColor: 0x52525b, accent: 0x18181b, pitch: 290 },
  { id: 'gun_mac10', name: 'MAC-10', category: 'SMGs', arch: 'smg', dmg: 17, rpm: 1000, pellets: 1, spread: 0.04, impulse: 100, ammo: '32', auto: true, tracer: 0xfef08a, bodyColor: 0x334155, accent: 0x0f172a, pitch: 280 },
  { id: 'gun_thompson', name: 'Thompson M1A1', category: 'SMGs', arch: 'smg', dmg: 27, rpm: 660, pellets: 1, spread: 0.025, impulse: 155, ammo: '50', auto: true, tracer: 0xfbbf24, bodyColor: 0x374151, accent: 0x78350f, pitch: 175 },

  // Shotguns (7)
  { id: 'gun_spas12', name: 'SPAS-12 Shotgun', category: 'Shotguns', arch: 'shotgun', dmg: 16, rpm: 95, pellets: 8, spread: 0.065, impulse: 115, ammo: '6', auto: false, tracer: 0xfbbf24, bodyColor: 0x1f2937, accent: 0x4b5563, pitch: 95 },
  { id: 'gun_m3', name: 'M3 Super 90', category: 'Shotguns', arch: 'shotgun', dmg: 15, rpm: 100, pellets: 8, spread: 0.06, impulse: 110, ammo: '8', auto: false, tracer: 0xfef08a, bodyColor: 0x334155, accent: 0x1e293b, pitch: 100 },
  { id: 'gun_db', name: 'Double Barrel', category: 'Shotguns', arch: 'shotgun', dmg: 22, rpm: 140, pellets: 12, spread: 0.085, impulse: 160, ammo: '2', auto: false, tracer: 0xf97316, bodyColor: 0x475569, accent: 0x78350f, pitch: 82 },
  { id: 'gun_aa12', name: 'AA-12 Auto', category: 'Shotguns', arch: 'shotgun', dmg: 14, rpm: 300, pellets: 7, spread: 0.07, impulse: 95, ammo: '20', auto: true, tracer: 0xfbbf24, bodyColor: 0x27272a, accent: 0x09090b, pitch: 115 },
  { id: 'gun_sawed', name: 'Sawed-Off', category: 'Shotguns', arch: 'shotgun', dmg: 18, rpm: 160, pellets: 10, spread: 0.1, impulse: 140, ammo: '2', auto: false, tracer: 0xfbbf24, bodyColor: 0x57534e, accent: 0x78350f, pitch: 90 },
  { id: 'gun_riot', name: 'Tactical Riot', category: 'Shotguns', arch: 'shotgun', dmg: 17, rpm: 130, pellets: 8, spread: 0.055, impulse: 120, ammo: '8', auto: false, tracer: 0xfde047, bodyColor: 0x1e293b, accent: 0x334155, pitch: 98 },
  { id: 'gun_dragons', name: 'Dragon\'s Breath', category: 'Shotguns', arch: 'shotgun', dmg: 20, rpm: 105, pellets: 8, spread: 0.075, impulse: 130, ammo: '6', auto: false, tracer: 0xff6b1a, ignite: true, bodyColor: 0x7f1d1d, accent: 0x1f2937, pitch: 88 },

  // Assault Rifles (9)
  { id: 'gun_ar2', name: 'Combine AR2', category: 'Assault Rifles', arch: 'rifle', dmg: 32, rpm: 600, pellets: 1, spread: 0.015, impulse: 185, ammo: '30', auto: true, tracer: 0x38bdf8, bodyColor: 0x334155, accent: 0x0ea5e9, pitch: 310 },
  { id: 'gun_m4a1', name: 'M4A1 Carbine', category: 'Assault Rifles', arch: 'rifle', dmg: 30, rpm: 700, pellets: 1, spread: 0.014, impulse: 170, ammo: '30', auto: true, tracer: 0xfef08a, bodyColor: 0x1f2937, accent: 0x374151, pitch: 200 },
  { id: 'gun_ak47', name: 'AK-47', category: 'Assault Rifles', arch: 'rifle', dmg: 36, rpm: 580, pellets: 1, spread: 0.02, impulse: 210, ammo: '30', auto: true, tracer: 0xfbbf24, bodyColor: 0x374151, accent: 0x78350f, pitch: 155 },
  { id: 'gun_scar', name: 'FN SCAR-H', category: 'Assault Rifles', arch: 'rifle', dmg: 42, rpm: 540, pellets: 1, spread: 0.013, impulse: 240, ammo: '20', auto: true, tracer: 0xfde047, bodyColor: 0xa1885f, accent: 0x27272a, pitch: 145 },
  { id: 'gun_aug', name: 'Steyr AUG A3', category: 'Assault Rifles', arch: 'rifle', dmg: 31, rpm: 680, pellets: 1, spread: 0.012, impulse: 175, ammo: '30', auto: true, tracer: 0xfef08a, bodyColor: 0x3f4f3c, accent: 0x111827, scope: true, pitch: 195 },
  { id: 'gun_famas', name: 'FAMAS F1', category: 'Assault Rifles', arch: 'rifle', dmg: 28, rpm: 850, pellets: 1, spread: 0.018, impulse: 155, ammo: '25', auto: true, tracer: 0xfef08a, bodyColor: 0x27272a, accent: 0x18181b, pitch: 225 },
  { id: 'gun_g36c', name: 'HK G36C', category: 'Assault Rifles', arch: 'rifle', dmg: 30, rpm: 720, pellets: 1, spread: 0.015, impulse: 170, ammo: '30', auto: true, tracer: 0xfef08a, bodyColor: 0x1e293b, accent: 0x0f172a, pitch: 205 },
  { id: 'gun_galil', name: 'Galil ACE', category: 'Assault Rifles', arch: 'rifle', dmg: 33, rpm: 640, pellets: 1, spread: 0.017, impulse: 190, ammo: '35', auto: true, tracer: 0xfef08a, bodyColor: 0x334155, accent: 0x1f2937, pitch: 170 },
  { id: 'gun_an94', name: 'AN-94 Abakan', category: 'Assault Rifles', arch: 'rifle', dmg: 34, rpm: 750, pellets: 1, spread: 0.011, impulse: 185, ammo: '30', auto: true, tracer: 0xfde047, bodyColor: 0x27272a, accent: 0x3f3f46, pitch: 215 },

  // Sniper & Marksman (6)
  { id: 'gun_awp', name: 'AWP Magnum', category: 'Snipers', arch: 'sniper', dmg: 145, rpm: 48, pellets: 1, spread: 0.001, impulse: 620, ammo: '10', auto: false, tracer: 0xfef08a, bodyColor: 0x3f5e36, accent: 0x111827, scope: true, pitch: 80 },
  { id: 'gun_crossbow', name: 'HL2 Crossbow', category: 'Snipers', arch: 'sniper', dmg: 120, rpm: 65, pellets: 1, spread: 0.002, impulse: 480, ammo: '1', auto: false, tracer: 0xff8c24, bodyColor: 0x78350f, accent: 0xd97706, scope: true, pitch: 350 },
  { id: 'gun_scout', name: 'SSG 08 Scout', category: 'Snipers', arch: 'sniper', dmg: 95, rpm: 72, pellets: 1, spread: 0.002, impulse: 380, ammo: '10', auto: false, tracer: 0xfef08a, bodyColor: 0x475569, accent: 0x0f172a, scope: true, pitch: 105 },
  { id: 'gun_barrett', name: 'Barrett .50 Cal', category: 'Snipers', arch: 'sniper', dmg: 210, rpm: 45, pellets: 1, spread: 0.001, impulse: 920, ammo: '10', auto: false, tracer: 0xfbbf24, bodyColor: 0x1f2937, accent: 0x09090b, scope: true, pitch: 65 },
  { id: 'gun_g3sg1', name: 'G3SG1 Auto-Sniper', category: 'Snipers', arch: 'sniper', dmg: 78, rpm: 240, pellets: 1, spread: 0.004, impulse: 310, ammo: '20', auto: true, tracer: 0xfef08a, bodyColor: 0x27272a, accent: 0x14532d, scope: true, pitch: 120 },
  { id: 'gun_railsniper', name: 'Rail Sniper', category: 'Snipers', arch: 'sniper', dmg: 220, rpm: 55, pellets: 1, spread: 0.0, impulse: 850, ammo: '5', auto: false, tracer: 0x22d3ee, bodyColor: 0x1e293b, accent: 0x06b6d4, scope: true, pitch: 440 },

  // Heavy & Explosives (7)
  { id: 'gun_rpg7', name: 'RPG-7 Launcher', category: 'Heavy & Explosive', arch: 'heavy', dmg: 240, rpm: 55, pellets: 1, spread: 0.005, impulse: 920, ammo: '3', auto: false, explosive: true, splashRadius: 11.5, tracer: 0xff6b1a, bodyColor: 0x4d5d3d, accent: 0x374151, pitch: 90 },
  { id: 'gun_m249', name: 'M249 SAW', category: 'Heavy & Explosive', arch: 'heavy', dmg: 30, rpm: 780, pellets: 1, spread: 0.028, impulse: 185, ammo: '100', auto: true, tracer: 0xfbbf24, bodyColor: 0x374151, accent: 0x1f2937, pitch: 150 },
  { id: 'gun_minigun', name: 'M134 Minigun', category: 'Heavy & Explosive', arch: 'heavy', dmg: 24, rpm: 1400, pellets: 1, spread: 0.036, impulse: 165, ammo: '200', auto: true, tracer: 0xfde047, bodyColor: 0x1f2937, accent: 0x4b5563, pitch: 195 },
  { id: 'gun_m32', name: 'M32 Grenade Launcher', category: 'Heavy & Explosive', arch: 'heavy', dmg: 180, rpm: 120, pellets: 1, spread: 0.015, impulse: 780, ammo: '6', auto: false, explosive: true, splashRadius: 9.0, tracer: 0xf97316, bodyColor: 0x27272a, accent: 0x7c2d12, pitch: 105 },
  { id: 'gun_flamethrower', name: 'Flamethrower', category: 'Heavy & Explosive', arch: 'heavy', dmg: 16, rpm: 1100, pellets: 2, spread: 0.08, impulse: 45, ammo: '150', auto: true, ignite: true, tracer: 0xff5500, bodyColor: 0x991b1b, accent: 0x374151, pitch: 130 },
  { id: 'gun_quadrpg', name: 'Quad Rocket Pod', category: 'Heavy & Explosive', arch: 'heavy', dmg: 180, rpm: 180, pellets: 1, spread: 0.03, impulse: 820, ammo: '4', auto: true, explosive: true, splashRadius: 10.0, tracer: 0xf97316, bodyColor: 0x365314, accent: 0x1f2937, pitch: 88 },
  { id: 'gun_mininuke', name: 'Fat Man Nuke', category: 'Heavy & Explosive', arch: 'heavy', dmg: 500, rpm: 28, pellets: 1, spread: 0.005, impulse: 1800, ammo: '1', auto: false, explosive: true, splashRadius: 22.0, tracer: 0x22c55e, bodyColor: 0x4d5d3d, accent: 0xfacc15, pitch: 60 },

  // Sci-Fi & Special (6)
  { id: 'gun_plasma', name: 'Plasma Rifle', category: 'Sci-Fi & Special', arch: 'scifi', dmg: 38, rpm: 560, pellets: 1, spread: 0.01, impulse: 220, ammo: '40', auto: true, tracer: 0x38bdf8, bodyColor: 0x1e293b, accent: 0x38bdf8, pitch: 460 },
  { id: 'gun_railgun', name: 'Quake Railgun', category: 'Sci-Fi & Special', arch: 'scifi', dmg: 250, rpm: 50, pellets: 1, spread: 0.0, impulse: 950, ammo: '10', auto: false, tracer: 0x22d3ee, bodyColor: 0x0f172a, accent: 0x22d3ee, pitch: 520 },
  { id: 'gun_freezeray', name: 'Cryo Freeze Ray', category: 'Sci-Fi & Special', arch: 'scifi', dmg: 22, rpm: 480, pellets: 1, spread: 0.015, impulse: 90, ammo: '50', auto: true, freezeHit: true, tracer: 0xa5f3fc, bodyColor: 0x164e63, accent: 0x67e8f9, pitch: 580 },
  { id: 'gun_lasergat', name: 'Laser Gatling', category: 'Sci-Fi & Special', arch: 'scifi', dmg: 20, rpm: 1300, pellets: 1, spread: 0.022, impulse: 130, ammo: '250', auto: true, tracer: 0xf43f5e, bodyColor: 0x27272a, accent: 0xf43f5e, pitch: 540 },
  { id: 'gun_singularity', name: 'Void Blaster', category: 'Sci-Fi & Special', arch: 'scifi', dmg: 160, rpm: 90, pellets: 1, spread: 0.01, impulse: -780, ammo: '8', auto: false, tracer: 0xa855f7, bodyColor: 0x3b0764, accent: 0xc084fc, pitch: 380 },
  { id: 'gun_bfg', name: 'BFG-9000', category: 'Sci-Fi & Special', arch: 'scifi', dmg: 450, rpm: 35, pellets: 1, spread: 0.0, impulse: 1400, ammo: '3', auto: false, explosive: true, splashRadius: 16.0, tracer: 0x4ade80, bodyColor: 0x1f2937, accent: 0x22c55e, pitch: 310 }
];
