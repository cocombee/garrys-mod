import * as THREE from 'three';
import * as CANNON from 'cannon-es';

/**
 * Builds an expanded 15x-area (~920x920 playable) Garry's Mod `gm_construct` City & Town:
 * - Preserves the iconic central `gm_construct` courtyard at (0, 0)
 * - Adds Downtown Skyscrapers, Elevated Highway Overpass, Industrial Warehouse & Container Yard,
 *   City Park & Stunt Arena, Gas Station & Apartments, Waterfront Canal & Observation Tower,
 *   Streetlights, Billboards, Trees, and 3D Skybox Megacity.
 */
export function buildGmConstruct(scene, world, textures, staticMaterial) {
  const mapGroup = new THREE.Group();
  mapGroup.name = 'gm_construct_city';
  scene.add(mapGroup);
  const mapBodies = [];

  const waterZone = {
    minX: 22,
    maxX: 46,
    minZ: -12,
    maxZ: 16,
    surfaceY: -0.35,
    floorY: -2.6
  };

  // Cache repeated materials so 200+ buildings share GPU shader states cleanly
  const matCache = new Map();
  function makeTexturedMaterial(baseTex, w, h, tileSize = 4, extra = {}) {
    const rx = Math.max(1, Math.round(w / tileSize));
    const ry = Math.max(1, Math.round(h / tileSize));
    const key = `${baseTex.uuid}_${rx}_${ry}_${extra.color ?? ''}_${extra.roughness ?? 0.85}`;
    if (matCache.has(key)) return matCache.get(key);

    const tex = baseTex.clone();
    tex.needsUpdate = true;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    const mat = new THREE.MeshLambertMaterial({
      map: tex,
      ...(extra.color !== undefined ? { color: extra.color } : {}),
      ...(extra.emissive !== undefined ? { emissive: extra.emissive } : {})
    });
    matCache.set(key, mat);
    return mat;
  }

  function addStaticBox(x, y, z, sx, sy, sz, mat, opts = {}) {
    const geo = new THREE.BoxGeometry(sx, sy, sz);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    if (opts.rx) mesh.rotation.x = opts.rx;
    if (opts.ry) mesh.rotation.y = opts.ry;
    if (opts.rz) mesh.rotation.z = opts.rz;
    mesh.castShadow = opts.castShadow ?? (Math.hypot(x, z) < 160);
    mesh.receiveShadow = opts.receiveShadow ?? true;
    mesh.userData.isMap = true;
    mesh.userData.surface = opts.surface || 'concrete';
    mapGroup.add(mesh);

    if (!opts.noPhysics) {
      // Thicken thin floor/ramp & wall colliders so high-speed players & skateboards never tunnel through!
      const isThinSurface = sy < 1.2 && Math.max(sx, sz) > 2.2;
      const physSy = isThinSurface ? Math.max(sy, 1.6) : sy;
      const physSx = (sx < 1.5 && sy > 2.5 && sz >= 6) ? 1.8 : sx;
      const physSz = (sz < 1.5 && sy > 2.5 && sx >= 6) ? 1.8 : sz;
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

  // ------------------------------------------------------------------
  // 1. EXPANDED 15,200x15,200 GRASS TERRAIN (25x BIGGER: ~14,800x14,800 PLAYABLE)
  // ------------------------------------------------------------------
  const grassMat = makeTexturedMaterial(textures.grass, 15200, 15200, 24, { roughness: 0.95, metalness: 0.0 });
  addStaticBox(0, -0.5, 0, 15200, 1, 15200, grassMat, {
    castShadow: false,
    surface: 'grass',
    noPhysics: true
  });
  // Physical ground slabs leaving cutout for sunken pool (x: 22..46, z: -12..16)
  addStaticBox(-3789, -1.5, 0, 7622, 3, 15200, grassMat, { castShadow: false, receiveShadow: false, surface: 'grass' });
  addStaticBox(3823, -1.5, 0, 7554, 3, 15200, grassMat, { castShadow: false, receiveShadow: false, surface: 'grass' });
  addStaticBox(34, -1.5, -3806, 24, 3, 7588, grassMat, { castShadow: false, receiveShadow: false, surface: 'grass' });
  addStaticBox(34, -1.5, 3808, 24, 3, 7584, grassMat, { castShadow: false, receiveShadow: false, surface: 'grass' });

  // ------------------------------------------------------------------
  // 2. CENTRAL CONCRETE PLAZA (x: -50..50, z: -50..50) + POOL CUTOUT
  // ------------------------------------------------------------------
  function addPlazaSlab(minX, maxX, minZ, maxZ, yTop = 0.05) {
    const sx = maxX - minX;
    const sz = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const mat = makeTexturedMaterial(textures.concreteFloor, sx, sz, 6);
    addStaticBox(cx, yTop - 0.25, cz, sx, 0.5, sz, mat, { castShadow: false, surface: 'concrete' });
  }
  addPlazaSlab(-50, 22, -50, 50);
  addPlazaSlab(46, 50, -50, 50);
  addPlazaSlab(22, 46, -50, -12);
  addPlazaSlab(22, 46, 16, 50);

  // Sunken Water Pool
  const poolFloorMat = makeTexturedMaterial(textures.concreteFloor, 24, 28, 6);
  addStaticBox(34, -2.85, 2, 24, 0.5, 28, poolFloorMat, { castShadow: false, surface: 'concrete' });
  const poolWallMat = makeTexturedMaterial(textures.concreteWall, 28, 3, 4);
  addStaticBox(21.75, -1.45, 2, 0.5, 2.7, 28, poolWallMat);
  addStaticBox(46.25, -1.45, 2, 0.5, 2.7, 28, poolWallMat);
  addStaticBox(34, -1.45, -12.25, 25, 2.7, 0.5, poolWallMat);
  addStaticBox(34, -1.45, 16.25, 25, 2.7, 0.5, poolWallMat);
  const rampMat = makeTexturedMaterial(textures.concreteFloor, 6, 11, 4);
  addStaticBox(27, -1.4, 11, 6, 0.4, 11.2, rampMat, { rx: 0.24 });

  const waterGeo = new THREE.PlaneGeometry(24, 28, 16, 16);
  const waterMat = new THREE.MeshStandardMaterial({
    map: textures.water,
    color: 0x5ab8d6,
    transparent: true,
    opacity: 0.72,
    roughness: 0.15,
    metalness: 0.1,
    side: THREE.DoubleSide
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(34, waterZone.surfaceY, 2);
  waterMesh.receiveShadow = true;
  waterMesh.userData.isWater = true;
  mapGroup.add(waterMesh);

  // ------------------------------------------------------------------
  // 3. CENTRAL GM_CONSTRUCT BUILDINGS (Spawn Building, Brick Garage, Twin Towers)
  // ------------------------------------------------------------------
  const cw8 = makeTexturedMaterial(textures.concreteWall, 8, 8, 5);
  const cw20 = makeTexturedMaterial(textures.concreteWall, 20, 8, 5);
  const cwRoof = makeTexturedMaterial(textures.concreteFloor, 44, 20, 6);
  const winMat = new THREE.MeshStandardMaterial({ map: textures.windowDark, roughness: 0.55, metalness: 0.12 });

  // Main Concrete Spawn Building
  addStaticBox(-2, 6.2, -34, 44, 0.8, 20, cwRoof);
  addStaticBox(-2, 6.95, -24.25, 44, 0.7, 0.5, cw20);
  addStaticBox(-2, 6.95, -43.75, 44, 0.7, 0.5, cw20);
  addStaticBox(-23.75, 6.95, -34, 0.5, 0.7, 19, cw20);
  addStaticBox(19.75, 6.95, -34, 0.5, 0.7, 19, cw20);
  for (const px of [-23, -10, 4, 19]) {
    addStaticBox(px, 3.0, -24.6, 1.4, 6.0, 1.4, cw8);
  }
  addStaticBox(-2, 3.0, -43.5, 44, 6.0, 1.0, cw20);

  // Dark Room
  const darkMat = new THREE.MeshStandardMaterial({ map: textures.darkWall, color: 0x0a0a0c, roughness: 0.95 });
  addStaticBox(-23.2, 3.0, -34, 0.8, 6.0, 18, darkMat);
  addStaticBox(-17, 3.0, -25.2, 12, 6.0, 0.8, cw8);
  addStaticBox(-10.8, 3.0, -39.5, 0.8, 6.0, 7.0, darkMat);
  addStaticBox(-10.8, 3.0, -27.2, 0.8, 6.0, 4.4, darkMat);
  addStaticBox(-10.8, 4.9, -32.7, 0.8, 2.2, 6.6, darkMat);
  addStaticBox(-17, 0.08, -34, 12, 0.1, 17, darkMat, { castShadow: false });

  // White Room
  const whiteMat = new THREE.MeshStandardMaterial({ map: textures.whiteTile, color: 0xffffff, emissive: 0x222428, roughness: 0.45 });
  addStaticBox(19.2, 3.0, -34, 0.8, 6.0, 18, cw8);
  addStaticBox(12, 3.0, -25.2, 14, 6.0, 0.8, cw8);
  addStaticBox(18.7, 3.0, -34, 0.2, 5.8, 17, whiteMat, { noPhysics: true });
  addStaticBox(12, 3.0, -42.9, 13.5, 5.8, 0.2, whiteMat, { noPhysics: true });
  addStaticBox(12, 0.08, -34, 13.5, 0.1, 17, whiteMat, { castShadow: false });
  addStaticBox(4.8, 3.0, -39.5, 0.8, 6.0, 7.0, whiteMat);
  addStaticBox(4.8, 3.0, -27.2, 0.8, 6.0, 4.4, whiteMat);
  addStaticBox(4.8, 4.9, -32.7, 0.8, 2.2, 6.6, whiteMat);

  // (PointLight removed for maximum WebGL FPS — whiteMat emissive lights the White Room cleanly!)

  addStaticBox(-5, 11.0, -37, 22, 8.8, 12, cw20);
  for (let wx = -13; wx <= 3; wx += 4) {
    addStaticBox(wx, 11.4, -30.92, 2.6, 3.4, 0.15, winMat, { noPhysics: true, castShadow: false });
  }
  const mainRampMat = makeTexturedMaterial(textures.concreteFloor, 5, 18, 4);
  addStaticBox(22.5, 3.25, -16, 4.8, 0.6, 17.5, mainRampMat, { rx: 0.38 });

  // Red Brick Garage
  const brickMat = makeTexturedMaterial(textures.brickRed, 16, 8, 5);
  const brickRoofMat = makeTexturedMaterial(textures.concreteFloor, 20, 30, 6);
  addStaticBox(-36, 6.4, 7, 20, 0.7, 30, brickRoofMat);
  addStaticBox(-45.5, 3.2, 7, 1.0, 6.4, 30, brickMat);
  addStaticBox(-36, 3.2, -7.5, 20, 6.4, 1.0, brickMat);
  addStaticBox(-36, 3.2, 21.5, 20, 6.4, 1.0, brickMat);
  addStaticBox(-26.5, 3.2, -4.5, 1.0, 6.4, 5.5, brickMat);
  addStaticBox(-26.5, 3.2, 7.0, 1.0, 6.4, 5.0, brickMat);
  addStaticBox(-26.5, 3.2, 18.5, 1.0, 6.4, 5.5, brickMat);
  addStaticBox(-26.5, 5.2, 1.2, 1.0, 2.4, 7.0, brickMat);
  addStaticBox(-26.5, 5.2, 12.8, 1.0, 2.4, 7.0, brickMat);
  addStaticBox(-25.92, 5.3, 1.2, 0.15, 1.4, 3.2, winMat, { noPhysics: true });
  addStaticBox(-25.92, 5.3, 12.8, 0.15, 1.4, 3.2, winMat, { noPhysics: true });
  // (Garage PointLight removed for maximum WebGL FPS)
  addStaticBox(-30.5, 3.2, 28, 4.5, 0.5, 15.5, mainRampMat, { rx: -0.43 });

  // Shared Building Helpers (batched window InstancedMesh cuts ~1,800 draw calls down to 1!)
  const winInstances = [];
  function addWindowStrip(x, y, z, sx, sy, sz) {
    winInstances.push({ x, y, z, sx, sy, sz });
  }
  function buildTower(x, z, w, d, h, tex = textures.concreteWall, hasRoofProps = true) {
    const bodyMat = makeTexturedMaterial(tex, w, h, 8);
    addStaticBox(x, h / 2, z, w, h, d, bodyMat);
    for (let y = 5; y < h - 3; y += 5.5) {
      addWindowStrip(x, y, z + d / 2 + 0.08, w - 2.4, 2.2, 0.15);
      addWindowStrip(x, y, z - d / 2 - 0.08, w - 2.4, 2.2, 0.15);
      addWindowStrip(x + w / 2 + 0.08, y, z, 0.15, 2.2, d - 2.4);
      addWindowStrip(x - w / 2 - 0.08, y, z, 0.15, 2.2, d - 2.4);
    }
    addStaticBox(x, h + 0.35, z, w + 0.8, 0.7, d + 0.8, cw8, { castShadow: false });
    if (hasRoofProps) {
      const hvacMat = makeTexturedMaterial(textures.metalPlate, 4, 2, 2);
      addStaticBox(x - w * 0.2, h + 1.5, z - d * 0.15, 3.2, 1.6, 2.4, hvacMat, { castShadow: false, noPhysics: true });
    }
  }

  function buildWalkableShop(x, z, w, d, h, wallTex, hasRamp = false) {
    const wallMat = makeTexturedMaterial(wallTex, w, h, 5);
    const roofMat = makeTexturedMaterial(textures.concreteFloor, w, d, 6);
    // Open front + hollow interior room!
    addStaticBox(x, h, z, w, 0.6, d, roofMat);
    addStaticBox(x, h / 2, z - d / 2 + 0.4, w, h, 0.8, wallMat); // Back
    addStaticBox(x - w / 2 + 0.4, h / 2, z, 0.8, h, d, wallMat); // Left
    addStaticBox(x + w / 2 - 0.4, h / 2, z, 0.8, h, d, wallMat); // Right
    // Front pillars & doorway header
    addStaticBox(x - w * 0.32, h / 2, z + d / 2 - 0.4, w * 0.34, h, 0.8, wallMat);
    addStaticBox(x + w * 0.32, h / 2, z + d / 2 - 0.4, w * 0.34, h, 0.8, wallMat);
    addStaticBox(x, h - 1.0, z + d / 2 - 0.4, w * 0.34, 2.0, 0.8, wallMat);
    // Windows
    addStaticBox(x - w * 0.32, h * 0.55, z + d / 2 + 0.05, w * 0.22, h * 0.38, 0.1, winMat, { noPhysics: true, castShadow: false });
    addStaticBox(x + w * 0.32, h * 0.55, z + d / 2 + 0.05, w * 0.22, h * 0.38, 0.1, winMat, { noPhysics: true, castShadow: false });
    if (hasRamp) {
      const yTop = h + 0.3;
      const run = Math.max(h * 2.2, d * 0.72);
      const rampLen = Math.hypot(run, yTop);
      const angle = Math.atan2(yTop, run);
      const rampX = x + w / 2 + 2.1;
      const zTop = z - d / 2 + 2.4;
      const zCenter = zTop + run / 2;
      // Flush top landing pad connecting ramp to roof edge
      addStaticBox(rampX, h, zTop - 1.2, 4.2, 0.6, 2.6, roofMat);
      // Exact ground-to-roof walkable ramp (zero floating lip or overhang)
      addStaticBox(rampX, yTop / 2 - 0.26, zCenter, 4.2, 0.6, rampLen, mainRampMat, { rx: angle });
    }
  }

  // Original Twin Towers
  buildTower(-40, -40, 15, 15, 34);
  buildTower(36, -40, 15, 15, 42);

  // ------------------------------------------------------------------
  // 4. CITY ROAD NETWORK & CONCRETE CITY BLOCKS (920 x 920 Town)
  // ------------------------------------------------------------------
  function addRoadStrip(x, z, sx, sz, rotated = false) {
    const tex = textures.asphaltRoad.clone();
    tex.needsUpdate = true;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (rotated) {
      tex.center.set(0.5, 0.5);
      tex.rotation = Math.PI / 2;
      tex.repeat.set(1, Math.max(1, Math.round(sx / 16)));
    } else {
      tex.repeat.set(1, Math.max(1, Math.round(sz / 16)));
    }
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0.02 });
    addStaticBox(x, 0.02, z, sx, 0.06, sz, mat, { noPhysics: true, castShadow: false, surface: 'concrete' });
  }

  // Ring Boulevard around Central Plaza + Radial Avenues + Outer Grid Avenues
  addRoadStrip(0, -68, 860, 16, true);
  addRoadStrip(0, 68, 860, 16, true);
  addRoadStrip(-68, 0, 16, 860, false);
  addRoadStrip(68, 0, 16, 860, false);

  addRoadStrip(0, -210, 860, 16, true);
  addRoadStrip(0, 210, 860, 16, true);
  addRoadStrip(0, -350, 860, 16, true);
  addRoadStrip(0, 350, 860, 16, true);

  addRoadStrip(-210, 0, 16, 860, false);
  addRoadStrip(210, 0, 16, 860, false);
  addRoadStrip(-350, 0, 16, 860, false);
  addRoadStrip(350, 0, 16, 860, false);

  // Concrete sidewalk bases under main city blocks
  for (const bx of [-280, -140, 0, 140, 280]) {
    for (const bz of [-280, -140, 140, 280]) {
      if (Math.abs(bx) < 60 && Math.abs(bz) < 60) continue;
      if (bx === 0 && bz === 140) continue; // Keep City Park grassy!
      addPlazaSlab(bx - 54, bx + 54, bz - 54, bz + 54, 0.05);
    }
  }
  for (const bx of [-280, -140, 140, 280]) {
    addPlazaSlab(bx - 54, bx + 54, -54, 54, 0.05);
  }

  // ------------------------------------------------------------------
  // 5. DISTRICT 1: DOWNTOWN SKYSCRAPER METROPOLIS (North & NE)
  // ------------------------------------------------------------------
  const downtownTowers = [
    [-160, -118, 24, 24, 56, textures.slateFacade],
    [-118, -162, 22, 26, 68, textures.concreteWall],
    [-162, -165, 24, 22, 44, textures.tanBrick],
    [-16, -125, 26, 22, 74, textures.slateFacade],
    [26, -128, 24, 24, 86, textures.concreteWall],
    [118, -124, 26, 24, 62, textures.brickRed],
    [164, -124, 24, 26, 92, textures.slateFacade],
    [140, -168, 28, 22, 50, textures.tanBrick],
    [-295, -124, 26, 24, 54, textures.concreteWall],
    [-255, -168, 24, 24, 70, textures.slateFacade],
    [255, -125, 26, 26, 78, textures.concreteWall],
    [305, -155, 26, 28, 64, textures.slateFacade],
    [-150, -260, 28, 26, 82, textures.slateFacade],
    [-112, -305, 24, 24, 52, textures.brickRed],
    [-20, -265, 30, 28, 96, textures.concreteWall],
    [32, -295, 26, 26, 72, textures.slateFacade],
    [125, -265, 26, 24, 88, textures.slateFacade],
    [168, -302, 24, 24, 58, textures.tanBrick],
    [-280, -275, 28, 26, 66, textures.concreteWall],
    [280, -275, 28, 26, 76, textures.slateFacade],
    [-140, -400, 28, 24, 60, textures.tanBrick],
    [0, -405, 32, 26, 84, textures.slateFacade],
    [145, -400, 28, 24, 66, textures.concreteWall]
  ];
  for (const [x, z, w, d, h, tex] of downtownTowers) {
    buildTower(x, z, w, d, h, tex, true);
  }

  // ------------------------------------------------------------------
  // 6. ELEVATED HIGHWAY OVERPASS + RAMPS (Spanning East-West at z = -92)
  // ------------------------------------------------------------------
  const bridgeMat = makeTexturedMaterial(textures.concreteFloor, 40, 14, 6);
  addStaticBox(0, 8.6, -92, 420, 0.9, 14, bridgeMat);
  // Guardrails
  addStaticBox(0, 9.55, -85.3, 420, 1.0, 0.6, cw20);
  addStaticBox(0, 9.55, -98.7, 420, 1.0, 0.6, cw20);
  // Bridge support pillars
  for (let px = -190; px <= 190; px += 48) {
    addStaticBox(px, 4.2, -92, 3.2, 8.4, 3.2, cw8);
  }
  // Long West & East On-Ramps up to the Highway
  const hRampMat = makeTexturedMaterial(textures.concreteFloor, 12, 32, 5);
  addStaticBox(-226, 4.3, -92, 34, 0.8, 13.6, hRampMat, { rz: 0.255 });
  addStaticBox(226, 4.3, -92, 34, 0.8, 13.6, hRampMat, { rz: -0.255 });

  // ------------------------------------------------------------------
  // 7. DISTRICT 2: INDUSTRIAL WAREHOUSES & CARGO CONTAINER MAZE (West)
  // ------------------------------------------------------------------
  buildWalkableShop(-135, -18, 28, 22, 8, textures.brickRed, true);
  buildWalkableShop(-135, 22, 26, 20, 7.5, textures.metalPlate, true);
  buildWalkableShop(-275, -22, 34, 24, 9, textures.brickRed, true);
  buildWalkableShop(-275, 24, 30, 22, 8, textures.concreteWall, false);

  // Factory Smokestacks
  const stackMat = makeTexturedMaterial(textures.brickRed, 6, 36, 5);
  addStaticBox(-175, 19, -35, 5, 38, 5, stackMat);
  addStaticBox(-175, 16, -15, 4.5, 32, 4.5, stackMat);
  addStaticBox(-320, 21, -20, 5.5, 42, 5.5, stackMat);

  // Cargo Container Yard (x: -185..-105, z: 105..185)
  const contColors = [0x2c5282, 0x9b2c2c, 0x2f855a, 0xb7791f, 0x4a5568];
  const containerSpecs = [
    [-125, 2.2, 120, 10, 4.4, 4.2, 0], [-140, 2.2, 120, 10, 4.4, 4.2, 1],
    [-158, 2.2, 122, 10, 4.4, 4.2, 2], [-132, 6.6, 120, 10, 4.4, 4.2, 3],
    [-125, 2.2, 145, 10, 4.4, 4.2, 4], [-145, 2.2, 145, 10, 4.4, 4.2, 0],
    [-165, 2.2, 145, 10, 4.4, 4.2, 1], [-155, 6.6, 145, 10, 4.4, 4.2, 2],
    [-128, 2.2, 170, 10, 4.4, 4.2, 3], [-150, 2.2, 170, 10, 4.4, 4.2, 4],
    [-172, 2.2, 170, 10, 4.4, 4.2, 0], [-140, 6.6, 170, 10, 4.4, 4.2, 1]
  ];
  for (const [cx, cy, cz, sx, sy, sz, ci] of containerSpecs) {
    const cMat = makeTexturedMaterial(textures.metalPlate, sx, sy, 4, { color: contColors[ci], metalness: 0.45, roughness: 0.55 });
    addStaticBox(cx, cy, cz, sx, sy, sz, cMat);
  }
  // Container yard access ramps (exact flush ground-to-container-top)
  addStaticBox(-114.5, 2.0, 120, 11.2, 0.5, 4.2, mainRampMat, { rz: 0.4 });
  addStaticBox(-142, 4.2, 158, 4.2, 0.5, 12.2, mainRampMat, { rx: 0.38 });

  // ------------------------------------------------------------------
  // 8. DISTRICT 3: CITY PARK, SHOPS, GAS STATION & APARTMENTS (South)
  // ------------------------------------------------------------------
  // Central City Park (x: -54..54, z: 95..185) — Fountain + Trees + Benches
  addPlazaSlab(-14, 14, 126, 154, 0.18);
  addStaticBox(0, 0.7, 140, 16, 1.0, 16, cw8);
  const ftnWater = new THREE.Mesh(
    new THREE.BoxGeometry(13.5, 0.3, 13.5),
    new THREE.MeshStandardMaterial({ map: textures.water, color: 0x5ab8d6, transparent: true, opacity: 0.78 })
  );
  ftnWater.position.set(0, 1.15, 140);
  mapGroup.add(ftnWater);
  addStaticBox(0, 2.5, 140, 2.4, 3.6, 2.4, cw8);

  // Stylized Source Trees around Park & City Perimeter
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b6e38, roughness: 0.88 });
  function addTree(tx, tz, scale = 1) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.45 * scale, 3.8 * scale, 7), trunkMat);
    trunk.position.set(tx, 1.9 * scale, tz);
    trunk.castShadow = false;
    const crown1 = new THREE.Mesh(new THREE.ConeGeometry(2.4 * scale, 4.2 * scale, 7), leafMat);
    crown1.position.set(tx, 4.6 * scale, tz);
    const crown2 = new THREE.Mesh(new THREE.ConeGeometry(1.8 * scale, 3.4 * scale, 7), leafMat);
    crown2.position.set(tx, 6.6 * scale, tz);
    mapGroup.add(trunk, crown1, crown2);
    const body = new CANNON.Body({ mass: 0, material: staticMaterial, shape: new CANNON.Cylinder(0.45 * scale, 0.45 * scale, 4 * scale, 6) });
    body.position.set(tx, 2 * scale, tz);
    world.addBody(body);
    mapBodies.push(body);
  }
  const treeSpots = [
    [-42, 108], [-24, 110], [24, 110], [42, 108],
    [-44, 140], [44, 140], [-42, 172], [-24, 174],
    [24, 174], [42, 172], [-95, 290], [95, 290],
    [-395, -240], [-395, 120], [395, -240], [395, 140],
    [-250, 410], [0, 410], [250, 410]
  ];
  for (const [tx, tz] of treeSpots) {
    addTree(tx, tz, 1.15);
  }

  // Gas Station (x: 135, z: 135)
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  addStaticBox(135, 5.2, 132, 22, 0.8, 14, canopyMat);
  for (const px of [126, 144]) {
    for (const pz of [127, 137]) {
      addStaticBox(px, 2.6, pz, 0.7, 5.2, 0.7, cw8);
    }
  }
  // Fuel pump islands
  addStaticBox(135, 1.1, 132, 2.2, 2.0, 1.2, canopyMat);
  addStaticBox(141, 1.1, 132, 2.2, 2.0, 1.2, canopyMat);
  buildWalkableShop(135, 152, 20, 12, 5.2, textures.tanBrick, false);

  // South Town Apartment Blocks & Shops (z = 245..410)
  const southBlocks = [
    [-280, 265, 24, 18, 14, textures.brickRed],
    [-245, 290, 20, 18, 18, textures.tanBrick],
    [-140, 265, 24, 20, 22, textures.brickRed],
    [-110, 305, 20, 18, 16, textures.concreteWall],
    [-25, 265, 24, 20, 24, textures.tanBrick],
    [25, 270, 24, 20, 20, textures.brickRed],
    [130, 265, 26, 20, 26, textures.concreteWall],
    [165, 305, 22, 18, 18, textures.tanBrick],
    [275, 265, 26, 20, 22, textures.brickRed],
    [-285, 395, 26, 20, 20, textures.tanBrick],
    [-145, 395, 26, 20, 28, textures.concreteWall],
    [0, 395, 28, 22, 32, textures.brickRed],
    [145, 395, 26, 20, 24, textures.tanBrick],
    [285, 395, 26, 20, 26, textures.concreteWall]
  ];
  for (const [x, z, w, d, h, tex] of southBlocks) {
    buildTower(x, z, w, d, h, tex, true);
  }
  // Walk-in corner shops & stunt ramps in South Arena
  buildWalkableShop(-45, 315, 18, 16, 5.5, textures.brickRed, true);
  buildWalkableShop(45, 315, 18, 16, 5.5, textures.tanBrick, true);
  // Stunt Ramps at South Park Plaza
  addStaticBox(-165, 1.8, 308, 10, 0.6, 16, mainRampMat, { rx: 0.28 });
  addStaticBox(-165, 1.8, 336, 10, 0.6, 16, mainRampMat, { rx: -0.28 });

  // ------------------------------------------------------------------
  // 9. DISTRICT 4: EAST WATERFRONT CANAL, BRIDGES & OBSERVATION TOWER
  // ------------------------------------------------------------------
  const canalWater = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 420),
    new THREE.MeshStandardMaterial({ map: textures.water, color: 0x4ca6c9, transparent: true, opacity: 0.78, roughness: 0.15 })
  );
  canalWater.rotation.x = -Math.PI / 2;
  canalWater.position.set(275, -0.3, 0);
  mapGroup.add(canalWater);
  // Canal concrete walls
  addStaticBox(254, 0.25, 0, 2, 1.2, 420, cw20);
  addStaticBox(296, 0.25, 0, 2, 1.2, 420, cw20);
  // Two Bridges over the East Canal (at z = 0 and z = -140)
  for (const bz of [0, -140]) {
    addStaticBox(275, 2.8, bz, 48, 0.8, 14, bridgeMat);
    addStaticBox(244, 1.4, bz, 16, 0.6, 14, mainRampMat, { rz: 0.18 });
    addStaticBox(306, 1.4, bz, 16, 0.6, 14, mainRampMat, { rz: -0.18 });
  }
  // Harbor Warehouses & 58m Lighthouse/Observation Tower
  buildWalkableShop(140, -18, 26, 20, 7.5, textures.metalPlate, true);
  buildWalkableShop(140, 22, 24, 18, 6.8, textures.concreteWall, false);
  buildTower(365, 45, 14, 14, 58, textures.concreteWall, true);
  // (Beacon PointLight removed for maximum WebGL FPS)

  // ------------------------------------------------------------------
  // 10. STREETLIGHTS & GMOD BILLBOARDS ALONG MAIN AVENUES
  // ------------------------------------------------------------------
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.6, roughness: 0.4 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  function addStreetlight(lx, lz, dirX = 1) {
    addStaticBox(lx, 3.8, lz, 0.28, 7.6, 0.28, poleMat, { castShadow: false });
    addStaticBox(lx + dirX * 1.1, 7.5, lz, 2.2, 0.22, 0.28, poleMat, { noPhysics: true, castShadow: false });
    addStaticBox(lx + dirX * 1.8, 7.35, lz, 0.7, 0.14, 0.4, bulbMat, { noPhysics: true, castShadow: false });
  }
  for (let p = -310; p <= 310; p += 75) {
    if (Math.abs(p) < 60) continue;
    addStreetlight(-10, p, 1);
    addStreetlight(10, p, -1);
    addStreetlight(p, -78, 0);
    addStreetlight(p, 78, 0);
  }

  function addBillboard(bx, bz, ry, title, subtitle, bgHex) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 240);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 118);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 24px Consolas, monospace';
    ctx.fillText(subtitle, 256, 172);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const boardMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
    addStaticBox(bx, 6.5, bz, 12, 6, 0.6, boardMat, { ry, castShadow: false });
    addStaticBox(bx, 2.0, bz, 0.7, 4, 0.7, poleMat, { ry, castShadow: false });
  }
  addBillboard(-58, 84, 0, 'GM_CONSTRUCT CITY', 'MEGA SANDBOX · 3000x3000 WORLD', '#1d4ed8');
  addBillboard(86, -58, -Math.PI / 2, 'NEXTBOT DANGER ZONE', '2X SPEED · CHASE 21.2 m/s', '#991b1b');
  addBillboard(-86, -58, Math.PI / 2, 'INDUSTRIAL SECTOR', 'WAREHOUSES & CARGO YARD', '#78350f');
  addBillboard(58, 84, 0, 'WATERFRONT CANAL', 'OBSERVATION TOWER EAST ->', '#0f766e');

  // ------------------------------------------------------------------
  // 11. 10x OUTER MEGA-WORLD: EXPRESSWAYS & 8 NEW PLAYABLE DISTRICTS (±460..±1480)
  // ------------------------------------------------------------------
  // Cross-World Expressways (North-South & East-West) + Outer Ring Highway (±880)
  addRoadStrip(0, -920, 22, 1020, false);
  addRoadStrip(0, 920, 22, 1020, false);
  addRoadStrip(-920, 0, 1020, 22, true);
  addRoadStrip(920, 0, 1020, 22, true);
  addRoadStrip(0, -880, 2720, 20, true);
  addRoadStrip(0, 880, 2720, 20, true);
  addRoadStrip(-880, 0, 20, 2720, false);
  addRoadStrip(880, 0, 20, 2720, false);

  // Outer District Highway Billboards
  addBillboard(-480, -32, Math.PI / 2, 'MILITARY BASE', 'BUNKERS · RADAR · HELIPAD', '#365314');
  addBillboard(480, 32, -Math.PI / 2, 'MEGA HARBOR PORT', 'CARGO SHIPS · GANTRY CRANES', '#0369a1');
  addBillboard(32, -480, 0, 'SUPERTALL CORE & AIRPORT', 'SKYBRIDGES NORTH · RUNWAY NW', '#1e3a8a');
  addBillboard(-32, 480, Math.PI, 'SUBURBS · STUNT PARK · PYRAMID', 'MALL SOUTH · RACETRACK SW · DESERT SE', '#9a3412');

  // --- OUTER DISTRICT A (NW): INTERNATIONAL AIRPORT & RUNWAY (x: -1360..-560, z: -1360..-560) ---
  addPlazaSlab(-1360, -560, -1360, -560, 0.04);
  const runwayMat = makeTexturedMaterial(textures.asphaltRoad, 46, 680, 18);
  addStaticBox(-1140, 0.07, -980, 46, 0.08, 680, runwayMat, { noPhysics: true, castShadow: false });
  const stripeWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  for (let rz = -1280; rz <= -680; rz += 44) {
    addStaticBox(-1140, 0.12, rz, 2.2, 0.04, 22, stripeWhite, { noPhysics: true, castShadow: false });
  }
  // Airport Control Tower (68m tall)
  buildTower(-960, -980, 18, 18, 56, textures.concreteWall, false);
  const glassCabMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.5, transparent: true, opacity: 0.78 });
  addStaticBox(-960, 61, -980, 26, 9, 26, glassCabMat);
  addStaticBox(-960, 66.2, -980, 28, 1.4, 28, cw8);
  // 3 Giant Walk-in Aircraft Hangars
  buildWalkableShop(-760, -740, 74, 52, 18, textures.metalPlate, true);
  buildWalkableShop(-760, -960, 74, 52, 18, textures.metalPlate, true);
  buildWalkableShop(-760, -1180, 74, 52, 18, textures.concreteWall, true);
  // 2 Climbable Parked Jumbo Jets
  const jetMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.3 });
  const jetBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4, metalness: 0.2 });
  for (const jz of [-820, -1100]) {
    addStaticBox(-1040, 4.2, jz, 10, 8.4, 58, jetMat); // Fuselage
    addStaticBox(-1040, 3.2, jz + 2, 62, 1.4, 12, jetMat); // Wings
    addStaticBox(-1040, 11.5, jz - 24, 1.6, 12, 12, jetBlue); // Tail fin
    addStaticBox(-1040, 5.2, jz - 25, 22, 1.0, 7, jetMat); // Tailplane
  }

  // --- OUTER DISTRICT B (NORTH): SUPERTALL FINANCIAL CORE & SKYBRIDGES (x: -440..440, z: -1380..-560) ---
  addPlazaSlab(-440, 440, -1380, -560, 0.05);
  const supertalls = [
    [-320, -680, 42, 42, 118, textures.slateFacade],
    [-160, -700, 44, 44, 146, textures.concreteWall],
    [160, -700, 44, 44, 152, textures.slateFacade],
    [320, -680, 42, 42, 124, textures.tanBrick],
    [-260, -1040, 48, 46, 165, textures.slateFacade],
    [0, -1120, 56, 56, 188, textures.concreteWall],
    [260, -1040, 48, 46, 160, textures.slateFacade],
    [-340, -1260, 40, 40, 110, textures.brickRed],
    [340, -1260, 40, 40, 115, textures.tanBrick]
  ];
  for (const [x, z, w, d, h, tex] of supertalls) {
    buildTower(x, z, w, d, h, tex, true);
  }
  // Dramatic High-Altitude Skybridges connecting the Twin Supertalls (at y = 78 & y = 115)
  addStaticBox(0, 78, -700, 280, 3.2, 14, bridgeMat);
  addStaticBox(0, 81, -693.4, 280, 3.0, 0.6, glassCabMat);
  addStaticBox(0, 81, -706.6, 280, 3.0, 0.6, glassCabMat);
  addStaticBox(0, 115, -1040, 480, 3.2, 14, bridgeMat);

  // --- OUTER DISTRICT C (NE): MEGA FOOTBALL STADIUM & GRANDSTANDS (x: 620..1340, z: -1340..-620) ---
  const turfMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.9 });
  addStaticBox(980, 0.08, -980, 220, 0.12, 300, turfMat, { noPhysics: true, castShadow: false });
  for (let yz = -1100; yz <= -860; yz += 30) {
    addStaticBox(980, 0.16, yz, 210, 0.04, 1.4, stripeWhite, { noPhysics: true, castShadow: false });
  }
  // 4 Stepped Climbable Stadium Grandstands
  for (let tier = 0; tier < 6; tier++) {
    const h = 4.5 + tier * 4.5;
    const offset = 124 + tier * 11;
    addStaticBox(980 - offset, h / 2, -980, 12, h, 310, cw20);
    addStaticBox(980 + offset, h / 2, -980, 12, h, 310, cw20);
    const zOff = 164 + tier * 11;
    addStaticBox(980, h / 2, -980 - zOff, 240, h, 12, cw20);
    addStaticBox(980, h / 2, -980 + zOff, 240, h, 12, cw20);
  }
  // 4 Towering Stadium Floodlight Pylons
  for (const [fx, fz] of [[800, -780], [1160, -780], [800, -1180], [1160, -1180]]) {
    addStaticBox(fx, 34, fz, 4, 68, 4, poleMat);
    addStaticBox(fx, 69, fz, 18, 7, 3, bulbMat, { noPhysics: true, castShadow: false });
  }

  // --- OUTER DISTRICT D (WEST): MILITARY BASE & FIRING RANGE (x: -1380..-560, z: -420..420) ---
  addPlazaSlab(-1380, -560, -420, 420, 0.05);
  const milMat = new THREE.MeshStandardMaterial({ color: 0x4b5320, roughness: 0.82 });
  const milDark = new THREE.MeshStandardMaterial({ color: 0x2d3319, roughness: 0.78 });
  // Perimeter Watchtowers
  for (const [wx, wz] of [[-580, -390], [-580, 390], [-1350, -390], [-1350, 390]]) {
    addStaticBox(wx, 12, wz, 8, 24, 8, cw8);
    addStaticBox(wx, 26, wz, 14, 4, 14, milMat);
  }
  // Walk-in Concrete Military Bunkers & Barracks
  buildWalkableShop(-760, -210, 62, 34, 9, textures.concreteWall, true);
  buildWalkableShop(-760, 210, 62, 34, 9, textures.concreteWall, true);
  buildWalkableShop(-1120, -220, 70, 38, 11, textures.metalPlate, true);
  // Giant Radar Dish Tower
  addStaticBox(-1240, 22, 0, 14, 44, 14, cw8);
  addStaticBox(-1240, 48, 0, 34, 24, 3, jetMat, { rx: -0.35 });
  // Armored Tanks parked on the base apron
  for (const tz of [-110, 110, 240]) {
    addStaticBox(-1040, 1.8, tz, 14, 3.6, 8, milMat);
    addStaticBox(-1040, 4.4, tz, 7, 2.2, 6, milDark);
    addStaticBox(-1031, 4.6, tz, 11, 0.9, 0.9, milDark);
  }
  // Military Helipad
  addStaticBox(-980, 0.14, 0, 48, 0.12, 48, cw8, { noPhysics: true, castShadow: false });
  addStaticBox(-980, 0.22, 0, 4, 0.04, 24, stripeWhite, { noPhysics: true, castShadow: false });
  addStaticBox(-966, 0.22, 0, 4, 0.04, 24, stripeWhite, { noPhysics: true, castShadow: false });
  addStaticBox(-994, 0.22, 0, 4, 0.04, 24, stripeWhite, { noPhysics: true, castShadow: false });

  // --- OUTER DISTRICT E (EAST): MEGA HARBOR PORT, CARGO SHIPS & SUSPENSION BRIDGE (x: 560..1420, z: -440..440) ---
  const harborWater = new THREE.Mesh(
    new THREE.PlaneGeometry(780, 880),
    new THREE.MeshStandardMaterial({ map: textures.water, color: 0x1d6f96, transparent: true, opacity: 0.82, roughness: 0.14 })
  );
  harborWater.rotation.x = -Math.PI / 2;
  harborWater.position.set(1030, -0.25, 0);
  mapGroup.add(harborWater);
  // Concrete Shipping Piers extending into the bay
  for (const pz of [-260, 260]) {
    addStaticBox(860, 1.2, pz, 460, 2.4, 54, cw20);
  }
  // 4 Giant Red/Yellow Gantry Cranes along the piers
  const craneRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5, metalness: 0.35 });
  const craneYel = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5, metalness: 0.3 });
  for (const [cx, cz] of [[760, -245], [960, -245], [760, 245], [960, 245]]) {
    addStaticBox(cx - 10, 22, cz, 3.2, 44, 3.2, craneRed);
    addStaticBox(cx + 10, 22, cz, 3.2, 44, 3.2, craneRed);
    addStaticBox(cx, 44, cz + (cz < 0 ? 16 : -16), 28, 3.6, 56, craneYel);
  }
  // 2 Giant Docked Cargo Ships with stacked containers
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.7 });
  for (const sz of [-150, 150]) {
    addStaticBox(1140, 5, sz, 180, 10, 38, hullMat);
    addStaticBox(1210, 17, sz, 24, 16, 32, jetMat); // Ship bridge
    for (let k = 0; k < 5; k++) {
      const cMat = makeTexturedMaterial(textures.metalPlate, 20, 8, 4, { color: contColors[k % contColors.length], metalness: 0.4, roughness: 0.55 });
      addStaticBox(1070 + k * 24, 14, sz, 20, 8, 30, cMat);
    }
  }
  // Towering Suspension Bridge spanning the Harbor along z = 0!
  addStaticBox(960, 14, 0, 760, 1.6, 20, bridgeMat);
  addStaticBox(536.5, 6.8, 0, 88, 1.4, 20, hRampMat, { rz: 0.162 });
  addStaticBox(1383.5, 6.8, 0, 88, 1.4, 20, hRampMat, { rz: -0.162 });
  for (const tx of [780, 1140]) {
    addStaticBox(tx, 46, -11, 5, 92, 5, craneRed);
    addStaticBox(tx, 46, 11, 5, 92, 5, craneRed);
    addStaticBox(tx, 84, 0, 5, 5, 27, craneRed);
    addStaticBox(tx, 48, 0, 4, 4, 24, craneRed);
  }

  // --- OUTER DISTRICT F (SW): GIANT STUNT PARK & OVAL RACETRACK (x: -1360..-560, z: 560..1360) ---
  addPlazaSlab(-1360, -560, 560, 1360, 0.05);
  // Oval Racetrack straightaways + turns
  addRoadStrip(-960, 680, 580, 34, true);
  addRoadStrip(-960, 1240, 580, 34, true);
  addRoadStrip(-1260, 960, 34, 580, false);
  addRoadStrip(-660, 960, 34, 580, false);
  // Mega Stunt Jump Ramps & Sky Platforms in the Center of the Track (flush ground-to-deck!)
  const stuntMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
  const stuntBlue = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.45 });
  addStaticBox(-960, 18, 960, 76, 1.4, 44, stuntBlue); // High Landing Deck (top = 18.7)
  addStaticBox(-1026, 8.8, 960, 59.2, 1.2, 24, stuntMat, { rz: 0.322 });
  addStaticBox(-894, 8.8, 960, 59.2, 1.2, 24, stuntMat, { rz: -0.322 });
  addStaticBox(-960, 8.8, 910, 24, 1.2, 59.2, stuntMat, { rx: 0.322 });
  addStaticBox(-960, 8.8, 1010, 24, 1.2, 59.2, stuntMat, { rx: -0.322 });
  // Stunt Loop Arches
  for (let i = 0; i < 4; i++) {
    addStaticBox(-1140 + i * 120, 26, 760, 6, 52, 6, craneYel);
    addStaticBox(-1140 + i * 120, 52, 760, 48, 4, 6, craneYel);
  }

  // --- OUTER DISTRICT G (SOUTH): SUBURBAN NEIGHBORHOOD & MEGA MALL (x: -440..440, z: 560..1380) ---
  addPlazaSlab(-440, 440, 560, 1380, 0.05);
  // Giant Walk-in Suburban Shopping Mall (x: 0, z: 720)
  buildWalkableShop(0, 720, 160, 86, 16, textures.tanBrick, true);
  addBillboard(0, 768, 0, 'GM_MEGA MALL', 'OPEN 24/7 · FOOD COURT & ROOFTOP', '#7c2d12');
  // Suburban Houses (24 colorful homes arranged in neat neighborhood streets)
  const houseColors = [0xd97706, 0x2563eb, 0x059669, 0xdc2626, 0x7c3aed, 0xca8a04];
  let hIdx = 0;
  for (const hx of [-360, -240, -120, 120, 240, 360]) {
    for (const hz of [980, 1100, 1220, 1320]) {
      const hMat = new THREE.MeshStandardMaterial({ color: houseColors[hIdx++ % houseColors.length], roughness: 0.8 });
      addStaticBox(hx, 4.5, hz, 22, 9, 18, hMat);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(16, 6.5, 4), brickMat);
      roof.position.set(hx, 12.2, hz);
      roof.rotation.y = Math.PI / 4;
      mapGroup.add(roof);
      const rBody = new CANNON.Body({ mass: 0, material: staticMaterial, shape: new CANNON.Box(new CANNON.Vec3(11.5, 3.0, 9.5)) });
      rBody.position.set(hx, 11.8, hz);
      rBody.userData = { isMap: true, surface: 'concrete' };
      world.addBody(rBody);
      mapBodies.push(rBody);
    }
  }
  // Neighborhood Lake & Wooden Pier at center of Suburbs
  const lakeWater = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 220),
    new THREE.MeshStandardMaterial({ map: textures.water, color: 0x38bdf8, transparent: true, opacity: 0.8 })
  );
  lakeWater.rotation.x = -Math.PI / 2;
  lakeWater.position.set(0, 0.12, 1150);
  mapGroup.add(lakeWater);
  const pierMat = makeTexturedMaterial(textures.woodCrate, 10, 60, 4);
  addStaticBox(0, 0.6, 1060, 10, 0.6, 70, pierMat);

  // --- OUTER DISTRICT H (SE): ANCIENT PYRAMID, DESERT OASIS & MOUNTAIN PEAKS (x: 560..1420, z: 560..1420) ---
  const sandMat = makeTexturedMaterial(textures.desertSand, 860, 860, 16, { roughness: 0.96 });
  addStaticBox(990, 0.06, 990, 860, 0.12, 860, sandMat, { noPhysics: true, castShadow: false });
  // Climbable Stepped Mega-Pyramid (54m tall, 9 steps!)
  const pyrMat = makeTexturedMaterial(textures.tanBrick, 160, 10, 8, { color: 0xe6c280 });
  for (let step = 0; step < 9; step++) {
    const size = 180 - step * 18;
    addStaticBox(980, 3 + step * 6, 980, size, 6, size, pyrMat);
  }
  // Golden Capstone (with solid hitbox)
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 });
  const cap = new THREE.Mesh(new THREE.ConeGeometry(14, 14, 4), goldMat);
  cap.position.set(980, 64, 980);
  cap.rotation.y = Math.PI / 4;
  mapGroup.add(cap);
  const capBody = new CANNON.Body({ mass: 0, material: staticMaterial, shape: new CANNON.Cylinder(1.2, 10, 14, 4) });
  capBody.position.set(980, 64, 980);
  capBody.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), Math.PI / 4);
  capBody.userData = { isMap: true, surface: 'concrete' };
  world.addBody(capBody);
  mapBodies.push(capBody);
  // Towering Rocky Mountain Peaks framing the SE corner
  const rockMat = makeTexturedMaterial(textures.mesaRock, 120, 120, 16, { roughness: 0.94 });
  const peaks = [
    [1320, 1320, 120, 145], [1150, 1360, 95, 110], [1360, 1140, 105, 125],
    [1350, 740, 85, 95], [720, 1350, 90, 100]
  ];
  for (const [mx, mz, mr, mh] of peaks) {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 7), rockMat);
    peak.position.set(mx, mh / 2 - 2, mz);
    mapGroup.add(peak);
    const pBody = new CANNON.Body({
      mass: 0,
      material: staticMaterial,
      shape: new CANNON.Cylinder(4, mr * 0.92, mh, 7)
    });
    pBody.position.set(mx, mh / 2 - 2, mz);
    pBody.userData = { isMap: true, surface: 'concrete' };
    world.addBody(pBody);
    mapBodies.push(pBody);
  }
  // Desert Oasis Pond
  const oasis = new THREE.Mesh(
    new THREE.CircleGeometry(46, 20),
    new THREE.MeshStandardMaterial({ map: textures.water, color: 0x06b6d4, transparent: true, opacity: 0.82 })
  );
  oasis.rotation.x = -Math.PI / 2;
  oasis.position.set(740, 0.16, 760);
  mapGroup.add(oasis);

  // Extra Forest Trees scattered along outer greenbelts
  const outerTrees = [
    [-540, -520], [-520, 520], [520, -520], [520, 520],
    [-460, 960], [460, 960], [-460, -960], [460, -960],
    [-960, 480], [-960, -480], [680, 720], [790, 780],
    [-1360, 480], [-1360, -480], [0, 1390], [0, -1410]
  ];
  for (const [tx, tz] of outerTrees) {
    addTree(tx, tz, 1.8);
  }

  // ------------------------------------------------------------------
  // 12. 25x CONTINENT MEGA-WORLD (±1500..±7400) — GPU-INSTANCED FOR 100+ FPS!
  // ------------------------------------------------------------------
  // Deterministic RNG so the 25x continent is rich, varied, and 100% consistent
  let wSeed = 250001;
  const wRand = () => {
    wSeed = (wSeed * 1664525 + 1013904223) >>> 0;
    return wSeed / 4294967296;
  };

  // Instanced Mesh Batcher (renders 1,800+ high-detail structures in < 15 GPU draw calls!)
  const instPools = {
    slateBldg: [],
    concreteBldg: [],
    brickBldg: [],
    pineTrunk: [],
    pineCrown: [],
    lampPole: [],
    lampBulb: [],
    snowPeak: [],
    mesaRock: [],
    turbinePole: [],
    turbineBlade: []
  };

  function flushInstanced(list, geo, mat, useColor = false) {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.castShadow = false;
    im.receiveShadow = false;
    im.frustumCulled = false;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
      dummy.scale.set(it.sx || 1, it.sy || 1, it.sz || 1);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      if (useColor && it.color !== undefined) {
        col.setHex(it.color);
        im.setColorAt(i, col);
      }
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    mapGroup.add(im);
  }

  // Cross-Continent 8-Lane Superhighways (±7200 N-S & E-W) + Grand Outer Beltway (±4200)
  addRoadStrip(0, -4300, 34, 5800, false);
  addRoadStrip(0, 4300, 34, 5800, false);
  addRoadStrip(-4300, 0, 5800, 34, true);
  addRoadStrip(4300, 0, 5800, 34, true);
  addRoadStrip(0, -4200, 12800, 30, true);
  addRoadStrip(0, 4200, 12800, 30, true);
  addRoadStrip(-4200, 0, 30, 12800, false);
  addRoadStrip(4200, 0, 30, 12800, false);

  // GPU-Instanced Highway Streetlights along the 14km Superhighways & Beltway (360 lights = 2 draw calls!)
  for (let p = -6800; p <= 6800; p += 260) {
    if (Math.abs(p) < 1450) continue;
    instPools.lampPole.push({ x: -22, y: 7, z: p, sx: 0.6, sy: 14, sz: 0.6 });
    instPools.lampBulb.push({ x: -19, y: 14.2, z: p, sx: 2.6, sy: 0.4, sz: 1.0 });
    instPools.lampPole.push({ x: 22, y: 7, z: p, sx: 0.6, sy: 14, sz: 0.6 });
    instPools.lampBulb.push({ x: 19, y: 14.2, z: p, sx: 2.6, sy: 0.4, sz: 1.0 });
    instPools.lampPole.push({ x: p, y: 7, z: -22, sx: 0.6, sy: 14, sz: 0.6 });
    instPools.lampBulb.push({ x: p, y: 14.2, z: -19, sx: 1.0, sy: 0.4, sz: 2.6 });
    instPools.lampPole.push({ x: p, y: 7, z: 22, sx: 0.6, sy: 14, sz: 0.6 });
    instPools.lampBulb.push({ x: p, y: 14.2, z: 19, sx: 1.0, sy: 0.4, sz: 2.6 });
  }

  // --- MEGA-BIOME 1 (FAR NORTH): MEGALOPOLIS & 480m COMBINE CITADEL SPIRE (z: -6400..-2200) ---
  addPlazaSlab(-1900, 1900, -6400, -2100, 0.05);
  const citadelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 });
  const citadelGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  // Towering 480m Citadel Spire visible from anywhere in the 15km world!
  addStaticBox(0, 240, -4400, 140, 480, 140, citadelMat);
  addStaticBox(0, 260, -4328, 22, 420, 4, citadelGlow, { noPhysics: true });
  addStaticBox(0, 260, -4472, 22, 420, 4, citadelGlow, { noPhysics: true });
  addStaticBox(0, 500, -4400, 48, 80, 48, citadelMat);
  addStaticBox(0, 560, -4400, 12, 50, 12, citadelGlow, { noPhysics: true });
  // 280+ GPU-instanced Megalopolis Skyscrapers surrounding the Citadel!
  for (let i = 0; i < 280; i++) {
    const bx = -1800 + wRand() * 3600;
    const bz = -6200 + wRand() * 3900;
    if (Math.abs(bx) < 260 && Math.abs(bz + 4400) < 260) continue; // Keep Citadel plaza clear
    if (Math.abs(bx) < 75 || Math.abs(bz + 4200) < 75) continue; // Keep highways clear
    const bw = 42 + wRand() * 58;
    const bd = 42 + wRand() * 58;
    const bh = 65 + wRand() * 240;
    const pool = i % 3 === 0 ? instPools.slateBldg : i % 3 === 1 ? instPools.concreteBldg : instPools.brickBldg;
    pool.push({ x: bx, y: bh / 2, z: bz, sx: bw, sy: bh, sz: bd });
  }

  // --- MEGA-BIOME 2 (FAR NW): AEROSPACE SPACEPORT & 240m SATURN SPACE ROCKET (-6400..-2200, -6400..-2200) ---
  addPlazaSlab(-6400, -2200, -6400, -2200, 0.05);
  // Dual 1,600m Space Shuttle Runways
  addStaticBox(-5200, 0.09, -4200, 80, 0.1, 1600, runwayMat, { noPhysics: true });
  addStaticBox(-4800, 0.09, -4200, 80, 0.1, 1600, runwayMat, { noPhysics: true });
  // Colossal Vehicle Assembly Building (VAB)
  addStaticBox(-3400, 85, -3600, 220, 170, 220, jetMat);
  addStaticBox(-3400, 85, -3488, 12, 140, 4, jetBlue, { noPhysics: true });
  // Giant Launchpad & 240m Saturn-Style Space Rocket
  addStaticBox(-3400, 12, -5000, 240, 24, 240, cw20);
  addStaticBox(-3400, 110, -5000, 32, 196, 32, jetMat); // Rocket core
  addStaticBox(-3400, 224, -5000, 18, 42, 18, craneRed); // Nosecone
  addStaticBox(-3430, 62, -5000, 16, 100, 16, jetMat); // Booster L
  addStaticBox(-3370, 62, -5000, 16, 100, 16, jetMat); // Booster R
  addStaticBox(-3320, 120, -5000, 26, 220, 26, craneRed); // Launch Gantry Tower
  addStaticBox(-3360, 190, -5000, 75, 6, 10, craneRed); // Swing arm

  // --- MEGA-BIOME 3 (FAR NE): SNOWY ALPINE MOUNTAINS & SKI RESORT (2200..6600, -6600..-2200) ---
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
  addStaticBox(4400, 0.06, -4400, 4400, 0.12, 4400, snowMat, { noPhysics: true });
  // Frozen Alpine Ice Lake
  const iceMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.12, metalness: 0.25 });
  addStaticBox(3600, 0.14, -3800, 900, 0.12, 900, iceMat, { noPhysics: true });
  // Colossal Walkable Alpine Ski Jump Mega-Ramp!
  addStaticBox(4500, 62, -3600, 48, 4, 280, snowMat, { rx: 0.44 });
  addStaticBox(4500, 122, -3740, 56, 8, 56, cw20);
  // 55 Towering GPU-Instanced Snowy Alpine Peaks
  for (let i = 0; i < 55; i++) {
    const mx = 2400 + wRand() * 4400;
    const mz = -6800 + wRand() * 4400;
    if (Math.hypot(mx - 3600, mz + 3800) < 620) continue;
    if (Math.hypot(mx - 4500, mz + 3600) < 350) continue;
    const rad = 160 + wRand() * 240;
    const mh = 220 + wRand() * 340;
    instPools.snowPeak.push({ x: mx, y: mh / 2 - 4, z: mz, sx: rad, sy: mh, sz: rad });
  }

  // --- MEGA-BIOME 4 (FAR WEST): GRAND RED-ROCK CANYON & 120 WIND TURBINES (-6800..-2200, -1800..1800) ---
  const canyonFloorMat = makeTexturedMaterial(textures.desertSand, 4600, 3600, 32, { color: 0xd99b66 });
  addStaticBox(-4500, 0.06, 0, 4600, 0.12, 3600, canyonFloorMat, { noPhysics: true });
  // 55 Towering GPU-Instanced Red Mesa Buttes
  for (let i = 0; i < 55; i++) {
    const mx = -6700 + wRand() * 4200;
    const mz = -1700 + wRand() * 3400;
    if (Math.abs(mz) < 160 || Math.abs(mx + 4200) < 160) continue;
    const rad = 110 + wRand() * 190;
    const mh = 110 + wRand() * 220;
    instPools.mesaRock.push({ x: mx, y: mh / 2 - 4, z: mz, sx: rad, sy: mh, sz: rad });
  }
  // 120 GPU-Instanced Giant Wind Turbines across the Canyon Flats (2 draw calls!)
  for (let i = 0; i < 120; i++) {
    const wx = -6400 + (i % 15) * 280;
    const wz = -1500 + Math.floor(i / 15) * 420;
    if (Math.abs(wz) < 120 || Math.abs(wx + 4200) < 120) continue;
    instPools.turbinePole.push({ x: wx, y: 55, z: wz, sx: 3.5, sy: 110, sz: 3.5 });
    instPools.turbineBlade.push({ x: wx, y: 110, z: wz + 3, sx: 68, sy: 4.5, sz: 2, rz: (i * 0.7) % Math.PI });
  }

  // --- MEGA-BIOME 5 (FAR EAST): TROPICAL OCEAN ARCHIPELAGO & GIANT CRUISE SHIP (2200..6900, -1800..1800) ---
  const oceanWater = new THREE.Mesh(
    new THREE.PlaneGeometry(4800, 3800),
    new THREE.MeshStandardMaterial({ map: textures.water, color: 0x0284c7, transparent: true, opacity: 0.85, roughness: 0.12 })
  );
  oceanWater.rotation.x = -Math.PI / 2;
  oceanWater.position.set(4600, 0.08, 0);
  mapGroup.add(oceanWater);
  // 4 Sandy Tropical Islands connected by Ocean Causeways
  const islands = [[3200, -850, 520], [3200, 850, 520], [5400, -900, 620], [5400, 900, 620]];
  for (const [ix, iz, ir] of islands) {
    addStaticBox(ix, 2.2, iz, ir, 4.4, ir, sandMat);
    addStaticBox(ix, 12, iz, 48, 20, 48, jetMat); // Island resort hotel
  }
  addStaticBox(4300, 4.5, -850, 1700, 2.2, 28, bridgeMat);
  addStaticBox(4300, 4.5, 850, 1700, 2.2, 28, bridgeMat);
  // 340m Giant Walkable Cruise Ship docked in the Tropical Ocean!
  addStaticBox(4600, 14, 0, 340, 28, 72, jetMat);
  addStaticBox(4600, 36, 0, 260, 22, 58, jetMat);
  addStaticBox(4600, 54, 0, 180, 14, 42, glassCabMat);
  addStaticBox(4520, 68, 0, 24, 24, 24, craneRed); // Cruise funnel

  // --- MEGA-BIOME 6 (FAR SW): FORMULA-1 GRAND PRIX CIRCUIT & MONSTER STUNT ARENA (-6600..-2200, 2200..6600) ---
  addPlazaSlab(-6400, -2200, 2200, 6400, 0.05);
  // 3.2km Grand Prix Racing Circuit
  addRoadStrip(-4300, 2700, 3200, 54, true);
  addRoadStrip(-4300, 5900, 3200, 54, true);
  addRoadStrip(-5900, 4300, 54, 3200, false);
  addRoadStrip(-2700, 4300, 54, 3200, false);
  // Colossal 120m Monster Stunt Jump Ramps & Sky Arena Deck!
  addStaticBox(-4300, 90, 4300, 340, 6, 220, stuntBlue);
  addStaticBox(-4680, 44, 4300, 420, 5, 64, stuntMat, { rz: 0.215 });
  addStaticBox(-3920, 44, 4300, 420, 5, 64, stuntMat, { rz: -0.215 });

  // --- MEGA-BIOME 7 (FAR SOUTH): 2.4km GOLDEN GATE MEGA-BRIDGE & BAY (-1800..1800, 2200..6600) ---
  const southBay = new THREE.Mesh(
    new THREE.PlaneGeometry(3600, 2600),
    new THREE.MeshStandardMaterial({ map: textures.water, color: 0x0369a1, transparent: true, opacity: 0.84, roughness: 0.14 })
  );
  southBay.rotation.x = -Math.PI / 2;
  southBay.position.set(0, 0.08, 4400);
  mapGroup.add(southBay);
  // Giant 2.6km Red Suspension Bridge spanning the Southern Bay!
  addStaticBox(0, 32, 4400, 44, 4, 2600, bridgeMat);
  addStaticBox(0, 16, 2940, 44, 3, 320, hRampMat, { rx: -0.1 });
  addStaticBox(0, 16, 5860, 44, 3, 320, hRampMat, { rx: 0.1 });
  for (const bz of [3700, 5100]) {
    addStaticBox(-24, 120, bz, 12, 240, 12, craneRed);
    addStaticBox(24, 120, bz, 12, 240, 12, craneRed);
    addStaticBox(0, 210, bz, 60, 12, 12, craneRed);
    addStaticBox(0, 125, bz, 56, 10, 10, craneRed);
  }

  // --- MEGA-BIOME 8 (FAR SE): VALLEY OF THE GREAT PYRAMIDS & 340m ACTIVE VOLCANO (2200..6800, 2200..6800) ---
  addStaticBox(4500, 0.06, 4500, 4600, 0.12, 4600, sandMat, { noPhysics: true });
  // Great Triad of Climbable Mega-Pyramids (up to 144m tall!)
  const megaPyramids = [
    [3400, 3400, 420, 12],
    [4300, 3200, 320, 10],
    [3200, 4300, 260, 8]
  ];
  for (const [px, pz, baseSize, steps] of megaPyramids) {
    for (let s = 0; s < steps; s++) {
      const sz = baseSize - s * (baseSize / (steps + 1));
      addStaticBox(px, 6 + s * 12, pz, sz, 12, sz, pyrMat);
    }
  }
  // Towering 340m Active Glowing Lava Volcano at (5700, 5700)!
  const volcMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.96 });
  const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff4500 });
  const volcMesh = new THREE.Mesh(new THREE.CylinderGeometry(110, 620, 340, 14), volcMat);
  volcMesh.position.set(5700, 168, 5700);
  mapGroup.add(volcMesh);
  const lavaPool = new THREE.Mesh(new THREE.CircleGeometry(106, 16), lavaMat);
  lavaPool.rotation.x = -Math.PI / 2;
  lavaPool.position.set(5700, 339, 5700);
  mapGroup.add(lavaPool);

  // 700 GPU-Instanced Pine Trees across the 15km greenbelts & highways (2 draw calls total!)
  for (let i = 0; i < 700; i++) {
    const tx = -7000 + wRand() * 14000;
    const tz = -7000 + wRand() * 14000;
    if (Math.abs(tx) < 1550 && Math.abs(tz) < 1550) continue; // Keep inner 3000m city clear
    if (Math.abs(tx) < 80 || Math.abs(tz) < 80) continue; // Keep superhighways clear
    if (Math.abs(Math.abs(tx) - 4200) < 80 || Math.abs(Math.abs(tz) - 4200) < 80) continue; // Keep beltway clear
    if (tx > 2100 && tz > 2100) continue; // Keep desert clear
    if (tx > 2100 && Math.abs(tz) < 1900) continue; // Keep ocean clear
    const sc = 2.0 + wRand() * 2.8;
    instPools.pineTrunk.push({ x: tx, y: 2.0 * sc, z: tz, sx: sc, sy: sc, sz: sc });
    instPools.pineCrown.push({ x: tx, y: 6.2 * sc, z: tz, sx: sc, sy: sc, sz: sc });
  }

  // Flush ALL GPU-Instanced Pools (~3,600 objects in just 12 draw calls for 100+ FPS!)
  flushInstanced(winInstances, new THREE.BoxGeometry(1, 1, 1), winMat);
  flushInstanced(instPools.slateBldg, new THREE.BoxGeometry(1, 1, 1), makeTexturedMaterial(textures.slateFacade, 40, 120, 10));
  flushInstanced(instPools.concreteBldg, new THREE.BoxGeometry(1, 1, 1), makeTexturedMaterial(textures.concreteWall, 40, 120, 10));
  flushInstanced(instPools.brickBldg, new THREE.BoxGeometry(1, 1, 1), makeTexturedMaterial(textures.tanBrick, 40, 120, 10));
  flushInstanced(instPools.pineTrunk, new THREE.CylinderGeometry(0.4, 0.6, 4.0, 6), trunkMat);
  flushInstanced(instPools.pineCrown, new THREE.ConeGeometry(3.2, 8.2, 6), leafMat);
  flushInstanced(instPools.lampPole, new THREE.BoxGeometry(1, 1, 1), poleMat);
  flushInstanced(instPools.lampBulb, new THREE.BoxGeometry(1, 1, 1), bulbMat);
  flushInstanced(instPools.snowPeak, new THREE.ConeGeometry(1, 1, 7), snowMat);
  flushInstanced(instPools.mesaRock, new THREE.CylinderGeometry(0.55, 1, 1, 7), rockMat);
  flushInstanced(instPools.turbinePole, new THREE.CylinderGeometry(0.6, 1, 1, 7), jetMat);
  flushInstanced(instPools.turbineBlade, new THREE.BoxGeometry(1, 1, 1), jetMat);

  // Keep physics lean (< 550 bodies) for 100+ FPS: solid colliders on skyscrapers, mesas, peaks & volcano
  for (const list of [instPools.slateBldg, instPools.concreteBldg, instPools.brickBldg]) {
    for (const it of list) {
      const b = new CANNON.Body({ mass: 0, material: staticMaterial, shape: new CANNON.Box(new CANNON.Vec3(it.sx / 2, it.sy / 2, it.sz / 2)) });
      b.position.set(it.x, it.y, it.z);
      b.userData = { isMap: true, surface: 'concrete' };
      world.addBody(b);
      mapBodies.push(b);
    }
  }
  for (const it of instPools.snowPeak) {
    const b = new CANNON.Body({ mass: 0, material: staticMaterial, shape: new CANNON.Cylinder(4, it.sx * 0.92, it.sy, 7) });
    b.position.set(it.x, it.y, it.z);
    b.userData = { isMap: true, surface: 'concrete' };
    world.addBody(b);
    mapBodies.push(b);
  }
  for (const it of instPools.mesaRock) {
    const b = new CANNON.Body({ mass: 0, material: staticMaterial, shape: new CANNON.Cylinder(it.sx * 0.55, it.sx, it.sy, 7) });
    b.position.set(it.x, it.y, it.z);
    b.userData = { isMap: true, surface: 'concrete' };
    world.addBody(b);
    mapBodies.push(b);
  }
  const volcBody = new CANNON.Body({ mass: 0, material: staticMaterial, shape: new CANNON.Cylinder(110, 620, 340, 14) });
  volcBody.position.set(5700, 168, 5700);
  volcBody.userData = { isMap: true, surface: 'concrete' };
  world.addBody(volcBody);
  mapBodies.push(volcBody);

  // ------------------------------------------------------------------
  // 13. OUTER PERIMETER CONCRETE WALLS (±7400) & DISTANT 3D SKYBOX MEGACITY
  // ------------------------------------------------------------------
  const perimMat = makeTexturedMaterial(textures.concreteWall, 14800, 48, 24);
  addStaticBox(0, 24, -7400, 14820, 48, 8, perimMat, { castShadow: false });
  addStaticBox(0, 24, 7400, 14820, 48, 8, perimMat, { castShadow: false });
  addStaticBox(-7400, 24, 0, 8, 48, 14800, perimMat, { castShadow: false });
  addStaticBox(7400, 24, 0, 8, 48, 14800, perimMat, { castShadow: false });

  // Spawn pad marker
  const padMat = new THREE.MeshStandardMaterial({ color: 0x73777c, roughness: 0.8 });
  addStaticBox(0, 0.06, 16, 4.5, 0.03, 4.5, padMat, { noPhysics: true, castShadow: false });

  return {
    mapGroup,
    mapBodies,
    waterZone,
    waterMesh,
    fogColor: 0xc4d4e2,
    fogDensity: 0.00075,
    spawnPos: new THREE.Vector3(0, 0.94, 16)
  };
}
