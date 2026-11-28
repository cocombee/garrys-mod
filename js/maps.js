import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { buildGmConstruct } from './map_gm_construct.js';

export const MAP_CATALOG = [
  { id: 'gm_construct', name: 'gm_construct City', desc: '15x expanded classic gm_construct town, skyscrapers, highway & canal', color: '#3b82f6' },
  { id: 'gm_flatgrass_mega', name: 'gm_flatgrass Mega', desc: '920x920 lush flatgrass with giant central bunker, stunt ramps & forts', color: '#22c55e' },
  { id: 'gm_backrooms', name: 'gm_backrooms', desc: '920x920 Level 0 yellow maze + neon green & purple Nextbot chase wing', color: '#eab308' },
  { id: 'gm_bigcity', name: 'gm_bigcity Dusk', desc: '920x920 dense metropolitan skyscrapers, viaducts, alleys & subways', color: '#64748b' },
  { id: 'gm_desert_canyon', name: 'gm_desert_mesa', desc: '920x920 Red Mesa canyon, airstrip runway, hangars, bunkers & bridge', color: '#f97316' },
  { id: 'gm_neon_mall', name: 'gm_neon_mall', desc: '920x920 multi-level neon Nextbot chase arena with catwalks & ramps', color: '#ec4899' },
  { id: 'gm_tower_25', name: 'gm_tower_25 (25 Floors)', desc: '25-story walkable skyscraper (112m tall) with ramps, atrium & helipad', color: '#0ea5e9' },
  { id: 'gm_park', name: 'The Park (Skate & Playground)', desc: 'Huge sunny park with large skate park, giant playground & 28 Citizen NPCs', color: '#10b981' },
  { id: 'gm_ice_skater', name: 'Ice Skater (Snowy & Slippery)', desc: 'Incredibly snowy frozen rink & winter wonderland with ultra-slippery ice physics', color: '#38bdf8' }
];

function createBuilder(scene, world, textures, staticMaterial, name) {
  const mapGroup = new THREE.Group();
  mapGroup.name = name;
  scene.add(mapGroup);
  const mapBodies = [];
  const matCache = new Map();

  function makeMat(baseTex, w, h, tileSize = 4, extra = {}) {
    const rx = Math.max(1, Math.round(w / tileSize));
    const ry = Math.max(1, Math.round(h / tileSize));
    const key = `${baseTex ? baseTex.uuid : 'none'}_${rx}_${ry}_${extra.color ?? ''}_${extra.emissive ?? ''}_${extra.roughness ?? 0.85}`;
    if (matCache.has(key)) return matCache.get(key);
    let mat;
    if (baseTex) {
      const tex = baseTex.clone();
      tex.needsUpdate = true;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
      mat = new THREE.MeshLambertMaterial({
        map: tex,
        ...(extra.color !== undefined ? { color: extra.color } : {}),
        ...(extra.emissive !== undefined ? { emissive: extra.emissive } : {})
      });
    } else {
      mat = new THREE.MeshLambertMaterial({
        ...(extra.color !== undefined ? { color: extra.color } : {}),
        ...(extra.emissive !== undefined ? { emissive: extra.emissive } : {})
      });
    }
    matCache.set(key, mat);
    return mat;
  }

  function addBox(x, y, z, sx, sy, sz, mat, opts = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    mesh.position.set(x, y, z);
    if (opts.rx) mesh.rotation.x = opts.rx;
    if (opts.ry) mesh.rotation.y = opts.ry;
    if (opts.rz) mesh.rotation.z = opts.rz;
    mesh.castShadow = opts.castShadow ?? true;
    mesh.receiveShadow = opts.receiveShadow ?? true;
    mesh.userData.isMap = true;
    mesh.userData.surface = opts.surface || 'concrete';
    mapGroup.add(mesh);

    if (!opts.noPhysics) {
      // Thicken thin horizontal floor/ramp slabs downward & thin vertical walls horizontally so nothing tunnels!
      const isThinSurface = sy < 1.2 && Math.min(sx, sz) > 1.2 && Math.max(sx, sz) > 2.2;
      const physSy = isThinSurface ? Math.max(sy, 1.6) : sy;
      const physSx = (sx < 1.5 && sy >= 1.0 && sz >= 4) ? 1.4 : sx;
      const physSz = (sz < 1.5 && sy >= 1.0 && sx >= 4) ? 1.4 : sz;
      const yShift = (physSy - sy) / 2;
      const body = new CANNON.Body({
        mass: 0,
        material: staticMaterial,
        shape: new CANNON.Box(new CANNON.Vec3(physSx / 2, physSy / 2, physSz / 2))
      });
      body.quaternion.copy(mesh.quaternion);
      if (yShift > 0) {
        const down = new THREE.Vector3(0, -yShift, 0).applyQuaternion(mesh.quaternion);
        body.position.set(x + down.x, y + down.y, z + down.z);
      } else {
        body.position.set(x, y, z);
      }
      body.userData = { isMap: true, surface: opts.surface || 'concrete' };
      world.addBody(body);
      mapBodies.push(body);
    }
    return mesh;
  }

  function addPerimeter(wallTex, skyColor = 0x8e99a6) {
    const perimMat = makeMat(wallTex, 940, 22, 12);
    addBox(0, 11, -460, 940, 22, 3, perimMat, { castShadow: false });
    addBox(0, 11, 460, 940, 22, 3, perimMat, { castShadow: false });
    addBox(-460, 11, 0, 3, 22, 920, perimMat, { castShadow: false });
    addBox(460, 11, 0, 3, 22, 920, perimMat, { castShadow: false });

    const skyMat = new THREE.MeshStandardMaterial({ color: skyColor, roughness: 0.95 });
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const dist = 600 + (i % 3) * 55;
      const h = 150 + (i % 4) * 35;
      addBox(Math.cos(ang) * dist, h / 2 - 8, Math.sin(ang) * dist, 52, h, 52, skyMat, {
        noPhysics: true,
        castShadow: false,
        receiveShadow: false
      });
    }
  }

  return { mapGroup, mapBodies, makeMat, addBox, addPerimeter };
}

function buildFlatgrassMega(scene, world, textures, staticMaterial) {
  const b = createBuilder(scene, world, textures, staticMaterial, 'gm_flatgrass_mega');
  const grassMat = new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.95 });
  b.addBox(0, -1.5, 0, 960, 3, 960, grassMat, { castShadow: false, surface: 'grass' });

  const cw = b.makeMat(textures.concreteWall, 12, 12, 6);
  const cf = b.makeMat(textures.concreteFloor, 80, 80, 8);
  const rampMat = b.makeMat(textures.concreteFloor, 12, 24, 5);
  const metalMat = b.makeMat(textures.metalPlate, 10, 6, 4);

  // Iconic giant central gm_flatgrass concrete platform (80x80 at y = 6.5) with 4 pillars & open bunker below
  b.addBox(0, 6.5, 0, 80, 1.0, 80, cf);
  for (const [px, pz] of [[-34, -34], [34, -34], [-34, 34], [34, 34]]) {
    b.addBox(px, 3.2, pz, 5, 6.4, 5, cw);
  }
  // 4 huge ramps on every side of the central flatgrass platform
  b.addBox(0, 3.2, 52, 16, 0.7, 26, rampMat, { rx: -0.26 });
  b.addBox(0, 3.2, -52, 16, 0.7, 26, rampMat, { rx: 0.26 });
  b.addBox(52, 3.2, 0, 26, 0.7, 16, rampMat, { rz: -0.26 });
  b.addBox(-52, 3.2, 0, 26, 0.7, 16, rampMat, { rz: 0.26 });

  // Stunt ramps, concrete forts, container mazes & radar towers scattered across 920x920
  const ringSpots = [
    [-160, -160], [160, -160], [-160, 160], [160, 160],
    [-290, 0], [290, 0], [0, -290], [0, 290],
    [-310, -310], [310, -310], [-310, 310], [310, 310]
  ];
  ringSpots.forEach(([rx, rz], idx) => {
    // Concrete fort / stunt platform
    b.addBox(rx, 4.0, rz, 32, 0.8, 32, b.makeMat(textures.concreteFloor, 32, 32, 6));
    b.addBox(rx - 13, 2.0, rz - 13, 3, 4, 3, cw);
    b.addBox(rx + 13, 2.0, rz + 13, 3, 4, 3, cw);
    b.addBox(rx, 2.0, rz + 24, 10, 0.6, 18, rampMat, { rx: -0.25 });
    if (idx % 2 === 0) {
      // Tall watch/radar tower
      b.addBox(rx, 16, rz, 8, 24, 8, cw);
      b.addBox(rx, 28.5, rz, 14, 1, 14, metalMat);
    } else {
      // Shipping container maze block
      const col = [0x2563eb, 0xdc2626, 0x16a34a, 0xd97706][idx % 4];
      const cMat = b.makeMat(textures.metalPlate, 12, 5, 4, { color: col });
      b.addBox(rx - 8, 6.8, rz, 12, 4.4, 4.4, cMat);
      b.addBox(rx + 8, 6.8, rz + 6, 4.4, 4.4, 12, cMat);
    }
  });

  // Trees around the edges
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b6e38 });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const d = 230 + (i % 3) * 65;
    const tx = Math.cos(a) * d;
    const tz = Math.sin(a) * d;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 4.5, 6), trunkMat);
    t.position.set(tx, 2.25, tz);
    const c = new THREE.Mesh(new THREE.ConeGeometry(2.8, 6.0, 7), leafMat);
    c.position.set(tx, 6.0, tz);
    b.mapGroup.add(t, c);
    const tb = new CANNON.Body({ mass: 0, material: staticMaterial, shape: new CANNON.Cylinder(0.45, 0.6, 4.5, 6) });
    tb.position.set(tx, 2.25, tz);
    tb.userData = { isMap: true, surface: 'concrete' };
    world.addBody(tb);
    b.mapBodies.push(tb);
  }

  b.addPerimeter(textures.concreteWall, 0x8e99a6);
  return {
    mapGroup: b.mapGroup,
    mapBodies: b.mapBodies,
    waterZone: { minX: 9999, maxX: 9999, minZ: 9999, maxZ: 9999, surfaceY: -99, floorY: -99 },
    waterMesh: null,
    fogColor: 0xc4d4e2,
    fogDensity: 0.0009,
    spawnPos: new THREE.Vector3(0, 7.8, 22),
    starterProps: [
      ['wood_crate', -6, 7.6, 12], ['wood_crate', -4.5, 7.6, 12], ['barrel_red', 6, 7.7, 10],
      ['bouncy_ball', 0, 9.0, 5], ['ragdoll_dummy', 4, 8.0, -6], ['missing_box', -8, 7.6, -8]
    ]
  };
}

