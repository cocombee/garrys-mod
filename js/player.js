import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { audio } from './audio.js';

export class PlayerController {
  constructor(camera, world, playerPhysMat, waterZone, onNotify = null) {
    this.camera = camera;
    this.world = world;
    this.waterZone = waterZone;
    this.onNotify = onNotify;

    this.standHeight = 1.72;
    this.crouchHeight = 1.05;
    this.currentEyeHeight = this.standHeight;
    this.radius = 0.42;

    this.yaw = 0;
    this.pitch = 0;
    this.noclip = false;
    this.thirdPerson = false;
    this.avatar = null;
    this.skateboard = null;
    this.car = null;
    this.carEngineOn = false;
    this.carSpeed = 0;
    this.forceFieldTimer = 5.0;
    this.isDead = false;
    this.deathTimer = 0;
    this.deathRoll = 0;
    this.deathRollTarget = 1.26;
    this.grounded = false;
    this.wasGrounded = false;
    this.inWater = false;
    this.health = 100;
    this.suit = 100;
    this.mods = {
      hpMulti: 1.0,
      reloadMulti: 1.0,
      damageMulti: 1.0,
      speedMulti: 1.0,
      gravity: 15.5
    };

    this.keys = {};
    this.stepDist = 0;
    this.bobPhase = 0;
    this.landDip = 0;
    this.prevVelY = 0;
    this.maxFallSpeed = 0;
    this.jumpCooldown = 0;
    this.lastGroundSurface = 'concrete';
    this.groundNormal = new CANNON.Vec3(0, 1, 0);
    this.spawnPos = new THREE.Vector3(0, 0.94, 16);

    // Sphere-based player physics body (allowSleep: false so player never freezes)
    this.body = new CANNON.Body({
      mass: 75,
      material: playerPhysMat,
      fixedRotation: true,
      allowSleep: false,
      linearDamping: 0.02
    });
    this.body.addShape(new CANNON.Sphere(this.radius), new CANNON.Vec3(0, -0.45, 0));
    this.body.addShape(new CANNON.Sphere(this.radius), new CANNON.Vec3(0, 0.35, 0));
    this.body.position.set(0, 0.94, 16);
    this.world.addBody(this.body);

    this.body.addEventListener('collide', (e) => {
      const contact = e.contact;
      const normal = new CANNON.Vec3();
      if (contact.bi === this.body) {
        contact.ni.negate(normal);
      } else {
        normal.copy(contact.ni);
      }
      if (normal.y > 0.55) {
        this.grounded = true;
        this.groundNormal.copy(normal);
        const other = contact.bi === this.body ? contact.bj : contact.bi;
        if (other?.userData?.surface) {
          this.lastGroundSurface = other.userData.surface;
        }
      }
    });

    this.raycaster = new THREE.Raycaster();
  }

  onMouseMove(dx, dy, sensitivity = 0.0021) {
    if (this.isDead) return;
    this.yaw -= dx * sensitivity;
    this.pitch -= dy * sensitivity;
    const limit = Math.PI / 2 - 0.03;
    this.pitch = Math.max(-limit, Math.min(limit, this.pitch));
  }

