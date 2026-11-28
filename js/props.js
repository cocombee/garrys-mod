import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { audio } from './audio.js';
import { NEXTBOT_CATALOG, getNextbotTexture } from './catalog.js';
import { createHumanoidFaceTexture } from './nextbot_faces.js';

const ALL_NEXTBOT_MUSIC_KEYS = [...new Set(NEXTBOT_CATALOG.map(nb => nb.music).filter(Boolean))];

export const PROP_CATALOG = [
  // Construction Props
  { id: 'wood_crate', name: 'Wooden Crate', category: 'Construction', tab: 'props', kind: 'box', size: [1.1, 1.1, 1.1], mass: 18, material: 'wood' },
  { id: 'wood_crate_large', name: 'Large Crate', category: 'Construction', tab: 'props', kind: 'box', size: [1.9, 1.9, 1.9], mass: 45, material: 'wood' },
  { id: 'wood_pallet', name: 'Wooden Pallet', category: 'Construction', tab: 'props', kind: 'box', size: [1.8, 0.22, 1.4], mass: 16, material: 'wood' },
  { id: 'wood_plank', name: 'Long Plank', category: 'Construction', tab: 'props', kind: 'box', size: [3.2, 0.16, 0.65], mass: 14, material: 'wood' },
  { id: 'concrete_barrier', name: 'Concrete Barrier', category: 'Construction', tab: 'props', kind: 'box', size: [2.6, 1.1, 0.75], mass: 95, material: 'concrete' },
  { id: 'combine_barrier', name: 'Combine Barrier', category: 'Construction', tab: 'props', kind: 'combine_barrier', size: [2.6, 1.35, 0.85], mass: 110, material: 'metal', shootsBackOnHit: true, hp: 250 },
  { id: 'cinder_block', name: 'Cinder Block', category: 'Construction', tab: 'props', kind: 'cinder_block', size: [0.65, 0.35, 0.35], mass: 12, material: 'concrete' },
  { id: 'steel_beam', name: 'Steel I-Beam', category: 'Construction', tab: 'props', kind: 'box', size: [4.2, 0.42, 0.42], mass: 65, material: 'metal' },
  { id: 'metal_ramp', name: 'Metal Plate', category: 'Construction', tab: 'props', kind: 'metal_plate', size: [3.2, 0.14, 2.2], mass: 38, material: 'metal' },
  { id: 'shipping_container', name: 'Cargo Container', category: 'Construction', tab: 'props', kind: 'shipping_container', size: [5.4, 2.5, 2.4], mass: 220, material: 'metal' },
  { id: 'white_cube', name: 'Builder Cube', category: 'Construction', tab: 'props', kind: 'box', size: [1.2, 1.2, 1.2], mass: 24, material: 'concrete' },
  { id: 'tire', name: 'Rubber Tire', category: 'Construction', tab: 'props', kind: 'cylinder', radius: 0.55, height: 0.36, mass: 20, material: 'rubber' },

  // Explosives & Barrels
  { id: 'barrel_red', name: 'Explosive Barrel', category: 'Explosives & Barrels', tab: 'props', kind: 'cylinder', radius: 0.44, height: 1.25, mass: 25, material: 'metal', explosive: true },
  { id: 'barrel_blue', name: 'Blue Oil Drum', category: 'Explosives & Barrels', tab: 'props', kind: 'cylinder', radius: 0.44, height: 1.25, mass: 28, material: 'metal' },
  { id: 'propane_tank', name: 'Propane Tank', category: 'Explosives & Barrels', tab: 'props', kind: 'cylinder', radius: 0.28, height: 0.92, mass: 16, material: 'metal', explosive: true, thrusterOnHit: true },
  { id: 'gas_can', name: 'Fuel Canister', category: 'Explosives & Barrels', tab: 'props', kind: 'gas_can', size: [0.42, 0.58, 0.24], mass: 8, material: 'metal', explosive: true },

  // HL2 & Fun Props
  { id: 'watermelon', name: 'Watermelon', category: 'HL2 & Fun', tab: 'props', kind: 'sphere', radius: 0.26, mass: 4, material: 'organic', breakable: true },
  { id: 'bouncy_ball', name: 'Bouncy Ball', category: 'HL2 & Fun', tab: 'props', kind: 'sphere', radius: 0.34, mass: 5, material: 'bouncy' },
  { id: 'companion_cube', name: 'Weighted Cube', category: 'HL2 & Fun', tab: 'props', kind: 'box', size: [1.0, 1.0, 1.0], mass: 30, material: 'metal' },
  { id: 'missing_box', name: 'Missing Texture Cube', category: 'HL2 & Fun', tab: 'props', kind: 'box', size: [1.1, 1.1, 1.1], mass: 18, material: 'missing' },
  { id: 'error_sign', name: 'ERROR Model', category: 'HL2 & Fun', tab: 'props', kind: 'error', size: [1.6, 0.9, 0.4], mass: 22, material: 'error' },
  { id: 'chair', name: 'Office Chair', category: 'HL2 & Fun', tab: 'props', kind: 'chair', size: [0.7, 1.1, 0.7], mass: 14, material: 'wood' },

  // Entities
  { id: 'ent_thruster_cube', name: 'Rocket Thruster', category: 'Contraptions', tab: 'entities', kind: 'thruster_ent', radius: 0.22, height: 0.65, mass: 10, material: 'metal' },
  { id: 'ent_bouncy_orb', name: 'Super Bouncy Orb', category: 'Fun Entities', tab: 'entities', kind: 'sphere', radius: 0.48, mass: 7, material: 'bouncy' },
  { id: 'ent_explosive_crate', name: 'Bomb Crate', category: 'Fun Entities', tab: 'entities', kind: 'box', size: [1.0, 1.0, 1.0], mass: 22, material: 'wood', explosive: true },
  { id: 'ent_skateboard', name: 'Skateboard', category: 'Fun Entities', tab: 'entities', kind: 'skateboard', size: [0.44, 0.28, 1.08], mass: 8, material: 'wood' },
  { id: 'ent_bandage', name: 'Bandage (+25 HP)', category: 'Fun Entities', tab: 'entities', kind: 'bandage', size: [0.46, 0.22, 0.34], mass: 3, material: 'organic' },
  { id: 'ent_car', name: 'Sports Car (C enter, E engine)', category: 'Fun Entities', tab: 'entities', kind: 'car', size: [2.1, 1.35, 4.2], mass: 180, material: 'metal' },

  // NPCs & Ragdolls (250 HP)
  { id: 'npc_citizen', name: 'Citizen NPC', category: 'Humanoids', tab: 'npcs', kind: 'npc', size: [0.65, 1.75, 0.45], mass: 65, material: 'organic', npcType: 'citizen', hp: 250 },
  { id: 'npc_combine', name: 'Combine Soldier', category: 'Humanoids', tab: 'npcs', kind: 'npc', size: [0.68, 1.8, 0.48], mass: 75, material: 'organic', npcType: 'combine', hp: 250, shootsBackOnHit: true },
  { id: 'ragdoll_dummy', name: 'Physics Ragdoll', category: 'Ragdolls', tab: 'npcs', kind: 'ragdoll', size: [0.65, 1.75, 0.45], mass: 45, material: 'organic', hp: 250 },

  // 50 Nextbots
  ...NEXTBOT_CATALOG
];

export class PropManager {
  constructor(scene, world, textures, physMaterials, onExplode, onNotify) {
    this.scene = scene;
    this.world = world;
    this.textures = textures;
    this.physMaterials = physMaterials;
    this.onExplode = onExplode;
    this.onNotify = onNotify;

    this.props = [];        // All spawned prop records
    this.undoStack = [];    // Undo actions
    this.welds = [];        // Active LockConstraints
    this.balloons = [];     // { prop, mesh, line, force }
    this.thrusters = [];    // { prop, mesh, localPos, localDir, force }
    this.hoverballs = [];   // { prop, mesh, targetY }
    this.elastics = [];     // { propA, propB, localA, localB, spring, line }
    this.ropes = [];        // { propA, propB, localA, localB, constraint, line }
    this.lamps = [];        // { prop, light, bulb }
    this.trails = [];       // { prop, color, timer }
    this.emitters = [];     // { prop, color, timer }
    this.turrets = [];      // { prop, mesh, cooldown }
    this.remoteBombs = [];  // props rigged for remote detonation
    this.enemyTracers = []; // { line, life, maxLife }
    this.burning = [];      // { prop, light, timer }
    this.npcs = [];         // Active NPC records
    this.nextbots = [];     // Active chasing Nextbot records
    this.deferredHits = []; // Queued impact damage processed after world.step
    this.thumbnails = {};   // id -> dataURL
    this.thrustersActive = false;
  }