function buildBackrooms(scene, world, textures, staticMaterial) {
  const b = createBuilder(scene, world, textures, staticMaterial, 'gm_backrooms');
  const carpetMat = b.makeMat(textures.backroomsCarpet, 960, 960, 4);
  const wallMat = b.makeMat(textures.backroomsWall, 24, 7, 4);
  const neonMat = b.makeMat(textures.neonZigzag, 24, 7, 6);
  const ceilMat = b.makeMat(textures.whiteTile, 960, 960, 8, { color: 0xd9d2b0 });
  const lightPanelMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

  b.addBox(0, -1.5, 0, 960, 3, 960, carpetMat, { castShadow: false, surface: 'concrete' });

  // Open central atrium around spawn (x: -45..45, z: -45..45), surrounded by 920x920 corridors!
  const step = 64;
  for (let gx = -384; gx <= 384; gx += step) {
    for (let gz = -384; gz <= 384; gz += step) {
      if (Math.abs(gx) < 55 && Math.abs(gz) < 55) continue;
      // East side (x > 90) uses the iconic Neon Green & Magenta Nextbot Chase Wing!
      const isNeonWing = gx > 80;
      const m = isNeonWing ? neonMat : wallMat;
      const hash = Math.abs(gx * 7 + gz * 13) % 5;

      if (hash === 0 || hash === 2) {
        b.addBox(gx, 3.6, gz, 38, 7.2, 3.0, m, { castShadow: false });
      }
      if (hash === 1 || hash === 3) {
        b.addBox(gx, 3.6, gz, 3.0, 7.2, 38, m, { castShadow: false });
      }
      if (hash === 4) {
        // Thick square pillar room
        b.addBox(gx, 3.6, gz, 10, 7.2, 10, m, { castShadow: false });
      }
      // Overhead fluorescent ceiling panel every other cell (only visual)
      if ((Math.abs(gx + gz) / step) % 2 === 0) {
        b.addBox(gx, 7.5, gz, 46, 0.3, 46, isNeonWing ? neonMat : ceilMat, { castShadow: false });
        b.addBox(gx, 7.28, gz, 8, 0.1, 3, lightPanelMat, { noPhysics: true, castShadow: false });
      }
    }
  }

  // Ramps up onto the Backrooms ceiling roof level!
  const rampMat = b.makeMat(textures.concreteFloor, 8, 22, 4);
  b.addBox(0, 3.8, -62, 12, 0.6, 24, rampMat, { rx: 0.33 });
  b.addBox(128, 3.8, 0, 24, 0.6, 12, rampMat, { rz: -0.33 });

  b.addPerimeter(textures.backroomsWall, 0x7a7040);
  return {
    mapGroup: b.mapGroup,
    mapBodies: b.mapBodies,
    waterZone: { minX: 9999, maxX: 9999, minZ: 9999, maxZ: 9999, surfaceY: -99, floorY: -99 },
    waterMesh: null,
    fogColor: 0xb0a66e,
    fogDensity: 0.0024,
    spawnPos: new THREE.Vector3(0, 0.94, 16),
    starterProps: [
      ['wood_crate', -8, 0.61, 4], ['barrel_red', 10, 0.7, -4], ['missing_box', 0, 0.65, -14],
      ['bouncy_ball', -4, 2.0, -8], ['npc_citizen', 8, 1.1, -18]
    ]
  };
}

function buildBigCity(scene, world, textures, staticMaterial) {
  const b = createBuilder(scene, world, textures, staticMaterial, 'gm_bigcity');
  const asphaltMat = b.makeMat(textures.concreteFloor, 960, 960, 10, { color: 0x525862 });
  b.addBox(0, -1.5, 0, 960, 3, 960, asphaltMat, { castShadow: false, surface: 'concrete' });

  const cw = b.makeMat(textures.concreteWall, 10, 10, 5);
  const winMat = new THREE.MeshStandardMaterial({ map: textures.windowDark, roughness: 0.5 });
  const litWinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xca8a04, roughness: 0.3 });
  const rampMat = b.makeMat(textures.concreteFloor, 10, 24, 5);

  // Dense grid of 60+ skyscrapers across 920x920
  const texList = [textures.slateFacade, textures.concreteWall, textures.brickRed, textures.tanBrick];
  for (let gx = -360; gx <= 360; gx += 120) {
    for (let gz = -360; gz <= 360; gz += 120) {
      if (Math.abs(gx) < 50 && Math.abs(gz) < 50) continue; // Keep central spawn plaza open!
      const idx = Math.abs(gx * 3 + gz * 5) % 4;
      const w = 34 + (idx % 2) * 12;
      const d = 34 + ((idx + 1) % 2) * 12;
      const h = 42 + ((Math.abs(gx + gz) / 120) % 5) * 18;
      const bodyMat = b.makeMat(texList[idx], w, h, 8);
      b.addBox(gx, h / 2, gz, w, h, d, bodyMat);
      b.addBox(gx, h + 0.4, gz, w + 1, 0.8, d + 1, cw);
      for (let y = 8; y < h - 4; y += 7) {
        const wm = (y + gx) % 14 === 0 ? litWinMat : winMat;
        b.addBox(gx, y, gz + d / 2 + 0.08, w - 4, 2.6, 0.15, wm, { noPhysics: true, castShadow: false });
        b.addBox(gx, y, gz - d / 2 - 0.08, w - 4, 2.6, 0.15, wm, { noPhysics: true, castShadow: false });
        b.addBox(gx + w / 2 + 0.08, y, gz, 0.15, 2.6, d - 4, wm, { noPhysics: true, castShadow: false });
        b.addBox(gx - w / 2 - 0.08, y, gz, 0.15, 2.6, d - 4, wm, { noPhysics: true, castShadow: false });
      }
    }
  }

  // Elevated Metro Viaduct spanning N-S & E-W through BigCity
  const deckMat = b.makeMat(textures.concreteFloor, 40, 16, 6);
  b.addBox(0, 9.2, -68, 760, 1.0, 16, deckMat);
  b.addBox(-68, 9.2, 0, 16, 1.0, 760, deckMat);
  b.addBox(-392, 4.6, -68, 36, 0.8, 15, rampMat, { rz: 0.26 });
  b.addBox(392, 4.6, -68, 36, 0.8, 15, rampMat, { rz: -0.26 });
  b.addBox(-68, 4.6, 392, 15, 0.8, 36, rampMat, { rx: -0.26 });

  b.addPerimeter(textures.concreteWall, 0x5c6674);
  return {
    mapGroup: b.mapGroup,
    mapBodies: b.mapBodies,
    waterZone: { minX: 9999, maxX: 9999, minZ: 9999, maxZ: 9999, surfaceY: -99, floorY: -99 },
    waterMesh: null,
    fogColor: 0x7b8798,
    fogDensity: 0.0018,
    spawnPos: new THREE.Vector3(0, 0.94, 16),
    starterProps: [
      ['concrete_barrier', -8, 0.6, 4, 0.3], ['barrel_red', 8, 0.7, 2], ['barrel_red', 9, 0.7, 3],
      ['wood_crate', -4, 0.61, -6], ['npc_combine', 6, 1.1, -12], ['ragdoll_dummy', -2, 1.1, 8]
    ]
  };
}