  initAvatar(scene) {
    if (this.avatar) return;
    const grp = new THREE.Group();
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.85,
      metalness: 0.9,
      roughness: 0.08
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85
    });

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), coreMat);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 14), haloMat);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.032, 10, 32), ringMat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 10, 32), ringMat);
    ring1.rotation.x = Math.PI / 2.4;
    ring2.rotation.y = Math.PI / 3;

    grp.add(core, halo, ring1, ring2);
    grp.userData.orb = { core, halo, ring1, ring2 };
    grp.visible = false;
    scene.add(grp);
    this.avatar = grp;
  }

  toggleThirdPerson() {
    this.thirdPerson = !this.thirdPerson;
    if (this.avatar) this.avatar.visible = this.thirdPerson;
    return this.thirdPerson;
  }

  mountCar(prop) {
    if (!prop || !prop.alive || prop.def?.kind !== 'car') return false;
    if (this.skateboard) this.dismountSkateboard();
    if (this.car && this.car !== prop) this.dismountCar();
    this.car = prop;
    this.carEngineOn = false;
    this.carSpeed = 0;
    prop.frozen = false;
    prop.body.collisionResponse = false;
    prop.body.type = CANNON.Body.KINEMATIC;
    prop.body.velocity.set(0, 0, 0);
    prop.body.angularVelocity.set(0, 0, 0);
    this.body.position.set(prop.body.position.x, prop.body.position.y + 0.55, prop.body.position.z);
    return true;
  }

  toggleCarEngine() {
    if (!this.car || !this.car.alive) return null;
    this.carEngineOn = !this.carEngineOn;
    if (this.carEngineOn) {
      audio.playTone(75, 165, 0.24, 'sawtooth', 0.22);
    } else {
      audio.playTone(130, 52, 0.22, 'triangle', 0.16);
    }
    return this.carEngineOn;
  }

  dismountCar() {
    if (!this.car) return false;
    const prop = this.car;
    this.car = null;
    this.carEngineOn = false;
    this.carSpeed = 0;
    if (prop.alive) {
      prop.body.type = CANNON.Body.DYNAMIC;
      prop.body.mass = prop.baseMass || 180;
      prop.body.updateMassProperties();
      prop.body.collisionResponse = true;
      prop.body.position.set(this.body.position.x, this.body.position.y - 0.15, this.body.position.z);
      prop.body.velocity.set(this.body.velocity.x * 0.35, 0, this.body.velocity.z * 0.35);
      prop.body.wakeUp();
      // Step player cleanly out to the left side of the car
      const leftX = -Math.cos(this.yaw) * 1.9;
      const leftZ = Math.sin(this.yaw) * 1.9;
      this.body.position.set(this.body.position.x + leftX, this.body.position.y + 0.3, this.body.position.z + leftZ);
      this.body.velocity.set(0, 0, 0);
    }
    return true;
  }

  mountSkateboard(prop) {
    if (!prop || !prop.alive || prop.def?.kind !== 'skateboard') return false;
    if (this.skateboard && this.skateboard !== prop) this.dismountSkateboard();
    this.skateboard = prop;
    prop.frozen = false;
    prop.body.collisionResponse = false;
    prop.body.type = CANNON.Body.KINEMATIC;
    prop.body.velocity.set(0, 0, 0);
    prop.body.angularVelocity.set(0, 0, 0);
    return true;
  }

  dismountSkateboard() {
    if (!this.skateboard) return false;
    const prop = this.skateboard;
    this.skateboard = null;
    if (prop.alive) {
      prop.body.type = CANNON.Body.DYNAMIC;
      prop.body.mass = prop.baseMass || 6;
      prop.body.updateMassProperties();
      prop.body.collisionResponse = true;
      prop.body.position.set(this.body.position.x, this.body.position.y - 0.55, this.body.position.z);
      prop.body.velocity.set(this.body.velocity.x * 0.4, 0.5, this.body.velocity.z * 0.4);
      prop.body.wakeUp();
    }
    return true;
  }

  toggleNoclip() {
    this.noclip = !this.noclip;
    this.maxFallSpeed = 0;
    if (this.noclip) {
      this.body.collisionResponse = false;
      this.body.type = CANNON.Body.KINEMATIC;
      this.body.velocity.set(0, 0, 0);
    } else {
      this.body.type = CANNON.Body.DYNAMIC;
      this.body.mass = 75;
      this.body.updateMassProperties();
      this.body.collisionResponse = true;
      this.body.wakeUp();
    }
    const badge = document.getElementById('noclip-badge');
    if (badge) badge.classList.toggle('hidden', !this.noclip);
    return this.noclip;
  }

  applyDamage(amount, bypassArmor = false, deathMsg = 'You died') {
    if (this.noclip || this.forceFieldTimer > 0 || amount <= 0) return;
    amount = Math.max(1, Math.round(amount * 0.5));
    if (!bypassArmor && this.suit > 0) {
      const absorbed = Math.min(this.suit, amount * 0.6);
      this.suit = Math.max(0, Math.round(this.suit - absorbed));
      this.health = Math.max(0, Math.round(this.health - (amount - absorbed)));
    } else {
      this.health = Math.max(0, Math.round(this.health - amount));
    }
    const flash = document.getElementById('damage-flash');
    if (flash) {
      flash.style.opacity = '1';
      setTimeout(() => { flash.style.opacity = '0'; }, 180);
    }
    if (this.health <= 0 && !this.isDead) {
      this.die(deathMsg);
    }
  }

  die(deathMsg = 'You died') {
    this.isDead = true;
    this.deathTimer = 10.0;
    this.deathRoll = 0;
    this.deathRollTarget = (Math.random() > 0.5 ? 1 : -1) * 1.26;
    if (this.noclip) {
      this.toggleNoclip();
    }
    if (this.skateboard) {
      this.dismountSkateboard();
    }
    if (this.car) {
      this.dismountCar();
    }
    audio.playFlatline();
    this.onNotify?.(deathMsg, 'error');
    const ds = document.getElementById('death-screen');
    if (ds) ds.classList.remove('hidden');
    const dr = document.getElementById('death-reason');
    if (dr) dr.textContent = deathMsg;
  }

  setHpMulti(val) {
    this.mods.hpMulti = Math.max(0.5, Math.min(10, val));
    if (!this.isDead) {
      this.health = Math.max(1, Math.round(100 * this.mods.hpMulti));
    }
  }

  respawn() {
    this.isDead = false;
    this.deathTimer = 0;
    this.deathRoll = 0;
    this.forceFieldTimer = 5.0;
    this.currentEyeHeight = this.standHeight;
    this.health = Math.max(1, Math.round(100 * this.mods.hpMulti));
    this.suit = 100;
    this.maxFallSpeed = 0;
    this.prevVelY = 0;
    this.body.position.set(this.spawnPos.x, this.spawnPos.y, this.spawnPos.z);
    this.body.velocity.set(0, 0, 0);
    this.yaw = 0;
    this.pitch = 0;
    const ds = document.getElementById('death-screen');
    if (ds) ds.classList.add('hidden');
    const canvas = document.getElementById('game-canvas');
    if (canvas && canvas.style.filter) canvas.style.filter = '';
    if (this.avatar?.userData?.orb) {
      const orb = this.avatar.userData.orb;
      orb.core.material.emissiveIntensity = 0.85;
      orb.halo.visible = true;
      orb.ring1.visible = true;
      orb.ring2.visible = true;
    }
  }

  probeGround(bx, by, bz) {
    // 5-point foot raycast (center + 4 perimeter offsets) for rock-solid edge/ramp grounding
    const offsets = [
      [0, 0],
      [0.26, 0],
      [-0.26, 0],
      [0, 0.26],
      [0, -0.26]
    ];
    let hitFound = false;
    let bestY = -Infinity;
    const bestNormal = new CANNON.Vec3(0, 1, 0);
    let surface = this.lastGroundSurface;
    const result = new CANNON.RaycastResult();

    for (const [ox, oz] of offsets) {
      const from = new CANNON.Vec3(bx + ox, by - 0.15, bz + oz);
      const to = new CANNON.Vec3(bx + ox, by - 1.12, bz + oz);
      result.reset();
      this.world.raycastClosest(from, to, { skipBackfaces: true }, result);
      if (result.hasHit && result.body !== this.body && result.hitNormalWorld.y > 0.55) {
        if (!hitFound || result.hitPointWorld.y > bestY) {
          hitFound = true;
          bestY = result.hitPointWorld.y;
          bestNormal.copy(result.hitNormalWorld);
          if (result.body?.userData?.surface) {
            surface = result.body.userData.surface;
          }
        }
      }
    }

    return {
      hit: hitFound,
      groundY: bestY,
      normal: bestNormal,
      surface,
      distFromFoot: hitFound ? (by - 0.87) - bestY : Infinity
    };
  }

  update(dt, isLocked) {
    this.body.wakeUp();
    if (this.jumpCooldown > 0) this.jumpCooldown -= dt;

    // 5-second Spawn Force Field countdown & HUD glow
    if (this.forceFieldTimer > 0 && isLocked && !this.isDead) {
      this.forceFieldTimer = Math.max(0, this.forceFieldTimer - dt);
    }
    const ffOverlay = document.getElementById('forcefield-overlay');
    const ffBadge = document.getElementById('forcefield-badge');
    const ffActive = this.forceFieldTimer > 0 && !this.isDead;
    if (ffOverlay) {
      ffOverlay.style.opacity = ffActive ? String(0.55 + Math.sin(performance.now() * 0.008) * 0.25) : '0';
    }
    if (ffBadge) {
      ffBadge.classList.toggle('hidden', !ffActive);
      if (ffActive) ffBadge.textContent = `FORCE FIELD ${this.forceFieldTimer.toFixed(1)}s`;
    }

    // Passive HP & Suit (Armor) regeneration: 2/s while alive and below max
    if (!this.isDead && this.health > 0) {
      const maxHp = Math.max(100, Math.round(100 * this.mods.hpMulti));
      if (this.health < maxHp) {
        this.health = Math.min(maxHp, this.health + 2.0 * dt);
      }
      if (this.suit < 100) {
        this.suit = Math.min(100, this.suit + 2.0 * dt);
      }
    }

    // 10-second first-person death fall onto the ground
    if (this.isDead) {
      this.deathTimer -= dt;
      this.currentEyeHeight = THREE.MathUtils.lerp(this.currentEyeHeight, 0.24, Math.min(1, dt * 6));
      this.deathRoll = THREE.MathUtils.lerp(this.deathRoll, this.deathRollTarget, Math.min(1, dt * 5));
      this.pitch = THREE.MathUtils.lerp(this.pitch, 0.18, Math.min(1, dt * 3));
      // Light air drag while being flung, stronger friction once sliding on the ground
      const onFloor = Math.abs(this.body.velocity.y) < 0.8 && this.body.position.y < 2.0;
      const damp = onFloor ? Math.pow(0.18, dt) : Math.pow(0.78, dt);
      this.body.velocity.x *= damp;
      this.body.velocity.z *= damp;

      // Drop & power down the shiny orb onto the floor when dead!
      if (this.avatar) {
        this.avatar.visible = this.thirdPerson;
        if (this.avatar.visible) {
          const fallenY = this.body.position.y - 0.45;
          this.avatar.position.set(this.body.position.x, fallenY, this.body.position.z);
          this.avatar.rotation.set(this.deathRoll * 0.8, this.yaw, this.deathRoll);
          const orb = this.avatar.userData.orb;
          if (orb) {
            orb.core.material.emissiveIntensity = THREE.MathUtils.lerp(orb.core.material.emissiveIntensity, 0.08, Math.min(1, dt * 6));
            orb.halo.visible = false;
            orb.ring1.rotation.z *= 0.92;
            orb.ring2.rotation.x *= 0.92;
          }
        }
      }

      const eyeOffset = this.currentEyeHeight - 0.87;
      const canvas = this._canvasEl || (this._canvasEl = document.getElementById('game-canvas'));
      if (this.thirdPerson) {
        if (canvas && canvas.style.filter) canvas.style.filter = '';
        const lookBack = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(0.35, this.yaw, 0, 'YXZ'));
        this.camera.position.set(
          this.body.position.x + lookBack.x * 4.5,
          this.body.position.y + 1.4 + lookBack.y * 4.5,
          this.body.position.z + lookBack.z * 4.5
        );
        this.camera.lookAt(this.body.position.x, this.body.position.y - 0.3, this.body.position.z);
      } else {
        this.camera.position.set(
          this.body.position.x,
          this.body.position.y + eyeOffset,
          this.body.position.z
        );
        this.camera.rotation.order = 'YXZ';
        this.camera.rotation.y = this.yaw;
        this.camera.rotation.x = this.pitch;
        this.camera.rotation.z = this.deathRoll;
        // Progressive first-person death blur: gets blurrier over 9s until completely blurred
        if (canvas) {
          const elapsed = Math.max(0, 10.0 - this.deathTimer);
          const t = Math.min(1, elapsed / 9.0);
          const blurPx = (Math.pow(t, 1.3) * 28).toFixed(1);
          const bright = (1 - t * 0.35).toFixed(2);
          canvas.style.filter = `blur(${blurPx}px) brightness(${bright})`;
        }
      }

      const dtEl = document.getElementById('death-timer');
      if (dtEl) dtEl.textContent = `Respawning in ${Math.max(0, Math.ceil(this.deathTimer))}s...`;

      if (this.deathTimer <= 0) {
        this.respawn();
      }
      return;
    }

    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    let moveF = 0;
    let moveR = 0;
    if (isLocked) {
      if (this.keys['KeyW'] || this.keys['ArrowUp']) moveF += 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) moveF -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) moveR += 1;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveR -= 1;
    }

    const sprint = isLocked && (this.keys['ShiftLeft'] || this.keys['ShiftRight']);
    const crouch = isLocked && (this.keys['ControlLeft'] || this.keys['ControlRight']);
    const targetEye = crouch ? this.crouchHeight : this.standHeight;
    this.currentEyeHeight = THREE.MathUtils.lerp(this.currentEyeHeight, targetEye, Math.min(1, dt * 14));

    const bx = this.body.position.x;
    const by = this.body.position.y;
    const bz = this.body.position.z;
    this.inWater = !!this.waterZone &&
      bx >= this.waterZone.minX && bx <= this.waterZone.maxX &&
      bz >= this.waterZone.minZ && bz <= this.waterZone.maxZ &&
      by < this.waterZone.surfaceY + 0.4;

    if (this.noclip) {
      const lookDir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
      const flySpeed = (sprint ? 56 : 28) * this.mods.speedMulti;
      const move = new THREE.Vector3();
      move.addScaledVector(lookDir, moveF);
      move.addScaledVector(right, moveR);
      if (isLocked && this.keys['Space']) move.y += 1;
      if (crouch) move.y -= 1;
      if (move.lengthSq() > 0) move.normalize();

      this.body.position.x += move.x * flySpeed * dt;
      this.body.position.y += move.y * flySpeed * dt;
      this.body.position.z += move.z * flySpeed * dt;
    } else {
      // Primary ground check: inspect active Cannon-es contact equations directly
      // (100% reliable on giant 3000m slabs where Cannon raycastClosest loses precision!)
      if (this.jumpCooldown <= 0 && this.world.contacts) {
        for (const c of this.world.contacts) {
          if (c.bi !== this.body && c.bj !== this.body) continue;
          const ny = c.bi === this.body ? -c.ni.y : c.ni.y;
          if (ny > 0.55) {
            this.grounded = true;
            if (c.bi === this.body) {
              this.groundNormal.set(-c.ni.x, -c.ni.y, -c.ni.z);
            } else {
              this.groundNormal.copy(c.ni);
            }
            const other = c.bi === this.body ? c.bj : c.bi;
            if (other?.userData?.surface) {
              this.lastGroundSurface = other.userData.surface;
            }
          }
        }
      }

      // Only run fallback ground raycast when not already grounded by world.contacts (saves 5 raycasts/frame!)
      let probe = { hit: false, distFromFoot: Infinity };
      if (!this.grounded) {
        probe = this.probeGround(bx, by, bz);
        if (probe.hit && probe.distFromFoot <= 0.16 && this.jumpCooldown <= 0) {
          this.grounded = true;
          this.groundNormal.copy(probe.normal);
          this.lastGroundSurface = probe.surface;
        }
      }

      // Track peak downward speed while airborne (safe in water)
      if (this.inWater) {
        this.maxFallSpeed = 0;
      } else if (!this.grounded && this.body.velocity.y < 0) {
        this.maxFallSpeed = Math.max(this.maxFallSpeed, -this.body.velocity.y);
      }

      // Landing dip, hard-surface thud, and Source-style fall damage
      const onBoard = !!(this.skateboard && this.skateboard.alive);
      const inCar = !!(this.car && this.car.alive);
      if (!this.wasGrounded && this.grounded) {
        const impactSpeed = Math.max(this.maxFallSpeed, -this.prevVelY);
        const safeSpeed = inCar ? 13.0 : onBoard ? 9.3 : 5.7;
        const flatJump = !inCar && !onBoard && this.lastGroundY !== undefined && by >= this.lastGroundY - 0.35 && impactSpeed <= 6.8;
        if (!this.inWater && !flatJump && impactSpeed > safeSpeed) {
          const fallDmg = Math.max(1, Math.round((impactSpeed - safeSpeed) * 6.5));
          this.landDip = Math.min(0.28, impactSpeed * 0.018);
          audio.playFallDamage();
          this.applyDamage(fallDmg, true, 'Fell to a clumsy death');
        } else if (impactSpeed > 2.6) {
          this.landDip = Math.min(0.18, impactSpeed * 0.015);
          audio.playFootstep(this.inWater ? 'water' : this.lastGroundSurface);
        }
        this.maxFallSpeed = 0;
      } else if (this.grounded) {
        this.maxFallSpeed = 0;
        this.lastGroundY = by;
      }
      this.wasGrounded = this.grounded;
      this.prevVelY = this.body.velocity.y;

      const wishDir = new THREE.Vector3()
        .addScaledVector(forward, moveF)
        .addScaledVector(right, moveR);
      if (wishDir.lengthSq() > 0) wishDir.normalize();

      const boardBoost = inCar ? 2.45 : onBoard ? 1.55 : 1.0;
      const iceBoost = this.isSlippery ? 1.32 : 1.0;
      const maxSpeed = (crouch ? 8.0 : sprint ? 21.2 : 13.6) * this.mods.speedMulti * boardBoost * iceBoost;

      // Player-only custom gravity (does not affect props, NPCs, or Nextbots)
      if (!this.inWater) {
        const deltaG = -this.mods.gravity - this.world.gravity.y;
        if (Math.abs(deltaG) > 0.01) {
          this.body.applyForce(new CANNON.Vec3(0, this.body.mass * deltaG, 0), new CANNON.Vec3(0, 0, 0));
        }
      }

      if (this.inWater) {
        this.body.velocity.y += 18.0 * dt;
        this.body.velocity.y *= 0.92;
        if (isLocked && this.keys['Space']) {
          this.body.velocity.y = Math.max(this.body.velocity.y, 4.8);
        }
        const swimSpeed = 10.0 * this.mods.speedMulti;
        this.body.velocity.x = THREE.MathUtils.lerp(this.body.velocity.x, wishDir.x * swimSpeed, Math.min(1, dt * 7));
        this.body.velocity.z = THREE.MathUtils.lerp(this.body.velocity.z, wishDir.z * swimSpeed, Math.min(1, dt * 7));
      } else if (this.grounded) {
        const hasInput = wishDir.lengthSq() > 0.001;
        const canDrive = !inCar || this.carEngineOn;
        const handbrake = inCar && isLocked && this.keys['Space'];
        const accel = this.isSlippery
          ? (inCar ? (handbrake ? 2.6 : (hasInput && canDrive) ? 1.9 : 0.32) : (hasInput ? 2.2 : 0.42))
          : (inCar ? (handbrake ? 10 : (hasInput && canDrive) ? 4.8 : 2.2) : onBoard ? (hasInput ? 6.5 : 2.2) : (hasInput ? 18 : 26));
        const targetVx = (handbrake || !canDrive) ? 0 : wishDir.x * maxSpeed;
        const targetVz = (handbrake || !canDrive) ? 0 : wishDir.z * maxSpeed;
        this.body.velocity.x = THREE.MathUtils.lerp(this.body.velocity.x, targetVx, Math.min(1, dt * accel));
        this.body.velocity.z = THREE.MathUtils.lerp(this.body.velocity.z, targetVz, Math.min(1, dt * accel));

        if (!hasInput && Math.hypot(this.body.velocity.x, this.body.velocity.z) < (this.isSlippery ? 0.03 : 0.06)) {
          this.body.velocity.x = 0;
          this.body.velocity.z = 0;
        }

        if (!inCar && isLocked && this.keys['Space'] && this.jumpCooldown <= 0) {
          this.body.velocity.y = onBoard ? 9.4 : 6.6;
          this.grounded = false;
          this.jumpCooldown = 0.22;
          audio.playFootstep(this.lastGroundSurface);
        } else {
          // Stick smoothly to roads/ramps (zero bounce when driving car!)
          const nx = this.groundNormal.x;
          const ny = Math.max(0.55, this.groundNormal.y);
          const nz = this.groundNormal.z;
          const slopeVy = -(this.body.velocity.x * nx + this.body.velocity.z * nz) / ny;
          if (inCar) {
            this.body.velocity.y = Math.min(0, Math.max(-1.2, slopeVy));
          } else if (probe.hit && probe.distFromFoot > 0.015) {
            this.body.velocity.y = Math.min(slopeVy, -1.8);
          } else {
            this.body.velocity.y = Math.min(this.body.velocity.y, Math.max(-0.5, slopeVy));
          }
        }
      } else {
        // Controlled Source-style air strafe
        const airAccel = 2.4;
        this.body.velocity.x += wishDir.x * maxSpeed * airAccel * dt;
        this.body.velocity.z += wishDir.z * maxSpeed * airAccel * dt;
        const horiz = Math.hypot(this.body.velocity.x, this.body.velocity.z);
        if (horiz > maxSpeed * 1.15) {
          const s = (maxSpeed * 1.15) / horiz;
          this.body.velocity.x *= s;
          this.body.velocity.z *= s;
        }
      }

      // Continuous swept wall-guard: prevents high-speed / skateboard tunneling through any wall!
      const hSpd = Math.hypot(this.body.velocity.x, this.body.velocity.z);
      if (hSpd > 8.0) {
        const dirX = this.body.velocity.x / hSpd;
        const dirZ = this.body.velocity.z / hSpd;
        const lookAhead = hSpd * dt + this.radius + 0.25;
        const wRes = new CANNON.RaycastResult();
        for (const yOff of [-0.2, 0.35]) {
          wRes.reset();
          this.world.raycastClosest(
            new CANNON.Vec3(bx, by + yOff, bz),
            new CANNON.Vec3(bx + dirX * lookAhead, by + yOff, bz + dirZ * lookAhead),
            { skipBackfaces: true },
            wRes
          );
          if (wRes.hasHit && wRes.body !== this.body && wRes.body?.userData?.isMap && Math.abs(wRes.hitNormalWorld.y) < 0.45) {
            const nx = wRes.hitNormalWorld.x;
            const nz = wRes.hitNormalWorld.z;
            const vn = this.body.velocity.x * nx + this.body.velocity.z * nz;
            if (vn < 0) {
              this.body.velocity.x -= vn * nx;
              this.body.velocity.z -= vn * nz;
            }
            break;
          }
        }
      }

      // Footsteps & stride cadence
      const horizSpeed = Math.hypot(this.body.velocity.x, this.body.velocity.z);
      if ((this.grounded || this.inWater) && horizSpeed > 0.8) {
        this.stepDist += horizSpeed * dt;
        this.bobPhase += horizSpeed * dt * 1.85;
        if (this.stepDist > 2.2) {
          this.stepDist = 0;
          audio.playFootstep(this.inWater ? 'water' : this.lastGroundSurface);
        }
      }
      this.grounded = false;
    }

    // Spring-recover landing dip
    this.landDip = THREE.MathUtils.lerp(this.landDip, 0, Math.min(1, dt * 14));

    const eyeOffset = this.currentEyeHeight - 0.87;
    const horizSpd = Math.hypot(this.body.velocity.x, this.body.velocity.z);
    const bobY = !this.noclip && !this.thirdPerson && this.wasGrounded && horizSpd > 0.8
      ? Math.sin(this.bobPhase) * 0.042
      : 0;

    // Update flying shiny orb avatar (visible in Third-Person mode)
    if (this.avatar) {
      this.avatar.visible = this.thirdPerson && !this.isDead;
      if (this.avatar.visible) {
        const t = performance.now() * 0.003;
        const hoverY = Math.sin(t * 1.4) * 0.14;
        this.avatar.position.set(this.body.position.x, this.body.position.y + 0.35 + hoverY, this.body.position.z);
        this.avatar.rotation.set(0, this.yaw, 0);
        const orb = this.avatar.userData.orb;
        if (orb) {
          orb.ring1.rotation.z = t * 1.6;
          orb.ring2.rotation.x = t * 1.25;
          orb.ring2.rotation.z = -t * 0.9;
          const pulse = 1 + Math.sin(t * 2.5) * 0.07;
          orb.halo.scale.set(pulse, pulse, pulse);
        }
      }
    }

    const eyeX = this.body.position.x;
    const eyeY = this.body.position.y + eyeOffset + bobY - this.landDip;
    const eyeZ = this.body.position.z;

    if (this.thirdPerson) {
      const camDist = this.car ? 7.4 : this.skateboard ? 4.8 : 4.2;
      const lookBack = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
      let finalDist = camDist;
      const camRes = new CANNON.RaycastResult();
      this.world.raycastClosest(
        new CANNON.Vec3(eyeX, eyeY + 0.35, eyeZ),
        new CANNON.Vec3(eyeX + lookBack.x * camDist, eyeY + 0.35 + lookBack.y * camDist, eyeZ + lookBack.z * camDist),
        { skipBackfaces: true },
        camRes
      );
      if (camRes.hasHit && camRes.body !== this.body && camRes.body?.userData?.isMap) {
        finalDist = Math.max(0.8, camRes.distance - 0.35);
      }
      this.camera.position.set(
        eyeX + lookBack.x * finalDist,
        eyeY + 0.35 + lookBack.y * finalDist,
        eyeZ + lookBack.z * finalDist
      );
    } else {
      this.camera.position.set(eyeX, eyeY, eyeZ);
    }
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = 0;

    // Keep mounted Car locked smoothly around the driver (interpolated Y eliminates micro-bounce!)
    if (this.car) {
      if (!this.car.alive) {
        this.car = null;
      } else {
        const c = this.car;
        const targetY = this.body.position.y - 0.18;
        const smoothY = THREE.MathUtils.lerp(c.mesh.position.y, targetY, Math.min(1, dt * 18));
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, this.yaw, 0, 'YXZ'));
        c.body.position.set(this.body.position.x, targetY, this.body.position.z);
        c.body.quaternion.set(q.x, q.y, q.z, q.w);
        c.mesh.position.set(this.body.position.x, smoothY, this.body.position.z);
        c.mesh.quaternion.copy(q);
      }
    }

    // Keep mounted Skateboard locked smoothly beneath the player's feet
    if (this.skateboard) {
      if (!this.skateboard.alive) {
        this.skateboard = null;
      } else {
        const sb = this.skateboard;
        const ollieTilt = !this.wasGrounded ? THREE.MathUtils.clamp(this.body.velocity.y * 0.04, -0.25, 0.35) : 0;
        sb.body.position.set(this.body.position.x, this.body.position.y - 0.78, this.body.position.z);
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(ollieTilt, this.yaw, 0, 'YXZ'));
        sb.body.quaternion.set(q.x, q.y, q.z, q.w);
        sb.mesh.position.set(this.body.position.x, this.body.position.y - 0.78, this.body.position.z);
        sb.mesh.quaternion.copy(q);
      }
    }

    if (this.body.position.y < -25) {
      this.respawn();
    }
  }
}