  createMaterialForProp(def, overrideMatKey = null) {
    const key = overrideMatKey || def.id;
    switch (key) {
      case 'wood_crate':
      case 'wood_crate_large':
      case 'ent_explosive_crate':
      case 'wood':
        return new THREE.MeshStandardMaterial({ map: this.textures.woodCrate, roughness: 0.85 });
      case 'wood_pallet':
      case 'wood_plank':
      case 'chair':
        return new THREE.MeshStandardMaterial({ map: this.textures.woodCrate, color: 0xc29e74, roughness: 0.86 });
      case 'barrel_red':
        return new THREE.MeshStandardMaterial({ map: this.textures.barrelRed, roughness: 0.45, metalness: 0.42 });
      case 'barrel_blue':
        return new THREE.MeshStandardMaterial({ map: this.textures.barrelBlue, roughness: 0.45, metalness: 0.42 });
      case 'propane_tank':
        return new THREE.MeshStandardMaterial({ color: 0xe3e6ea, roughness: 0.35, metalness: 0.5 });
      case 'gas_can':
        return new THREE.MeshStandardMaterial({ color: 0xb9221a, roughness: 0.45, metalness: 0.25 });
      case 'concrete_barrier':
      case 'cinder_block':
      case 'concrete':
        return new THREE.MeshStandardMaterial({ map: this.textures.concreteWall, roughness: 0.9 });
      case 'white_cube':
        return new THREE.MeshStandardMaterial({ map: this.textures.whiteTile, roughness: 0.55 });
      case 'steel_beam':
      case 'metal_ramp':
      case 'shipping_container':
      case 'metal':
        return new THREE.MeshStandardMaterial({
          map: this.textures.metalPlate,
          color: key === 'shipping_container' ? 0x3b6485 : 0xb8c0c8,
          roughness: 0.42,
          metalness: 0.58
        });
      case 'tire':
        return new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.92 });
      case 'watermelon':
        return new THREE.MeshStandardMaterial({ map: this.textures.watermelon, roughness: 0.45 });
      case 'bouncy_ball':
      case 'ent_bouncy_orb':
        return new THREE.MeshStandardMaterial({
          color: key === 'ent_bouncy_orb' ? 0x22d3ee : 0xec4899,
          emissive: key === 'ent_bouncy_orb' ? 0x0a4a5e : 0x450922,
          roughness: 0.2,
          metalness: 0.1
        });
      case 'companion_cube':
        return new THREE.MeshStandardMaterial({ map: this.textures.metalPlate, color: 0xd9a7c7, roughness: 0.4, metalness: 0.4 });
      case 'missing_box':
      case 'missing':
        return new THREE.MeshStandardMaterial({ map: this.textures.missing, roughness: 0.65 });
      case 'error_sign':
        return new THREE.MeshStandardMaterial({ color: 0xd91c1c, emissive: 0x6b0808, roughness: 0.4 });
      case 'gold':
        return new THREE.MeshStandardMaterial({ color: 0xffc425, roughness: 0.22, metalness: 0.88 });
      case 'glass':
        return new THREE.MeshStandardMaterial({ color: 0x9bd7f5, transparent: true, opacity: 0.48, roughness: 0.1, metalness: 0.15 });
      case 'brick':
        return new THREE.MeshStandardMaterial({ map: this.textures.brickRed, roughness: 0.88 });
      default:
        return new THREE.MeshStandardMaterial({ map: this.textures.metalPlate, roughness: 0.5, metalness: 0.4 });
    }
  }

  buildMeshForDef(def) {
    const mat = this.createMaterialForProp(def);
    if (def.kind === 'box') {
      const [sx, sy, sz] = def.size;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
      if (def.id === 'ent_explosive_crate') {
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(sx * 1.02, sy * 0.25, sz * 1.02),
          new THREE.MeshStandardMaterial({ color: 0xd92626, roughness: 0.5 })
        );
        mesh.add(stripe);
      }
      return mesh;
    }

    if (def.kind === 'cylinder') {
      if (def.id === 'tire') {
        // vWheels Sports Performance Tire (directional V-tread rubber, polished silver lip w/ bolts & 5-spoke alloy rim!)
        if (!this._tireTreadTex) {
          const c = document.createElement('canvas');
          c.width = 256;
          c.height = 128;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#1b1e23';
          ctx.fillRect(0, 0, 256, 128);
          // Circumferential rain grooves
          ctx.fillStyle = '#090b0e';
          for (const gy of [30, 56, 72, 98]) ctx.fillRect(0, gy, 256, 5);
          // Angled V-shaped directional sports tread blocks
          ctx.strokeStyle = '#090b0e';
          ctx.lineWidth = 4;
          for (let x = -32; x < 288; x += 22) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x + 26, 58);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x, 128);
            ctx.lineTo(x + 26, 70);
            ctx.stroke();
          }
          const tex = new THREE.CanvasTexture(c);
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.repeat.set(6, 1);
          this._tireTreadTex = tex;
        }

        const grp = new THREE.Group();
        const r = def.radius;
        const hh = def.height * 0.5;
        const treadMat = new THREE.MeshStandardMaterial({ map: this._tireTreadTex, roughness: 0.88, metalness: 0.05 });
        const sidewallMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.86, metalness: 0.06 });
        const alloyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.82 });
        const barrelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.72, side: THREE.DoubleSide });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.4 });

        // Outer wide tread band
        const tread = new THREE.Mesh(new THREE.CylinderGeometry(r, r, def.height * 0.84, 28, 1, true), treadMat);
        grp.add(tread);

        // Rounded low-profile rubber sidewalls on both faces
        for (const sy of [-1, 1]) {
          const shoulder = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, r * 0.08, 8, 28), sidewallMat);
          shoulder.rotation.x = Math.PI / 2;
          shoulder.position.y = sy * (hh * 0.78);
          const sideRing = new THREE.Mesh(new THREE.RingGeometry(r * 0.70, r * 0.96, 28), sidewallMat);
          sideRing.rotation.x = sy > 0 ? -Math.PI / 2 : Math.PI / 2;
          sideRing.position.y = sy * (hh * 0.93);
          grp.add(shoulder, sideRing);
        }

        // Hollow alloy rim barrel
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.71, r * 0.71, def.height * 0.90, 24, 1, true), barrelMat);
        grp.add(barrel);

        // Polished silver outer rim lip + 15 perimeter bolts + 5 broad split-style alloy spokes + center cap
        for (const sy of [-1, 1]) {
          const lip = new THREE.Mesh(new THREE.TorusGeometry(r * 0.70, 0.022, 8, 28), alloyMat);
          lip.rotation.x = Math.PI / 2;
          lip.position.y = sy * (hh * 0.86);
          grp.add(lip);

          // Perimeter rim bolts
          const boltGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.014, 6);
          for (let i = 0; i < 15; i++) {
            const a = (i / 15) * Math.PI * 2;
            const bolt = new THREE.Mesh(boltGeo, alloyMat);
            bolt.position.set(Math.cos(a) * r * 0.66, sy * (hh * 0.80), Math.sin(a) * r * 0.66);
            grp.add(bolt);
          }

          // 5 crisp broad silver spokes with concave dish
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2;
            const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.026, r * 0.56), alloyMat);
            spoke.position.set(Math.sin(a) * r * 0.39, sy * (hh * 0.68), Math.cos(a) * r * 0.39);
            spoke.rotation.y = a;
            grp.add(spoke);
            // Dark recessed lug nut hole near hub
            const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.032, 8), darkMat);
            lug.position.set(Math.sin(a + 0.31) * r * 0.145, sy * (hh * 0.68), Math.cos(a + 0.31) * r * 0.145);
            grp.add(lug);
          }

          // Center silver hub + black center cap
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.21, r * 0.21, 0.032, 16), alloyMat);
          hub.position.y = sy * (hh * 0.66);
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.095, r * 0.095, 0.038, 14), darkMat);
          cap.position.y = sy * (hh * 0.67);
          grp.add(hub, cap);
        }

        return grp;
      }

      if (def.id === 'barrel_blue') {
        const grp = new THREE.Group();
        const r = def.radius;
        // Iconic HL2 sculpted 3-tier bulged blue HDPE plastic drum + black clamp-ring lid!
        const pts = [
          new THREE.Vector2(0.0, -0.625),
          new THREE.Vector2(r * 0.72, -0.625),
          new THREE.Vector2(r * 0.90, -0.52),
          new THREE.Vector2(r * 0.94, -0.34),
          new THREE.Vector2(r * 0.87, -0.30), // Lower indent groove
          new THREE.Vector2(r * 0.98, -0.24),
          new THREE.Vector2(r * 1.00, 0.00),
          new THREE.Vector2(r * 0.98, 0.22),
          new THREE.Vector2(r * 0.88, 0.26), // Upper indent groove
          new THREE.Vector2(r * 1.00, 0.34),
          new THREE.Vector2(r * 0.99, 0.48),
          new THREE.Vector2(r * 0.91, 0.56),
          new THREE.Vector2(0.0, 0.56)
        ];
        const plasticMat = new THREE.MeshStandardMaterial({ map: this.textures.barrelBlue, roughness: 0.52, metalness: 0.05 });
        const lidMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.6, metalness: 0.25 });
        const drum = new THREE.Mesh(new THREE.LatheGeometry(pts, 22), plasticMat);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.90, 0.09, 22), lidMat);
        lid.position.y = 0.59;
        const lidLip = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.97, r * 0.95, 0.025, 22), lidMat);
        lidLip.position.y = 0.625;
        grp.add(drum, lid, lidLip);
        return grp;
      }
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(def.radius, def.radius, def.height, 20), mat);
      if (def.id === 'barrel_red') {
        const grp = new THREE.Group();
        grp.add(mesh);
        const ribMat = new THREE.MeshStandardMaterial({ color: 0x5c2216, roughness: 0.65, metalness: 0.5 });
        for (const ry of [-0.60, -0.22, 0.22, 0.60]) {
          const rib = new THREE.Mesh(new THREE.TorusGeometry(def.radius + 0.012, 0.018, 6, 20), ribMat);
          rib.rotation.x = Math.PI / 2;
          rib.position.y = ry;
          grp.add(rib);
        }
        return grp;
      }
      return mesh;
    }

    if (def.kind === 'sphere') {
      return new THREE.Mesh(new THREE.SphereGeometry(def.radius, 20, 16), mat);
    }

    if (def.kind === 'cinder_block') {
      const grp = new THREE.Group();
      const cbMat = new THREE.MeshStandardMaterial({ map: this.textures.concreteWall, color: 0xb8bec2, roughness: 0.94 });
      // Authentic hollow 2-hole concrete cinderblock (top, bottom, 3 vertical webs)
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.068, 0.35), cbMat);
      topBar.position.y = 0.141;
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.068, 0.35), cbMat);
      botBar.position.y = -0.141;
      const webL = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.214, 0.32), cbMat);
      webL.position.x = -0.278;
      const webM = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.214, 0.33), cbMat);
      webM.position.x = 0;
      const webR = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.214, 0.32), cbMat);
      webR.position.x = 0.278;
      grp.add(topBar, botBar, webL, webM, webR);
      return grp;
    }

    if (def.kind === 'metal_plate') {
      const grp = new THREE.Group();
      // Iconic Garry's Mod PHX 2x2 dark steel plate with 4 framed quadrants & diagonal cross-braces!
      const darkPlate = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.58, metalness: 0.65 });
      const frameSteel = new THREE.MeshStandardMaterial({ color: 0x333a44, roughness: 0.45, metalness: 0.78 });
      const [sx, sy, sz] = def.size;
      const core = new THREE.Mesh(new THREE.BoxGeometry(sx, sy * 0.75, sz), darkPlate);
      grp.add(core);
      // Outer perimeter frame + center crossbars
      const fbT = sy * 1.05;
      for (const zOff of [-sz / 2 + 0.07, 0, sz / 2 - 0.07]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(sx, fbT, 0.14), frameSteel);
        bar.position.z = zOff;
        grp.add(bar);
      }
      for (const xOff of [-sx / 2 + 0.07, 0, sx / 2 - 0.07]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, fbT, sz), frameSteel);
        bar.position.x = xOff;
        grp.add(bar);
      }
      // Diagonal structural braces in all 4 quadrants
      const qx = sx / 4;
      const qz = sz / 4;
      const diagLen = Math.hypot(sx / 2 - 0.16, sz / 2 - 0.16);
      const diagAng = Math.atan2(sz / 2 - 0.16, sx / 2 - 0.16);
      for (const cx of [-qx, qx]) {
        for (const cz of [-qz, qz]) {
          const brace = new THREE.Mesh(new THREE.BoxGeometry(diagLen, fbT * 0.96, 0.09), frameSteel);
          brace.position.set(cx, 0, cz);
          brace.rotation.y = diagAng;
          grp.add(brace);
        }
      }
      return grp;
    }

    if (def.kind === 'shipping_container') {
      const grp = new THREE.Group();
      // Procedural HL2 corrugated rusty-red shipping container side texture with faded white "NP" stencil
      if (!this._containerSideMat) {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 256;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#8b2c1d';
        ctx.fillRect(0, 0, 512, 256);
        for (let x = 0; x < 512; x += 14) {
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.fillRect(x, 12, 5, 232);
          ctx.fillStyle = 'rgba(255,140,100,0.14)';
          ctx.fillRect(x + 5, 12, 4, 232);
        }
        // Weathered grime streaks
        ctx.fillStyle = 'rgba(30,12,8,0.22)';
        ctx.fillRect(0, 0, 512, 18);
        ctx.fillRect(0, 234, 512, 22);
        // Classic faded white "NP" shipping logo
        ctx.fillStyle = 'rgba(241,245,249,0.78)';
        ctx.font = 'bold 72px Impact, Arial Black, sans-serif';
        ctx.fillText('NP', 360, 128);
        ctx.font = 'bold 16px Consolas, monospace';
        ctx.fillText('CARGO-402', 356, 152);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        this._containerSideMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.35 });
      }
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x3b1a14, roughness: 0.75, metalness: 0.55 });
      const lockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.8 });

      const core = new THREE.Mesh(new THREE.BoxGeometry(5.32, 2.42, 2.32), this._containerSideMat);
      grp.add(core);
      // Heavy steel outer corner posts + top/bottom edge rails
      for (const sx of [-2.66, 2.66]) {
        for (const sz of [-1.16, 1.16]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, 0.14), frameMat);
          post.position.set(sx, 0, sz);
          grp.add(post);
        }
      }
      for (const sy of [-1.21, 1.21]) {
        for (const sz of [-1.16, 1.16]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.12, 0.12), frameMat);
          rail.position.set(0, sy, sz);
          grp.add(rail);
        }
      }
      // Double cargo doors vertical seam & 4 steel locking rods on right end (+X)
      const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.32, 0.05), frameMat);
      doorSeam.position.set(2.67, 0, 0);
      grp.add(doorSeam);
      for (const rz of [-0.72, -0.28, 0.28, 0.72]) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.26, 6), lockMat);
        rod.position.set(2.69, 0, rz);
        grp.add(rod);
      }
      return grp;
    }

    if (def.kind === 'gas_can') {
      const grp = new THREE.Group();
      const canRed = new THREE.MeshStandardMaterial({ color: 0xb93822, roughness: 0.62, metalness: 0.35 });
      const ribRed = new THREE.MeshStandardMaterial({ color: 0x8f2414, roughness: 0.7, metalness: 0.3 });
      const capMat = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.55, metalness: 0.6 });

      // Main weathered red jerrycan body + upper shoulder seam
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.44, 0.22), canRed);
      body.position.y = -0.05;
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.415, 0.028, 0.232), ribRed);
      seam.position.y = 0.14;
      // Top carry handle (2 posts + top bar on the right side)
      const hTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.042, 0.075), canRed);
      hTop.position.set(0.06, 0.255, 0);
      const hPostR = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.11, 0.078), canRed);
      hPostR.position.set(0.16, 0.20, 0);
      const hPostL = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.11, 0.078), canRed);
      hPostL.position.set(-0.04, 0.20, 0);
      // Angled dark steel screw cap & spout on top-left corner
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.055, 12), capMat);
      spout.position.set(-0.14, 0.215, 0);
      spout.rotation.z = 0.42;
      const capRim = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.022, 12), capMat);
      capRim.position.set(-0.15, 0.238, 0);
      capRim.rotation.z = 0.42;
      grp.add(body, seam, hTop, hPostR, hPostL, spout, capRim);

      // Embossed X-ribbing on both front & back faces
      for (const fz of [-0.114, 0.114]) {
        const x1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 0.014), ribRed);
        x1.position.set(0, -0.06, fz);
        x1.rotation.z = Math.PI / 4;
        const x2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 0.014), ribRed);
        x2.position.set(0, -0.06, fz);
        x2.rotation.z = -Math.PI / 4;
        grp.add(x1, x2);
      }
      return grp;
    }

    if (def.kind === 'car') {
      // Iconic Half-Life 2 / GMod Scout Car (Dune Buggy) — -Z is front
      const grp = new THREE.Group();
      const rustFrame = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.78, metalness: 0.45 });
      const rustFender = new THREE.MeshStandardMaterial({ color: 0x7c3419, roughness: 0.72, metalness: 0.32 });
      const darkSteel = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.62, metalness: 0.55 });
      const shockTeal = new THREE.MeshStandardMaterial({ color: 0x1f6f78, roughness: 0.45, metalness: 0.5 });
      const tankGrey = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.48, metalness: 0.55 });
      const seatRed = new THREE.MeshStandardMaterial({ color: 0x6b221a, roughness: 0.78, metalness: 0.08 });
      const seatStripe = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.75 });
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.92 });
      const rimMat = new THREE.MeshStandardMaterial({ color: 0x8b8672, roughness: 0.52, metalness: 0.55 });
      const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
      const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const tauOrange = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.45, metalness: 0.55 });

      const addTube = (ax, ay, az, bx, by, bz, r = 0.032, mat = rustFrame) => {
        const a = new THREE.Vector3(ax, ay, az);
        const b = new THREE.Vector3(bx, by, bz);
        const diff = b.clone().sub(a);
        const len = diff.length();
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 7), mat);
        cyl.position.copy(a).addScaledVector(diff, 0.5);
        cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
        grp.add(cyl);
      };

      // 1. Floor pan & main lower tubular chassis rails
      const floorPan = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 2.35), rustFrame);
      floorPan.position.set(0, -0.32, 0.12);
      grp.add(floorPan);
      for (const sx of [-0.58, 0.58]) {
        addTube(sx, -0.30, 1.55, sx, -0.30, -1.78, 0.036);
        addTube(sx, -0.30, -1.78, sx * 0.75, 0.04, -1.78, 0.032);
        // Side mid-rails & angled roll-cage pillars
        addTube(sx, 0.08, -0.78, sx, 0.08, 1.25, 0.03);
        addTube(sx * 0.75, 0.04, -1.78, sx, 0.08, -0.78, 0.03);
        addTube(sx, 0.08, -0.78, sx * 0.84, 0.86, 0.06, 0.032); // Front A-pillar
        addTube(sx * 0.84, 0.86, 0.06, sx * 0.80, 0.92, 0.92, 0.032); // Roof bar
        addTube(sx * 0.80, 0.92, 0.92, sx * 0.86, 0.14, 1.58, 0.032); // Rear C-pillar
        addTube(sx * 0.84, 0.86, 0.06, sx, -0.28, 0.75, 0.026); // Diagonal side brace
      }
      // Crossbars (front nose, dash, roof front/rear, rear bumper)
      addTube(-0.44, 0.04, -1.78, 0.44, 0.04, -1.78, 0.032);
      addTube(-0.58, -0.30, -1.78, 0.58, -0.30, -1.78, 0.034);
      addTube(-0.49, 0.86, 0.06, 0.49, 0.86, 0.06, 0.03);
      addTube(-0.46, 0.92, 0.92, 0.46, 0.92, 0.92, 0.03);
      addTube(-0.50, 0.14, 1.58, 0.50, 0.14, 1.58, 0.034);
      // Lower protruding tubular brush-guard bumper at front (-Z)
      addTube(-0.62, -0.36, -1.78, -0.62, -0.38, -2.22, 0.022, darkSteel);
      addTube(0.62, -0.36, -1.78, 0.62, -0.38, -2.22, 0.022, darkSteel);
      addTube(-0.62, -0.38, -2.22, 0.62, -0.38, -2.22, 0.024, darkSteel);
      addTube(-0.62, -0.18, -2.18, 0.62, -0.18, -2.18, 0.022, darkSteel);

      // 2. Front twin round headlights + rear roof brake lights
      for (const lx of [-0.36, 0.36]) {
        const hlShell = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.12, 12), darkSteel);
        hlShell.rotation.x = Math.PI / 2;
        hlShell.position.set(lx, 0.05, -1.82);
        const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 12), headMat);
        hlLens.rotation.x = Math.PI / 2;
        hlLens.position.set(lx, 0.05, -1.88);
        grp.add(hlShell, hlLens);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.07), tailMat);
        tl.position.set(lx * 0.85, 0.84, 0.94);
        grp.add(tl);
      }

      // 3. Front-mounted Tau Cannon / Gauss Gun turret on right cowl
      const tauMount = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.10, 10), darkSteel);
      tauMount.position.set(0.46, 0.12, -1.16);
      const tauBody = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.52, 10), tauOrange);
      tauBody.rotation.x = Math.PI / 2;
      tauBody.position.set(0.46, 0.24, -1.24);
      const tauBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.36, 8), darkSteel);
      tauBarrel.rotation.x = Math.PI / 2;
      tauBarrel.position.set(0.46, 0.24, -1.58);
      grp.add(tauMount, tauBody, tauBarrel);

      // 4. Cockpit: red-brown striped bucket seat, steering wheel, dash & front nitrous tank
      const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.56), seatRed);
      seatBase.position.set(0, -0.20, 0.34);
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.68, 0.14), seatRed);
      seatBack.position.set(0, 0.14, 0.62);
      seatBack.rotation.x = -0.18;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.64, 0.15), seatStripe);
      stripe.position.set(0, 0.14, 0.62);
      stripe.rotation.x = -0.18;
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.28), darkSteel);
      dash.position.set(0, 0.02, -0.45);
      const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 16), darkSteel);
      steerWheel.position.set(0, 0.18, -0.22);
      steerWheel.rotation.x = -0.45;
      addTube(0, 0.02, -0.44, 0, 0.18, -0.22, 0.024, darkSteel);
      const nosTank = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.54, 12), tankGrey);
      nosTank.rotation.z = Math.PI / 2;
      nosTank.position.set(0, -0.05, -0.96);
      grp.add(seatBase, seatBack, stripe, dash, steerWheel, nosTank);

      // 5. Curved rusty-orange rear fenders & rear radio/antenna mast
      for (const fx of [-0.74, 0.74]) {
        const fender = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 1.05), rustFender);
        fender.position.set(fx, 0.18, 1.32);
        fender.rotation.x = 0.18;
        grp.add(fender);
      }
      const radioBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.30, 0.18), tankGrey);
      radioBox.position.set(-0.46, 0.62, 1.56);
      addTube(-0.46, 0.14, 1.58, -0.46, 1.48, 1.62, 0.014, darkSteel); // Tall antenna mast
      grp.add(radioBox);

      // 6. 4 Big Off-Road Tires + Olive-Tan Steel Rims + Teal Front Suspension Shocks
      for (const wx of [-1.06, 1.06]) {
        for (const wz of [-1.42, 1.42]) {
          const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.34, 16), wheelMat);
          tire.rotation.z = Math.PI / 2;
          tire.position.set(wx, -0.23, wz);
          const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 12), rimMat);
          rim.rotation.z = Math.PI / 2;
          rim.position.set(wx, -0.23, wz);
          grp.add(tire, rim);
          // Axles & Teal front suspension shocks
          addTube(wx > 0 ? 0.55 : -0.55, -0.23, wz, wx, -0.23, wz, 0.034, darkSteel);
          if (wz < 0) {
            addTube(wx * 0.76, -0.22, wz, wx * 0.58, 0.24, wz + 0.08, 0.042, shockTeal);
          }
        }
      }
      return grp;
    }

    if (def.kind === 'bandage') {
      const grp = new THREE.Group();
      const whiteCloth = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
      const redCross = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 });
      const roll = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.30), whiteCloth);
      const wrap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.30, 14), whiteCloth);
      wrap1.rotation.x = Math.PI / 2;
      wrap1.position.x = -0.20;
      const wrap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.30, 14), whiteCloth);
      wrap2.rotation.x = Math.PI / 2;
      wrap2.position.x = 0.20;
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.06), redCross);
      crossH.position.y = 0.095;
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.18), redCross);
      crossV.position.y = 0.095;
      grp.add(roll, wrap1, wrap2, crossH, crossV);
      return grp;
    }

    if (def.kind === 'skateboard') {
      const grp = new THREE.Group();
      const deckMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });
      const gripMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.95 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
      const truckMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 });

      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.82), deckMat);
      deck.position.y = 0.04;
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.008, 0.80), gripMat);
      grip.position.y = 0.058;
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.03, 0.16), gripMat);
      nose.position.set(0, 0.068, -0.46);
      nose.rotation.x = 0.32;
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.03, 0.16), gripMat);
      tail.position.set(0, 0.068, 0.46);
      tail.rotation.x = -0.32;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.01, 0.78), stripeMat);
      stripe.position.y = 0.022;
      grp.add(deck, grip, nose, tail, stripe);

      for (const tz of [-0.26, 0.26]) {
        const truck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.05), truckMat);
        truck.position.set(0, -0.005, tz);
        grp.add(truck);
        for (const wx of [-0.15, 0.15]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.038, 12), wheelMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(wx, -0.02, tz);
          grp.add(wheel);
        }
      }
      return grp;
    }

    if (def.kind === 'thruster_ent') {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.55, 16), mat);
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.22, 16),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.6 })
      );
      cone.position.y = 0.36;
      grp.add(body, cone);
      return grp;
    }

    if (def.kind === 'combine_barrier') {
      const grp = new THREE.Group();
      const darkSteel = new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.4, metalness: 0.72 });
      const armorTrim = new THREE.MeshStandardMaterial({ color: 0x3b4b5c, roughness: 0.45, metalness: 0.65 });
      const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

      const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 0.78), darkSteel);
      base.position.y = -0.22;
      const topPlate = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.34, 0.56), armorTrim);
      topPlate.position.y = 0.36;
      // Glowing Combine energy strip
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.11, 0.82), cyanGlow);
      strip.position.y = 0.08;
      // Mounted defensive gun pod on top
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.42), darkSteel);
      pod.position.set(0, 0.62, 0);
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.52, 8),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85 })
      );
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.62, 0.32);
      grp.add(base, topPlate, strip, pod, barrel);
      return grp;
    }

    if (def.kind === 'error') {
      const grp = new THREE.Group();
      // Iconic Source Engine models/error.mdl — tall condensed extruded glowing red 3D "ERROR"!
      const errMat = new THREE.MeshStandardMaterial({
        color: 0xff1e1e,
        emissive: 0xaa0808,
        emissiveIntensity: 0.65,
        roughness: 0.35,
        metalness: 0.1
      });
      const depth = 0.24;
      const extOpts = { depth, bevelEnabled: false, curveSegments: 14 };

      // Helper to build extruded E, R, O shapes (height ~0.88, width ~0.26)
      const makeE = () => {
        const s = new THREE.Shape();
        s.moveTo(0, 0); s.lineTo(0.24, 0); s.lineTo(0.24, 0.12); s.lineTo(0.08, 0.12);
        s.lineTo(0.08, 0.38); s.lineTo(0.21, 0.38); s.lineTo(0.21, 0.50); s.lineTo(0.08, 0.50);
        s.lineTo(0.08, 0.76); s.lineTo(0.24, 0.76); s.lineTo(0.24, 0.88); s.lineTo(0, 0.88);
        s.closePath();
        return new THREE.ExtrudeGeometry(s, extOpts);
      };
      const makeR = () => {
        const s = new THREE.Shape();
        s.moveTo(0, 0); s.lineTo(0.08, 0); s.lineTo(0.08, 0.38); s.lineTo(0.13, 0.38);
        s.lineTo(0.21, 0); s.lineTo(0.29, 0); s.lineTo(0.20, 0.41);
        s.quadraticCurveTo(0.27, 0.47, 0.27, 0.64);
        s.quadraticCurveTo(0.27, 0.88, 0.15, 0.88);
        s.lineTo(0, 0.88); s.closePath();
        const hole = new THREE.Path();
        hole.moveTo(0.08, 0.50); hole.lineTo(0.14, 0.50);
        hole.quadraticCurveTo(0.19, 0.50, 0.19, 0.63);
        hole.quadraticCurveTo(0.19, 0.76, 0.14, 0.76);
        hole.lineTo(0.08, 0.76); hole.closePath();
        s.holes.push(hole);
        return new THREE.ExtrudeGeometry(s, extOpts);
      };
      const makeO = () => {
        const s = new THREE.Shape();
        s.absellipse(0.15, 0.44, 0.15, 0.44, 0, Math.PI * 2, false, 0);
        const hole = new THREE.Path();
        hole.absellipse(0.15, 0.44, 0.085, 0.31, 0, Math.PI * 2, true, 0);
        s.holes.push(hole);
        return new THREE.ExtrudeGeometry(s, extOpts);
      };

      const gE = makeE();
      const gR = makeR();
      const gO = makeO();
      const specs = [
        [gE, -0.76], [gR, -0.48], [gR, -0.16], [gO, 0.16], [gR, 0.50]
      ];
      for (const [geo, lx] of specs) {
        const m = new THREE.Mesh(geo, errMat);
        m.position.set(lx, -0.44, -depth / 2);
        grp.add(m);
      }
      return grp;
    }

    if (def.kind === 'chair') {
      const grp = new THREE.Group();
      // Iconic HL2 weathered sage-cream swivel office chair with 5-spoke base & 5 caster wheels!
      if (!this._chairFabricMat) {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#c8cec4';
        ctx.fillRect(0, 0, 128, 128);
        const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
        g.addColorStop(0, 'rgba(92,88,72,0.52)');
        g.addColorStop(1, 'rgba(92,88,72,0.0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        this._chairFabricMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 });
      }
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.55, metalness: 0.65 });
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0xd4d4c8, roughness: 0.5, metalness: 0.3 });

      // Cushioned seat + rounded backrest + dark steel spine bracket
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.085, 0.48), this._chairFabricMat);
      seat.position.y = -0.02;
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.055), frameMat);
      spine.position.set(0, 0.16, -0.24);
      spine.rotation.x = -0.12;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.085), this._chairFabricMat);
      back.position.set(0, 0.34, -0.26);
      // Central pneumatic column
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.38, 10), frameMat);
      stem.position.y = -0.23;
      grp.add(seat, spine, back, stem);

      // 5-spoke rolling star base + 5 caster wheels
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.045, 0.32), frameMat);
        spoke.position.set(Math.sin(ang) * 0.15, -0.40, Math.cos(ang) * 0.15);
        spoke.rotation.y = ang;
        spoke.rotation.x = 0.18;
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.055, 10), wheelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.rotation.y = ang;
        wheel.position.set(Math.sin(ang) * 0.29, -0.49, Math.cos(ang) * 0.29);
        grp.add(spoke, wheel);
      }
      return grp;
    }

    if (def.kind === 'npc' || def.kind === 'ragdoll') {
      return this.buildHumanoidMesh(def);
    }

    if (def.kind === 'nextbot') {
      const { texture } = getNextbotTexture(def);
      const grp = new THREE.Group();
      const boardMat = new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.DoubleSide,
        transparent: true,
        alphaTest: 0.12
      });
      const board = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 2.2), boardMat);
      board.position.y = 0.08;
      // Subtle floor glow ring under Nextbot
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.52, 0.72, 24),
        new THREE.MeshBasicMaterial({ color: def.fg, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -1.0;
      grp.add(board, ring);
      return grp;
    }

    return new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
  }

  buildHumanoidMesh(def) {
    const grp = new THREE.Group();
    const isCombine = def.npcType === 'combine';
    const isDummy = def.kind === 'ragdoll';

    if (isCombine) {
      // Iconic HL2 Combine Elite Soldier (white armor, single glowing red cyclops eye, winged-skull backplate, crimson thigh pads & AR2!)
      const whiteArmor = new THREE.MeshStandardMaterial({ color: 0xdbe0e4, roughness: 0.55, metalness: 0.18 });
      const clothWhite = new THREE.MeshStandardMaterial({ color: 0xc5ccd1, roughness: 0.82 });
      const darkTrim = new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.65, metalness: 0.35 });
      const crimsonPad = new THREE.MeshStandardMaterial({ color: 0x8f181c, roughness: 0.52, metalness: 0.22 });
      const redOptic = new THREE.MeshBasicMaterial({ color: 0xff2424 });

      // Procedural Combine Elite winged-skull emblem for the backplate
      if (!this._combineBackMat) {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#aeb6bc';
        ctx.fillRect(0, 0, 128, 128);
        ctx.strokeStyle = '#18181b';
        ctx.fillStyle = '#f8fafc';
        ctx.lineWidth = 4;
        // Winged diamond emblem
        ctx.beginPath();
        ctx.moveTo(64, 112); ctx.lineTo(22, 68); ctx.lineTo(44, 18); ctx.lineTo(54, 48);
        ctx.lineTo(74, 48); ctx.lineTo(84, 18); ctx.lineTo(106, 68); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Skull inside emblem
        ctx.beginPath(); ctx.arc(64, 68, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#18181b';
        ctx.beginPath(); ctx.arc(57, 65, 4.5, 0, Math.PI * 2); ctx.arc(71, 65, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(56, 75, 16, 4);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        this._combineBackMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 });
      }

      // Legs with white trousers, crimson ribbed thigh armor pads & black combat boots
      const makeEliteLeg = (side) => {
        const leg = new THREE.Group();
        leg.position.set(side * 0.13, -0.48, 0);
        const pant = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.54, 0.22), clothWhite);
        pant.position.y = 0.12;
        const thighPad = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.25), crimsonPad);
        thighPad.position.set(side * 0.08, 0.16, 0.02);
        const boot = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.30, 0.26), darkTrim);
        boot.position.set(0, -0.26, 0.02);
        leg.add(pant, thighPad, boot);
        return leg;
      };
      const leftLeg = makeEliteLeg(-1);
      const rightLeg = makeEliteLeg(1);

      // Bulky white chest plate, padded collar, groin guard & winged-skull backplate
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.66, 0.30), whiteArmor);
      torso.position.set(0, 0.22, 0);
      const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.08), [whiteArmor, whiteArmor, whiteArmor, whiteArmor, whiteArmor, this._combineBackMat]);
      backPlate.position.set(0, 0.24, -0.17);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.28), darkTrim);
      collar.position.set(0, 0.56, 0);
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.10, 0.32), darkTrim);
      belt.position.set(0, -0.09, 0);
      const groinPad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.10), whiteArmor);
      groinPad.position.set(0, -0.18, 0.14);

      // Arms with bulky white angled shoulder pauldrons & black tactical gloves
      const makeEliteArm = (side) => {
        const arm = new THREE.Group();
        arm.position.set(side * 0.35, 0.22, 0);
        const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.18), clothWhite);
        const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.24), whiteArmor);
        pauldron.position.set(side * 0.06, 0.16, 0);
        pauldron.rotation.z = -side * 0.18;
        const glove = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.16), darkTrim);
        glove.position.y = -0.26;
        arm.add(sleeve, pauldron, glove);
        return arm;
      };
      const leftArm = makeEliteArm(-1);
      const rightArm = makeEliteArm(1);

      // Rounded white Combine Elite helmet + SINGLE glowing red cyclops optic + chin respirator + dark ear pods!
      const headGrp = new THREE.Group();
      headGrp.position.set(0, 0.74, 0);
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), whiteArmor);
      helmet.scale.set(0.92, 1.08, 1.0);
      const opticRim = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.04, 12), darkTrim);
      opticRim.rotation.x = Math.PI / 2;
      opticRim.position.set(0, 0.03, 0.155);
      const opticEye = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.046, 12), redOptic);
      opticEye.rotation.x = Math.PI / 2;
      opticEye.position.set(0, 0.03, 0.16);
      const respirator = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.06, 10), darkTrim);
      respirator.rotation.x = Math.PI / 2;
      respirator.position.set(0, -0.075, 0.145);
      const backDome = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.18, 0.12), darkTrim);
      backDome.position.set(0, 0.02, -0.11);
      for (const sx of [-0.165, 0.165]) {
        const ear = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.12, 0.08), darkTrim);
        ear.position.set(sx, -0.02, 0.02);
        headGrp.add(ear);
      }
      headGrp.add(helmet, opticRim, opticEye, respirator, backDome);

      // Overwatch AR2 Pulse Rifle held in right hand
      const gunMat = new THREE.MeshStandardMaterial({ color: 0x181c22, metalness: 0.75, roughness: 0.35 });
      const gun = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.62), gunMat);
      gun.position.set(0.32, 0.16, 0.34);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.032, 0.24), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      glow.position.set(0.32, 0.20, 0.38);
      rightArm.rotation.x = -1.2;
      rightArm.position.set(0.34, 0.28, 0.14);

      grp.add(leftLeg, rightLeg, torso, backPlate, collar, belt, groinPad, leftArm, rightArm, headGrp, gun, glow);
      grp.userData.limbs = { leftLeg, rightLeg, leftArm, rightArm, isCombine: true };
      return grp;
    }

    if (isDummy) {
      // Iconic HL2/GMod Dr. Isaac Kleiner Physics Ragdoll (white lab coat, blue shirt & tie, gray slacks, bald head + glasses!)
      const coatMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.72 });
      const shirtMat = new THREE.MeshStandardMaterial({ color: 0x6488a8, roughness: 0.78 });
      const tieMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.6 });
      const slackMat = new THREE.MeshStandardMaterial({ color: 0x525d68, roughness: 0.85 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.7 });
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xe8bc9e, roughness: 0.65 });
      const glassFrame = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4, metalness: 0.6 });
      const faceTex = createHumanoidFaceTexture('citizen');
      const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.55 });

      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.11, -0.48, 0);
      leftLeg.add(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.72, 0.19), slackMat));
      const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.25), shoeMat);
      shoeL.position.set(0, -0.36, 0.03);
      leftLeg.add(shoeL);
      const rightLeg = new THREE.Group();
      rightLeg.position.set(0.11, -0.48, 0);
      rightLeg.add(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.72, 0.19), slackMat));
      const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.25), shoeMat);
      shoeR.position.set(0, -0.36, 0.03);
      rightLeg.add(shoeR);

      // Blue shirt + navy tie + open white lab coat & lower coat skirt flaps + pocket pen
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.64, 0.24), shirtMat);
      torso.position.set(0, 0.22, 0);
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.03), tieMat);
      tie.position.set(0, 0.24, 0.125);
      const coatBack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.94, 0.09), coatMat);
      coatBack.position.set(0, 0.06, -0.10);
      const coatL = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.94, 0.28), coatMat);
      coatL.position.set(-0.17, 0.06, 0.0);
      const coatR = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.94, 0.28), coatMat);
      coatR.position.set(0.17, 0.06, 0.0);
      const pen = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.07, 0.02), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
      pen.position.set(0.14, 0.36, 0.145);

      const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.58, 0.17), coatMat);
      leftArm.position.set(-0.33, 0.20, 0);
      const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.58, 0.17), coatMat);
      rightArm.position.set(0.33, 0.20, 0);

      // Bald Kleiner head with side gray hair fringe & round black glasses
      const headGrp = new THREE.Group();
      headGrp.position.set(0, 0.72, 0);
      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.30, 0.26),
        [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat]
      );
      const specL = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 6, 12), glassFrame);
      specL.position.set(-0.055, 0.025, 0.138);
      const specR = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 6, 12), glassFrame);
      specR.position.set(0.055, 0.025, 0.138);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.012), glassFrame);
      bridge.position.set(0, 0.025, 0.138);
      headGrp.add(head, specL, specR, bridge);

      grp.add(leftLeg, rightLeg, torso, tie, coatBack, coatL, coatR, pen, leftArm, rightArm, headGrp);
      grp.userData.limbs = { leftLeg, rightLeg, leftArm, rightArm, isCombine: false };
      return grp;
    }

    // Classic HL2 City 17 Citizen NPC (alternating teal-blue & beige-tan jackets, dark denim jeans & brown boots!)
    const isBeige = Math.random() > 0.5;
    const jacketMat = new THREE.MeshStandardMaterial({ color: isBeige ? 0xb5aa92 : 0x2d5868, roughness: 0.84 });
    const collarMat = new THREE.MeshStandardMaterial({ color: isBeige ? 0x6b6656 : 0x1d3b47, roughness: 0.85 });
    const jeansMat = new THREE.MeshStandardMaterial({ color: 0x22344a, roughness: 0.88 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.8 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe5b89b, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x2c2018, roughness: 0.88 });
    const faceTex = createHumanoidFaceTexture('citizen');
    const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.55 });

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.115, -0.48, 0);
    leftLeg.add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.21), jeansMat));
    const cBootL = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.13, 0.25), bootMat);
    cBootL.position.set(0, -0.35, 0.02);
    leftLeg.add(cBootL);
    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.115, -0.48, 0);
    rightLeg.add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.21), jeansMat));
    const cBootR = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.13, 0.25), bootMat);
    cBootR.position.set(0, -0.35, 0.02);
    rightLeg.add(cBootR);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.66, 0.25), jacketMat);
    torso.position.set(0, 0.22, 0);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.24), collarMat);
    collar.position.set(0, 0.55, 0);

    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.58, 0.17), jacketMat);
    leftArm.position.set(-0.33, 0.2, 0);
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.58, 0.17), jacketMat);
    rightArm.position.set(0.33, 0.2, 0);

    const headGrp = new THREE.Group();
    headGrp.position.set(0, 0.72, 0);
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.27, 0.29, 0.27),
      [skinMat, skinMat, hairMat, skinMat, faceMat, hairMat]
    );
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.28), hairMat);
    hairTop.position.set(0, 0.13, -0.01);
    headGrp.add(head, hairTop);

    grp.add(leftLeg, rightLeg, torso, collar, leftArm, rightArm, headGrp);
    grp.userData.limbs = { leftLeg, rightLeg, leftArm, rightArm, isCombine: false };
    return grp;
  }

  generateThumbnails() {
    const size = 128;
    const rt = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    rt.setSize(size, size);
    rt.outputColorSpace = THREE.SRGBColorSpace;

    const thumbScene = new THREE.Scene();
    const amb = new THREE.AmbientLight(0xffffff, 1.4);
    const dir = new THREE.DirectionalLight(0xfff5e0, 1.9);
    dir.position.set(4, 6, 5);
    thumbScene.add(amb, dir);

    const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 50);

    for (const def of PROP_CATALOG) {
      if (def.kind === 'nextbot') {
        this.thumbnails[def.id] = getNextbotTexture(def).thumb;
        continue;
      }
      const mesh = this.buildMeshForDef(def);
      thumbScene.add(mesh);

      const box = new THREE.Box3().setFromObject(mesh);
      const center = new THREE.Vector3();
      const sphere = new THREE.Sphere();
      box.getCenter(center);
      box.getBoundingSphere(sphere);
      const dist = Math.max(1.4, sphere.radius * 2.8);
      cam.position.set(center.x + dist * 0.72, center.y + dist * 0.56, center.z + dist * 0.8);
      cam.lookAt(center);

      rt.render(thumbScene, cam);
      this.thumbnails[def.id] = rt.domElement.toDataURL('image/png');
      thumbScene.remove(mesh);
    }

    rt.dispose();
  }

  spawnProp(defId, position, quaternion = null, recordUndo = true) {
    const def = PROP_CATALOG.find(p => p.id === defId);
    if (!def) return null;

    const mesh = this.buildMeshForDef(def);
    mesh.position.copy(position);
    if (quaternion) mesh.quaternion.copy(quaternion);

    mesh.traverse(obj => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    let body;
    if (def.kind === 'nextbot') {
      body = new CANNON.Body({
        mass: 65,
        material: this.physMaterials.player,
        fixedRotation: true,
        allowSleep: false,
        linearDamping: 0.03
      });
      body.addShape(new CANNON.Sphere(0.44), new CANNON.Vec3(0, -0.62, 0));
      body.addShape(new CANNON.Sphere(0.44), new CANNON.Vec3(0, 0.35, 0));
    } else {
      let shape;
      if (def.kind === 'box' || def.kind === 'combine_barrier' || def.kind === 'error' || def.kind === 'chair' || def.kind === 'skateboard' || def.kind === 'bandage' || def.kind === 'car' || def.kind === 'gas_can' || def.kind === 'shipping_container' || def.kind === 'cinder_block' || def.kind === 'metal_plate' || def.kind === 'npc' || def.kind === 'ragdoll') {
        const [sx, sy, sz] = def.size;
        shape = new CANNON.Box(new CANNON.Vec3(sx / 2, sy / 2, sz / 2));
      } else if (def.kind === 'cylinder' || def.kind === 'thruster_ent') {
        shape = new CANNON.Cylinder(def.radius, def.radius, def.height, 14);
      } else if (def.kind === 'sphere') {
        shape = new CANNON.Sphere(def.radius);
      } else if (def.size) {
        const [sx, sy, sz] = def.size;
        shape = new CANNON.Box(new CANNON.Vec3(sx / 2, sy / 2, sz / 2));
      }

      const physMat = def.material === 'bouncy' ? this.physMaterials.bouncy : def.kind === 'car' ? this.physMaterials.player : this.physMaterials.prop;
      body = new CANNON.Body({
        mass: def.mass,
        material: physMat,
        shape,
        linearDamping: def.kind === 'car' ? 0.35 : 0.08,
        angularDamping: (def.kind === 'npc' || def.kind === 'car') ? 0.94 : 0.18
      });
    }
    body.position.set(position.x, position.y, position.z);
    if (quaternion && def.kind !== 'nextbot') body.quaternion.set(quaternion.x, quaternion.y, quaternion.z, quaternion.w);
    if (def.material === 'bouncy') {
      body.linearDamping = 0.02;
    }

    const prop = {
      uid: Math.random().toString(36).slice(2, 10),
      def,
      mesh,
      body,
      hp: def.hp ?? (def.explosive ? 35 : def.breakable ? 15 : def.kind === 'nextbot' ? 1500 : (def.kind === 'npc' || def.kind === 'ragdoll') ? 250 : 999),
      frozen: false,
      baseMass: def.kind === 'nextbot' ? 65 : def.mass,
      scale: 1,
      motorActive: false,
      noCollide: false,
      retaliateTimer: 0,
      shootCooldown: 0,
      isThrusterEnt: def.kind === 'thruster_ent',
      npcState: def.kind === 'npc' ? { yaw: Math.random() * Math.PI * 2, walkTimer: 0, phase: 0, dead: false } : null,
      nextbotState: def.kind === 'nextbot' ? { speed: def.speed || 21.2, attackCooldown: 0, pulseTimer: 0, lastDist: 0, spawnFreezeTimer: 5.0 } : null,
      alive: true
    };

    // Tag all meshes back to prop for raycasting
    mesh.userData.prop = prop;
    mesh.traverse(c => { c.userData.prop = prop; });
    body.userData = { prop };

    body.addEventListener('collide', (e) => {
      if (!prop.alive) return;
      const relVel = Math.abs(e.contact.getImpactVelocityAlongNormal());
      if (relVel > 2.2) {
        audio.playPropImpact(relVel, def.material);
      }
      // Gravity Gun punted-prop physics combat damage!
      const otherBody = e.contact.bi === body ? e.contact.bj : e.contact.bi;
      const otherProp = otherBody?.userData?.prop;
      if (otherProp && otherProp.puntedUntil > performance.now() && relVel > 4.0) {
        const physDmg = Math.max(15, Math.round(relVel * Math.max(8, otherProp.baseMass || 15) * 0.28));
        this.deferredHits.push({ prop, amount: physDmg });
      }
      if (def.explosive && relVel > 13.5) {
        this.deferredHits.push({ prop, amount: 100 });
      } else if (def.breakable && relVel > 15.0) {
        this.deferredHits.push({ prop, amount: 100 });
      }
    });

    this.scene.add(mesh);
    this.world.addBody(body);
    this.props.push(prop);
    if (prop.npcState) this.npcs.push(prop);
    if (prop.nextbotState) {
      this.nextbots.push(prop);
      // Freeze newly spawned Nextbots for 5 seconds so player/soldiers/barriers have prep time
      this.freezeProp(prop, true);
    }

    if (prop.isThrusterEnt) {
      this.attachThruster(prop, new THREE.Vector3(0, -0.28, 0), new THREE.Vector3(0, 1, 0), 220);
    }

    if (recordUndo) {
      this.undoStack.push({ type: 'spawn', prop });
      if (this.undoStack.length > 60) this.undoStack.shift();
    }

    return prop;
  }

  damageProp(prop, amount, impactDir = null) {
    if (!prop || !prop.alive) return;
    if (prop.def.thrusterOnHit && impactDir && !prop.rocketing) {
      prop.rocketing = true;
      this.attachThruster(prop, new THREE.Vector3(0, -0.4, 0), new THREE.Vector3(0, 1, 0), 420);
      this.thrustersActive = true;
      setTimeout(() => {
        if (prop.alive) this.explodeProp(prop);
      }, 1300);
      return;
    }

    // Trigger defensive gunfire retaliation if a Combine/Concrete Barrier or Combine Soldier is attacked!
    if (prop.def.shootsBackOnHit && impactDir) {
      if (prop.retaliateTimer <= 0) {
        prop.shootCooldown = 0.08;
        this.onNotify(`${prop.def.name} is shooting back!`, 'warn');
      }
      prop.retaliateTimer = 8.0;
    }

    prop.hp -= Math.max(1, Math.round(amount * 0.5));
    if (prop.hp <= 0) {
      if (prop.def.explosive) {
        this.explodeProp(prop);
      } else if (prop.def.breakable) {
        this.removeProp(prop, false);
        audio.playPropImpact(8, 'wood');
      } else if (prop.def.kind === 'nextbot' || prop.def.kind === 'npc' || prop.def.kind === 'ragdoll' || prop.def.kind === 'combine_barrier') {
        this.removeProp(prop, false);
        audio.playBalloonPop();
        this.onNotify(`Eliminated ${prop.def.name}`);
      }
    }
  }

  explodeProp(prop) {
    if (!prop || !prop.alive) return;
    const pos = new THREE.Vector3(prop.body.position.x, prop.body.position.y, prop.body.position.z);
    this.removeProp(prop, false);
    this.onExplode(pos, 10, 650);
  }

  removeProp(prop, recordUndo = false) {
    if (!prop || !prop.alive) return;
    prop.alive = false;

    // Remove welds referencing this prop
    for (let i = this.welds.length - 1; i >= 0; i--) {
      const w = this.welds[i];
      if (w.bodyA === prop.body || w.bodyB === prop.body) {
        this.world.removeConstraint(w);
        this.welds.splice(i, 1);
      }
    }

    // Remove balloons
    for (let i = this.balloons.length - 1; i >= 0; i--) {
      if (this.balloons[i].prop === prop) {
        this.scene.remove(this.balloons[i].mesh);
        this.scene.remove(this.balloons[i].line);
        this.balloons.splice(i, 1);
      }
    }

    // Remove thrusters
    for (let i = this.thrusters.length - 1; i >= 0; i--) {
      if (this.thrusters[i].prop === prop) {
        this.thrusters.splice(i, 1);
      }
    }

    // Remove fire
    for (let i = this.burning.length - 1; i >= 0; i--) {
      if (this.burning[i].prop === prop) {
        this.scene.remove(this.burning[i].light);
        this.burning.splice(i, 1);
      }
    }

    // Remove hoverballs
    for (let i = this.hoverballs.length - 1; i >= 0; i--) {
      if (this.hoverballs[i].prop === prop) {
        this.hoverballs.splice(i, 1);
      }
    }

    // Remove elastics
    for (let i = this.elastics.length - 1; i >= 0; i--) {
      const el = this.elastics[i];
      if (el.propA === prop || el.propB === prop) {
        this.scene.remove(el.line);
        el.line.geometry.dispose();
        this.elastics.splice(i, 1);
      }
    }

    // Remove ropes
    for (let i = this.ropes.length - 1; i >= 0; i--) {
      const rp = this.ropes[i];
      if (rp.propA === prop || rp.propB === prop) {
        this.world.removeConstraint(rp.constraint);
        this.scene.remove(rp.line);
        rp.line.geometry.dispose();
        this.ropes.splice(i, 1);
      }
    }

    // Remove lamps, trails, emitters, turrets, remote bombs
    for (let i = this.lamps.length - 1; i >= 0; i--) {
      if (this.lamps[i].prop === prop) {
        this.scene.remove(this.lamps[i].light);
        this.lamps.splice(i, 1);
      }
    }
    this.trails = this.trails.filter(t => t.prop !== prop);
    this.emitters = this.emitters.filter(e => e.prop !== prop);
    this.turrets = this.turrets.filter(t => t.prop !== prop);
    this.remoteBombs = this.remoteBombs.filter(b => b !== prop);

    this.scene.remove(prop.mesh);
    this.world.removeBody(prop.body);
    this.props = this.props.filter(p => p !== prop);
    this.npcs = this.npcs.filter(p => p !== prop);
    this.nextbots = this.nextbots.filter(p => p !== prop);

    if (recordUndo) {
      this.undoStack.push({
        type: 'remove',
        defId: prop.def.id,
        pos: new THREE.Vector3(prop.body.position.x, prop.body.position.y, prop.body.position.z),
        quat: new THREE.Quaternion(prop.body.quaternion.x, prop.body.quaternion.y, prop.body.quaternion.z, prop.body.quaternion.w)
      });
    }
  }

  freezeProp(prop, frozen) {
    if (!prop || !prop.alive) return;
    prop.frozen = frozen;
    if (frozen) {
      prop.body.type = CANNON.Body.STATIC;
      prop.body.mass = 0;
      prop.body.velocity.set(0, 0, 0);
      prop.body.angularVelocity.set(0, 0, 0);
      prop.body.updateMassProperties();
    } else {
      prop.body.type = CANNON.Body.DYNAMIC;
      prop.body.mass = prop.baseMass;
      prop.body.updateMassProperties();
      prop.body.wakeUp();
    }
  }

  setPropColor(prop, hexColor) {
    prop.mesh.traverse(obj => {
      if (obj.isMesh && obj.material) {
        if (!obj.userData.clonedMat) {
          obj.material = obj.material.clone();
          obj.userData.clonedMat = true;
        }
        obj.material.color.set(hexColor);
      }
    });
  }

  setPropMaterial(prop, matKey) {
    const newMat = this.createMaterialForProp(prop.def, matKey);
    prop.mesh.traverse(obj => {
      if (obj.isMesh) {
        obj.material = newMat.clone();
        obj.userData.clonedMat = true;
      }
    });
  }

  scaleProp(prop, factor) {
    const next = Math.min(3.5, Math.max(0.35, prop.scale * factor));
    const ratio = next / prop.scale;
    prop.scale = next;
    prop.mesh.scale.setScalar(next);
    for (const s of prop.body.shapes) {
      if (s.halfExtents) {
        s.halfExtents.scale(ratio, s.halfExtents);
        s.updateConvexPolyhedronRepresentation?.();
      } else if (s.radius !== undefined && s.height !== undefined) {
        s.radius *= ratio;
        s.height *= ratio;
      } else if (s.radius !== undefined) {
        s.radius *= ratio;
      }
    }
    prop.body.updateBoundingRadius();
    prop.body.aabbNeedsUpdate = true;
  }

  attachBalloon(prop, worldHitPoint, color = '#ff3b6b') {
    const localAnchor = new THREE.Vector3().copy(worldHitPoint);
    prop.mesh.worldToLocal(localAnchor);

    const balloonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 16, 12),
      new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.05 })
    );
    balloonMesh.scale.set(1, 1.18, 1);
    balloonMesh.castShadow = true;
    balloonMesh.position.copy(worldHitPoint).add(new THREE.Vector3(0, 1.6, 0));
    this.scene.add(balloonMesh);

    const lineGeo = new THREE.BufferGeometry().setFromPoints([worldHitPoint, balloonMesh.position]);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xe2e8f0 });
    const line = new THREE.Line(lineGeo, lineMat);
    this.scene.add(line);

    this.balloons.push({
      prop,
      localAnchor,
      mesh: balloonMesh,
      line,
      force: 185,
      swayOffset: Math.random() * 6.28
    });
  }

  attachThruster(prop, localPos, localDir, force = 320) {
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.16, 0.34, 12),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 })
    );
    nozzle.position.copy(localPos);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), localDir.clone().normalize());
    nozzle.quaternion.copy(q);
    prop.mesh.add(nozzle);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.45, 10),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    );
    flame.position.set(0, -0.35, 0);
    flame.rotation.x = Math.PI;
    flame.visible = false;
    nozzle.add(flame);

    this.thrusters.push({
      prop,
      localPos: localPos.clone(),
      localDir: localDir.clone().normalize(),
      force,
      nozzle,
      flame
    });
  }

  weldProps(propA, propB) {
    if (!propA || !propB || propA === propB) return false;
    const c = new CANNON.LockConstraint(propA.body, propB.body, { maxForce: 1e6 });
    this.world.addConstraint(c);
    this.welds.push(c);
    return true;
  }

  igniteProp(prop) {
    if (this.burning.some(b => b.prop === prop)) return;
    const light = new THREE.PointLight(0xff7722, 6, 8, 1.5);
    this.scene.add(light);
    this.burning.push({ prop, light, timer: 6.5, tick: 0 });
  }

  attachHoverball(prop, worldHitPoint) {
    const localPos = worldHitPoint.clone();
    prop.mesh.worldToLocal(localPos);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    orb.position.copy(localPos);
    prop.mesh.add(orb);
    this.hoverballs.push({ prop, targetY: prop.body.position.y + 0.5 });
  }

  attachElastic(propA, propB, pointA, pointB) {
    if (!propA || !propB || propA === propB) return false;
    const localA = pointA.clone();
    propA.mesh.worldToLocal(localA);
    const localB = pointB.clone();
    propB.mesh.worldToLocal(localB);
    const restLength = Math.max(0.8, pointA.distanceTo(pointB));
    const spring = new CANNON.Spring(propA.body, propB.body, {
      localAnchorA: new CANNON.Vec3(localA.x, localA.y, localA.z),
      localAnchorB: new CANNON.Vec3(localB.x, localB.y, localB.z),
      restLength,
      stiffness: 85,
      damping: 3.5
    });
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([pointA, pointB]),
      new THREE.LineBasicMaterial({ color: 0xfacc15 })
    );
    this.scene.add(line);
    this.elastics.push({ propA, propB, localA, localB, spring, line });
    return true;
  }

  makeBouncy(prop) {
    prop.body.material = this.physMaterials.bouncy;
    this.setPropColor(prop, '#f472b6');
  }

  toggleNoCollide(prop) {
    prop.noCollide = !prop.noCollide;
    prop.body.collisionResponse = !prop.noCollide;
    prop.body.collisionFilterMask = prop.noCollide ? 0 : -1;
    prop.mesh.traverse(obj => {
      if (obj.isMesh && obj.material) {
        if (!obj.userData.clonedMat) {
          obj.material = obj.material.clone();
          obj.userData.clonedMat = true;
        }
        obj.material.transparent = prop.noCollide;
        obj.material.opacity = prop.noCollide ? 0.45 : 1.0;
      }
    });
    return prop.noCollide;
  }

  toggleMotor(prop) {
    prop.motorActive = !prop.motorActive;
    return prop.motorActive;
  }

  makeExplosive(prop, worldHitPoint) {
    prop.def = { ...prop.def, explosive: true };
    prop.hp = 25;
    const localPos = worldHitPoint.clone();
    prop.mesh.worldToLocal(localPos);
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.14, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d })
    );
    pack.position.copy(localPos);
    prop.mesh.add(pack);
  }

  setPropMass(prop, factor) {
    if (prop.frozen) return;
    prop.baseMass = Math.max(0.5, Math.min(2000, prop.baseMass * factor));
    prop.body.mass = prop.baseMass;
    prop.body.updateMassProperties();
    prop.body.wakeUp();
  }

  attachRope(propA, propB, pointA, pointB) {
    if (!propA || !propB || propA === propB) return false;
    const localA = pointA.clone();
    propA.mesh.worldToLocal(localA);
    const localB = pointB.clone();
    propB.mesh.worldToLocal(localB);
    const dist = Math.max(0.8, pointA.distanceTo(pointB));
    const constraint = new CANNON.DistanceConstraint(propA.body, propB.body, dist, 1e6);
    this.world.addConstraint(constraint);
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([pointA, pointB]),
      new THREE.LineBasicMaterial({ color: 0xd6b48a })
    );
    this.scene.add(line);
    this.ropes.push({ propA, propB, localA, localB, constraint, line });
    return true;
  }

  attachLamp(prop, worldHitPoint, color = '#fef08a') {
    const localPos = worldHitPoint.clone();
    prop.mesh.worldToLocal(localPos);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 10, 8),
      new THREE.MeshBasicMaterial({ color })
    );
    bulb.position.copy(localPos);
    prop.mesh.add(bulb);
    const light = new THREE.PointLight(color, 18, 26, 1.4);
    light.position.copy(worldHitPoint);
    this.scene.add(light);
    this.lamps.push({ prop, localPos, light });
  }

  attachTrail(prop, color = '#38bdf8') {
    if (!this.trails.some(t => t.prop === prop)) {
      this.trails.push({ prop, color, timer: 0 });
    }
  }

  toggleMagnet(prop) {
    prop.isMagnet = !prop.isMagnet;
    return prop.isMagnet;
  }

  toggleRepulsor(prop) {
    prop.isRepulsor = !prop.isRepulsor;
    return prop.isRepulsor;
  }

  toggleAntiGrav(prop) {
    prop.antiGrav = !prop.antiGrav;
    return prop.antiGrav;
  }

  attachTurret(prop, worldHitPoint) {
    const localPos = worldHitPoint.clone();
    prop.mesh.worldToLocal(localPos);
    const turret = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.22, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 })
    );
    turret.position.copy(localPos);
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.36, 8),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 })
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, 0.22);
    turret.add(barrel);
    prop.mesh.add(turret);
    this.turrets.push({ prop, localPos, mesh: turret, cooldown: 0 });
  }

  attachEmitter(prop, color = '#38bdf8') {
    if (!this.emitters.some(e => e.prop === prop)) {
      this.emitters.push({ prop, color, timer: 0 });
    }
  }

  toggleJumpPad(prop) {
    prop.isJumpPad = !prop.isJumpPad;
    if (prop.isJumpPad) this.setPropColor(prop, '#22c55e');
    return prop.isJumpPad;
  }

  stackProp(prop) {
    const box = new THREE.Box3().setFromObject(prop.mesh);
    const h = Math.max(0.4, box.max.y - box.min.y);
    const pos = new THREE.Vector3(prop.body.position.x, prop.body.position.y + h + 0.05, prop.body.position.z);
    const quat = new THREE.Quaternion(prop.body.quaternion.x, prop.body.quaternion.y, prop.body.quaternion.z, prop.body.quaternion.w);
    return this.spawnProp(prop.def.id, pos, quat, true);
  }

  uprightProp(prop) {
    if (prop.frozen) this.freezeProp(prop, false);
    const euler = new THREE.Euler().setFromQuaternion(prop.mesh.quaternion, 'YXZ');
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), euler.y);
    prop.body.quaternion.set(q.x, q.y, q.z, q.w);
    prop.body.angularVelocity.set(0, 0, 0);
    prop.body.position.y += 0.25;
    prop.body.wakeUp();
  }

  armRemoteBomb(prop, worldHitPoint) {
    this.makeExplosive(prop, worldHitPoint);
    if (!this.remoteBombs.includes(prop)) {
      this.remoteBombs.push(prop);
    }
  }

  detonateAllBombs() {
    const list = [...this.remoteBombs];
    this.remoteBombs.length = 0;
    let count = 0;
    for (const p of list) {
      if (p.alive) {
        this.explodeProp(p);
        count++;
      }
    }
    return count;
  }

  undo() {
    const action = this.undoStack.pop();
    if (!action) {
      this.onNotify('Nothing to undo', 'warn');
      return;
    }
    if (action.type === 'spawn') {
      if (action.prop.alive) {
        this.removeProp(action.prop, false);
        this.onNotify(`Undid ${action.prop.def.name}`);
      } else {
        this.undo();
      }
    } else if (action.type === 'remove') {
      this.spawnProp(action.defId, action.pos, action.quat, false);
      this.onNotify('Restored removed prop');
    }
  }

  cleanupAll() {
    const copy = [...this.props];
    for (const p of copy) {
      this.removeProp(p, false);
    }
    this.undoStack.length = 0;
    this.onNotify('Cleaned up all props & entities', 'warn');
  }

  update(dt, time, waterZone, spawnParticles, player = null) {
    // Process deferred impact damage safely outside cannon-es world.step
    if (this.deferredHits.length > 0) {
      const hits = this.deferredHits.splice(0, this.deferredHits.length);
      for (const h of hits) {
        if (h.prop.alive) this.damageProp(h.prop, h.amount);
      }
    }

    // Sync mesh transforms & apply water buoyancy
    for (const p of this.props) {
      if (!p.alive) continue;
      p.mesh.position.set(p.body.position.x, p.body.position.y, p.body.position.z);
      p.mesh.quaternion.set(p.body.quaternion.x, p.body.quaternion.y, p.body.quaternion.z, p.body.quaternion.w);

      // Water buoyancy if inside sunken pool
      if (waterZone && !p.frozen && p.body.mass > 0) {
        const bx = p.body.position.x;
        const by = p.body.position.y;
        const bz = p.body.position.z;
        if (
          bx >= waterZone.minX && bx <= waterZone.maxX &&
          bz >= waterZone.minZ && bz <= waterZone.maxZ &&
          by < waterZone.surfaceY
        ) {
          const depth = Math.min(1.5, waterZone.surfaceY - by);
          const buoyantFactor = p.def.material === 'wood' || p.def.material === 'bouncy' ? 15.5 : 8.5;
          p.body.applyForce(new CANNON.Vec3(0, p.body.mass * buoyantFactor * depth, 0), new CANNON.Vec3(0, 0, 0));
          p.body.velocity.scale(0.96, p.body.velocity);
        }
      }
    }

    // Balloons lift
    for (const b of this.balloons) {
      if (!b.prop.alive) continue;
      const worldAnchor = b.localAnchor.clone().applyMatrix4(b.prop.mesh.matrixWorld);
      const targetPos = worldAnchor.clone().add(new THREE.Vector3(
        Math.sin(time * 2 + b.swayOffset) * 0.14,
        1.65,
        Math.cos(time * 1.7 + b.swayOffset) * 0.14
      ));
      b.mesh.position.lerp(targetPos, 0.25);

      const posAttr = b.line.geometry.attributes.position;
      posAttr.setXYZ(0, worldAnchor.x, worldAnchor.y, worldAnchor.z);
      posAttr.setXYZ(1, b.mesh.position.x, b.mesh.position.y - 0.34, b.mesh.position.z);
      posAttr.needsUpdate = true;

      if (!b.prop.frozen) {
        const rel = new CANNON.Vec3(
          worldAnchor.x - b.prop.body.position.x,
          worldAnchor.y - b.prop.body.position.y,
          worldAnchor.z - b.prop.body.position.z
        );
        b.prop.body.applyForce(new CANNON.Vec3(0, b.force, 0), rel);
        b.prop.body.wakeUp();
      }
    }

    // Thrusters
    for (const t of this.thrusters) {
      if (!t.prop.alive) continue;
      const active = this.thrustersActive || t.prop.rocketing;
      t.flame.visible = active;
      if (active && !t.prop.frozen) {
        t.flame.scale.set(1, 0.85 + Math.random() * 0.45, 1);
        const worldDir = t.localDir.clone().applyQuaternion(t.prop.mesh.quaternion);
        const worldPos = t.localPos.clone().applyQuaternion(t.prop.mesh.quaternion);
        t.prop.body.applyForce(
          new CANNON.Vec3(worldDir.x * t.force, worldDir.y * t.force, worldDir.z * t.force),
          new CANNON.Vec3(worldPos.x, worldPos.y, worldPos.z)
        );
        t.prop.body.wakeUp();
        if (Math.random() < 0.45) {
          const emitPos = t.prop.mesh.position.clone().add(worldPos);
          spawnParticles(emitPos, 1, 0xffaa33, 2.5, 0.35);
        }
      }
    }

    // Burning props
    for (let i = this.burning.length - 1; i >= 0; i--) {
      const f = this.burning[i];
      if (!f.prop.alive) {
        this.scene.remove(f.light);
        this.burning.splice(i, 1);
        continue;
      }
      f.timer -= dt;
      f.light.position.set(f.prop.body.position.x, f.prop.body.position.y + 0.6, f.prop.body.position.z);
      f.light.intensity = 5 + Math.random() * 4;
      if (Math.random() < 0.45) {
        spawnParticles(f.light.position.clone(), 2, Math.random() > 0.4 ? 0xff6b1a : 0xffcc33, 2.8, 0.45);
      }
      if (f.prop.def.explosive && f.timer < 5.0) {
        this.explodeProp(f.prop);
        continue;
      }
      if (f.timer <= 0) {
        this.scene.remove(f.light);
        this.burning.splice(i, 1);
      }
    }

    // Hoverballs
    for (const h of this.hoverballs) {
      if (!h.prop.alive || h.prop.frozen) continue;
      const errY = h.targetY - h.prop.body.position.y;
      const velY = h.prop.body.velocity.y;
      const forceY = h.prop.body.mass * (15.5 + errY * 18 - velY * 6);
      h.prop.body.applyForce(new CANNON.Vec3(0, forceY, 0), new CANNON.Vec3(0, 0, 0));
      h.prop.body.wakeUp();
    }

    // Elastics
    for (const el of this.elastics) {
      if (!el.propA.alive || !el.propB.alive) continue;
      el.spring.applyForce();
      const wA = el.localA.clone().applyMatrix4(el.propA.mesh.matrixWorld);
      const wB = el.localB.clone().applyMatrix4(el.propB.mesh.matrixWorld);
      const attr = el.line.geometry.attributes.position;
      attr.setXYZ(0, wA.x, wA.y, wA.z);
      attr.setXYZ(1, wB.x, wB.y, wB.z);
      attr.needsUpdate = true;
    }

    // Motorized spin props + Anti-Grav + Magnet + Repulsor + JumpPad
    for (const p of this.props) {
      if (!p.alive) continue;
      if (p.motorActive && !p.frozen) {
        p.body.angularVelocity.y = 7.5;
        p.body.wakeUp();
      }
      if (p.antiGrav && !p.frozen) {
        p.body.applyForce(new CANNON.Vec3(0, p.body.mass * 15.5, 0), new CANNON.Vec3(0, 0, 0));
        p.body.velocity.scale(0.985, p.body.velocity);
        p.body.wakeUp();
      }
      if (p.isMagnet || p.isRepulsor) {
        const sign = p.isMagnet ? 1 : -1;
        const mp = p.body.position;
        for (const other of this.props) {
          if (other === p || !other.alive || other.frozen) continue;
          const dx = mp.x - other.body.position.x;
          const dy = mp.y - other.body.position.y;
          const dz = mp.z - other.body.position.z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > 0.4 && d2 < 225) {
            const dist = Math.sqrt(d2);
            const f = sign * (other.body.mass * 24) / Math.max(1.5, dist);
            other.body.applyForce(new CANNON.Vec3((dx / dist) * f, (dy / dist) * f + (p.isRepulsor ? 45 : 0), (dz / dist) * f), new CANNON.Vec3(0, 0, 0));
            other.body.wakeUp();
          }
        }
      }
      if (p.isJumpPad && player) {
        const dx = player.body.position.x - p.body.position.x;
        const dy = player.body.position.y - p.body.position.y;
        const dz = player.body.position.z - p.body.position.z;
        if (Math.hypot(dx, dz) < 1.6 && dy > 0 && dy < 1.8) {
          player.body.velocity.y = 18.5;
          audio.playGravPunt();
        }
      }
      // Combine Barrier auto-defends against nearby UNFROZEN Nextbots (never shoots frozen Nextbots!)
      if (p.def.kind === 'combine_barrier' && !p.frozen) {
        if (p.shootCooldown > 0) p.shootCooldown -= dt;
        if (p.shootCooldown <= 0) {
          let nearestNb = null;
          let bestNbDist = 38;
          for (const nb of this.nextbots) {
            if (!nb.alive || nb.frozen) continue;
            const d = Math.hypot(nb.body.position.x - p.body.position.x, nb.body.position.z - p.body.position.z);
            if (d < bestNbDist) { bestNbDist = d; nearestNb = nb; }
          }
          if (nearestNb) {
            p.shootCooldown = 0.28;
            const origin = new THREE.Vector3(p.body.position.x, p.body.position.y + 0.55, p.body.position.z);
            const nbPos = new THREE.Vector3(nearestNb.body.position.x, nearestNb.body.position.y + 0.15, nearestNb.body.position.z);
            const shotDir = nbPos.clone().sub(origin).normalize();
            audio.playGunshot(290, false, true);
            spawnParticles(origin, 4, 0x38bdf8, 3.0, 0.16);
            spawnParticles(nbPos, 5, 0x38bdf8, 3.2, 0.2);
            const line = new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([origin, nbPos]),
              new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 })
            );
            this.scene.add(line);
            this.enemyTracers.push({ line, life: 0.11, maxLife: 0.11 });
            nearestNb.body.applyImpulse(new CANNON.Vec3(shotDir.x * 160, 40, shotDir.z * 160));
            nearestNb.body.wakeUp();
            this.damageProp(nearestNb, 24, shotDir);
          }
        }
      }
      // Retaliating Combine Barrier / Concrete Barrier / Combine Soldier shoots back with a gun!
      if (p.retaliateTimer > 0 && player && !p.frozen) {
        p.retaliateTimer -= dt;
        if (p.shootCooldown > 0) p.shootCooldown -= dt;
        if (p.shootCooldown <= 0) {
          const origin = new THREE.Vector3(p.body.position.x, p.body.position.y + 0.55, p.body.position.z);
          const target = new THREE.Vector3(player.body.position.x, player.body.position.y + 0.5, player.body.position.z);
          const dist = origin.distanceTo(target);
          if (dist < 75) {
            p.shootCooldown = 0.28;
            audio.playGunshot(290, false, p.def.kind === 'combine_barrier' || p.def.npcType === 'combine');
            spawnParticles(origin, 4, 0x38bdf8, 3.0, 0.16);
            const tracerEnd = target.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.25));
            const geo = new THREE.BufferGeometry().setFromPoints([origin, tracerEnd]);
            const mat = new THREE.LineBasicMaterial({
              color: (p.def.kind === 'combine_barrier' || p.def.npcType === 'combine') ? 0x38bdf8 : 0xfacc15,
              transparent: true,
              opacity: 0.95
            });
            const line = new THREE.Line(geo, mat);
            this.scene.add(line);
            this.enemyTracers.push({ line, life: 0.11, maxLife: 0.11 });
            if (!player.noclip) {
              player.applyDamage(12, false, `Shot by ${p.def.name}`);
            }
          }
        }
      }
    }

    // Fade enemy gunshot tracers
    for (let i = this.enemyTracers.length - 1; i >= 0; i--) {
      const tr = this.enemyTracers[i];
      tr.life -= dt;
      tr.line.material.opacity = Math.max(0, tr.life / tr.maxLife);
      if (tr.life <= 0) {
        this.scene.remove(tr.line);
        tr.line.geometry.dispose();
        tr.line.material.dispose();
        this.enemyTracers.splice(i, 1);
      }
    }

    // Ropes
    for (const rp of this.ropes) {
      if (!rp.propA.alive || !rp.propB.alive) continue;
      const wA = rp.localA.clone().applyMatrix4(rp.propA.mesh.matrixWorld);
      const wB = rp.localB.clone().applyMatrix4(rp.propB.mesh.matrixWorld);
      const attr = rp.line.geometry.attributes.position;
      attr.setXYZ(0, wA.x, wA.y, wA.z);
      attr.setXYZ(1, wB.x, wB.y, wB.z);
      attr.needsUpdate = true;
    }

    // Lamps
    for (const lm of this.lamps) {
      if (!lm.prop.alive) continue;
      const wp = lm.localPos.clone().applyMatrix4(lm.prop.mesh.matrixWorld);
      lm.light.position.copy(wp);
    }

    // Trails & Emitters
    for (const tr of this.trails) {
      if (!tr.prop.alive) continue;
      const spd = tr.prop.body.velocity.length();
      if (spd > 1.2) {
        tr.timer += dt;
        if (tr.timer > 0.04) {
          tr.timer = 0;
          spawnParticles(tr.prop.mesh.position.clone(), 1, new THREE.Color(tr.color).getHex(), 0.4, 0.55);
        }
      }
    }
    for (const em of this.emitters) {
      if (!em.prop.alive) continue;
      em.timer += dt;
      if (em.timer > 0.08) {
        em.timer = 0;
        spawnParticles(em.prop.mesh.position.clone().add(new THREE.Vector3(0, 0.4, 0)), 2, new THREE.Color(em.color).getHex(), 3.4, 0.45);
      }
    }

    // Auto Turrets targeting Nextbots & NPCs
    for (const tu of this.turrets) {
      if (!tu.prop.alive) continue;
      if (tu.cooldown > 0) tu.cooldown -= dt;
      if (tu.cooldown > 0) continue;
      const origin = tu.prop.mesh.position;
      let nearest = null;
      let bestD = 32;
      for (const target of [...this.nextbots, ...this.npcs]) {
        if (!target.alive || target.frozen) continue;
        const d = origin.distanceTo(target.mesh.position);
        if (d < bestD) { bestD = d; nearest = target; }
      }
      if (nearest) {
        tu.cooldown = 0.25;
        const dir = nearest.mesh.position.clone().sub(origin).normalize();
        nearest.body.applyImpulse(new CANNON.Vec3(dir.x * 120, dir.y * 120 + 25, dir.z * 120));
        nearest.body.wakeUp();
        spawnParticles(nearest.mesh.position.clone(), 4, 0x38bdf8, 3.0, 0.22);
        this.damageProp(nearest, 18, dir);
      }
    }

    // Nextbot chase AI (chases nearest target: Player OR NPC at 21.2 m/s sprint speed!)
    const trackDists = {};
    for (const k of ALL_NEXTBOT_MUSIC_KEYS) trackDists[k] = Infinity;
    if (player) {
      const px = player.body.position.x;
      const py = player.body.position.y;
      const pz = player.body.position.z;
      for (const nb of this.nextbots) {
        if (!nb.alive || !nb.nextbotState) continue;
        const st = nb.nextbotState;
        if (st.spawnFreezeTimer > 0) {
          st.spawnFreezeTimer -= dt;
          // Still billboard-face player while frozen on spawn
          const fa = Math.atan2(px - nb.body.position.x, pz - nb.body.position.z);
          nb.mesh.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), fa));
          if (st.spawnFreezeTimer <= 0) {
            st.spawnFreezeTimer = 0;
            this.freezeProp(nb, false);
          }
          continue;
        }
        if (nb.frozen) continue;
        if (st.attackCooldown > 0) st.attackCooldown -= dt;
        if (st.pulseTimer > 0) st.pulseTimer -= dt;

        const nx = nb.body.position.x;
        const ny = nb.body.position.y;
        const nz = nb.body.position.z;

        const playerHoriz = Math.hypot(px - nx, pz - nz);
        if (nb.def.music && trackDists[nb.def.music] !== undefined && playerHoriz < trackDists[nb.def.music]) {
          trackDists[nb.def.music] = playerHoriz;
        }

        // Always billboard-face the player's camera horizontally
        const faceAngle = Math.atan2(px - nx, pz - nz);
        nb.mesh.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), faceAngle));

        // Pick closest living target: Player (if alive & not noclip) or any living NPC
        let targetType = (!player.isDead && !player.noclip) ? 'player' : null;
        let targetObj = null;
        let tx = px, ty = py, tz = pz;
        let bestDist = targetType ? playerHoriz : Infinity;

        for (const npc of this.npcs) {
          if (!npc.alive) continue;
          const d = Math.hypot(npc.body.position.x - nx, npc.body.position.z - nz);
          if (d < bestDist) {
            bestDist = d;
            targetType = 'npc';
            targetObj = npc;
            tx = npc.body.position.x;
            ty = npc.body.position.y;
            tz = npc.body.position.z;
          }
        }

        if (targetType) {
          const dx = tx - nx;
          const dz = tz - nz;
          const horizDist = Math.hypot(dx, dz);

          if (horizDist > 0.25) {
            const dirX = dx / horizDist;
            const dirZ = dz / horizDist;
            const chaseSpeed = st.speed; // 10.6 m/s (player sprint speed)
            nb.body.velocity.x = THREE.MathUtils.lerp(nb.body.velocity.x, dirX * chaseSpeed, Math.min(1, dt * 14));
            nb.body.velocity.z = THREE.MathUtils.lerp(nb.body.velocity.z, dirZ * chaseSpeed, Math.min(1, dt * 14));

            // Hop over low steps/curbs if blocked horizontally
            const actualHoriz = Math.hypot(nb.body.velocity.x, nb.body.velocity.z);
            if (actualHoriz < chaseSpeed * 0.25 && Math.abs(nb.body.velocity.y) < 0.5) {
              nb.body.velocity.y = 5.6;
            }
            nb.body.wakeUp();
          }

          // Proximity audio tick when closing in on player
          if (!nb.def.music && playerHoriz < 16 && st.pulseTimer <= 0) {
            const prox = 1 - playerHoriz / 16;
            audio.playNextbotPulse(prox);
            st.pulseTimer = Math.max(0.16, 0.65 - prox * 0.48);
          }

          // Attack when touching target
          const dist3d = Math.hypot(dx, ty - ny, dz);
          if (targetType === 'player' && dist3d < 1.48 && !player.noclip && !player.isDead && player.forceFieldTimer <= 0 && st.attackCooldown <= 0) {
            st.attackCooldown = 1.2;
            audio.playNextbotJumpscare();
            // Classic GMod/Nextbot death fling!
            const fLen = Math.max(0.01, Math.hypot(px - nx, pz - nz));
            const fx = (px - nx) / fLen;
            const fz = (pz - nz) / fLen;
            player.body.velocity.set(fx * 38, 18, fz * 38);
            player.body.wakeUp();
            player.applyDamage(120, true, `Caught by ${nb.def.name}!`);
          } else if (targetType === 'npc' && targetObj && targetObj.alive && dist3d < 1.6 && st.attackCooldown <= 0) {
            st.attackCooldown = 0.85;
            const hitDir = new THREE.Vector3(dx, 0.3, dz).normalize();
            targetObj.body.applyImpulse(new CANNON.Vec3(hitDir.x * 260, 140, hitDir.z * 260));
            targetObj.body.wakeUp();
            spawnParticles(targetObj.mesh.position.clone(), 8, 0xef4444, 3.8, 0.28);
            audio.playNextbotPulse(1.0);
            this.damageProp(targetObj, 125, hitDir);
          }
        }
      }
    }
    for (const key of ALL_NEXTBOT_MUSIC_KEYS) {
      const d = trackDists[key];
      audio.updateNextbotTrack(key, `assets/${key}.mp3`, d < 55, d);
    }

    // NPC AI: Citizens flee from Nextbots; Combine Soldiers shoot UNFROZEN Nextbots (and retaliate against player)!
    for (const npc of this.npcs) {
      if (!npc.alive || npc.frozen || !npc.npcState) continue;
      const st = npc.npcState;
      const limbs = npc.mesh.userData.limbs;
      if (npc.shootCooldown > 0) npc.shootCooldown -= dt;

      // 1. Check for nearby UNFROZEN Nextbots within 42m (soldiers won't shoot frozen Nextbots!)
      let nearestNb = null;
      let nearestNbDist = 42;
      for (const nb of this.nextbots) {
        if (!nb.alive || nb.frozen) continue;
        const d = Math.hypot(nb.body.position.x - npc.body.position.x, nb.body.position.z - npc.body.position.z);
        if (d < nearestNbDist) {
          nearestNbDist = d;
          nearestNb = nb;
        }
      }

      if (nearestNb) {
        const dx = nearestNb.body.position.x - npc.body.position.x;
        const dz = nearestNb.body.position.z - npc.body.position.z;
        const isCombine = npc.def.npcType === 'combine';

        if (isCombine) {
          // Combine Soldier faces & shoots the Nextbot with AR2 Pulse Rifle (backing up if too close!)
          st.yaw = Math.atan2(dx, dz);
          const retreatSpd = nearestNbDist < 12 ? -4.8 : 0;
          const dirX = dx / Math.max(0.1, nearestNbDist);
          const dirZ = dz / Math.max(0.1, nearestNbDist);
          npc.body.velocity.x = THREE.MathUtils.lerp(npc.body.velocity.x, dirX * retreatSpd, 0.16);
          npc.body.velocity.z = THREE.MathUtils.lerp(npc.body.velocity.z, dirZ * retreatSpd, 0.16);
          const targetQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), st.yaw);
          npc.body.quaternion.set(targetQ.x, targetQ.y, targetQ.z, targetQ.w);
          npc.body.angularVelocity.set(0, 0, 0);
          if (limbs) {
            st.phase += dt * (retreatSpd !== 0 ? 11 : 0);
            limbs.leftLeg.rotation.x = retreatSpd !== 0 ? Math.sin(st.phase) * 0.5 : 0;
            limbs.rightLeg.rotation.x = retreatSpd !== 0 ? -Math.sin(st.phase) * 0.5 : 0;
            limbs.rightArm.rotation.x = -1.45;
          }
          if (npc.shootCooldown <= 0) {
            npc.shootCooldown = 0.26;
            const origin = new THREE.Vector3(npc.body.position.x, npc.body.position.y + 0.35, npc.body.position.z);
            const nbPos = new THREE.Vector3(nearestNb.body.position.x, nearestNb.body.position.y + 0.15, nearestNb.body.position.z);
            const shotDir = nbPos.clone().sub(origin).normalize();
            audio.playGunshot(300, false, true);
            spawnParticles(origin, 4, 0x38bdf8, 3.0, 0.16);
            spawnParticles(nbPos, 5, 0x38bdf8, 3.2, 0.2);
            const line = new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([origin, nbPos]),
              new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 })
            );
            this.scene.add(line);
            this.enemyTracers.push({ line, life: 0.11, maxLife: 0.11 });
            if (!nearestNb.frozen) {
              nearestNb.body.applyImpulse(new CANNON.Vec3(shotDir.x * 160, 40, shotDir.z * 160));
              nearestNb.body.wakeUp();
            }
            this.damageProp(nearestNb, 24, shotDir);
          }
          continue;
        } else {
          // Citizen NPC panics and runs away from the Nextbot!
          st.yaw = Math.atan2(-dx, -dz);
          const runSpeed = 7.8;
          const vx = Math.sin(st.yaw) * runSpeed;
          const vz = Math.cos(st.yaw) * runSpeed;
          npc.body.velocity.x = THREE.MathUtils.lerp(npc.body.velocity.x, vx, 0.18);
          npc.body.velocity.z = THREE.MathUtils.lerp(npc.body.velocity.z, vz, 0.18);
          const targetQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), st.yaw);
          npc.body.quaternion.set(targetQ.x, targetQ.y, targetQ.z, targetQ.w);
          npc.body.angularVelocity.set(0, 0, 0);
          st.phase += dt * 15;
          if (limbs) {
            limbs.leftLeg.rotation.x = Math.sin(st.phase) * 0.72;
            limbs.rightLeg.rotation.x = -Math.sin(st.phase) * 0.72;
            limbs.leftArm.rotation.x = -Math.sin(st.phase) * 0.65;
            limbs.rightArm.rotation.x = Math.sin(st.phase) * 0.65;
          }
          continue;
        }
      }

      // 2. Retaliating against player if player attacked this Combine Soldier
      if (npc.retaliateTimer > 0 && player && !player.isDead) {
        const dx = player.body.position.x - npc.body.position.x;
        const dz = player.body.position.z - npc.body.position.z;
        st.yaw = Math.atan2(dx, dz);
        npc.body.velocity.x = THREE.MathUtils.lerp(npc.body.velocity.x, 0, 0.2);
        npc.body.velocity.z = THREE.MathUtils.lerp(npc.body.velocity.z, 0, 0.2);
        const targetQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), st.yaw);
        npc.body.quaternion.set(targetQ.x, targetQ.y, targetQ.z, targetQ.w);
        npc.body.angularVelocity.set(0, 0, 0);
        if (limbs) {
          limbs.leftLeg.rotation.x = 0;
          limbs.rightLeg.rotation.x = 0;
          limbs.rightArm.rotation.x = -1.45;
        }
        continue;
      }

      // 3. Normal wandering
      st.walkTimer -= dt;
      if (st.walkTimer <= 0) {
        st.yaw += (Math.random() - 0.5) * 2.4;
        st.walkTimer = 1.5 + Math.random() * 2.5;
      }
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(npc.mesh.quaternion);
      if (up.y > 0.8) {
        const vx = Math.sin(st.yaw) * 2.1;
        const vz = Math.cos(st.yaw) * 2.1;
        npc.body.velocity.x = THREE.MathUtils.lerp(npc.body.velocity.x, vx, 0.08);
        npc.body.velocity.z = THREE.MathUtils.lerp(npc.body.velocity.z, vz, 0.08);
        const targetQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), st.yaw);
        npc.body.quaternion.set(targetQ.x, targetQ.y, targetQ.z, targetQ.w);
        npc.body.angularVelocity.set(0, 0, 0);

        st.phase += dt * 7;
        if (limbs) {
          limbs.leftLeg.rotation.x = Math.sin(st.phase) * 0.45;
          limbs.rightLeg.rotation.x = -Math.sin(st.phase) * 0.45;
          limbs.leftArm.rotation.x = -Math.sin(st.phase) * 0.35;
          if (!limbs.isCombine) limbs.rightArm.rotation.x = Math.sin(st.phase) * 0.35;
        }
      }
    }
  }
}