function buildDesertCanyon(scene, world, textures, staticMaterial) {
  const b = createBuilder(scene, world, textures, staticMaterial, 'gm_desert_canyon');
  const sandMat = new THREE.MeshStandardMaterial({ map: textures.desertSand, roughness: 0.95 });
  b.addBox(0, -1.5, 0, 960, 3, 960, sandMat, { castShadow: false, surface: 'grass' });

  const mesaMat = b.makeMat(textures.mesaRock, 28, 22, 10);
  const cw = b.makeMat(textures.concreteWall, 12, 12, 6);
  const cf = b.makeMat(textures.concreteFloor, 40, 20, 6);
  const metalMat = b.makeMat(textures.metalPlate, 12, 8, 4);
  const rampMat = b.makeMat(textures.concreteFloor, 10, 24, 5);

  // Central Military Airfield Runway (520m long!)
  const runwayMat = b.makeMat(textures.asphaltRoad, 26, 520, 16);
  b.addBox(0, 0.04, -40, 28, 0.1, 520, runwayMat, { surface: 'concrete' });

  // 2 Aircraft Hangars + Control Tower
  for (const hx of [-46, 46]) {
    b.addBox(hx, 8, -40, 26, 0.8, 44, metalMat);
    b.addBox(hx - 12.5, 4, -40, 1.2, 8, 44, metalMat);
    b.addBox(hx + 12.5, 4, -40, 1.2, 8, 44, metalMat);
  }
  b.addBox(55, 16, 25, 12, 32, 12, cw);
  b.addBox(55, 32.5, 25, 18, 1.2, 18, metalMat);
  b.addBox(55, 8, 46, 8, 0.6, 36, rampMat, { rx: -0.45 });

  // Stepped Red Mesa Rock Plateaus around the perimeter & quadrants
  const mesas = [
    [-220, -220, 90, 26, 90], [-220, -220, 56, 46, 56],
    [220, -220, 100, 30, 86], [220, -220, 58, 54, 52],
    [-240, 210, 95, 24, 95], [240, 210, 92, 28, 92],
    [-340, 0, 72, 36, 140], [340, 0, 72, 38, 140],
    [0, -365, 140, 34, 68], [0, 365, 140, 32, 68]
  ];
  for (const [mx, mz, sx, sy, sz] of mesas) {
    b.addBox(mx, sy / 2, mz, sx, sy, sz, mesaMat);
  }
  // Ramps onto the West & East Mesas + High Bridge between North Mesas!
  b.addBox(-145, 13, -220, 62, 0.8, 14, rampMat, { rz: -0.42 });
  b.addBox(145, 15, -220, 62, 0.8, 14, rampMat, { rz: 0.46 });
  b.addBox(0, 26, -220, 350, 1.2, 16, cf);

  b.addPerimeter(textures.mesaRock, 0xc99c72);
  return {
    mapGroup: b.mapGroup,
    mapBodies: b.mapBodies,
    waterZone: { minX: 9999, maxX: 9999, minZ: 9999, maxZ: 9999, surfaceY: -99, floorY: -99 },
    waterMesh: null,
    fogColor: 0xe6caa0,
    fogDensity: 0.001,
    spawnPos: new THREE.Vector3(0, 0.94, 40),
    starterProps: [
      ['barrel_red', -18, 0.7, 25], ['barrel_red', -19, 0.7, 26], ['gas_can', -17, 0.5, 24],
      ['shipping_container', -38, 1.3, 18, 0.2], ['wood_crate', 16, 0.61, 22], ['npc_combine', 0, 1.1, 10]
    ]
  };
}

function buildNeonMall(scene, world, textures, staticMaterial) {
  const b = createBuilder(scene, world, textures, staticMaterial, 'gm_neon_mall');
  const darkFloor = b.makeMat(textures.slateFacade, 960, 960, 10);
  const neonWall = b.makeMat(textures.neonZigzag, 18, 10, 6);
  const cyanTrim = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, roughness: 0.3 });
  const pinkTrim = new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xbe185d, roughness: 0.3 });
  const rampMat = b.makeMat(textures.concreteFloor, 10, 22, 5, { color: 0x334155 });

  b.addBox(0, -1.5, 0, 960, 3, 960, darkFloor, { castShadow: false, surface: 'concrete' });

  // Multi-level Neon Walkways & Ring Decks at y = 7 and y = 14
  for (const yLevel of [7, 14]) {
    const r = yLevel === 7 ? 95 : 155;
    b.addBox(0, yLevel, -r, r * 2, 0.8, 22, darkFloor);
    b.addBox(0, yLevel, r, r * 2, 0.8, 22, darkFloor);
    b.addBox(-r, yLevel, 0, 22, 0.8, r * 2, darkFloor);
    b.addBox(r, yLevel, 0, 22, 0.8, r * 2, darkFloor);
    // Neon trim edge strips
    b.addBox(0, yLevel + 0.5, -r + 11, r * 2, 0.3, 0.3, yLevel === 7 ? cyanTrim : pinkTrim, { noPhysics: true });
    b.addBox(0, yLevel + 0.5, r - 11, r * 2, 0.3, 0.3, yLevel === 7 ? cyanTrim : pinkTrim, { noPhysics: true });
  }
  // Ramps up to Level 1 (y=7) and Level 2 (y=14)
  b.addBox(0, 3.5, 72, 14, 0.6, 26, rampMat, { rx: -0.28 });
  b.addBox(0, 3.5, -72, 14, 0.6, 26, rampMat, { rx: 0.28 });
  b.addBox(125, 10.5, 0, 38, 0.6, 14, rampMat, { rz: -0.22 });
  b.addBox(-125, 10.5, 0, 38, 0.6, 14, rampMat, { rz: 0.22 });

  // Neon Maze Pillars & Monoliths across the 920x920 Mall Arena
  for (let gx = -320; gx <= 320; gx += 80) {
    for (let gz = -320; gz <= 320; gz += 80) {
      if (Math.abs(gx) < 55 && Math.abs(gz) < 55) continue;
      const h = 18 + (Math.abs(gx + gz) % 4) * 14;
      b.addBox(gx, h / 2, gz, 18, h, 18, neonWall);
      b.addBox(gx, h + 0.4, gz, 19, 0.8, 19, (gx + gz) % 160 === 0 ? cyanTrim : pinkTrim, { noPhysics: true });
    }
  }

  b.addPerimeter(textures.neonZigzag, 0x2e1065);
  return {
    mapGroup: b.mapGroup,
    mapBodies: b.mapBodies,
    waterZone: { minX: 9999, maxX: 9999, minZ: 9999, maxZ: 9999, surfaceY: -99, floorY: -99 },
    waterMesh: null,
    fogColor: 0x1e1b4b,
    fogDensity: 0.0014,
    spawnPos: new THREE.Vector3(0, 0.94, 16),
    starterProps: [
      ['ent_bouncy_orb', -4, 2.0, 2], ['bouncy_ball', 4, 2.0, 2], ['missing_box', 0, 0.65, -10],
      ['barrel_red', -8, 0.7, -6], ['barrel_red', 8, 0.7, -6], ['ragdoll_dummy', 0, 1.1, 6]
    ]
  };
}

