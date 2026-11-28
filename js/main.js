import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { createSourceTextures, createSkyDome } from './textures.js';
import { buildMapById } from './maps.js';
import { PropManager } from './props.js';
import { PlayerController } from './player.js';
import { WeaponSystem, WEAPONS } from './weapons.js';
import { GModUI } from './ui.js';
import { audio } from './audio.js';

class GarrysModGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.isPlaying = false;
    this.pointerLocked = false;
    this.currentMapId = 'gm_construct';
    this.mapGroup = null;
    this.mapBodies = [];
    this.customStarterProps = null;
    this.timeScale = 1.0;
    this.particles = [];
    this.explosions = [];
    this.fpsFrames = 0;
    this.fpsTimer = 0;
    this.currentFps = 60;
    this.fpsLoaderActive = true;
    this.fpsLoaderProgress = 0;
    this.fpsLoaderElapsed = 0;
    this.fpsGoodStreak = 0;
    this.fpsOptLevel = 0;

    this.initThree();
    this.initPhysics();
    this.initWorld();
    this.initSystems();
    this.spawnStarterProps();
    this.bindInputs();
    this.initFpsLoader();

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  initThree() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(0.85);
    this.renderer.shadowMap.enabled = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.scene = new THREE.Scene();
    // Crisp hazy sky fog tuned for maximum 100+ FPS view distance
    this.scene.fog = new THREE.FogExp2(0xc4d4e2, 0.00075);

    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.15, 2400);
    this.scene.add(this.camera);

    // Sky dome
    this.skyDome = createSkyDome();
    this.scene.add(this.skyDome);

    // Source-style crisp daylight + hemisphere fill
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x6b705c, 0.88);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4de, 1.9);
    sun.position.set(65, 110, 50);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 260;
    const d = 72;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0006;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sun = sun;

    // Subtle viewmodel fill light attached to camera
    const vmLight = new THREE.DirectionalLight(0xffffff, 0.55);
    vmLight.position.set(1, 2, 2);
    this.camera.add(vmLight);
  }

  initPhysics() {
    this.world = new CANNON.World();
    this.world.gravity.set(0, -15.5, 0);
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.solver.iterations = 6;
    this.world.allowSleep = true;
    this.world.defaultContactMaterial.friction = 0.48;
    this.world.defaultContactMaterial.restitution = 0.14;

    const staticMat = new CANNON.Material('static');
    const propMat = new CANNON.Material('prop');
    const playerMat = new CANNON.Material('player');
    const bouncyMat = new CANNON.Material('bouncy');

    this.world.addContactMaterial(new CANNON.ContactMaterial(playerMat, staticMat, { friction: 0.0, restitution: 0.0 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(playerMat, propMat, { friction: 0.05, restitution: 0.0 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(propMat, staticMat, { friction: 0.55, restitution: 0.14 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(propMat, propMat, { friction: 0.5, restitution: 0.18 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(bouncyMat, staticMat, { friction: 0.2, restitution: 0.92 }));
    this.world.addContactMaterial(new CANNON.ContactMaterial(bouncyMat, propMat, { friction: 0.25, restitution: 0.88 }));

    this.physMaterials = {
      static: staticMat,
      prop: propMat,
      player: playerMat,
      bouncy: bouncyMat
    };
  }

  initWorld() {
    this.textures = createSourceTextures();
    const mapRes = buildMapById(this.currentMapId, this.scene, this.world, this.textures, this.physMaterials.static);
    this.mapGroup = mapRes.mapGroup;
    this.mapBodies = mapRes.mapBodies || [];
    this.waterZone = mapRes.waterZone;
    this.waterMesh = mapRes.waterMesh;
    this.customStarterProps = mapRes.starterProps || null;
  }

  loadMap(mapId) {
    if (this.weapons) {
      this.weapons.releasePhysgun();
      this.weapons.gravHeld = null;
    }
    this.player?.dismountSkateboard();
    this.player?.dismountCar();
    this.propManager?.cleanupAll();

    if (this.mapGroup) {
      this.scene.remove(this.mapGroup);
      this.mapGroup.traverse(obj => {
        if (obj.isMesh && obj.geometry) obj.geometry.dispose();
      });
    }
    for (const b of this.mapBodies) {
      this.world.removeBody(b);
    }
    this.mapBodies = [];

    this.currentMapId = mapId;
    const mapRes = buildMapById(mapId, this.scene, this.world, this.textures, this.physMaterials.static);
    this.mapGroup = mapRes.mapGroup;
    this.mapBodies = mapRes.mapBodies || [];
    this.waterZone = mapRes.waterZone;
    this.waterMesh = mapRes.waterMesh;
    this.isSlippery = !!mapRes.isSlippery;
    this.snowPoints = mapRes.snowPoints || null;
    this.elevator = mapRes.elevator || null;
    this.closeElevatorPanel(false);
    this.world.defaultContactMaterial.friction = this.isSlippery ? 0.015 : 0.48;
    this.customStarterProps = mapRes.starterProps || null;

    if (mapRes.fogColor !== undefined) {
      this.scene.fog = new THREE.FogExp2(mapRes.fogColor, mapRes.fogDensity ?? 0.0012);
    }

    if (this.player) {
      this.player.waterZone = this.waterZone;
      this.player.isSlippery = this.isSlippery;
      if (mapRes.spawnPos) this.player.spawnPos.copy(mapRes.spawnPos);
      this.player.respawn();
    }

    this.spawnStarterProps();
    const splashMapEl = document.getElementById('splash-map-name');
    if (splashMapEl) splashMapEl.textContent = mapId;
    const splashSel = document.getElementById('splash-map-select');
    if (splashSel) splashSel.value = mapId;
    this.startFpsLoader(`Loading ${mapId} — waiting for 60+ FPS...`);
    this.ui?.notify(`Loaded map: ${mapId}`);
  }

  initFpsLoader() {
    const skipBtn = document.getElementById('fps-loader-skip');
    if (skipBtn) {
      skipBtn.addEventListener('click', () => this.finishFpsLoader());
    }
    this.startFpsLoader('Loading world — waiting for 60+ FPS...');
  }

  startFpsLoader(msg) {
    this.fpsLoaderActive = true;
    this.fpsLoaderProgress = 12;
    this.fpsLoaderElapsed = 0;
    this.fpsGoodStreak = 0;
    const el = document.getElementById('fps-loader');
    const st = document.getElementById('fps-loader-status');
    const skipBtn = document.getElementById('fps-loader-skip');
    if (el) el.classList.remove('hidden');
    if (st && msg) st.textContent = msg;
    if (skipBtn) skipBtn.classList.add('hidden');
  }

  finishFpsLoader() {
    this.fpsLoaderActive = false;
    this.fpsLoaderProgress = 100;
    const el = document.getElementById('fps-loader');
    if (el) el.classList.add('hidden');
  }

  updateFpsLoader(rawDt) {
    if (!this.fpsLoaderActive) return;
    this.fpsLoaderElapsed += rawDt;
    const instFps = rawDt > 0.0005 ? Math.round(1 / rawDt) : 120;
    const measuredFps = this.fpsLoaderElapsed > 0.45 ? this.currentFps : instFps;
    const above60 = measuredFps >= 59;

    const fill = document.getElementById('fps-bar-fill');
    const fpsEl = document.getElementById('fps-loader-fps');
    const pctEl = document.getElementById('fps-loader-pct');
    const stEl = document.getElementById('fps-loader-status');
    const skipBtn = document.getElementById('fps-loader-skip');

    if (above60) {
      this.fpsGoodStreak += rawDt;
      this.fpsLoaderProgress = Math.min(100, this.fpsLoaderProgress + rawDt * 145);
      if (stEl) stEl.textContent = `Smooth ${measuredFps} FPS detected — Ready!`;
      if (fpsEl) fpsEl.style.color = '#4ade80';
    } else {
      this.fpsGoodStreak = 0;
      this.fpsLoaderProgress = Math.min(78, this.fpsLoaderProgress + rawDt * 18);
      if (stEl) stEl.textContent = `Below 60 FPS (${measuredFps} FPS) — optimizing performance...`;
      if (fpsEl) fpsEl.style.color = '#facc15';
      // Auto-optimize render settings if FPS stays below 60
      if (this.fpsLoaderElapsed > 1.4 && this.fpsOptLevel === 0) {
        this.fpsOptLevel = 1;
        this.renderer.setPixelRatio(1);
      } else if (this.fpsLoaderElapsed > 2.8 && this.fpsOptLevel === 1) {
        this.fpsOptLevel = 2;
        this.renderer.shadowMap.enabled = false;
      }
    }

    if (fpsEl) fpsEl.textContent = `FPS: ${measuredFps}`;
    if (pctEl) pctEl.textContent = `${Math.round(this.fpsLoaderProgress)}%`;
    if (fill) fill.style.width = `${Math.round(this.fpsLoaderProgress)}%`;
    if (skipBtn && this.fpsLoaderElapsed > 4.5) skipBtn.classList.remove('hidden');

    if (above60 && this.fpsGoodStreak >= 0.45 && this.fpsLoaderProgress >= 99) {
      this.finishFpsLoader();
    }
  }

  initSystems() {
    this.propManager = new PropManager(
      this.scene,
      this.world,
      this.textures,
      this.physMaterials,
      (pos, radius, force, dmg) => this.createExplosion(pos, radius, force, dmg),
      (msg, kind) => this.ui?.notify(msg, kind)
    );
    this.propManager.generateThumbnails();

    this.player = new PlayerController(
      this.camera,
      this.world,
      this.physMaterials.player,
      this.waterZone,
      (msg, kind) => this.ui?.notify(msg, kind)
    );
    this.player.initAvatar(this.scene);

    this.weapons = new WeaponSystem(
      this.scene,
      this.camera,
      this.world,
      this.propManager,
      (pos, count, color, speed, life) => this.spawnParticles(pos, count, color, speed, life),
      (pos, radius, force, dmg) => this.createExplosion(pos, radius, force, dmg),
      (msg, kind) => this.ui?.notify(msg, kind)
    );
    this.weapons.playerMods = this.player.mods;

    this.ui = new GModUI(this);
  }

  spawnStarterProps() {
    const sp = (id, x, y, z, ry = 0) => {
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry);
      this.propManager.spawnProp(id, new THREE.Vector3(x, y, z), q, false);
    };

    if (this.customStarterProps) {
      for (const [id, x, y, z, ry = 0] of this.customStarterProps) {
        sp(id, x, y, z, ry);
      }
      return;
    }

    // Iconic gm_construct courtyard starter playset!

    // Crate stack
    sp('wood_crate', -6.5, 0.61, 2);
    sp('wood_crate', -5.2, 0.61, 2.1, 0.12);
    sp('wood_crate', -5.85, 1.72, 2.05, -0.1);
    sp('watermelon', -5.85, 2.55, 2.05);

    // Explosive barrel cluster near concrete & combine barriers
    sp('concrete_barrier', 6.5, 0.6, 1.5, -0.35);
    sp('combine_barrier', 3.5, 0.72, -3.5, 0.25);
    sp('barrel_red', 8.2, 0.7, -0.2);
    sp('barrel_red', 9.2, 0.7, 0.4);
    sp('barrel_blue', 7.6, 0.7, -1.2);

    // Ramp & bouncy ball
    sp('metal_ramp', -1.2, 0.4, -7.5, 0.1);
    sp('bouncy_ball', 2.0, 2.2, -5.0);

    // Classic Missing Texture, Ragdoll dummy, Citizen & Combine Soldier
    sp('missing_box', -11.0, 0.65, -4.0, 0.4);
    sp('ragdoll_dummy', 3.5, 1.1, 5.5, -0.5);
    sp('npc_citizen', -3.5, 1.1, -12.0);
    sp('npc_combine', 4.5, 1.1, -6.5);

    // Town District Props (Gas station, Park, Industrial yard, Highway, Harbor)
    sp('barrel_red', 132, 0.7, 136);
    sp('barrel_red', 133, 0.7, 137);
    sp('gas_can', 136, 0.5, 134);
    sp('wood_crate', -132, 0.61, -12);
    sp('wood_crate_large', -138, 1.0, -14);
    sp('barrel_blue', -128, 0.7, 132);
    sp('tire', -160, 0.5, 312);
    sp('bouncy_ball', -164, 3.0, 318);
    sp('npc_combine', 8, 1.1, 130);
    sp('npc_citizen', -12, 1.1, 135);
    sp('npc_combine', 20, 9.8, -92);
    sp('barrel_red', -15, 9.8, -92);
    sp('error_sign', 62, 0.65, 78, -0.4);
  }

  spawnPropInFront(defId) {
    const dir = this.camera.getWorldDirection(new THREE.Vector3());
    const isNextbot = defId.startsWith('nb_');
    const dist = isNextbot ? 8.5 : 3.6;
    const spawnPos = this.camera.position.clone().addScaledVector(dir, dist);
    spawnPos.y = Math.max(isNextbot ? 1.15 : 0.75, spawnPos.y);
    const yawOnly = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.player.yaw);
    this.propManager.spawnProp(defId, spawnPos, yawOnly, true);
  }

  spawnParticles(origin, count, colorHex, speed = 4, life = 0.45) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
    const geo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat.clone());
      m.position.copy(origin);
      m.userData.isParticle = true;
      this.scene.add(m);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * speed * 2,
        Math.random() * speed * 1.4,
        (Math.random() - 0.5) * speed * 2
      );
      this.particles.push({ mesh: m, vel, life, maxLife: life });
    }
  }

  createExplosion(pos, radius = 11.5, force = 750, maxDmg = 240) {
    audio.playExplosion();
    this.spawnParticles(pos, 26, 0xff6b1a, 8.5, 0.65);
    this.spawnParticles(pos, 16, 0xfacc15, 6.0, 0.45);
    this.spawnParticles(pos, 14, 0x4b5563, 4.5, 0.9);

    const flash = new THREE.PointLight(0xff8c24, 24, 24, 1.5);
    flash.position.copy(pos).add(new THREE.Vector3(0, 0.6, 0));
    this.scene.add(flash);
    this.explosions.push({ light: flash, life: 0.28, maxLife: 0.28 });

    // Radial physics impulse + splash damage to everyone (NPCs, Ragdolls, Nextbots, Combine Barriers, Props)
    for (const p of [...this.propManager.props]) {
      if (!p.alive) continue;
      const pPos = new THREE.Vector3(p.body.position.x, p.body.position.y, p.body.position.z);
      const dist = pPos.distanceTo(pos);
      if (dist < radius) {
        const falloff = 1 - dist / radius;
        const dir = pPos.clone().sub(pos).normalize();
        if (dir.lengthSq() < 0.01) dir.set(0, 1, 0);
        if (!p.frozen) {
          p.body.applyImpulse(
            new CANNON.Vec3(dir.x * force * falloff, (dir.y + 0.55) * force * falloff, dir.z * force * falloff)
          );
          p.body.wakeUp();
        }
        const splashDmg = Math.max(1, Math.round(maxDmg * falloff));
        if (p.def.explosive && dist < radius * 0.72) {
          setTimeout(() => {
            if (p.alive) this.propManager.explodeProp(p);
          }, 90 + Math.random() * 110);
        } else {
          this.propManager.damageProp(p, splashDmg, dir);
        }
      }
    }

    // Player blast knockback & splash damage
    const plPos = new THREE.Vector3(this.player.body.position.x, this.player.body.position.y, this.player.body.position.z);
    const pDist = plPos.distanceTo(pos);
    if (pDist < radius && !this.player.noclip) {
      const falloff = 1 - pDist / radius;
      const dir = plPos.clone().sub(pos).normalize();
      this.player.body.velocity.x += dir.x * 16 * falloff;
      this.player.body.velocity.y += (dir.y + 0.7) * 14 * falloff;
      this.player.body.velocity.z += dir.z * 16 * falloff;
      this.player.applyDamage(Math.round(Math.min(180, maxDmg * 0.55) * falloff), false, 'Blown up by RPG');
    }
  }

  toggleNoclip() {
    const active = this.player.toggleNoclip();
    document.getElementById('noclip-badge').classList.toggle('hidden', !active);
    this.ui.notify(active ? 'Noclip ON' : 'Noclip OFF');
  }

  toggleThrusters() {
    this.propManager.thrustersActive = !this.propManager.thrustersActive;
    this.ui.notify(`Thrusters ${this.propManager.thrustersActive ? 'ACTIVATED' : 'STOPPED'}`);
  }

  lockPointer() {
    this.isPlaying = true;
    this.ui.elOverlay.classList.add('hidden');
    this.ui.setSpawnMenuOpen(false);
    try {
      const res = this.canvas.requestPointerLock?.();
      if (res && typeof res.catch === 'function') {
        res.catch(() => {
          // Pointer lock may be disallowed in embedded frames; fallback drag/key look stays active
          this.pointerLocked = false;
        });
      }
    } catch {
      this.pointerLocked = false;
    }
  }

  bindInputs() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === this.canvas;
      this.pointerLocked = locked;
      if (locked) {
        this.isPlaying = true;
        this.ui.elOverlay.classList.add('hidden');
        this.ui.setSpawnMenuOpen(false);
      } else if (!this.ui.spawnMenuOpen) {
        this.isPlaying = false;
        this.ui.elOverlay.classList.remove('hidden');
        this.weapons.releasePhysgun();
      }
    });

    window.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      this.player.keys[e.code] = true;

      if (e.code === 'Escape' && this.isPlaying && !this.pointerLocked && !this.ui.spawnMenuOpen) {
        this.isPlaying = false;
        this.ui.elOverlay.classList.remove('hidden');
        this.weapons.releasePhysgun();
        return;
      }

      if (e.code === 'KeyQ' && !e.repeat) {
        // Don't hijack Q while typing in spawnmenu search box
        if (document.activeElement === this.ui.elSearch) return;
        audio.init();
        if (this.ui.spawnMenuOpen) {
          this.ui.setSpawnMenuOpen(false);
          this.lockPointer();
        } else {
          this.isPlaying = false;
          this.weapons.releasePhysgun();
          this.ui.setSpawnMenuOpen(true);
        }
        return;
      }

      if (this.ui.spawnMenuOpen || !this.isPlaying) return;

      if (e.code === 'KeyV' && !e.repeat) {
        this.toggleNoclip();
      } else if (e.code === 'KeyX' && !e.repeat) {
        const tp = this.player.toggleThirdPerson();
        audio.playUiTick();
        this.ui.notify(tp ? 'Third-Person Camera ON (X)' : 'First-Person Camera ON (X)');
      } else if (e.code === 'KeyC' && !e.repeat) {
        if (this.player.car) {
          this.player.dismountCar();
          audio.playUiTick();
          this.ui.notify('Exited Sports Car');
        } else {
          const aimed = this.weapons.getTargetProp();
          let car = (aimed && aimed.prop.def.kind === 'car' && aimed.distance < 7.5) ? aimed.prop : null;
          if (!car) {
            const pPos = this.player.body.position;
            let bestC = 4.8;
            for (const p of this.propManager.props) {
              if (!p.alive || p.def.kind !== 'car') continue;
              const d = Math.hypot(p.body.position.x - pPos.x, p.body.position.y - pPos.y, p.body.position.z - pPos.z);
              if (d < bestC) { bestC = d; car = p; }
            }
          }
          if (car && this.player.mountCar(car)) {
            audio.playPhysPickup();
            this.ui.notify('In Sports Car! Press E to start engine, C to exit');
          }
        }
      } else if (e.code === 'KeyE' && !e.repeat && !this.weapons.grabbedProp) {
        if (this.player.car) {
          const on = this.player.toggleCarEngine();
          this.ui.notify(on ? 'Engine STARTED! (WASD drive, Shift turbo, Space brake, E stop)' : 'Engine STOPPED');
        } else if (this.player.skateboard) {
          this.player.dismountSkateboard();
          audio.playUiTick();
          this.ui.notify('Got off Skateboard');
        } else {
          const aimed = this.weapons.getTargetProp();
          let board = (aimed && aimed.prop.def.kind === 'skateboard' && aimed.distance < 6) ? aimed.prop : null;
          if (!board) {
            const pPos = this.player.body.position;
            let bestD = 3.8;
            for (const p of this.propManager.props) {
              if (!p.alive || p.def.kind !== 'skateboard') continue;
              const d = Math.hypot(p.body.position.x - pPos.x, p.body.position.y - pPos.y, p.body.position.z - pPos.z);
              if (d < bestD) { bestD = d; board = p; }
            }
          }
          if (board && this.player.mountSkateboard(board)) {
            audio.playPhysPickup();
            this.ui.notify('Riding Skateboard! (WASD skate, Space ollie, E to get off)');
          } else {
            // Check if aiming at or standing near a Bandage (+25 HP on E)
            let bandage = (aimed && aimed.prop.def.kind === 'bandage' && aimed.distance < 5.5) ? aimed.prop : null;
            if (!bandage) {
              const pPos = this.player.body.position;
              let bestB = 3.2;
              for (const p of this.propManager.props) {
                if (!p.alive || p.def.kind !== 'bandage') continue;
                const d = Math.hypot(p.body.position.x - pPos.x, p.body.position.y - pPos.y, p.body.position.z - pPos.z);
                if (d < bestB) { bestB = d; bandage = p; }
              }
            }
            if (bandage) {
              const maxHp = Math.max(100, Math.round(100 * this.player.mods.hpMulti));
              if (this.player.health < maxHp) {
                this.player.health = Math.min(maxHp, this.player.health + 25);
                audio.playPhysPickup();
                this.spawnParticles(bandage.mesh.position.clone(), 12, 0x22c55e, 3.5, 0.35);
                this.propManager.removeProp(bandage, false);
                this.ui.notify('+25 HP (Bandage)');
              } else {
                this.ui.notify('Health is already full!');
              }
            } else if (this.elevator) {
              const ev = this.elevator;
              const pPos = this.player.body.position;
              const inCab = Math.abs(pPos.x - ev.x) < ev.halfW + 0.6 &&
                            Math.abs(pPos.z - ev.z) < ev.halfD + 0.6 &&
                            Math.abs(pPos.y - (ev.currentY + 1.0)) < 3.2;
              const nearShaft = Math.abs(pPos.x - ev.x) < 10.5 && Math.abs(pPos.z - ev.z) < 9.5;
              if (inCab) {
                this.openElevatorPanel();
              } else if (nearShaft) {
                const callStage = Math.max(0, Math.min(ev.maxStage, Math.round((pPos.y - 0.9) / ev.floorH)));
                this.sendElevatorTo(callStage);
              }
            }
          }
        }
      } else if (e.code === 'KeyZ' && !e.repeat) {
        this.propManager.undo();
      } else if (e.code === 'KeyT' && !e.repeat) {
        this.toggleThrusters();
      } else if (e.code === 'KeyR' && !e.repeat) {
        if (this.weapons.currentWeapon.id === 'gravgun') {
          const isSuper = this.weapons.toggleSuperGravGun();
          this.ui.updateWeaponHUD();
          this.ui.notify(isSuper ? 'Supercharged Gravity Gun ON (Blue — grabs NPCs & heavy props!)' : 'Gravity Gun Normal Mode (Orange)');
        } else {
          const target = this.weapons.getTargetProp();
          if (target && target.prop.frozen) {
            this.propManager.freezeProp(target.prop, false);
            audio.playPhysPickup();
            this.ui.notify('Unfroze prop');
          }
        }
      } else if (e.code.startsWith('Digit') && !e.repeat) {
        const num = Number(e.code.replace('Digit', ''));
        if (num >= 1 && num <= WEAPONS.length) {
          this.weapons.selectWeapon(num - 1);
          this.ui.updateWeaponHUD();
          this.ui.showWeaponSwitcher();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.player.keys[e.code] = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isPlaying || this.ui.spawnMenuOpen) return;
      const canLook = this.pointerLocked || (e.buttons & 1) || (e.buttons & 2);
      if (!canLook) return;

      this.weapons.swayX = THREE.MathUtils.clamp(this.weapons.swayX - e.movementX * 0.00018, -0.025, 0.025);
      this.weapons.swayY = THREE.MathUtils.clamp(this.weapons.swayY + e.movementY * 0.00018, -0.025, 0.025);

      if (this.player.keys['KeyE'] && this.weapons.grabbedProp) {
        const snap = this.player.keys['ShiftLeft'] || this.player.keys['ShiftRight'];
        this.weapons.onRotateMouse(e.movementX, e.movementY, snap);
      } else {
        this.player.onMouseMove(e.movementX, e.movementY);
      }
    });

    window.addEventListener('mousedown', (e) => {
      if (!this.isPlaying || this.ui.spawnMenuOpen || this.player.isDead) return;
      if (e.target !== this.canvas) return;
      audio.init();
      this.weapons.onMouseDown(e.button);
    });

    window.addEventListener('mouseup', (e) => {
      this.weapons.onMouseUp(e.button);
    });

    window.addEventListener('wheel', (e) => {
      if (!this.isPlaying || this.ui.spawnMenuOpen) return;
      if (this.weapons.onWheel(e.deltaY)) return;
      const dir = Math.sign(e.deltaY);
      const next = (this.weapons.currentWeaponIdx + dir + WEAPONS.length) % WEAPONS.length;
      this.weapons.selectWeapon(next);
      this.ui.updateWeaponHUD();
      this.ui.showWeaponSwitcher();
    }, { passive: true });
  }

  loop(now) {
    requestAnimationFrame((t) => this.loop(t));

    const rawDt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const dt = rawDt * this.timeScale;
    const timeSec = now * 0.001;

    const isLocked = this.isPlaying && !this.ui.spawnMenuOpen;
    this.player.update(rawDt, isLocked);
    if (this.weapons?.vmRoot) {
      this.weapons.vmRoot.visible = !this.player.isDead;
      if (this.player.thirdPerson && this.player.avatar && !this.player.isDead) {
        if (this.weapons.vmRoot.parent !== this.player.avatar) {
          this.player.avatar.add(this.weapons.vmRoot);
        }
        this.weapons.vmRoot.position.set(0.32, 0.14, 0.12);
        this.weapons.vmRoot.rotation.set(this.player.pitch, 0, 0);
      } else {
        if (this.weapons.vmRoot.parent !== this.camera) {
          this.camera.add(this.weapons.vmRoot);
          this.weapons.vmRoot.position.set(0, 0, 0);
          this.weapons.vmRoot.rotation.set(0, 0, 0);
        }
      }
      if (this.player.isDead && this.weapons.grabbedProp) {
        this.weapons.releasePhysgun();
      }
    }
    this.skyDome.position.copy(this.camera.position);

    // Keep directional shadow frustum centered near player across the 15x town
    if (this.sun) {
      const gx = Math.round(this.camera.position.x / 8) * 8;
      const gz = Math.round(this.camera.position.z / 8) * 8;
      this.sun.position.set(gx + 65, 110, gz + 50);
      this.sun.target.position.set(gx, 0, gz);
    }

    // Step physics at 60Hz with 3 max substeps for silky 100+ FPS zero-lag performance
    this.world.step(1 / 60, dt, 3);

    // Update 25-Stage Tower Express Elevator (smooth carry + stage proximity prompt)
    this.updateElevator(dt);

    // Animate water surface subtly
    if (this.waterMesh) {
      this.waterMesh.position.y = this.waterZone.surfaceY + Math.sin(timeSec * 1.8) * 0.025;
      this.textures.water.offset.x = (timeSec * 0.02) % 1;
      this.textures.water.offset.y = (timeSec * 0.015) % 1;
    }

    // Live swirling snowstorm particles on snowy worlds (gm_ice_skater)
    if (this.snowPoints) {
      const attr = this.snowPoints.geometry.getAttribute('position');
      const arr = attr.array;
      const cx = this.camera.position.x;
      const cz = this.camera.position.z;
      const windX = Math.sin(timeSec * 0.65) * 4.5 + 3.2;
      const windZ = Math.cos(timeSec * 0.45) * 2.8;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += windX * rawDt;
        arr[i + 1] -= 9.5 * rawDt;
        arr[i + 2] += windZ * rawDt;
        if (arr[i + 1] < 0) arr[i + 1] += 65;
        if (arr[i] - cx > 80) arr[i] -= 160;
        else if (arr[i] - cx < -80) arr[i] += 160;
        if (arr[i + 2] - cz > 80) arr[i + 2] -= 160;
        else if (arr[i + 2] - cz < -80) arr[i + 2] += 160;
      }
      attr.needsUpdate = true;
    }

    this.propManager.update(dt, timeSec, this.waterZone, (p, c, col, s, l) => this.spawnParticles(p, c, col, s, l), this.player);
    this.weapons.update(rawDt, timeSec, this.player);

    // Low-HP Heartbeat (triggers at <= 50 HP while alive, speeds up & intensifies as HP drops)
    const hbOverlay = this._hbOverlay || (this._hbOverlay = document.getElementById('heartbeat-overlay'));
    if (!this.player.isDead && this.player.health > 0 && this.player.health <= 50) {
      const urgency = Math.max(0, Math.min(1, (50 - this.player.health) / 40));
      this.heartbeatTimer = (this.heartbeatTimer ?? 0) - rawDt;
      if (this.heartbeatTimer <= 0) {
        this.heartbeatTimer = 0.95 - urgency * 0.47;
        audio.playHeartbeat(0.32 + urgency * 0.68);
        this.heartbeatPulse = 1.0;
      }
      this.heartbeatPulse = Math.max(0, (this.heartbeatPulse || 0) - rawDt * 3.6);
      if (hbOverlay) {
        const baseGlow = 0.08 + urgency * 0.16;
        const beatGlow = this.heartbeatPulse * (0.28 + urgency * 0.42);
        hbOverlay.style.opacity = (baseGlow + beatGlow).toFixed(2);
      }
    } else {
      this.heartbeatTimer = 0;
      this.heartbeatPulse = 0;
      if (hbOverlay && hbOverlay.style.opacity !== '0') {
        hbOverlay.style.opacity = '0';
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= rawDt;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        pt.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      pt.vel.y -= 9.5 * rawDt;
      pt.mesh.position.addScaledVector(pt.vel, rawDt);
      pt.mesh.material.opacity = pt.life / pt.maxLife;
    }

    // Update explosion flash lights
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.life -= rawDt;
      if (ex.life <= 0) {
        this.scene.remove(ex.light);
        this.explosions.splice(i, 1);
      } else {
        ex.light.intensity = 24 * (ex.life / ex.maxLife);
      }
    }

    // FPS & target HUD readout
    this.fpsFrames++;
    this.fpsTimer += rawDt;
    if (this.fpsTimer >= 0.4) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsTimer);
      this.fpsFrames = 0;
      this.fpsTimer = 0;
    }
    this.updateFpsLoader(rawDt);

    // Throttle HUD target raycast & DOM updates to ~10Hz (zero per-frame DOM/raycast overhead!)
    this.hudUpdateTimer = (this.hudUpdateTimer || 0) + rawDt;
    if (this.hudUpdateTimer >= 0.1) {
      this.hudUpdateTimer = 0;
      let targetLabel = '';
      if (isLocked) {
        const t = this.weapons.grabbedProp
          ? { prop: this.weapons.grabbedProp }
          : this.weapons.getTargetProp();
        if (t) {
          const p = t.prop;
          const showHp = p.def.kind === 'npc' || p.def.kind === 'ragdoll' || p.def.kind === 'nextbot' || p.def.shootsBackOnHit;
          const hpTag = showHp ? ` [${Math.max(0, Math.round(p.hp))} HP]` : '';
          targetLabel = `${p.def.name}${hpTag}${p.frozen ? ' [FROZEN]' : ''}`;
        }
      }

      this.ui.updateVitals(
        this.player.health,
        this.player.suit,
        this.currentFps,
        this.propManager.props.length,
        targetLabel
      );
    }

    this.renderer.render(this.scene, this.camera);
  }

  openElevatorPanel() {
    if (!this.elevator) return;
    const modal = document.getElementById('elevator-modal');
    const grid = document.getElementById('elev-stage-grid');
    const readout = document.getElementById('elev-current-stage');
    const closeBtn = document.getElementById('elev-close-btn');
    if (!modal || !grid) return;

    this.elevatorMenuOpen = true;
    if (document.pointerLockElement) document.exitPointerLock?.();

    const ev = this.elevator;
    const curStage = Math.max(0, Math.min(ev.maxStage, Math.round((ev.currentY - ev.baseY) / ev.floorH)));
    if (readout) readout.textContent = curStage === 0 ? 'LOBBY (G)' : `STAGE ${curStage}`;

    grid.innerHTML = '';
    for (let s = 0; s <= ev.maxStage; s++) {
      const btn = document.createElement('button');
      btn.className = 'elev-btn' + (s === ev.targetStage ? ' active' : '');
      btn.textContent = s === 0 ? 'G (Lobby)' : `Stage ${s}`;
      btn.addEventListener('click', () => {
        this.sendElevatorTo(s);
        this.closeElevatorPanel(true);
      });
      grid.appendChild(btn);
    }
    if (closeBtn && !closeBtn._bound) {
      closeBtn._bound = true;
      closeBtn.addEventListener('click', () => this.closeElevatorPanel(true));
    }
    modal.classList.remove('hidden');
  }

  closeElevatorPanel(relock = false) {
    this.elevatorMenuOpen = false;
    const modal = document.getElementById('elevator-modal');
    if (modal) modal.classList.add('hidden');
    if (relock && this.isPlaying && !this.ui?.spawnMenuOpen) {
      this.requestPointerLockSafe();
    }
  }

  sendElevatorTo(stage) {
    if (!this.elevator) return;
    const ev = this.elevator;
    const clamped = Math.max(0, Math.min(ev.maxStage, stage));
    ev.targetStage = clamped;
    ev.targetY = ev.baseY + clamped * ev.floorH;
    ev.moving = true;
    audio.playTone(580, 880, 0.14, 'sine', 0.22);
    this.ui?.notify(clamped === 0 ? 'Elevator heading to Lobby (G)...' : `Elevator heading to Stage ${clamped}...`);
  }

  updateElevator(dt) {
    const hint = this._elevHint || (this._elevHint = document.getElementById('elevator-hint'));
    if (!this.elevator) {
      if (hint && !hint.classList.contains('hidden')) hint.classList.add('hidden');
      return;
    }
    const ev = this.elevator;
    const pPos = this.player?.body?.position;
    const inCab = pPos &&
      Math.abs(pPos.x - ev.x) < ev.halfW + 0.45 &&
      Math.abs(pPos.z - ev.z) < ev.halfD + 0.45 &&
      Math.abs(pPos.y - (ev.currentY + 0.95)) < 3.0;
    const nearShaft = pPos && Math.abs(pPos.x - ev.x) < 10.5 && Math.abs(pPos.z - ev.z) < 9.5;

    if (hint) {
      if ((inCab || nearShaft) && !this.elevatorMenuOpen && !this.ui?.spawnMenuOpen && !this.player?.isDead) {
        const curStage = Math.max(0, Math.min(ev.maxStage, Math.round((ev.currentY - ev.baseY) / ev.floorH)));
        hint.textContent = inCab
          ? `Press E — Select Stage (Current: ${curStage === 0 ? 'Lobby' : 'Stage ' + curStage})`
          : `Press E — Call Elevator (Currently at ${curStage === 0 ? 'Lobby' : 'Stage ' + curStage})`;
        hint.classList.remove('hidden');
      } else {
        hint.classList.add('hidden');
      }
    }

    const diff = ev.targetY - ev.currentY;
    if (Math.abs(diff) > 0.01) {
      const speed = Math.min(20, Math.max(4.5, Math.abs(diff) * 2.4));
      const step = Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
      ev.currentY += step;
      ev.group.position.y = ev.currentY;
      ev.floorBody.position.set(ev.x, ev.currentY - 0.75, ev.z);
      // Smoothly carry player inside cabin with zero bounce or fall damage
      if (inCab && !this.player.noclip) {
        this.player.body.position.y += step;
        this.player.body.velocity.y = Math.max(0, this.player.body.velocity.y);
        this.player.maxFallSpeed = 0;
        this.player.grounded = true;
      }
    } else if (ev.moving) {
      ev.currentY = ev.targetY;
      ev.group.position.y = ev.currentY;
      ev.floorBody.position.set(ev.x, ev.currentY - 0.75, ev.z);
      ev.moving = false;
      audio.playTone(880, 1175, 0.18, 'sine', 0.24);
      this.ui?.notify(ev.targetStage === 0 ? 'Arrived at Lobby (G)' : `Arrived at Stage ${ev.targetStage}!`);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new GarrysModGame();
});