function buildTower25(scene, world, textures, staticMaterial) {
  const b = createBuilder(scene, world, textures, staticMaterial, 'gm_tower_25');
  const grassMat = new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.95 });
  const plazaMat = b.makeMat(textures.concreteFloor, 180, 180, 8);
  const floorMat = b.makeMat(textures.concreteFloor, 44, 14, 6);
  const wallMat = b.makeMat(textures.concreteWall, 20, 4.5, 5);
  const slateMat = b.makeMat(textures.slateFacade, 20, 20, 6);
  const rampMat = b.makeMat(textures.concreteFloor, 6, 13, 4);
  const railMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });

  // 920x920 Ground + Concrete Courtyard Plaza around the 25-story tower
  b.addBox(0, -1.5, 0, 960, 3, 960, grassMat, { castShadow: false, surface: 'grass' });
  b.addBox(0, -0.2, 0, 180, 0.5, 180, plazaMat, { castShadow: false, surface: 'concrete' });

  const stories = 25;
  const fh = 4.5; // 25 * 4.5 = 112.5m tall!
  const halfW = 22; // 44m x 44m footprint
  const atrium = 8; // 16m x 16m central shaft

  // 4 Structural Corner Columns spanning all 25 stories
  const totalH = stories * fh;
  for (const [cx, cz] of [[-21, -21], [21, -21], [-21, 21], [21, 21], [-8.5, -8.5], [8.5, -8.5], [-8.5, 8.5], [8.5, 8.5]]) {
    b.addBox(cx, totalH / 2, cz, 1.8, totalH, 1.8, slateMat, { castShadow: false });
  }

  // Build all 25 walkable interior floors + connecting stair-ramps!
  for (let f = 1; f <= stories; f++) {
    const y = f * fh;
    // 4 floor slabs around central atrium (North, South, West, East)
    b.addBox(0, y, -15, 44, 0.5, 14, floorMat, { castShadow: false }); // North wing
    b.addBox(0, y, 15, 44, 0.5, 14, floorMat, { castShadow: false });  // South wing
    b.addBox(-15, y, 0, 14, 0.5, 16, floorMat, { castShadow: false }); // West wing
    b.addBox(15, y, 0, 14, 0.5, 16, floorMat, { castShadow: false });  // East wing

    // Low exterior knee-walls + solid panoramic glass exterior walls (full hitbox on every story!)
    b.addBox(0, y + 0.85, -21.7, 40, 1.1, 0.5, wallMat, { castShadow: false });
    b.addBox(0, y + 0.85, 21.7, 40, 1.1, 0.5, wallMat, { castShadow: false });
    b.addBox(-21.7, y + 0.85, 0, 0.5, 1.1, 40, wallMat, { castShadow: false });
    b.addBox(21.7, y + 0.85, 0, 0.5, 1.1, 40, wallMat, { castShadow: false });
    if (f < stories) {
      const glassWallMat = new THREE.MeshLambertMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.18 });
      b.addBox(0, y + 2.85, -21.7, 40, 2.9, 0.5, glassWallMat, { castShadow: false });
      b.addBox(0, y + 2.85, 21.7, 40, 2.9, 0.5, glassWallMat, { castShadow: false });
      b.addBox(-21.7, y + 2.85, 0, 0.5, 2.9, 40, glassWallMat, { castShadow: false });
      b.addBox(21.7, y + 2.85, 0, 0.5, 2.9, 40, glassWallMat, { castShadow: false });
    }

    // Atrium railings
    b.addBox(0, y + 0.75, -atrium, 16, 0.9, 0.25, railMat, { castShadow: false });
    b.addBox(0, y + 0.75, atrium, 16, 0.9, 0.25, railMat, { castShadow: false });

    // Wide sloped stair-ramp from floor (f-1) up to floor f, alternating North & South wings
    const ry = y - fh / 2;
    if (f % 2 === 1) {
      b.addBox(0, ry, -14, 13.5, 0.45, 5.2, rampMat, { rz: 0.34, castShadow: false });
    } else {
      b.addBox(0, ry, 14, 13.5, 0.45, 5.2, rampMat, { rz: -0.34, castShadow: false });
    }
  }

  // 25th-Floor Rooftop Helipad Cap (East half of atrium at y = 112.5, leaving West half open for the 25-Stage Express Elevator!)
  const roofY = stories * fh;
  const padMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
  const hMarkMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  b.addBox(4.1, roofY, 0, 8.3, 0.6, 16.5, padMat, { castShadow: false });
  // Yellow "H" Helipad marking on East deck
  b.addBox(2.2, roofY + 0.35, 0, 0.9, 0.06, 7.2, hMarkMat, { noPhysics: true, castShadow: false });
  b.addBox(6.0, roofY + 0.35, 0, 0.9, 0.06, 7.2, hMarkMat, { noPhysics: true, castShadow: false });
  b.addBox(4.1, roofY + 0.35, 0, 4.2, 0.06, 0.9, hMarkMat, { noPhysics: true, castShadow: false });
  // Rooftop Antenna Spire
  b.addBox(16, roofY + 12, -16, 1.0, 24, 1.0, railMat, { castShadow: false });

  // ------------------------------------------------------------------
  // 25-STAGE EXPRESS GLASS ELEVATOR (Lobby + Stage 1 .. Stage 25)
  // ------------------------------------------------------------------
  const ex = -4.1;
  const ez = 0;
  // Vertical steel guide rails spanning all 25 stories
  for (const [rx, rz] of [[ex - 3.7, ez - 3.7], [ex - 3.7, ez + 3.7], [ex + 3.7, ez - 3.7], [ex + 3.7, ez + 3.7]]) {
    b.addBox(rx, totalH / 2 + 2, rz, 0.28, totalH + 4, 0.28, railMat, { noPhysics: true, castShadow: false });
  }
  // Central hoist steel cable
  b.addBox(ex, totalH / 2 + 2, ez, 0.10, totalH + 4, 0.10, railMat, { noPhysics: true, castShadow: false });

  const elevGroup = new THREE.Group();
  const elevFloorMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const elevTrimMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const elevGlassMat = new THREE.MeshLambertMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.32 });
  const elevCeilMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const elevPanelMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const elevBtnGlow = new THREE.MeshBasicMaterial({ color: 0x4ade80 });

  const eFloor = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.45, 7.4), elevFloorMat);
  eFloor.position.y = -0.225;
  const eTrim = new THREE.Mesh(new THREE.BoxGeometry(7.55, 0.12, 7.55), elevTrimMat);
  eTrim.position.y = -0.04;
  const eCeil = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.25, 7.4), elevFloorMat);
  eCeil.position.y = 3.85;
  const eLight = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.08, 4.6), elevCeilMat);
  eLight.position.y = 3.71;
  // 4 Corner steel cabin posts
  for (const [px, pz] of [[-3.55, -3.55], [-3.55, 3.55], [3.55, -3.55], [3.55, 3.55]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.9, 0.24), railMat);
    post.position.set(px, 1.9, pz);
    elevGroup.add(post);
  }
  // Panoramic glass back (East) & side (North/South) walls (West side stays open for stepping on/off every floor!)
  const glassBack = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 7.0), elevGlassMat);
  glassBack.position.set(3.55, 1.9, 0);
  const glassN = new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.3, 0.12), elevGlassMat);
  glassN.position.set(0, 0.7, -3.55);
  const glassS = new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.3, 0.12), elevGlassMat);
  glassS.position.set(0, 0.7, 3.55);
  // Illuminated Interior Stage Control Panel on the North-West corner post
  const ctrlBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.52), elevPanelMat);
  ctrlBox.position.set(-3.38, 1.55, -2.95);
  const ctrlGlow = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.62, 0.34), elevBtnGlow);
  ctrlGlow.position.set(-3.38, 1.55, -2.95);
  elevGroup.add(eFloor, eTrim, eCeil, eLight, glassBack, glassN, glassS, ctrlBox, ctrlGlow);
  elevGroup.position.set(ex, 0.25, ez);
  b.mapGroup.add(elevGroup);

  // Solid Kinematic Physics Floor for the Elevator Cabin
  const elevFloorBody = new CANNON.Body({
    mass: 0,
    type: CANNON.Body.KINEMATIC,
    material: staticMaterial,
    shape: new CANNON.Box(new CANNON.Vec3(3.75, 0.75, 3.75))
  });
  elevFloorBody.position.set(ex, 0.25 - 0.75, ez);
  elevFloorBody.userData = { isMap: true, surface: 'metal' };
  world.addBody(elevFloorBody);
  b.mapBodies.push(elevFloorBody);

  const elevator = {
    group: elevGroup,
    floorBody: elevFloorBody,
    x: ex,
    z: ez,
    halfW: 3.7,
    halfD: 3.7,
    floorH: fh,
    maxStage: stories,
    baseY: 0.25,
    currentY: 0.25,
    targetY: 0.25,
    targetStage: 0,
    moving: false
  };

  // Surrounding neighboring towers for Spiderman Web swinging!
  const nearby = [
    [-85, -85, 26, 26, 72], [85, -85, 26, 26, 84],
    [-85, 85, 26, 26, 66], [85, 85, 26, 26, 78],
    [-160, 0, 28, 28, 92], [160, 0, 28, 28, 88],
    [0, -160, 28, 28, 96], [0, 160, 28, 28, 80]
  ];
  for (const [nx, nz, w, d, h] of nearby) {
    b.addBox(nx, h / 2, nz, w, h, d, slateMat, { castShadow: false });
  }

  b.addPerimeter(textures.concreteWall, 0x8e99a6);
  return {
    mapGroup: b.mapGroup,
    mapBodies: b.mapBodies,
    waterZone: { minX: 9999, maxX: 9999, minZ: 9999, maxZ: 9999, surfaceY: -99, floorY: -99 },
    waterMesh: null,
    elevator,
    fogColor: 0xc4d4e2,
    fogDensity: 0.0009,
    spawnPos: new THREE.Vector3(0, 0.94, 34),
    starterProps: [
      ['wood_crate', -5, 0.61, 24], ['barrel_red', 5, 0.7, 24],
      ['npc_combine', 6, 1.1, 16], ['npc_citizen', -6, 1.1, 16],
      ['barrel_red', 4, roofY + 1.0, -4], ['ragdoll_dummy', 4, roofY + 1.2, 2]
    ]
  };
}

// =====================================================================
// MAP 8: THE PARK — LARGE SKATE PARK, EXTREMELY LARGE PLAYGROUND & CITIZENS
// =====================================================================
function buildThePark(scene, world, textures, staticMaterial) {
  const b = createBuilder(scene, world, textures, staticMaterial, 'gm_park');
  const grassMat = b.makeMat(textures.grass, 1200, 1200, 14, { roughness: 0.94 });
  const concMat = b.makeMat(textures.concreteFloor, 120, 120, 6);
  const pathMat = b.makeMat(textures.concreteFloor, 40, 200, 5, { color: 0xe2e8f0 });
  const woodMat = b.makeMat(textures.woodCrate, 8, 4, 3);
  const metalMat = b.makeMat(textures.metalPlate, 6, 6, 3, { metalness: 0.6, roughness: 0.35 });
  const sandMat = b.makeMat(textures.desertSand, 240, 320, 10, { color: 0xfde68a, roughness: 0.96 });

  // Vivid Playground Colors
  const pRed = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 });
  const pBlue = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.45 });
  const pYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
  const pGreen = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 });
  const pPurple = new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.45 });
  const pOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
  const pCyan = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.45 });
  const skateMat = b.makeMat(textures.concreteFloor, 200, 260, 6, { color: 0xcbd5e1, roughness: 0.72 });
  const skateRampMat = b.makeMat(textures.concreteFloor, 24, 24, 4, { color: 0x94a3b8, roughness: 0.65 });
  const copingMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.75, roughness: 0.25 });

  // 1. Lush 1200x1200 Park Lawn & Walking Paths
  b.addBox(0, -1.5, 0, 1200, 3, 1200, grassMat, { castShadow: false, surface: 'grass' });
  b.addBox(0, 0.04, 0, 64, 0.08, 64, pathMat, { noPhysics: true, castShadow: false }); // Central Plaza
  b.addBox(0, 0.03, 0, 620, 0.06, 14, pathMat, { noPhysics: true, castShadow: false }); // East-West Path
  b.addBox(0, 0.03, 0, 14, 0.06, 620, pathMat, { noPhysics: true, castShadow: false }); // North-South Path

  // Central Park Fountain
  b.addBox(0, 0.6, 0, 18, 1.2, 18, concMat, { castShadow: false });
  const ftnWater = new THREE.Mesh(
    new THREE.BoxGeometry(15.2, 0.35, 15.2),
    new THREE.MeshStandardMaterial({ map: textures.water, color: 0x38bdf8, transparent: true, opacity: 0.8 })
  );
  ftnWater.position.set(0, 1.15, 0);
  b.mapGroup.add(ftnWater);
  b.addBox(0, 2.6, 0, 2.8, 3.6, 2.8, concMat, { castShadow: false });

  // Park Benches & Picnic Tables around Central Plaza
  for (const [bx, bz, ry] of [[-24, -22, 0], [24, -22, 0], [-24, 22, 0], [24, 22, 0], [0, -85, 0], [0, 85, 0]]) {
    b.addBox(bx, 0.55, bz, 4.2, 0.25, 1.2, woodMat, { ry, castShadow: false });
    b.addBox(bx, 1.1, bz - 0.5, 4.2, 0.9, 0.2, woodMat, { ry, castShadow: false });
  }

  // Park Duck Pond & Wooden Footbridge (North: z = -190)
  const pondWater = new THREE.Mesh(
    new THREE.CircleGeometry(56, 24),
    new THREE.MeshStandardMaterial({ map: textures.water, color: 0x0ea5e9, transparent: true, opacity: 0.82, roughness: 0.14 })
  );
  pondWater.rotation.x = -Math.PI / 2;
  pondWater.position.set(0, 0.08, -190);
  b.mapGroup.add(pondWater);
  b.addBox(0, 1.6, -190, 10, 0.5, 118, woodMat, { castShadow: false });
  b.addBox(0, 0.8, -126, 10, 0.5, 12, woodMat, { rx: 0.14, castShadow: false });
  b.addBox(0, 0.8, -254, 10, 0.5, 12, woodMat, { rx: -0.14, castShadow: false });

  // ------------------------------------------------------------------
  // 2. LARGE SKATE PARK (West: x: -250..-45, z: -130..130)
  // ------------------------------------------------------------------
  b.addBox(-148, 0.08, 0, 210, 0.16, 260, skateMat, { castShadow: false });

  // Giant Mega Half-Pipe (x: -215..-165, z: -55..55)
  b.addBox(-228, 4.5, 0, 16, 9, 96, skateMat, { castShadow: false }); // West Deck
  b.addBox(-152, 4.5, 0, 16, 9, 96, skateMat, { castShadow: false }); // East Deck
  b.addBox(-210, 4.2, 0, 24, 0.8, 96, skateRampMat, { rz: -0.39, castShadow: false }); // West Ramp
  b.addBox(-170, 4.2, 0, 24, 0.8, 96, skateRampMat, { rz: 0.39, castShadow: false }); // East Ramp
  b.addBox(-220, 9.15, 0, 0.45, 0.45, 96, copingMat, { castShadow: false });
  b.addBox(-160, 9.15, 0, 0.45, 0.45, 96, copingMat, { castShadow: false });

  // North & South Mega Quarter-Pipes
  b.addBox(-130, 3.6, -118, 120, 7.2, 14, skateMat, { castShadow: false });
  b.addBox(-130, 3.4, -101, 120, 0.8, 22, skateRampMat, { rx: 0.33, castShadow: false });
  b.addBox(-130, 3.6, 118, 120, 7.2, 14, skateMat, { castShadow: false });
  b.addBox(-130, 3.4, 101, 120, 0.8, 22, skateRampMat, { rx: -0.33, castShadow: false });

  // Central Skate Pyramid Hip & Funboxes
  b.addBox(-105, 1.5, 0, 18, 3.0, 18, skateMat, { castShadow: false }); // Pyramid Top
  b.addBox(-121, 1.35, 0, 14, 0.6, 18, skateRampMat, { rz: 0.22, castShadow: false });
  b.addBox(-89, 1.35, 0, 14, 0.6, 18, skateRampMat, { rz: -0.22, castShadow: false });
  b.addBox(-105, 1.35, -16, 18, 0.6, 14, skateRampMat, { rx: 0.22, castShadow: false });
  b.addBox(-105, 1.35, 16, 18, 0.6, 14, skateRampMat, { rx: -0.22, castShadow: false });

  // Grind Rails, Ledges & Stair Sets
  for (const rz of [-65, -40, 40, 65]) {
    b.addBox(-95, 1.0, rz, 28, 0.3, 0.35, copingMat, { castShadow: false });
    b.addBox(-108, 0.5, rz, 0.35, 1.0, 0.35, metalMat, { castShadow: false });
    b.addBox(-82, 0.5, rz, 0.35, 1.0, 0.35, metalMat, { castShadow: false });
  }
  // Skate Ledge Boxes
  b.addBox(-65, 0.8, -50, 18, 1.6, 6, pOrange, { castShadow: false });
  b.addBox(-65, 0.8, 50, 18, 1.6, 6, pCyan, { castShadow: false });
  // Mega Launch Ramp facing East toward Central Plaza!
  b.addBox(-68, 3.5, 0, 26, 0.8, 18, pYellow, { rz: 0.28, castShadow: false });

  // ------------------------------------------------------------------
  // 3. EXTREMELY LARGE PLAYGROUND (East: x: 45..325, z: -180..180)
  // ------------------------------------------------------------------
  b.addBox(185, 0.08, 0, 280, 0.16, 360, sandMat, { castShadow: false });
  // Bright Playground Border Curbs
  b.addBox(185, 0.45, -180, 280, 0.9, 1.2, pRed, { castShadow: false });
  b.addBox(185, 0.45, 180, 280, 0.9, 1.2, pBlue, { castShadow: false });
  b.addBox(325, 0.45, 0, 1.2, 0.9, 360, pGreen, { castShadow: false });

  // Colossal 4-Tower Mega Jungle Gym Castle (x: 110..260, z: -85..85)
  const playTowers = [
    [130, -55, 22, 16, pRed, pYellow],
    [230, -55, 22, 20, pBlue, pOrange],
    [130, 55, 22, 18, pGreen, pPurple],
    [230, 55, 22, 24, pPurple, pCyan]
  ];
  for (const [tx, tz, sz, h, wallM, roofM] of playTowers) {
    // 4 Giant Corner Posts
    const off = sz / 2 - 1.2;
    for (const dx of [-off, off]) {
      for (const dz of [-off, off]) {
        b.addBox(tx + dx, h / 2, tz + dz, 1.8, h, 1.8, wallM, { castShadow: false });
      }
    }
    // Lower & Upper Play Decks
    b.addBox(tx, h * 0.48, tz, sz, 0.8, sz, woodMat, { castShadow: false });
    b.addBox(tx, h, tz, sz, 0.8, sz, roofM, { castShadow: false });
    // Colorful Pyramid Castle Roof (with solid collider)
    const cone = new THREE.Mesh(new THREE.ConeGeometry(sz * 0.78, 8, 4), wallM);
    cone.position.set(tx, h + 6.5, tz);
    cone.rotation.y = Math.PI / 4;
    b.mapGroup.add(cone);
    const roofBody = new CANNON.Body({ mass: 0, material: staticMaterial, shape: new CANNON.Cylinder(1.2, sz * 0.62, 8, 4) });
    roofBody.position.set(tx, h + 6.5, tz);
    roofBody.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), Math.PI / 4);
    roofBody.userData = { isMap: true, surface: 'concrete' };
    world.addBody(roofBody);
    b.mapBodies.push(roofBody);
    // Walkable Climbing Ramp up to Lower Deck
    const rH = h * 0.48;
    const rRun = rH * 2.2;
    const rLen = Math.hypot(rRun, rH);
    b.addBox(tx, rH / 2 - 0.25, tz + sz / 2 + rRun / 2, 6, 0.6, rLen, pYellow, { rx: Math.atan2(rH, rRun), castShadow: false });
  }

  // High Sky-Bridges Connecting All 4 Mega Play Towers!
  b.addBox(180, 14, -55, 84, 0.8, 8, woodMat, { castShadow: false }); // North Bridge
  b.addBox(180, 16, 55, 84, 0.8, 8, woodMat, { castShadow: false }); // South Bridge
  b.addBox(130, 14, 0, 8, 0.8, 92, woodMat, { castShadow: false }); // West Bridge
  b.addBox(230, 18, 0, 8, 0.8, 92, woodMat, { castShadow: false }); // East Bridge
  // Central Mega Lookout Platform (x: 180, z: 0, y: 18) with Ramp from Ground!
  b.addBox(180, 18, 0, 32, 1.0, 32, pOrange, { castShadow: false });
  b.addBox(180, 9, 0, 4, 18, 4, pBlue, { castShadow: false });
  b.addBox(180, 16.5, -35, 8, 0.7, 40, woodMat, { rx: -0.06, castShadow: false });
  b.addBox(180, 17, 35, 8, 0.7, 40, woodMat, { rx: 0.04, castShadow: false });

  // 4 Giant Rainbow Mega-Slides descending from the Upper Towers!
  const slides = [
    [92, 8.2, -55, 56, 0.7, 7, pRed, { rz: 0.31 }],
    [268, 10.2, -55, 64, 0.7, 7, pBlue, { rz: -0.33 }],
    [92, 9.2, 55, 58, 0.7, 7, pGreen, { rz: 0.32 }],
    [272, 12.0, 55, 72, 0.7, 7, pYellow, { rz: -0.34 }]
  ];
  for (const [sx, sy, sz, w, h, d, mat, rot] of slides) {
    b.addBox(sx, sy, sz, w, h, d, mat, { ...rot, castShadow: false });
  }

  // 3 Giant Swing Sets (North & South Playground Wings)
  for (const [swX, swZ] of [[140, -135], [220, -135], [180, 135]]) {
    b.addBox(swX, 11.5, swZ, 38, 1.0, 1.0, pRed, { castShadow: false }); // Top Bar
    b.addBox(swX - 18, 5.8, swZ - 3.2, 1.0, 12.5, 1.0, pYellow, { rx: -0.26, castShadow: false });
    b.addBox(swX - 18, 5.8, swZ + 3.2, 1.0, 12.5, 1.0, pYellow, { rx: 0.26, castShadow: false });
    b.addBox(swX + 18, 5.8, swZ - 3.2, 1.0, 12.5, 1.0, pYellow, { rx: -0.26, castShadow: false });
    b.addBox(swX + 18, 5.8, swZ + 3.2, 1.0, 12.5, 1.0, pYellow, { rx: 0.26, castShadow: false });
    for (const off of [-10, 0, 10]) {
      b.addBox(swX + off, 2.2, swZ, 3.2, 0.35, 1.8, pBlue, { castShadow: false }); // Swing Seat
      b.addBox(swX + off - 1.3, 6.8, swZ, 0.16, 9.2, 0.16, metalMat, { noPhysics: true, castShadow: false });
      b.addBox(swX + off + 1.3, 6.8, swZ, 0.16, 9.2, 0.16, metalMat, { noPhysics: true, castShadow: false });
    }
  }

  // Giant Monkey Bars & Climbing Frame (x: 100, z: 135)
  b.addBox(100, 6.5, 135, 36, 0.6, 8, pGreen, { castShadow: false });
  for (const mx of [82, 118]) {
    b.addBox(mx, 3.25, 131, 0.9, 6.5, 0.9, pOrange, { castShadow: false });
    b.addBox(mx, 3.25, 139, 0.9, 6.5, 0.9, pOrange, { castShadow: false });
  }
  // Giant Seesaws (x: 265, z: 135)
  b.addBox(265, 1.2, 135, 2.2, 2.4, 3.0, pPurple, { castShadow: false });
  b.addBox(265, 2.7, 135, 22, 0.5, 2.6, pRed, { rz: 0.14, castShadow: false });
  // Giant Merry-Go-Round Carousel Deck (x: 285, z: 0)
  const carousel = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 0.8, 16), pCyan);
  carousel.position.set(285, 0.55, 0);
  b.mapGroup.add(carousel);
  b.addBox(285, 0.45, 0, 26, 0.9, 26, pCyan, { castShadow: false });
  b.addBox(285, 2.4, 0, 1.4, 3.5, 1.4, pYellow, { castShadow: false });

  // ------------------------------------------------------------------
  // 4. 160 GPU-INSTANCED PARK SHADE TREES (2 draw calls for 100 FPS!)
  // ------------------------------------------------------------------
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.85 });
  const treeCoords = [];
  let tSeed = 7771;
  const tRand = () => { tSeed = (tSeed * 1664525 + 1013904223) >>> 0; return tSeed / 4294967296; };
  for (let i = 0; i < 160; i++) {
    const tx = -540 + tRand() * 1080;
    const tz = -540 + tRand() * 1080;
    if (Math.abs(tx) < 42 && Math.abs(tz) < 42) continue; // Keep central fountain clear
    if (tx > -265 && tx < -35 && Math.abs(tz) < 145) continue; // Keep skate park clear
    if (tx > 35 && tx < 340 && Math.abs(tz) < 195) continue; // Keep mega playground clear
    if (Math.hypot(tx, tz + 190) < 70) continue; // Keep duck pond clear
    if (Math.abs(tx) < 18 || Math.abs(tz) < 18) continue; // Keep main paths clear
    treeCoords.push([tx, tz, 1.2 + tRand() * 1.1]);
  }
  const trunksIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.65, 4.5, 7), trunkMat, treeCoords.length);
  const crownsIM = new THREE.InstancedMesh(new THREE.ConeGeometry(3.4, 8.2, 7), leafMat, treeCoords.length);
  trunksIM.frustumCulled = false;
  crownsIM.frustumCulled = false;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < treeCoords.length; i++) {
    const [tx, tz, sc] = treeCoords[i];
    dummy.position.set(tx, 2.25 * sc, tz);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunksIM.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, 6.8 * sc, tz);
    dummy.updateMatrix();
    crownsIM.setMatrixAt(i, dummy.matrix);
    const tb = new CANNON.Body({ mass: 0, material: staticMaterial, shape: new CANNON.Cylinder(0.45 * sc, 0.65 * sc, 4.5 * sc, 6) });
    tb.position.set(tx, 2.25 * sc, tz);
    tb.userData = { isMap: true, surface: 'concrete' };
    world.addBody(tb);
    b.mapBodies.push(tb);
  }
  trunksIM.instanceMatrix.needsUpdate = true;
  crownsIM.instanceMatrix.needsUpdate = true;
  b.mapGroup.add(trunksIM, crownsIM);

  // Park Perimeter Walls (±580)
  const perimMat = b.makeMat(textures.brickRed, 1180, 14, 10);
  b.addBox(0, 7, -580, 1180, 14, 3, perimMat, { castShadow: false });
  b.addBox(0, 7, 580, 1180, 14, 3, perimMat, { castShadow: false });
  b.addBox(-580, 7, 0, 3, 14, 1160, perimMat, { castShadow: false });
  b.addBox(580, 7, 0, 3, 14, 1160, perimMat, { castShadow: false });

  // 28 Citizen NPCs wandering across the Fountain Plaza, Skate Park, and Mega Playground!
  const starterProps = [
    // Central Fountain Plaza Citizens
    ['npc_citizen', -14, 1.2, 14], ['npc_citizen', 14, 1.2, 14],
    ['npc_citizen', -16, 1.2, -16], ['npc_citizen', 16, 1.2, -16],
    ['npc_citizen', 0, 1.2, 34], ['npc_citizen', 0, 1.2, -34],
    ['npc_citizen', -32, 1.2, 0], ['npc_citizen', 32, 1.2, 0],
    // Skate Park Citizens
    ['npc_citizen', -85, 1.2, 22], ['npc_citizen', -115, 1.2, -28],
    ['npc_citizen', -145, 1.2, 55], ['npc_citizen', -145, 1.2, -55],
    ['npc_citizen', -190, 1.2, 15], ['npc_citizen', -190, 1.2, -25],
    ['npc_citizen', -72, 1.2, -75], ['npc_citizen', -72, 1.2, 75],
    // Mega Playground Citizens
    ['npc_citizen', 95, 1.2, 0], ['npc_citizen', 155, 1.2, -20],
    ['npc_citizen', 155, 1.2, 25], ['npc_citizen', 205, 1.2, -25],
    ['npc_citizen', 205, 1.2, 25], ['npc_citizen', 180, 1.2, 95],
    ['npc_citizen', 180, 1.2, -95], ['npc_citizen', 260, 1.2, 0],
    ['npc_citizen', 130, 1.2, -110], ['npc_citizen', 230, 1.2, -110],
    ['npc_citizen', 130, 1.2, 110], ['npc_citizen', 230, 1.2, 110],
    // Playground Trampoline Jump Pads & Skate Park Skateboards!
    ['jump_pad', 180, 0.3, -12], ['jump_pad', 180, 0.3, 12],
    ['ent_skateboard', -52, 0.4, 8], ['ent_skateboard', -52, 0.4, -8],
    ['ent_skateboard', -6, 0.4, 18]
  ];

  return {
    mapGroup: b.mapGroup,
    mapBodies: b.mapBodies,
    waterZone: { minX: -56, maxX: 56, minZ: -246, maxZ: -134, surfaceY: 0.08, floorY: -1.5 },
    waterMesh: pondWater,
    fogColor: 0xcbe5f8,
    fogDensity: 0.00055,
    spawnPos: new THREE.Vector3(0, 0.94, 24),
    starterProps
  };
}

function buildIceSkater(scene, world, textures, staticMaterial) {
  const b = createBuilder(scene, world, textures, staticMaterial, 'gm_ice_skater');

  // Crisp glossy ice & snow materials
  const iceFloorMat = new THREE.MeshLambertMaterial({ color: 0xcfeefe, emissive: 0x163854 });
  const rinkIceMat = new THREE.MeshLambertMaterial({ color: 0xdef6ff, emissive: 0x1e4c70 });
  const snowMat = new THREE.MeshLambertMaterial({ color: 0xf4f9ff, emissive: 0x1e293b });
  const deepIceMat = new THREE.MeshLambertMaterial({ color: 0x7dd3fc, emissive: 0x0c4a6e });
  const crystalMat = new THREE.MeshLambertMaterial({ color: 0x38bdf8, emissive: 0x0284c7 });
  const boardWhite = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const boardBlue = new THREE.MeshLambertMaterial({ color: 0x0284c7 });
  const boardRed = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x6b3e26 });
  const warmGlow = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

  // 1. Massive 1200x1200 Ultra-Slippery Frozen Ice Floor
  b.addBox(0, -1.5, 0, 1200, 3, 1200, iceFloorMat, { castShadow: false, surface: 'ice' });

  // 2. Central Olympic Festival Ice-Skating Rink (200 x 140) with Dasher Boards & Rink Markings
  b.addBox(0, 0.03, 0, 196, 0.06, 136, rinkIceMat, { noPhysics: true, castShadow: false });
  // Center red line, blue lines & center face-off circle
  b.addBox(0, 0.07, 0, 1.4, 0.02, 134, boardRed, { noPhysics: true, castShadow: false });
  b.addBox(-42, 0.07, 0, 1.2, 0.02, 134, boardBlue, { noPhysics: true, castShadow: false });
  b.addBox(42, 0.07, 0, 1.2, 0.02, 134, boardBlue, { noPhysics: true, castShadow: false });
  const centerRing = new THREE.Mesh(new THREE.RingGeometry(15, 16.4, 32), boardBlue);
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.set(0, 0.08, 0);
  b.mapGroup.add(centerRing);

  // Rink perimeter dasher boards with wide skating entrances on all 4 sides
  for (const sz of [-70, 70]) {
    b.addBox(-58, 1.3, sz, 76, 2.6, 1.4, boardWhite, { castShadow: false });
    b.addBox(58, 1.3, sz, 76, 2.6, 1.4, boardWhite, { castShadow: false });
    b.addBox(-58, 2.7, sz, 76, 0.25, 1.55, boardBlue, { noPhysics: true, castShadow: false });
    b.addBox(58, 2.7, sz, 76, 0.25, 1.55, boardBlue, { noPhysics: true, castShadow: false });
  }
  for (const sx of [-100, 100]) {
    b.addBox(sx, 1.3, -44, 1.4, 2.6, 52, boardWhite, { castShadow: false });
    b.addBox(sx, 1.3, 44, 1.4, 2.6, 52, boardWhite, { castShadow: false });
    b.addBox(sx, 2.7, -44, 1.55, 0.25, 52, boardRed, { noPhysics: true, castShadow: false });
    b.addBox(sx, 2.7, 44, 1.55, 0.25, 52, boardRed, { noPhysics: true, castShadow: false });
  }

  // Festive Illuminated Rink Light Poles around the rink
  for (const [lx, lz] of [
    [-98, -68], [0, -68], [98, -68],
    [-98, 68], [0, 68], [98, 68],
    [-98, 0], [98, 0]
  ]) {
    b.addBox(lx, 7, lz, 0.7, 14, 0.7, darkMat, { castShadow: false });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), warmGlow);
    lamp.position.set(lx, 14.4, lz);
    b.mapGroup.add(lamp);
  }

  // 3. Glowing Frozen Ice-Archway Speed-Skating Oval (8 crystalline ice arches to glide through!)
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rx = Math.cos(ang) * 165;
    const rz = Math.sin(ang) * 135;
    const rotY = -ang;
    const archGroup = new THREE.Group();
    archGroup.position.set(rx, 0, rz);
    archGroup.rotation.y = rotY;
    const pL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 11, 2.4), crystalMat);
    pL.position.set(-7.5, 5.5, 0);
    const pR = new THREE.Mesh(new THREE.BoxGeometry(2.4, 11, 2.4), crystalMat);
    pR.position.set(7.5, 5.5, 0);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(18, 2.2, 2.6), deepIceMat);
    topBar.position.set(0, 11.8, 0);
    const neonTrim = new THREE.Mesh(new THREE.BoxGeometry(17, 0.45, 2.8), cyanGlow);
    neonTrim.position.set(0, 10.6, 0);
    archGroup.add(pL, pR, topBar, neonTrim);
    b.mapGroup.add(archGroup);
    // Solid hitboxes for both archway pillars & top beam
    const qArch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
    for (const [ox, oy, sx, sy, sz] of [[-7.5, 5.5, 2.4, 11, 2.4], [7.5, 5.5, 2.4, 11, 2.4], [0, 11.8, 18, 2.2, 2.6]]) {
      const off = new THREE.Vector3(ox, oy, 0).applyQuaternion(qArch);
      const ab = new CANNON.Body({ mass: 0, material: staticMaterial, shape: new CANNON.Box(new CANNON.Vec3(sx / 2, sy / 2, sz / 2)) });
      ab.position.set(rx + off.x, off.y, rz + off.z);
      ab.quaternion.copy(qArch);
      ab.userData = { isMap: true, surface: 'ice' };
      world.addBody(ab);
      b.mapBodies.push(ab);
    }
  }

  // 4. Frozen Ice Half-Pipe & Stunt Jump Ramps (West Wing x: -180..-280)
  // Smooth ice launch ramps
  b.addBox(-170, 2.4, -35, 22, 0.9, 28, deepIceMat, { rx: 0.24, castShadow: false, surface: 'ice' });
  b.addBox(-170, 2.4, 35, 22, 0.9, 28, deepIceMat, { rx: -0.24, castShadow: false, surface: 'ice' });
  b.addBox(170, 3.2, 0, 28, 0.9, 24, deepIceMat, { rz: -0.25, castShadow: false, surface: 'ice' });
  b.addBox(215, 5.5, 0, 28, 1.2, 28, crystalMat, { castShadow: false, surface: 'ice' });
  b.addBox(258, 3.2, 0, 28, 0.9, 24, deepIceMat, { rz: 0.25, castShadow: false, surface: 'ice' });
  // Giant Ice Half-Pipe (x: -255, z: 0)
  b.addBox(-255, 0.25, 0, 28, 0.5, 68, rinkIceMat, { castShadow: false, surface: 'ice' });
  b.addBox(-281, 4.6, 0, 26, 0.8, 68, deepIceMat, { rz: -0.44, castShadow: false, surface: 'ice' });
  b.addBox(-229, 4.6, 0, 26, 0.8, 68, deepIceMat, { rz: 0.44, castShadow: false, surface: 'ice' });
  b.addBox(-298, 9.8, 0, 12, 1.0, 68, snowMat, { castShadow: false, surface: 'ice' });
  b.addBox(-212, 9.8, 0, 12, 1.0, 68, snowMat, { castShadow: false, surface: 'ice' });

  // 5. Cozy Alpine Ice-Skating Lodge / Chalet (North side, z: -135)
  b.addBox(0, 7, -145, 58, 14, 28, woodMat, { castShadow: false });
  // Snow-blanketed pitched roof
  b.addBox(-16, 17.5, -145, 36, 1.8, 34, snowMat, { rz: 0.34, castShadow: false });
  b.addBox(16, 17.5, -145, 36, 1.8, 34, snowMat, { rz: -0.34, castShadow: false });
  // Warm glowing chalet windows & wooden deck
  for (const wx of [-20, -10, 10, 20]) {
    b.addBox(wx, 7.5, -130.8, 5.2, 5.4, 0.4, warmGlow, { noPhysics: true, castShadow: false });
  }
  b.addBox(0, 1.0, -125, 56, 2.0, 12, woodMat, { castShadow: false });
  b.addBox(0, 0.4, -115, 16, 0.7, 10, snowMat, { rx: 0.16, castShadow: false });
  // Stone chimney
  b.addBox(18, 22, -145, 4.2, 14, 4.2, darkMat, { castShadow: false });

  // 6. Deep Snowbanks & Rolling Snowy Hills + 16 Cheerful Snowmen
  const snowHills = [
    [-140, -160, 75, 14, 55], [140, -160, 75, 16, 55],
    [-160, 175, 85, 18, 60], [160, 175, 85, 16, 60],
    [0, 210, 120, 14, 48], [-340, -130, 90, 22, 80], [340, 130, 90, 22, 80]
  ];
  for (const [hx, hz, hw, hh, hd] of snowHills) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), snowMat);
    hill.scale.set(hw * 0.65, hh, hd * 0.65);
    hill.position.set(hx, -hh * 0.25, hz);
    b.mapGroup.add(hill);
    b.addBox(hx, hh * 0.22, hz, hw * 0.65, hh * 0.5, hd * 0.65, snowMat, { noPhysics: false, castShadow: false, surface: 'ice' });
  }

  // Snowmen around the skating plaza
  const carrotMat = new THREE.MeshLambertMaterial({ color: 0xf97316 });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + 0.18;
    const dist = 112 + (i % 3) * 14;
    const sx = Math.cos(ang) * dist;
    const sz = Math.sin(ang) * dist;
    if (Math.abs(sx) < 35 && sz < -105) continue; // Keep chalet front clear
    const sm = new THREE.Group();
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), snowMat); s1.position.y = 1.0;
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), snowMat); s2.position.y = 2.4;
    const s3 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), snowMat); s3.position.y = 3.5;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 6), carrotMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 3.5, 0.55);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.65, 8), darkMat); hat.position.y = 4.2;
    sm.add(s1, s2, s3, nose, hat);
    sm.position.set(sx, 0, sz);
    sm.lookAt(0, 0, 0);
    b.mapGroup.add(sm);
    const smb = new CANNON.Body({ mass: 0, material: staticMaterial, shape: new CANNON.Cylinder(0.85, 1.1, 4.2, 8) });
    smb.position.set(sx, 2.1, sz);
    smb.userData = { isMap: true, surface: 'ice' };
    world.addBody(smb);
    b.mapBodies.push(smb);
  }

  // 7. 180 GPU-Instanced Snow-Covered Pine Trees (3 draw calls total!)
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x4a2e1b });
  const pineMat = new THREE.MeshLambertMaterial({ color: 0x1e4d3a });
  const snowCapMat = new THREE.MeshLambertMaterial({ color: 0xf1f8ff });
  const treeCoords = [];
  let sSeed = 91827;
  const sRand = () => { sSeed = (sSeed * 1664525 + 1013904223) >>> 0; return sSeed / 4294967296; };
  for (let i = 0; i < 180; i++) {
    const tx = -520 + sRand() * 1040;
    const tz = -520 + sRand() * 1040;
    if (Math.abs(tx) < 120 && Math.abs(tz) < 95) continue; // Keep main rink clear
    if (Math.hypot(tx / 185, tz / 155) < 1.12 && Math.hypot(tx / 145, tz / 115) > 0.85) continue; // Keep speed oval clear
    if (tx < -150 && tx > -315 && Math.abs(tz) < 60) continue; // Keep ice half-pipe clear
    if (Math.abs(tx) < 42 && tz < -105 && tz > -175) continue; // Keep chalet clear
    treeCoords.push([tx, tz, 1.3 + sRand() * 1.3]);
  }
  const trunksIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.42, 0.65, 4.2, 6), trunkMat, treeCoords.length);
  const pineIM = new THREE.InstancedMesh(new THREE.ConeGeometry(3.8, 9.6, 7), pineMat, treeCoords.length);
  const capIM = new THREE.InstancedMesh(new THREE.ConeGeometry(3.2, 4.6, 7), snowCapMat, treeCoords.length);
  trunksIM.frustumCulled = pineIM.frustumCulled = capIM.frustumCulled = false;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < treeCoords.length; i++) {
    const [tx, tz, sc] = treeCoords[i];
    dummy.position.set(tx, 2.1 * sc, tz);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunksIM.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, 7.2 * sc, tz);
    dummy.updateMatrix();
    pineIM.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, 10.2 * sc, tz);
    dummy.updateMatrix();
    capIM.setMatrixAt(i, dummy.matrix);
    const tb = new CANNON.Body({ mass: 0, material: staticMaterial, shape: new CANNON.Cylinder(0.45 * sc, 0.65 * sc, 4.2 * sc, 6) });
    tb.position.set(tx, 2.1 * sc, tz);
    tb.userData = { isMap: true, surface: 'ice' };
    world.addBody(tb);
    b.mapBodies.push(tb);
  }
  trunksIM.instanceMatrix.needsUpdate = pineIM.instanceMatrix.needsUpdate = capIM.instanceMatrix.needsUpdate = true;
  b.mapGroup.add(trunksIM, pineIM, capIM);

  // 8. Towering Snow-Capped Alpine Mountain Ring + Snowy Perimeter Walls (±575)
  const mtnMat = new THREE.MeshLambertMaterial({ color: 0xe2eef8 });
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    const dist = 650 + (i % 3) * 45;
    const h = 155 + (i % 4) * 42;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(115, h, 5), mtnMat);
    peak.position.set(Math.cos(ang) * dist, h * 0.48, Math.sin(ang) * dist);
    peak.rotation.y = i * 0.7;
    b.mapGroup.add(peak);
  }
  b.addBox(0, 9, -575, 1160, 18, 4, deepIceMat, { castShadow: false });
  b.addBox(0, 9, 575, 1160, 18, 4, deepIceMat, { castShadow: false });
  b.addBox(-575, 9, 0, 4, 18, 1150, deepIceMat, { castShadow: false });
  b.addBox(575, 9, 0, 4, 18, 1150, deepIceMat, { castShadow: false });

  // 9. Live Heavy Falling Snowstorm Particle Cloud (2,200 snowflakes in 1 draw call!)
  const snowCount = 2200;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 160;
    snowPos[i * 3 + 1] = Math.random() * 65;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 160;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPtsMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.42,
    transparent: true,
    opacity: 0.88,
    depthWrite: false
  });
  const snowPoints = new THREE.Points(snowGeo, snowPtsMat);
  snowPoints.frustumCulled = false;
  b.mapGroup.add(snowPoints);

  const starterProps = [
    ['npc_citizen', -18, 1.2, 12], ['npc_citizen', 18, 1.2, 12],
    ['npc_citizen', -24, 1.2, -18], ['npc_citizen', 24, 1.2, -18],
    ['npc_citizen', 0, 1.2, -32], ['npc_citizen', 45, 1.2, 0],
    ['ent_skateboard', -8, 0.4, 38], ['ent_skateboard', 8, 0.4, 38],
    ['ent_car', 24, 1.0, 46],
    ['jump_pad', 0, 0.3, 0], ['jump_pad', -145, 0.3, 0]
  ];

  return {
    mapGroup: b.mapGroup,
    mapBodies: b.mapBodies,
    waterZone: { minX: 99999, maxX: 99999, minZ: 99999, maxZ: 99999, surfaceY: -999, floorY: -999 },
    waterMesh: null,
    isSlippery: true,
    snowPoints,
    fogColor: 0xdbeeff,
    fogDensity: 0.0022,
    spawnPos: new THREE.Vector3(0, 1.1, 48),
    starterProps
  };
}

export function buildMapById(mapId, scene, world, textures, staticMaterial) {
  switch (mapId) {
    case 'gm_flatgrass_mega': return buildFlatgrassMega(scene, world, textures, staticMaterial);
    case 'gm_backrooms': return buildBackrooms(scene, world, textures, staticMaterial);
    case 'gm_bigcity': return buildBigCity(scene, world, textures, staticMaterial);
    case 'gm_desert_canyon': return buildDesertCanyon(scene, world, textures, staticMaterial);
    case 'gm_neon_mall': return buildNeonMall(scene, world, textures, staticMaterial);
    case 'gm_tower_25': return buildTower25(scene, world, textures, staticMaterial);
    case 'gm_park': return buildThePark(scene, world, textures, staticMaterial);
    case 'gm_ice_skater': return buildIceSkater(scene, world, textures, staticMaterial);
    case 'gm_construct':
    default:
      return buildGmConstruct(scene, world, textures, staticMaterial);
  }
}
