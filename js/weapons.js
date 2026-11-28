import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { audio } from './audio.js';
import { GUN_CATALOG } from './catalog.js';

export const WEAPONS = [
  { id: 'crowbar', name: 'Crowbar', slot: 1, ammo: '∞' },
  { id: 'physgun', name: 'Physics Gun', slot: 2, ammo: '∞' },
  { id: 'toolgun', name: 'Tool Gun', slot: 3, ammo: '∞' },
  { id: 'pistol', name: '9mm Pistol', slot: 4, ammo: '18' },
  { id: 'rpg', name: 'RPG Launcher', slot: 5, ammo: '∞' },
  { id: 'gravgun', name: 'Gravity Gun', slot: 6, ammo: '∞' }
];

export const TOOLS = [
  { id: 'remover', name: 'Remover', desc: 'Left-click to delete a prop or Nextbot. (Z to Undo)' },
  { id: 'color', name: 'Color', desc: 'Left-click to paint a prop with the selected color.' },
  { id: 'material', name: 'Material', desc: 'Left-click to change a prop\'s surface material.' },
  { id: 'thruster', name: 'Thruster', desc: 'Left-click to attach a thruster. Press T to toggle all thrusters!' },
  { id: 'balloon', name: 'Balloon', desc: 'Left-click to attach a helium balloon that lifts the prop.' },
  { id: 'weld', name: 'Weld', desc: 'Click two props in sequence to weld them together.' },
  { id: 'ignite', name: 'Ignite', desc: 'Left-click to set a prop on fire (detonates barrels!).' },
  { id: 'duplicator', name: 'Duplicator', desc: 'RMB to copy a prop, LMB to paste a duplicate.' },
  { id: 'scale', name: 'Resizer', desc: 'LMB to grow prop (+20%), RMB to shrink prop (-20%).' },
  { id: 'hoverball', name: 'Hoverball', desc: 'Left-click to attach an anti-gravity hovering orb.' },
  { id: 'elastic', name: 'Elastic Rope', desc: 'Click two props to tether them with a springy elastic cord.' },
  { id: 'bouncy', name: 'Bouncy', desc: 'Left-click to turn a prop into a high-bounce rubber object.' },
  { id: 'nocollide', name: 'No-Collide', desc: 'Left-click to toggle collisions & translucent ghost state.' },
  { id: 'motor', name: 'Spin Motor', desc: 'Left-click to toggle continuous motorized rotation on a prop.' },
  { id: 'dynamite', name: 'Dynamite', desc: 'Left-click to attach C4 and turn any prop into a bomb!' },
  { id: 'freeze', name: 'Freeze Gun', desc: 'LMB to freeze any prop/Nextbot in place, RMB to unfreeze.' },
  { id: 'weight', name: 'Weight', desc: 'LMB to make prop 5x heavier, RMB to make it 5x lighter.' },
  { id: 'rope', name: 'Winch Rope', desc: 'Click two props to tether them with a fixed-length rope.' },
  { id: 'lamp', name: 'Light Lamp', desc: 'Left-click to attach a colored glowing point-light lamp.' },
  { id: 'trail', name: 'Motion Trail', desc: 'Left-click to attach a colored particle trail to moving props.' },
  { id: 'magnet', name: 'Magnet', desc: 'Left-click to toggle a physics magnet pulling nearby props.' },
  { id: 'repulsor', name: 'Repulsor', desc: 'Left-click to toggle a forcefield pushing nearby props away.' },
  { id: 'zero_g', name: 'Zero-G', desc: 'Left-click to toggle anti-gravity floating on a prop.' },
  { id: 'turret', name: 'Auto Turret', desc: 'Left-click to mount a sentry turret that shoots Nextbots & NPCs!' },
  { id: 'emitter', name: 'Spark Emitter', desc: 'Left-click to attach a continuous colored spark fountain.' },
  { id: 'launch_pad', name: 'Jump Pad', desc: 'Left-click to turn a prop into a high-bounce launch pad.' },
  { id: 'clone_stack', name: 'Stacker', desc: 'Left-click to stack an identical copy directly on top.' },
  { id: 'mirror_flip', name: 'Upright Flip', desc: 'Left-click to snap a tipped-over prop cleanly upright.' },
  { id: 'shrink_ray', name: 'Mini / Giant', desc: 'LMB to shrink prop to 45%, RMB to enlarge to 220%.' },
  { id: 'nuke_detonate', name: 'Remote Bomb', desc: 'LMB to plant remote bombs, RMB to detonate ALL bombs!' },
  { id: 'spiderman_web', name: 'Spiderman Web', desc: 'Hold LMB to shoot a web & swing across buildings! Space to web-zip, RMB to yank props/Nextbots.' }
];

export class WeaponSystem {
  constructor(scene, camera, world, propManager, spawnParticles, onExplode, onNotify) {
    this.scene = scene;
    this.camera = camera;
    this.world = world;
    this.propManager = propManager;
    this.spawnParticles = spawnParticles;
    this.onExplode = onExplode;
    this.onNotify = onNotify;

    this.currentWeaponIdx = 1; // Default: Physics Gun
    this.activeGun = GUN_CATALOG[0];
    this.activeTool = 'remover';
    this.toolColor = '#38bdf8';
    this.toolMaterial = 'gold';
    this.copiedDefId = null;
    this.weldFirst = null;
    this.elasticFirst = null;
    this.ropeFirst = null;
    this.lmbHeld = false;
    this.fireCooldown = 0;
    this.rpgCooldown = 0;
    this.playerMods = { reloadMulti: 1.0, damageMulti: 1.0 };

    // Viewmodel container attached to camera
    this.vmRoot = new THREE.Group();
    this.camera.add(this.vmRoot);

    this.vmModels = {};
    this.buildViewmodels();
    this.selectWeapon(1, false);

    // Recoil / swing animation state
    this.swingTimer = 0;
    this.recoilOffset = 0;
    this.muzzleFlashTimer = 0;
    this.swayX = 0;
    this.swayY = 0;

    // Physgun state
    this.grabbedProp = null;
    this.gravSupercharged = false;
    this.rmbHeld = false;
    this.adsAmount = 0;
    this.grabDistance = 4.5;
    this.grabLocalOffset = new THREE.Vector3();
    this.grabTargetQuat = new THREE.Quaternion();
    this.isRotatingGrabbed = false;
    this.rotEulerAccum = new THREE.Euler(0, 0, 0, 'YXZ');

    // Physgun curved Bezier beam mesh
    this.beamPoints = 22;
    const beamGeo = new THREE.BufferGeometry();
    beamGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.beamPoints * 3), 3));
    this.beamLine = new THREE.Line(
      beamGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 })
    );
    this.beamLine.frustumCulled = false;
    this.beamLine.visible = false;
    this.scene.add(this.beamLine);

    // Secondary thicker glow beam (tube-like via second offset line)
    this.beamCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 1, 8),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55 })
    );
    this.beamCore.visible = false;
    this.scene.add(this.beamCore);

    // Highlight box around Physgunned prop
    this.grabHighlight = new THREE.BoxHelper(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)), 0x38bdf8);
    this.grabHighlight.visible = false;
    this.scene.add(this.grabHighlight);

    // Toolgun / Tracer laser beams
    this.tempBeams = [];
    // Active RPG rockets
    this.rockets = [];

    // Gravgun held prop
    this.gravHeld = null;

    // Spiderman Web grapple/swing state
    this.webAnchor = null;
    this.webRestLen = 10;
    const webGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.webLine = new THREE.Line(
      webGeo,
      new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.95 })
    );
    this.webLine.frustumCulled = false;
    this.webLine.visible = false;
    this.scene.add(this.webLine);
    this.webStrand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 1, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
    );
    this.webStrand.visible = false;
    this.scene.add(this.webStrand);

    this.raycaster = new THREE.Raycaster();
  }

  buildViewmodels() {
    // 1. Iconic Half-Life 2 Crowbar (dark crimson hex shaft, smooth forged-steel U-hook with split nail-puller prongs & bottom chisel!)
    const crowbar = new THREE.Group();
    const redMetal = new THREE.MeshStandardMaterial({ color: 0x6b1818, roughness: 0.42, metalness: 0.58 });
    const forgedSteel = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.36, metalness: 0.82 });
    const crowInner = new THREE.Group();
    crowInner.rotation.x = -0.34;
    crowInner.rotation.z = 0.14;

    // Main hexagonal dark crimson shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.58, 6), redMetal);
    shaft.position.set(0, 0.04, 0);
    // Smooth forged-steel U-curved pry hook at the top
    const hookCurve = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.015, 8, 16, Math.PI * 1.15), forgedSteel);
    hookCurve.rotation.y = Math.PI / 2;
    hookCurve.position.set(0, 0.33, -0.052);
    // Split dual-prong nail puller tip
    const prongL = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.052, 0.014), forgedSteel);
    prongL.position.set(-0.01, 0.295, -0.104);
    prongL.rotation.x = 0.28;
    const prongR = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.052, 0.014), forgedSteel);
    prongR.position.set(0.01, 0.295, -0.104);
    prongR.rotation.x = 0.28;
    // Angled forged-steel bottom chisel tip
    const bottomChisel = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.085, 0.014), forgedSteel);
    bottomChisel.position.set(0, -0.275, 0.016);
    bottomChisel.rotation.x = -0.35;

    crowInner.add(shaft, hookCurve, prongL, prongR, bottomChisel);
    crowbar.add(crowInner);
    crowbar.position.set(0.30, -0.24, -0.46);
    this.vmModels.crowbar = crowbar;

    // 2. Iconic Garry's Mod Physics Gun (weathered gunmetal drums, analog pressure gauge, cyan plasma core, 4 rails & 3 wireframe claws!)
    const physgun = new THREE.Group();
    const darkBody = new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.45, metalness: 0.65 });
    const pgMetal = new THREE.MeshStandardMaterial({ color: 0x5c5b57, roughness: 0.55, metalness: 0.62 });
    const pgBronze = new THREE.MeshStandardMaterial({ color: 0x6e5b4b, roughness: 0.58, metalness: 0.55 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const cyanCore = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
    const gaugeFace = new THREE.MeshBasicMaterial({ color: 0xd1fae5 });
    const redBtnMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });

    // Rear angled receiver + heavy side drums + cables
    const pgRear = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.22), pgMetal);
    pgRear.position.set(0, 0.02, 0.05);
    const pgDrumL = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.12, 14), pgMetal);
    pgDrumL.rotation.z = Math.PI / 2;
    pgDrumL.position.set(-0.075, -0.01, 0.08);
    const pgDrumR = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.12, 14), pgBronze);
    pgDrumR.rotation.z = Math.PI / 2;
    pgDrumR.position.set(0.075, -0.01, 0.08);
    const pgRedBtn = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.024), redBtnMat);
    pgRedBtn.position.set(-0.136, -0.01, 0.09);
    // Analog pressure gauge + needle on left side
    const gaugeRim = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.016, 14), pgBronze);
    gaugeRim.rotation.z = Math.PI / 2;
    gaugeRim.position.set(-0.085, 0.055, 0.04);
    const gaugeDial = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.018, 14), gaugeFace);
    gaugeDial.rotation.z = Math.PI / 2;
    gaugeDial.position.set(-0.086, 0.055, 0.04);
    const gaugeNeedle = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.024, 0.004), darkBody);
    gaugeNeedle.position.set(-0.097, 0.06, 0.04);
    gaugeNeedle.rotation.x = 0.45;
    // Glowing cyan seam rings inside the rear drum assembly
    const rearGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.15, 14), cyanGlow);
    rearGlow.rotation.z = Math.PI / 2;
    rearGlow.position.set(0, 0.0, 0.08);
    physgun.add(pgRear, pgDrumL, pgDrumR, pgRedBtn, gaugeRim, gaugeDial, gaugeNeedle, rearGlow);

    // Bright glowing cyan cylindrical plasma core caged in 4 dark steel rails
    const pgCore = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.24, 16), cyanCore);
    pgCore.rotation.x = Math.PI / 2;
    pgCore.position.set(0, 0.018, -0.17);
    physgun.add(pgCore);
    for (const [rx, ry] of [[-0.052, 0.068], [0.052, 0.068], [-0.056, -0.03], [0.056, -0.03]]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.26), darkBody);
      rail.position.set(rx, ry, -0.17);
      physgun.add(rail);
    }

    // Front circular emitter collar + 3 iconic angled wireframe claws
    const pgCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.03, 16), darkBody);
    pgCollar.rotation.x = Math.PI / 2;
    pgCollar.position.set(0, 0.018, -0.30);
    const pgTipGlow = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), cyanGlow);
    pgTipGlow.position.set(0, 0.018, -0.31);
    physgun.add(pgCollar, pgTipGlow);

    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + Math.PI / 2;
      const clawGrp = new THREE.Group();
      clawGrp.position.set(0, 0.018, -0.31);
      clawGrp.rotation.z = ang;
      const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.072, 0.012), darkBody);
      strutL.position.set(-0.016, 0.075, -0.02);
      const strutR = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.072, 0.012), darkBody);
      strutR.position.set(0.016, 0.075, -0.02);
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.01, 0.14), darkBody);
      armL.position.set(-0.016, 0.105, -0.085);
      const armR = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.01, 0.14), darkBody);
      armR.position.set(0.016, 0.105, -0.085);
      const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.008, 0.008), darkBody);
      crossBar.position.set(0, 0.105, -0.15);
      const tipFin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.008), pgMetal);
      tipFin.position.set(0, 0.088, -0.16);
      tipFin.rotation.x = 0.5;
      clawGrp.add(strutL, strutR, armL, armR, crossBar, tipFin);
      physgun.add(clawGrp);
    }

    const muzzleMarker = new THREE.Object3D();
    muzzleMarker.position.set(0, 0.018, -0.46);
    physgun.add(muzzleMarker);
    physgun.userData.muzzle = muzzleMarker;
    physgun.position.set(0.25, -0.22, -0.43);
    this.vmModels.physgun = physgun;

    // 3. Iconic Garry's Mod Tool Gun (.357 revolver + tilted live LCD screen + sticky note + green PCB + rainbow wire coil!)
    const toolgun = new THREE.Group();
    const tgSteel = new THREE.MeshStandardMaterial({ color: 0x383e47, roughness: 0.42, metalness: 0.72 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.82 });
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55, metalness: 0.25 });
    const bezelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });
    const wireRed = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
    const wireYel = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
    const wireBlu = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.5 });

    // Revolver frame, barrel, chunky cylinder, hammer & wooden grip
    const tgBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.056, 0.34), tgSteel);
    tgBarrel.position.set(0, 0.032, -0.17);
    const tgCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.095, 16), darkBody);
    tgCyl.rotation.x = Math.PI / 2;
    tgCyl.position.set(0, 0.022, -0.02);
    const tgGrip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.145, 0.068), gripMat);
    tgGrip.position.set(0, -0.065, 0.055);
    tgGrip.rotation.x = -0.28;
    const tgHammer = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.048, 0.016), tgSteel);
    tgHammer.position.set(0.014, 0.015, 0.062);
    tgHammer.rotation.x = -0.35;
    // Left-side green PCB circuit board + colorful wires
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.058, 0.13), pcbMat);
    pcb.position.set(-0.056, 0.05, -0.09);
    const w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.12, 6), wireRed);
    w1.rotation.x = Math.PI / 2;
    w1.position.set(-0.048, -0.01, -0.01);
    const w2 = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.11, 6), wireYel);
    w2.rotation.x = Math.PI / 2;
    w2.position.set(-0.052, 0.01, -0.03);
    // Rainbow wire coil behind top-left of screen
    for (const [ci, cm] of [[0, wireRed], [1, wireYel], [2, wireBlu]]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.005, 6, 14), cm);
      coil.rotation.y = Math.PI / 2;
      coil.position.set(-0.042 + ci * 0.008, 0.138, -0.145);
      toolgun.add(coil);
    }

    // Tilted cream-bezel LCD screen on top of barrel
    const screenPivot = new THREE.Group();
    screenPivot.position.set(0.008, 0.098, -0.085);
    screenPivot.rotation.x = -0.52; // Tilted smoothly toward the player's eyes!

    const screenBox = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.092, 0.014), bezelMat);
    const tgCanvas = document.createElement('canvas');
    tgCanvas.width = 256;
    tgCanvas.height = 192;
    const tgTex = new THREE.CanvasTexture(tgCanvas);
    tgTex.colorSpace = THREE.SRGBColorSpace;
    this.tgScreenCanvas = tgCanvas;
    this.tgScreenTex = tgTex;
    this.lastRenderedTool = null;

    const screenGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.102, 0.078), new THREE.MeshBasicMaterial({ map: tgTex }));
    screenGlow.position.set(0, 0, 0.008);

    // Iconic little white doodle sticky note taped to top-right corner of screen!
    const noteCanvas = document.createElement('canvas');
    noteCanvas.width = 64;
    noteCanvas.height = 64;
    const nCtx = noteCanvas.getContext('2d');
    nCtx.fillStyle = '#f8fafc';
    nCtx.fillRect(0, 0, 64, 64);
    nCtx.strokeStyle = '#475569';
    nCtx.lineWidth = 2.5;
    nCtx.beginPath();
    nCtx.arc(32, 24, 10, 0, Math.PI * 2);
    nCtx.moveTo(32, 34); nCtx.lineTo(32, 54);
    nCtx.moveTo(18, 42); nCtx.lineTo(46, 42);
    nCtx.stroke();
    const noteTex = new THREE.CanvasTexture(noteCanvas);
    noteTex.colorSpace = THREE.SRGBColorSpace;
    const stickyNote = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.036), new THREE.MeshBasicMaterial({ map: noteTex, side: THREE.DoubleSide }));
    stickyNote.position.set(0.038, 0.056, 0.004);
    stickyNote.rotation.z = -0.32;

    screenPivot.add(screenBox, screenGlow, stickyNote);
    const tgMuzzle = new THREE.Object3D();
    tgMuzzle.position.set(0, 0.035, -0.36);
    toolgun.add(tgBarrel, tgCyl, tgGrip, tgHammer, pcb, w1, w2, screenPivot, tgMuzzle);
    toolgun.userData.muzzle = tgMuzzle;
    toolgun.position.set(0.24, -0.22, -0.40);
    this.vmModels.toolgun = toolgun;
    this.updateToolgunScreen();

    // 4. Active Gun Viewmodel (dynamically styled across all 50 guns)
    const pistol = this.buildGunViewmodel(this.activeGun);
    this.vmModels.pistol = pistol;

    // 5. Iconic HL2 RPG Launcher (charcoal steel tube, flared muzzle/exhaust bells, olive shroud, laser LED & foregrip!)
    const rpg = new THREE.Group();
    const rpgSteel = new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.42, metalness: 0.72 });
    const rpgShroud = new THREE.MeshStandardMaterial({ color: 0x4b4639, roughness: 0.65, metalness: 0.32 });
    const rpgMetal = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.8 });
    const rpgWire = new THREE.MeshStandardMaterial({ color: 0x5c6348, roughness: 0.7 });
    const rpgLaserLed = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    // Main charcoal launch tube
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.86, 16), rpgSteel);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0, -0.18);
    // Flared front muzzle cone & rear venturi exhaust bell
    const frontBell = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.058, 0.14, 16), rpgSteel);
    frontBell.rotation.x = Math.PI / 2;
    frontBell.position.set(0, 0, -0.64);
    const rearBell = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.078, 0.12, 16), rpgSteel);
    rearBell.rotation.x = Math.PI / 2;
    rearBell.position.set(0, 0, 0.28);
    // Olive-brown mid shroud + steel clamp rings
    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.26, 12), rpgShroud);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(0, 0.004, -0.34);
    for (const bz of [-0.48, -0.20, -0.02, 0.14]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.028, 14), rpgMetal);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, 0, bz);
      rpg.add(band);
    }
    // Red laser guidance indicator LED + side guide wire
    const laserLed = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.048), rpgLaserLed);
    laserLed.position.set(-0.058, 0.012, -0.06);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.56, 6), rpgWire);
    wire.rotation.x = Math.PI / 2;
    wire.position.set(-0.064, 0.018, -0.32);
    // Chunky vertical front foregrip + rear trigger assembly & pistol grip
    const foregrip = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.17, 0.072), rpgSteel);
    foregrip.position.set(0, -0.11, -0.12);
    const trigBox = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.055, 0.18), rpgMetal);
    trigBox.position.set(0, -0.068, 0.0);
    const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.12, 0.048), rpgSteel);
    pistolGrip.position.set(0, -0.13, 0.04);
    pistolGrip.rotation.x = 0.28;

    rpg.add(tube, frontBell, rearBell, shroud, laserLed, wire, foregrip, trigBox, pistolGrip);
    rpg.position.set(0.28, -0.22, -0.34);
    this.vmModels.rpg = rpg;

    // 6. Iconic HL2 Gravity Gun (weathered gunmetal body, glowing orange/blue core, 3 rails & 3 angled claws!)
    const gravgun = new THREE.Group();
    const ggBodyMat = new THREE.MeshStandardMaterial({ color: 0x5c6066, roughness: 0.52, metalness: 0.65 });
    const ggDarkMat = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.6, metalness: 0.7 });
    const ggGlowMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

    // Rear angled housing + side drum & handle
    const rearHousing = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.22), ggBodyMat);
    rearHousing.position.set(0, 0.02, 0.04);
    const sideDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.14, 14), ggBodyMat);
    sideDrum.rotation.z = Math.PI / 2;
    sideDrum.position.set(0.01, -0.02, 0.13);
    const sideGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.13, 10), ggDarkMat);
    sideGrip.rotation.z = Math.PI / 2;
    sideGrip.position.set(0.11, -0.02, 0.13);
    const topLed = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.012, 0.055), ggGlowMat);
    topLed.position.set(0, 0.084, 0.03);
    gravgun.add(rearHousing, sideDrum, sideGrip, topLed);

    // Exposed glowing energy core cylinder + 3 dark steel guide rails
    const coreCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.22, 16), ggGlowMat);
    coreCyl.rotation.x = Math.PI / 2;
    coreCyl.position.set(0, 0.015, -0.17);
    gravgun.add(coreCyl);
    for (const [rx, ry] of [[0, 0.065], [-0.055, -0.025], [0.055, -0.025]]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.24, 8), ggDarkMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(rx, ry, -0.17);
      gravgun.add(rail);
    }

    // Front circular emitter collar + 3 iconic angled gripping claws
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.032, 16), ggBodyMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.015, -0.29);
    const coreTip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.038, 12), ggGlowMat);
    coreTip.rotation.x = Math.PI / 2;
    coreTip.position.set(0, 0.015, -0.295);
    gravgun.add(collar, coreTip);

    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + Math.PI / 2;
      const clawGrp = new THREE.Group();
      clawGrp.position.set(0, 0.015, -0.30);
      clawGrp.rotation.z = ang;
      const baseArm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.062, 0.022), ggDarkMat);
      baseArm.position.set(0, 0.075, -0.01);
      const midArm = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.018, 0.14), ggDarkMat);
      midArm.position.set(0, 0.098, -0.08);
      const tipArm = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.048, 0.018), ggBodyMat);
      tipArm.position.set(0, 0.076, -0.155);
      tipArm.rotation.x = 0.45;
      clawGrp.add(baseArm, midArm, tipArm);
      gravgun.add(clawGrp);
    }

    gravgun.position.set(0.24, -0.21, -0.42);
    const ggMuzzle = new THREE.Object3D();
    ggMuzzle.position.set(0, 0.015, -0.46);
    gravgun.add(ggMuzzle);
    gravgun.userData.muzzle = ggMuzzle;
    gravgun.userData.bodyMat = ggBodyMat;
    gravgun.userData.glowMat = ggGlowMat;
    this.vmModels.gravgun = gravgun;

    for (const key of Object.keys(this.vmModels)) {
      const m = this.vmModels[key];
      m.userData.basePos = m.position.clone();
      m.visible = false;
      this.vmRoot.add(m);
    }
  }

  buildGunViewmodel(gun) {
    const grp = new THREE.Group();
    const mainMat = new THREE.MeshStandardMaterial({ color: gun.bodyColor, roughness: 0.35, metalness: 0.7 });
    const accMat = new THREE.MeshStandardMaterial({ color: gun.accent, roughness: 0.65, metalness: 0.35 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.6, metalness: 0.5 });

    let muzzleZ = -0.32;
    if (gun.arch === 'pistol') {
      const chromeMat = new THREE.MeshStandardMaterial({ color: gun.id === 'gun_golddeagle' ? 0xf59e0b : 0xdbe2ea, roughness: 0.22, metalness: 0.88 });
      const rubberGrip = new THREE.MeshStandardMaterial({ color: 0x1e1f24, roughness: 0.88, metalness: 0.1 });
      // Iconic HL2 Chrome Revolver / Heavy Pistol silhouette (fluted cylinder, ventilated barrel rib, notched rear sight & hammer!)
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.044, 0.24), chromeMat);
      barrel.position.set(0, 0.038, -0.22);
      const topRib = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.24), darkMat);
      topRib.position.set(0, 0.064, -0.22);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.068, 0.18), chromeMat);
      frame.position.set(0, 0.014, -0.02);
      // Fluted 6-shot revolver cylinder
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.088, 12), chromeMat);
      cyl.rotation.x = Math.PI / 2;
      cyl.position.set(0, 0.024, -0.06);
      // Notched rear iron sight + front blade sight + hammer spur
      const rearSightL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.022, 0.022), darkMat);
      rearSightL.position.set(-0.014, 0.068, 0.02);
      const rearSightR = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.022, 0.022), darkMat);
      rearSightR.position.set(0.014, 0.068, 0.02);
      const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.024, 0.018), darkMat);
      frontSight.position.set(0, 0.076, -0.32);
      const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.032, 0.024), darkMat);
      hammer.position.set(0, 0.044, 0.072);
      hammer.rotation.x = -0.45;
      // Trigger guard & textured grip
      const trigGuard = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.036, 0.065), chromeMat);
      trigGuard.position.set(0, -0.034, -0.03);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.14, 0.068), rubberGrip);
      grip.position.set(0, -0.072, 0.045);
      grip.rotation.x = -0.26;
      grp.add(barrel, topRib, frame, cyl, rearSightL, rearSightR, frontSight, hammer, trigGuard, grip);
      muzzleZ = -0.36;
      if (gun.silenced) {
        const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 10), darkMat);
        sup.rotation.x = Math.PI / 2;
        sup.position.set(0, 0.038, -0.42);
        grp.add(sup);
        muzzleZ = -0.52;
      }
      grp.position.set(0.22, -0.21, -0.38);
    } else if (gun.arch === 'smg') {
      const rec = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.08, 0.34), mainMat);
      rec.position.set(0, 0.02, -0.14);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 8), darkMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.025, -0.38);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.17, 0.042), accMat);
      mag.position.set(0, -0.09, -0.16);
      mag.rotation.x = 0.15;
      grp.add(rec, barrel, mag);
      muzzleZ = -0.48;
      grp.position.set(0.24, -0.22, -0.38);
    } else if (gun.arch === 'shotgun') {
      const rec = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.075, 0.34), mainMat);
      rec.position.set(0, 0.015, -0.1);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 10), darkMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.035, -0.38);
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.05, 0.18), accMat);
      pump.position.set(0, -0.01, -0.34);
      grp.add(rec, barrel, pump);
      muzzleZ = -0.62;
      grp.position.set(0.24, -0.22, -0.34);
    } else if (gun.arch === 'sniper') {
      // Tactical Bolt-Action Sniper Rifle (ventilated handguard, folded bipod, dual-bell telescopic scope & skeletonized stock!)
      const rec = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.088, 0.34), mainMat);
      rec.position.set(0, 0.012, -0.06);
      // Skeletonized rear stock + pistol grip + boxy sniper mag
      const stockTop = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.024, 0.24), mainMat);
      stockTop.position.set(0, 0.032, 0.21);
      const stockBot = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.02, 0.22), darkMat);
      stockBot.position.set(0, -0.038, 0.20);
      const stockEnd = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.095, 0.028), darkMat);
      stockEnd.position.set(0, -0.004, 0.32);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.125, 0.055), darkMat);
      grip.position.set(0, -0.075, 0.07);
      grip.rotation.x = -0.25;
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.11, 0.095), darkMat);
      mag.position.set(0, -0.072, -0.10);
      // Long ventilated tactical handguard + fluted barrel + muzzle brake
      const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.062, 0.34), darkMat);
      handguard.position.set(0, 0.02, -0.39);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.62, 12), darkMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.028, -0.48);
      const brake = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.026, 0.065), accMat);
      brake.position.set(0, 0.028, -0.80);
      // Folded front bipod mounted under the handguard
      const bipodMount = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.032, 0.06), darkMat);
      bipodMount.position.set(0, -0.026, -0.48);
      for (const bx of [-0.022, 0.022]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 8), accMat);
        leg.rotation.x = Math.PI / 2;
        leg.position.set(bx, -0.032, -0.56);
        grp.add(leg);
      }
      // Picatinny rail + dual-bell telescopic sniper scope + turrets + lens
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.018, 0.24), darkMat);
      rail.position.set(0, 0.064, -0.10);
      const scopeMount = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.034, 0.14), darkMat);
      scopeMount.position.set(0, 0.084, -0.10);
      const scopeMid = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.24, 14), darkMat);
      scopeMid.rotation.x = Math.PI / 2;
      scopeMid.position.set(0, 0.112, -0.11);
      const scopeFront = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.022, 0.12, 14), darkMat);
      scopeFront.rotation.x = Math.PI / 2;
      scopeFront.position.set(0, 0.112, -0.27);
      const scopeRear = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.030, 0.10, 14), darkMat);
      scopeRear.rotation.x = Math.PI / 2;
      scopeRear.position.set(0, 0.112, 0.04);
      const turretTop = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.024, 10), accMat);
      turretTop.position.set(0, 0.138, -0.11);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.026, 12), new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }));
      lens.position.set(0, 0.112, 0.092);
      grp.add(rec, stockTop, stockBot, stockEnd, grip, mag, handguard, barrel, brake, bipodMount, rail, scopeMount, scopeMid, scopeFront, scopeRear, turretTop, lens);
      muzzleZ = -0.84;
      grp.position.set(0.24, -0.22, -0.32);
    } else if (gun.arch === 'rifle') {
      // Tactical AK/AR Assault Rifle (side rail mount, wood upper handguard, curved banana mag & tall front iron sight!)
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.72, metalness: 0.08 });
      const rec = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.084, 0.34), mainMat);
      rec.position.set(0, 0.014, -0.06);
      const topCover = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.30, 10, 1, false, 0, Math.PI), darkMat);
      topCover.rotation.x = Math.PI / 2;
      topCover.rotation.z = Math.PI / 2;
      topCover.position.set(0, 0.052, -0.05);
      // Side dovetail top optic rail mount
      const sideMount = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.072, 0.16), darkMat);
      sideMount.position.set(-0.036, 0.045, -0.02);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.016, 0.18), darkMat);
      topRail.position.set(0, 0.086, -0.02);
      // Wooden upper handguard + dark lower handguard + gas tube + barrel
      const woodGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.22, 10), woodMat);
      woodGuard.rotation.x = Math.PI / 2;
      woodGuard.position.set(0, 0.042, -0.33);
      const lowerGuard = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.044, 0.23), darkMat);
      lowerGuard.position.set(0, 0.008, -0.33);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.30, 10), darkMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.026, -0.54);
      // Tall triangular front iron sight post
      const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.068, 0.026), darkMat);
      frontSight.position.set(0, 0.064, -0.63);
      // Curved ribbed banana magazine (2 angled segments)
      const magTop = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.064), accMat);
      magTop.position.set(0, -0.075, -0.15);
      magTop.rotation.x = 0.22;
      const magBot = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.062), accMat);
      magBot.position.set(0, -0.165, -0.185);
      magBot.rotation.x = 0.48;
      // Pistol grip & rear stock
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.12, 0.052), darkMat);
      grip.position.set(0, -0.078, 0.05);
      grip.rotation.x = -0.26;
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.088, 0.22), darkMat);
      stock.position.set(0, 0.002, 0.20);
      grp.add(rec, topCover, sideMount, topRail, woodGuard, lowerGuard, barrel, frontSight, magTop, magBot, grip, stock);
      if (gun.scope) {
        const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 10), darkMat);
        scope.rotation.x = Math.PI / 2;
        scope.position.set(0, 0.11, -0.03);
        grp.add(scope);
      }
      muzzleZ = -0.70;
      grp.position.set(0.24, -0.22, -0.33);
    } else if (gun.id === 'gun_flamethrower') {
      // Iconic AvP Flamer SWEP (perforated heat shroud, underslung fuel tank, top carry handle & live glowing pilot flame!)
      const flSteel = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.45, metalness: 0.72 });
      const flDark = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.55, metalness: 0.65 });
      const flTank = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.48, metalness: 0.35 });
      const pilotGlow = new THREE.MeshBasicMaterial({ color: 0xff6b1a });

      // Main receiver cylinder + perforated front heat-shield shroud + nozzle cone
      const rec = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.34, 14), flSteel);
      rec.rotation.x = Math.PI / 2;
      rec.position.set(0, 0.015, -0.14);
      const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.24, 14), flDark);
      shroud.rotation.x = Math.PI / 2;
      shroud.position.set(0, 0.015, -0.42);
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.048, 0.09, 12), flSteel);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(0, 0.015, -0.57);
      // Perforated cooling hole dots around heat shroud
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        for (const hz of [-0.36, -0.44]) {
          const vent = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.014), flSteel);
          vent.position.set(Math.cos(ang) * 0.056, 0.015 + Math.sin(ang) * 0.056, hz);
          grp.add(vent);
        }
      }
      // Underslung vertical pressurized fuel tank canister
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.24, 14), flTank);
      tank.position.set(0, -0.13, -0.02);
      const tankCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.06, 14), flDark);
      tankCollar.position.set(0, -0.19, -0.02);
      // Top carry handle + top pressure rail + rear pistol grip
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.032, 0.36), flSteel);
      topRail.position.set(0, 0.075, -0.26);
      const handleTop = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.18), flDark);
      handleTop.position.set(0, 0.135, -0.02);
      const handleF = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.068, 0.026), flDark);
      handleF.position.set(0, 0.10, -0.10);
      const handleR = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.068, 0.026), flDark);
      handleR.position.set(0, 0.10, 0.06);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.13, 0.062), flDark);
      grip.position.set(0, -0.06, 0.12);
      grip.rotation.x = -0.22;
      // Lower curved igniter pipe + glowing live pilot flame right under muzzle!
      const ignPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 8), flSteel);
      ignPipe.rotation.x = Math.PI / 2 + 0.16;
      ignPipe.position.set(0, -0.065, -0.44);
      const pilotTip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.065, 8), pilotGlow);
      pilotTip.position.set(0, -0.062, -0.63);
      grp.add(rec, shroud, nozzle, tank, tankCollar, topRail, handleTop, handleF, handleR, grip, ignPipe, pilotTip);
      muzzleZ = -0.64;
      grp.position.set(0.26, -0.22, -0.34);
    } else if (gun.id === 'gun_mininuke') {
      // Fallout Fat Man Mini-Nuke Catapult Launcher (perforated truss rails, yellow pressure tank w/ red hazard badge, loaded olive mini-nuke!)
      const frameDark = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.56, metalness: 0.72 });
      const frameSteel = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.42, metalness: 0.78 });
      const tankYellow = new THREE.MeshStandardMaterial({ color: 0xd4a62a, roughness: 0.48, metalness: 0.28 });
      const nukeOlive = new THREE.MeshStandardMaterial({ color: 0x4b5532, roughness: 0.54, metalness: 0.3 });
      const nukeYellow = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, metalness: 0.25 });
      const hazardRed = new THREE.MeshBasicMaterial({ color: 0xb91c1c });
      const holeMat = new THREE.MeshBasicMaterial({ color: 0x090b0d });

      // Twin perforated side catapult truss beams
      for (const sx of [-0.044, 0.044]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.056, 0.84), frameDark);
        beam.position.set(sx, 0.005, -0.22);
        grp.add(beam);
        // Perforated circular lightening holes along both side beams
        for (let iz = 0; iz < 10; iz++) {
          const hz = 0.14 - iz * 0.078;
          const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.017, 8), holeMat);
          hole.rotation.z = Math.PI / 2;
          hole.position.set(sx, 0.005, hz);
          grp.add(hole);
        }
      }

      // Rear perforated shoulder-cradle frame
      const rearFrame = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.11, 0.16), frameDark);
      rearFrame.position.set(0, -0.005, 0.17);
      grp.add(rearFrame);
      for (const sx of [-0.049, 0.049]) {
        for (const [hy, hz] of [[0.022, 0.13], [-0.022, 0.13], [0.022, 0.20], [-0.022, 0.20]]) {
          const rHole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 8), holeMat);
          rHole.rotation.z = Math.PI / 2;
          rHole.position.set(sx, hy, hz);
          grp.add(rHole);
        }
      }

      // Top pneumatic catapult guide rail & front stop bumper
      const topGuide = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.72, 8), frameSteel);
      topGuide.rotation.x = Math.PI / 2;
      topGuide.position.set(0, 0.088, -0.28);
      const sliderBlock = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.036, 0.12), frameDark);
      sliderBlock.position.set(0, 0.082, -0.14);
      const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.028), frameDark);
      frontBumper.position.set(0, 0.025, -0.64);
      grp.add(topGuide, sliderBlock, frontBumper);

      // Underslung weathered yellow pneumatic pressure tank + silver straps + red hazard triangle badge
      const tankCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.34, 14), tankYellow);
      tankCyl.rotation.x = Math.PI / 2;
      tankCyl.position.set(0, -0.065, -0.26);
      const tankCapF = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 8), tankYellow);
      tankCapF.position.set(0, -0.065, -0.43);
      const tankCapR = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 8), tankYellow);
      tankCapR.position.set(0, -0.065, -0.09);
      grp.add(tankCyl, tankCapF, tankCapR);
      for (const sz of [-0.16, -0.26, -0.36]) {
        const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.014, 14), frameSteel);
        strap.rotation.x = Math.PI / 2;
        strap.position.set(0, -0.065, sz);
        grp.add(strap);
      }
      // Red warning hazard emblem on both sides of the yellow tank
      for (const sx of [-0.045, 0.045]) {
        const badge = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.03, 3), hazardRed);
        badge.position.set(sx, -0.065, -0.21);
        badge.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        grp.add(badge);
      }

      // Loaded olive-green Mini-Nuke bomb resting on the top catapult rail cradle!
      const loadedNuke = new THREE.Group();
      const mnBody = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), nukeOlive);
      mnBody.scale.set(0.95, 0.95, 1.48);
      const mnBand = new THREE.Mesh(new THREE.TorusGeometry(0.061, 0.008, 8, 16), nukeYellow);
      mnBand.position.set(0, 0, -0.048);
      const mnNose = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.038, 0.025, 12), frameDark);
      mnNose.rotation.x = Math.PI / 2;
      mnNose.position.set(0, 0, -0.102);
      // Mini-nuke rear box-tail fins
      const mnTail = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.055), nukeOlive);
      mnTail.position.set(0, 0, 0.095);
      const mnTailHollow = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.072, 0.058), holeMat);
      mnTailHollow.position.set(0, 0, 0.095);
      loadedNuke.add(mnBody, mnBand, mnNose, mnTail, mnTailHollow);
      loadedNuke.position.set(0, 0.092, -0.16);
      grp.add(loadedNuke);

      // Rear trigger housing + yellow stencil plate + angled pistol grip
      const trigBox = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.056, 0.11), frameDark);
      trigBox.position.set(0, -0.065, 0.06);
      const stencil = new THREE.Mesh(new THREE.BoxGeometry(0.061, 0.018, 0.055), nukeYellow);
      stencil.position.set(0, -0.058, 0.06);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.125, 0.054), frameDark);
      grip.position.set(0, -0.135, 0.08);
      grip.rotation.x = -0.24;
      grp.add(trigBox, stencil, grip);

      muzzleZ = -0.66;
      grp.position.set(0.27, -0.23, -0.32);
    } else if (gun.arch === 'heavy') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.66, 12), mainMat);
      body.rotation.x = Math.PI / 2;
      body.position.set(0, 0, -0.22);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.22), accMat);
      box.position.set(0, -0.06, -0.12);
      grp.add(body, box);
      muzzleZ = -0.58;
      grp.position.set(0.27, -0.24, -0.34);
    } else {
      // Iconic E-11 Sci-Fi Blaster (tubular perforated barrel with T-track cooling fins, compact top scope, side power cell & folded under-stock!)
      const blasterBlk = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.42, metalness: 0.72 });
      const blasterTrim = new THREE.MeshStandardMaterial({ color: 0x2d333d, roughness: 0.48, metalness: 0.65 });
      const beamGlow = new THREE.MeshBasicMaterial({ color: gun.tracer });

      // Main tubular blaster barrel + rear endcap + front muzzle tip
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.52, 14), blasterBlk);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(0, 0.025, -0.18);
      const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 14), blasterTrim);
      endCap.rotation.x = Math.PI / 2;
      endCap.position.set(0, 0.025, 0.09);
      const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.05, 12), blasterTrim);
      muzzle.rotation.x = Math.PI / 2;
      muzzle.position.set(0, 0.025, -0.46);
      // 4 Longitudinal T-track cooling fins + glowing plasma vents along the barrel
      for (const [fx, fy] of [[0, 0.06], [-0.034, 0.025], [0.034, 0.025], [0, -0.01]]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.010, 0.28), blasterTrim);
        fin.position.set(fx, fy, -0.28);
        grp.add(fin);
      }
      const glowL = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, 0.22), beamGlow);
      glowL.position.set(-0.033, 0.042, -0.28);
      const glowR = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, 0.22), beamGlow);
      glowR.position.set(0.033, 0.042, -0.28);
      // Top compact cylindrical blaster optic scope + rail + front sight hoop
      const scopeRail = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.22), blasterTrim);
      scopeRail.position.set(0, 0.066, -0.12);
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.16, 12), blasterBlk);
      scope.rotation.x = Math.PI / 2;
      scope.position.set(0, 0.092, -0.09);
      const frontHoop = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 6, 12), blasterTrim);
      frontHoop.position.set(0, 0.066, -0.42);
      // Side power-cell counter box & horizontal side magazine
      const powerBox = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.064, 0.088), blasterTrim);
      powerBox.position.set(-0.044, 0.032, -0.08);
      const sideMag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.052), blasterBlk);
      sideMag.position.set(-0.075, 0.018, -0.17);
      // Folded under-barrel stock strut + curved trigger guard + angled pistol grip
      const underStock = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.36), blasterTrim);
      underStock.position.set(0, -0.022, -0.28);
      const trigRing = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.006, 6, 14), blasterTrim);
      trigRing.rotation.y = Math.PI / 2;
      trigRing.position.set(0, -0.036, -0.04);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.13, 0.056), blasterBlk);
      grip.position.set(0, -0.072, 0.03);
      grip.rotation.x = -0.32;

      grp.add(tube, endCap, muzzle, glowL, glowR, scopeRail, scope, frontHoop, powerBox, sideMag, underStock, trigRing, grip);
      muzzleZ = -0.50;
      grp.position.set(0.24, -0.21, -0.36);
    }

    const flashMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshBasicMaterial({ color: gun.tracer, transparent: true, opacity: 0.9 })
    );
    flashMesh.position.set(0, 0.03, muzzleZ);
    flashMesh.visible = false;
    grp.add(flashMesh);
    grp.userData.flash = flashMesh;
    grp.userData.basePos = grp.position.clone();
    return grp;
  }

  equipGun(gunId) {
    const gun = GUN_CATALOG.find(g => g.id === gunId);
    if (!gun) return;
    this.activeGun = gun;
    WEAPONS[3].name = gun.name;
    WEAPONS[3].ammo = gun.ammo;

    if (this.vmModels.pistol) {
      this.vmRoot.remove(this.vmModels.pistol);
    }
    const newVm = this.buildGunViewmodel(gun);
    this.vmModels.pistol = newVm;
    this.vmRoot.add(newVm);
    this.selectWeapon(3, true);
  }

  get currentWeapon() {
    return WEAPONS[this.currentWeaponIdx];
  }

  selectWeapon(index, notify = true) {
    if (index < 0 || index >= WEAPONS.length) return;
    if (this.grabbedProp) this.releasePhysgun();
    this.gravHeld = null;
    this.rmbHeld = false;
    this.currentWeaponIdx = index;
    for (const w of WEAPONS) {
      this.vmModels[w.id].visible = w === this.currentWeapon;
    }
    this.recoilOffset = 0.06;
    if (notify) audio.playUiTick();
  }

  raycastFromCamera(maxDist = 90) {
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    this.raycaster.far = maxDist;
    const hits = this.raycaster.intersectObjects(this.scene.children, true);
    for (const h of hits) {
      if (h.object === this.beamLine || h.object === this.beamCore || h.object === this.grabHighlight) continue;
      // Ignore viewmodel children & water mesh
      let isViewmodel = false;
      let cur = h.object;
      while (cur) {
        if (cur === this.vmRoot || cur.userData?.isWater || cur.userData?.isParticle) {
          isViewmodel = true;
          break;
        }
        cur = cur.parent;
      }
      if (isViewmodel) continue;
      return h;
    }
    return null;
  }

  getTargetProp() {
    // Fast-path: raycast ONLY dynamic props/NPCs/Nextbots (skips 1,800+ instanced map meshes for 100+ FPS!)
    const propMeshes = [];
    for (const p of this.propManager.props) {
      if (p.alive && p.mesh) propMeshes.push(p.mesh);
    }
    if (!propMeshes.length) return null;
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    this.raycaster.far = 45;
    const hits = this.raycaster.intersectObjects(propMeshes, true);
    for (const hit of hits) {
      const prop = hit.object.userData?.prop;
      if (prop && prop.alive) {
        return { prop, hit };
      }
    }
    return null;
  }

  onMouseDown(button) {
    if (button === 0) this.lmbHeld = true;
    if (button === 2) this.rmbHeld = true;
    const wId = this.currentWeapon.id;

    if (wId === 'physgun') {
      if (button === 0) {
        this.tryGrabPhysgun();
      } else if (button === 2) {
        if (this.grabbedProp) {
          this.propManager.freezeProp(this.grabbedProp, true);
          audio.playPhysFreeze();
          this.spawnParticles(this.grabbedProp.mesh.position.clone(), 10, 0x38bdf8, 3.2, 0.3);
          this.releasePhysgun();
        } else {
          // Right click when not holding: unfreeze aimed prop
          const target = this.getTargetProp();
          if (target && target.prop.frozen) {
            this.propManager.freezeProp(target.prop, false);
            audio.playPhysPickup();
          }
        }
      }
      return;
    }

    if (wId === 'toolgun') {
      if (button === 0 || button === 2) {
        this.fireToolgun(button);
      }
      return;
    }

    if (wId === 'crowbar' && button === 0) {
      this.fireCrowbar();
    } else if (wId === 'pistol' && button === 0) {
      this.fireActiveGun();
    } else if (wId === 'rpg' && button === 0) {
      this.fireRpg();
    } else if (wId === 'gravgun') {
      if (button === 0) this.fireGravPunt();
      else if (button === 2) this.fireGravPull();
    }
  }

  onMouseUp(button) {
    if (button === 0) {
      this.lmbHeld = false;
      this.releaseWeb();
    }
    if (button === 2) {
      this.rmbHeld = false;
    }
    if (this.currentWeapon.id === 'physgun' && button === 0 && this.grabbedProp) {
      this.releasePhysgun();
    }
  }

  onWheel(deltaY) {
    if (this.webAnchor) {
      this.webRestLen = Math.min(120, Math.max(2.5, this.webRestLen + Math.sign(deltaY) * 2.5));
      return true;
    }
    if (this.currentWeapon.id === 'physgun' && this.grabbedProp) {
      this.grabDistance = Math.min(26, Math.max(1.8, this.grabDistance - Math.sign(deltaY) * 0.8));
      return true;
    }
    return false;
  }

  onRotateMouse(dx, dy, snap45) {
    if (!this.grabbedProp) return;
    this.rotEulerAccum.y += dx * 0.008;
    this.rotEulerAccum.x += dy * 0.008;
    if (snap45) {
      const step = Math.PI / 4;
      const sx = Math.round(this.rotEulerAccum.x / step) * step;
      const sy = Math.round(this.rotEulerAccum.y / step) * step;
      this.grabTargetQuat.setFromEuler(new THREE.Euler(sx, sy, 0, 'YXZ'));
    } else {
      this.grabTargetQuat.setFromEuler(this.rotEulerAccum);
    }
  }

  tryGrabPhysgun() {
    const target = this.getTargetProp();
    if (!target) return;
    const { prop, hit } = target;
    if (prop.frozen) {
      this.propManager.freezeProp(prop, false);
    }
    this.grabbedProp = prop;
    this.grabDistance = Math.max(1.8, hit.distance);
    this.grabLocalOffset.copy(hit.point).sub(prop.mesh.position);
    this.grabLocalOffset.applyQuaternion(prop.mesh.quaternion.clone().invert());
    this.grabTargetQuat.copy(prop.mesh.quaternion);
    this.rotEulerAccum.setFromQuaternion(this.grabTargetQuat, 'YXZ');

    audio.playPhysPickup();
    audio.setPhysgunHum(true, 0.11);
    document.getElementById('crosshair')?.classList.add('grabbing');
  }

  releasePhysgun() {
    this.grabbedProp = null;
    this.gravSupercharged = false;
    this.rmbHeld = false;
    this.adsAmount = 0;
    this.beamLine.visible = false;
    this.beamCore.visible = false;
    this.grabHighlight.visible = false;
    this.releaseWeb();
    audio.setPhysgunHum(false);
    document.getElementById('crosshair')?.classList.remove('grabbing');
  }

  releaseWeb() {
    this.webAnchor = null;
    if (this.webLine) this.webLine.visible = false;
    if (this.webStrand) this.webStrand.visible = false;
  }

  spawnBeamTracer(startWorld, endWorld, color = 0x38bdf8, life = 0.14) {
    const geo = new THREE.BufferGeometry().setFromPoints([startWorld, endWorld]);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tempBeams.push({ line, life, maxLife: life });
  }

  getMuzzleWorldPos(weaponId) {
    const vm = this.vmModels[weaponId];
    const muzzle = vm?.userData?.muzzle;
    const v = new THREE.Vector3();
    if (muzzle) {
      muzzle.getWorldPosition(v);
    } else {
      this.camera.getWorldPosition(v);
    }
    return v;
  }

  fireToolgun(button) {
    if (this.activeTool === 'spiderman_web') {
      const webHit = this.raycastFromCamera(135);
      if (!webHit) return;
      this.recoilOffset = 0.06;
      audio.playWebThwip();
      const start = this.getMuzzleWorldPos('toolgun');
      this.spawnParticles(webHit.point, 10, 0xffffff, 3.2, 0.35);

      if (button === 2) {
        // RMB: Web-yank prop / Nextbot / NPC toward player!
        this.spawnBeamTracer(start, webHit.point, 0xffffff, 0.22);
        const prop = webHit.object.userData?.prop;
        if (prop && prop.alive && !prop.frozen) {
          const pullDir = this.camera.position.clone().sub(prop.mesh.position).normalize();
          const imp = Math.min(900, prop.body.mass * 24);
          prop.body.applyImpulse(new CANNON.Vec3(pullDir.x * imp, pullDir.y * imp + prop.body.mass * 7, pullDir.z * imp));
          prop.body.wakeUp();
        }
        return;
      }

      // LMB: Anchor web strand for Spider-Man swinging!
      this.webAnchor = webHit.point.clone();
      this.webRestLen = Math.max(3.0, this.camera.position.distanceTo(this.webAnchor) * 0.88);
      return;
    }

    const hit = this.raycastFromCamera(60);
    this.recoilOffset = 0.05;
    audio.playToolgun();
    const start = this.getMuzzleWorldPos('toolgun');
    const end = hit ? hit.point : start.clone().add(this.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(45));
    this.spawnBeamTracer(start, end, 0x38bdf8, 0.15);
    if (!hit) return;

    this.spawnParticles(hit.point, 8, 0x38bdf8, 3.0, 0.25);
    const prop = hit.object.userData?.prop;

    if (this.activeTool === 'nuke_detonate' && button === 2) {
      const detonated = this.propManager.detonateAllBombs();
      this.onNotify(detonated > 0 ? `Detonated ${detonated} remote bombs!` : 'No remote bombs armed', detonated > 0 ? 'warn' : 'info');
      return;
    }

    if (this.activeTool === 'duplicator') {
      if (button === 2 && prop) {
        this.copiedDefId = prop.def.id;
        this.onNotify(`Copied ${prop.def.name}`);
      } else if (button === 0 && this.copiedDefId) {
        const spawnPos = hit.point.clone().add(hit.face.normal.clone().multiplyScalar(0.9));
        this.propManager.spawnProp(this.copiedDefId, spawnPos);
        this.onNotify('Duplicated prop');
      }
      return;
    }

    if (!prop || !prop.alive) return;

    switch (this.activeTool) {
      case 'remover':
        this.propManager.removeProp(prop, true);
        this.onNotify(`Removed ${prop.def.name}`);
        break;
      case 'color':
        this.propManager.setPropColor(prop, this.toolColor);
        break;
      case 'material':
        this.propManager.setPropMaterial(prop, this.toolMaterial);
        break;
      case 'balloon':
        this.propManager.attachBalloon(prop, hit.point, this.toolColor);
        break;
      case 'thruster': {
        const localPos = hit.point.clone();
        prop.mesh.worldToLocal(localPos);
        const worldNormal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).negate();
        const localDir = worldNormal.applyQuaternion(prop.mesh.quaternion.clone().invert()).normalize();
        this.propManager.attachThruster(prop, localPos, localDir, 360);
        this.onNotify('Thruster attached! Press T to toggle thrust');
        break;
      }
      case 'weld':
        if (!this.weldFirst || !this.weldFirst.alive) {
          this.weldFirst = prop;
          this.onNotify(`Weld 1/2: ${prop.def.name} selected`);
        } else if (this.weldFirst === prop) {
          this.weldFirst = null;
          this.onNotify('Weld cancelled', 'warn');
        } else {
          this.propManager.weldProps(this.weldFirst, prop);
          this.onNotify(`Welded ${this.weldFirst.def.name} to ${prop.def.name}`);
          this.weldFirst = null;
        }
        break;
      case 'ignite':
        this.propManager.igniteProp(prop);
        break;
      case 'scale':
        this.propManager.scaleProp(prop, button === 2 ? 0.82 : 1.2);
        break;
      case 'hoverball':
        this.propManager.attachHoverball(prop, hit.point);
        this.onNotify('Hoverball attached!');
        break;
      case 'elastic':
        if (!this.elasticFirst || !this.elasticFirst.prop.alive) {
          this.elasticFirst = { prop, point: hit.point.clone() };
          this.onNotify(`Elastic 1/2: ${prop.def.name} selected`);
        } else if (this.elasticFirst.prop === prop) {
          this.elasticFirst = null;
          this.onNotify('Elastic cancelled', 'warn');
        } else {
          this.propManager.attachElastic(this.elasticFirst.prop, prop, this.elasticFirst.point, hit.point);
          this.onNotify(`Tethered ${this.elasticFirst.prop.def.name} to ${prop.def.name}`);
          this.elasticFirst = null;
        }
        break;
      case 'bouncy':
        this.propManager.makeBouncy(prop);
        this.onNotify(`${prop.def.name} is now super bouncy!`);
        break;
      case 'nocollide': {
        const ghost = this.propManager.toggleNoCollide(prop);
        this.onNotify(`${prop.def.name} collisions ${ghost ? 'OFF (Ghost)' : 'ON'}`);
        break;
      }
      case 'motor': {
        const active = this.propManager.toggleMotor(prop);
        this.onNotify(`${prop.def.name} spin motor ${active ? 'ON' : 'OFF'}`);
        break;
      }
      case 'dynamite':
        this.propManager.makeExplosive(prop, hit.point);
        this.onNotify(`${prop.def.name} rigged with C4!`);
        break;
      case 'freeze':
        this.propManager.freezeProp(prop, button !== 2);
        this.onNotify(`${prop.def.name} ${button === 2 ? 'unfrozen' : 'frozen'}`);
        break;
      case 'weight':
        this.propManager.setPropMass(prop, button === 2 ? 0.2 : 5);
        this.onNotify(`${prop.def.name} mass: ${Math.round(prop.baseMass)} kg`);
        break;
      case 'rope':
        if (!this.ropeFirst || !this.ropeFirst.prop.alive) {
          this.ropeFirst = { prop, point: hit.point.clone() };
          this.onNotify(`Rope 1/2: ${prop.def.name} selected`);
        } else if (this.ropeFirst.prop === prop) {
          this.ropeFirst = null;
          this.onNotify('Rope cancelled', 'warn');
        } else {
          this.propManager.attachRope(this.ropeFirst.prop, prop, this.ropeFirst.point, hit.point);
          this.onNotify(`Roped ${this.ropeFirst.prop.def.name} to ${prop.def.name}`);
          this.ropeFirst = null;
        }
        break;
      case 'lamp':
        this.propManager.attachLamp(prop, hit.point, this.toolColor);
        this.onNotify('Lamp attached!');
        break;
      case 'trail':
        this.propManager.attachTrail(prop, this.toolColor);
        this.onNotify('Motion trail attached!');
        break;
      case 'magnet': {
        const on = this.propManager.toggleMagnet(prop);
        this.onNotify(`Magnet ${on ? 'ON' : 'OFF'}`);
        break;
      }
      case 'repulsor': {
        const on = this.propManager.toggleRepulsor(prop);
        this.onNotify(`Repulsor ${on ? 'ON' : 'OFF'}`);
        break;
      }
      case 'zero_g': {
        const on = this.propManager.toggleAntiGrav(prop);
        this.onNotify(`Zero-G ${on ? 'ON' : 'OFF'}`);
        break;
      }
      case 'turret':
        this.propManager.attachTurret(prop, hit.point);
        this.onNotify('Auto Turret mounted!');
        break;
      case 'emitter':
        this.propManager.attachEmitter(prop, this.toolColor);
        this.onNotify('Spark emitter attached!');
        break;
      case 'launch_pad': {
        const on = this.propManager.toggleJumpPad(prop);
        this.onNotify(`Jump Pad ${on ? 'ON' : 'OFF'}`);
        break;
      }
      case 'clone_stack':
        this.propManager.stackProp(prop);
        this.onNotify(`Stacked ${prop.def.name}`);
        break;
      case 'mirror_flip':
        this.propManager.uprightProp(prop);
        this.onNotify(`Flipped ${prop.def.name} upright`);
        break;
      case 'shrink_ray':
        this.propManager.scaleProp(prop, button === 2 ? 2.2 : 0.45);
        break;
      case 'nuke_detonate':
        this.propManager.armRemoteBomb(prop, hit.point);
        this.onNotify(`Remote bomb armed! (RMB to detonate)`);
        break;
    }
  }

  fireCrowbar() {
    if (this.swingTimer > 0) return;
    const reloadMulti = this.playerMods?.reloadMulti || 1.0;
    const damageMulti = this.playerMods?.damageMulti || 1.0;
    this.swingTimer = 0.28 / reloadMulti;
    audio.playCrowbarSwing();

    const hit = this.raycastFromCamera(3.2);
    if (!hit) return;
    audio.playCrowbarHit();
    this.spawnParticles(hit.point, 7, 0xfbbf24, 2.8, 0.2);

    const prop = hit.object.userData?.prop;
    if (prop && prop.alive) {
      const dir = this.camera.getWorldDirection(new THREE.Vector3());
      if (!prop.frozen) {
        prop.body.applyImpulse(
          new CANNON.Vec3(dir.x * 240, dir.y * 240 + 45, dir.z * 240),
          new CANNON.Vec3(
            hit.point.x - prop.body.position.x,
            hit.point.y - prop.body.position.y,
            hit.point.z - prop.body.position.z
          )
        );
        prop.body.wakeUp();
      }
      this.propManager.damageProp(prop, Math.round(25 * damageMulti), dir);
    }
  }

  createFatManNukeMesh() {
    const g = new THREE.Group();
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xd4b226, metalness: 0.24, roughness: 0.52 });
    const yellowTrimMat = new THREE.MeshStandardMaterial({ color: 0xe2c74b, metalness: 0.28, roughness: 0.45 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x16181c, metalness: 0.42, roughness: 0.54 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.78, roughness: 0.28 });

    // 1. Bulbous yellow tear-drop bomb casing (+Y = nose, -Y = tail)
    const bodyPts = [
      new THREE.Vector2(0.025, -0.35),
      new THREE.Vector2(0.09, -0.29),
      new THREE.Vector2(0.165, -0.21),
      new THREE.Vector2(0.232, -0.11),
      new THREE.Vector2(0.275, 0.01),
      new THREE.Vector2(0.286, 0.12),
      new THREE.Vector2(0.268, 0.22),
      new THREE.Vector2(0.224, 0.31),
      new THREE.Vector2(0.168, 0.375),
      new THREE.Vector2(0.145, 0.395),
      new THREE.Vector2(0.0, 0.395)
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 20), yellowMat);
    g.add(body);

    // 2. Matte black front nose cap plate + collar bolts
    const noseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.158, 0.045, 18), blackMat);
    noseCap.position.set(0, 0.405, 0);
    g.add(noseCap);

    const noseRim = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.011, 8, 18), blackMat);
    noseRim.rotation.x = Math.PI / 2;
    noseRim.position.set(0, 0.388, 0);
    g.add(noseRim);

    const boltGeo = new THREE.SphereGeometry(0.011, 6, 6);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const bolt = new THREE.Mesh(boltGeo, yellowTrimMat);
      bolt.position.set(Math.cos(a) * 0.172, 0.365, Math.sin(a) * 0.172);
      g.add(bolt);
    }

    // 3. Four radial yellow nose radar/contact fuze bumps
    const fuzeGeo = new THREE.ConeGeometry(0.042, 0.11, 10);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const fuze = new THREE.Mesh(fuzeGeo, yellowTrimMat);
      fuze.position.set(Math.cos(a) * 0.245, 0.275, Math.sin(a) * 0.245);
      fuze.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(Math.cos(a) * 0.72, 0.68, Math.sin(a) * 0.72).normalize()
      );
      g.add(fuze);
    }

    // 4. Black circumferential harness strap, side pods & hoist shackles
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.236, 0.026, 10, 24), blackMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, -0.105, 0);
    g.add(strap);

    // Side oval black latch pods on the strap
    const podGeo = new THREE.SphereGeometry(0.068, 12, 10);
    for (const s of [-1, 1]) {
      const pod = new THREE.Mesh(podGeo, blackMat);
      pod.scale.set(0.45, 1.05, 1.05);
      pod.position.set(s * 0.238, -0.105, 0);
      g.add(pod);
    }

    // Top & bottom mounting brackets + steel hoist U-shackles
    for (const s of [-1, 1]) {
      const mount = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.045), yellowTrimMat);
      mount.position.set(0, -0.095, s * 0.248);
      g.add(mount);
    }
    for (const dx of [-0.018, 0.018]) {
      const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0055, 6, 12, Math.PI), steelMat);
      shackle.position.set(dx, -0.095, 0.272);
      shackle.rotation.y = Math.PI / 2;
      shackle.rotation.x = Math.PI / 2;
      g.add(shackle);
    }

    // 5. Iconic square yellow box-tail stabilizer frame + 4 inner X-fins
    const boxSize = 0.44;
    const boxLen = 0.25;
    const wallT = 0.022;
    const tailY = -0.45;
    const topWall = new THREE.Mesh(new THREE.BoxGeometry(boxSize, boxLen, wallT), yellowMat);
    topWall.position.set(0, tailY, boxSize / 2);
    g.add(topWall);
    const botWall = new THREE.Mesh(new THREE.BoxGeometry(boxSize, boxLen, wallT), yellowMat);
    botWall.position.set(0, tailY, -boxSize / 2);
    g.add(botWall);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, boxLen, boxSize), yellowMat);
    leftWall.position.set(-boxSize / 2, tailY, 0);
    g.add(leftWall);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, boxLen, boxSize), yellowMat);
    rightWall.position.set(boxSize / 2, tailY, 0);
    g.add(rightWall);

    // 4 diagonal inner X-fins connecting tapered tail to square box corners
    const finGeo = new THREE.BoxGeometry(0.018, boxLen * 0.94, boxSize * 1.32);
    const fin1 = new THREE.Mesh(finGeo, yellowTrimMat);
    fin1.position.set(0, tailY + 0.01, 0);
    fin1.rotation.y = Math.PI / 4;
    g.add(fin1);
    const fin2 = new THREE.Mesh(finGeo, yellowTrimMat);
    fin2.position.set(0, tailY + 0.01, 0);
    fin2.rotation.y = -Math.PI / 4;
    g.add(fin2);

    g.scale.setScalar(1.25);
    return g;
  }

  fireActiveGun() {
    if (this.fireCooldown > 0) return;
    const gun = this.activeGun;
    const reloadMulti = this.playerMods?.reloadMulti || 1.0;
    const damageMulti = this.playerMods?.damageMulti || 1.0;
    this.fireCooldown = (60 / gun.rpm) / reloadMulti;
    this.recoilOffset = gun.arch === 'sniper' || gun.arch === 'heavy' ? 0.13 : gun.arch === 'shotgun' ? 0.11 : 0.065;
    this.muzzleFlashTimer = 0.05;

    if (gun.explosive) {
      audio.playRpgLaunch();
      const dir = this.camera.getWorldDirection(new THREE.Vector3());
      const isNuke = gun.id === 'gun_mininuke';
      const pos = this.camera.position.clone().addScaledVector(dir, isNuke ? 1.55 : 1.1);
      const mesh = isNuke
        ? this.createFatManNukeMesh()
        : new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, 0.42, 10),
            new THREE.MeshStandardMaterial({ color: gun.bodyColor, metalness: 0.7, roughness: 0.3 })
          );
      mesh.position.copy(pos);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      this.scene.add(mesh);
      this.rockets.push({
        mesh,
        pos: pos.clone(),
        vel: dir.clone().multiplyScalar(isNuke ? 26 : 34),
        gravity: isNuke ? 6.5 : 0,
        isNuke,
        life: 6,
        splashRadius: gun.splashRadius || 11.5,
        force: Math.abs(gun.impulse || 920),
        dmg: Math.round((gun.dmg || 240) * damageMulti)
      });
      return;
    }

    audio.playGunshot(gun.pitch || 190, !!gun.silenced, gun.arch === 'scifi');

    const start = this.camera.position.clone().add(new THREE.Vector3(0, -0.08, 0));
    const baseDir = this.camera.getWorldDirection(new THREE.Vector3());
    const right = new THREE.Vector3().crossVectors(baseDir, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, baseDir).normalize();

    const spread = gun.spread * (1 - (this.adsAmount || 0) * 0.72);
    for (let i = 0; i < gun.pellets; i++) {
      const sx = (Math.random() - 0.5) * 2 * spread;
      const sy = (Math.random() - 0.5) * 2 * spread;
      const dir = baseDir.clone().addScaledVector(right, sx).addScaledVector(up, sy).normalize();

      this.raycaster.set(this.camera.position, dir);
      this.raycaster.far = 140;
      const hits = this.raycaster.intersectObjects(this.scene.children, true);
      let hit = null;
      for (const h of hits) {
        if (h.object === this.beamLine || h.object === this.beamCore || h.object === this.grabHighlight) continue;
        let skip = false;
        let cur = h.object;
        while (cur) {
          if (cur === this.vmRoot || cur.userData?.isWater || cur.userData?.isParticle) { skip = true; break; }
          cur = cur.parent;
        }
        if (!skip) { hit = h; break; }
      }

      const end = hit ? hit.point : start.clone().addScaledVector(dir, 90);
      this.spawnBeamTracer(start, end, gun.tracer || 0xfef08a, gun.arch === 'scifi' ? 0.14 : 0.07);
      if (!hit) continue;

      this.spawnParticles(hit.point, gun.pellets > 1 ? 4 : 8, gun.tracer || 0xfde047, 3.5, 0.22);
      const prop = hit.object.userData?.prop;
      if (prop && prop.alive) {
        if (!prop.frozen) {
          const imp = gun.impulse || 165;
          prop.body.applyImpulse(
            new CANNON.Vec3(dir.x * imp, dir.y * imp + (imp > 0 ? 18 : 0), dir.z * imp),
            new CANNON.Vec3(
              hit.point.x - prop.body.position.x,
              hit.point.y - prop.body.position.y,
              hit.point.z - prop.body.position.z
            )
          );
          prop.body.wakeUp();
        }
        if (gun.ignite) this.propManager.igniteProp(prop);
        if (gun.freezeHit) this.propManager.freezeProp(prop, true);
        this.propManager.damageProp(prop, Math.round(gun.dmg * damageMulti), dir);
      }
    }
  }

  fireRpg() {
    if (this.rpgCooldown > 0) return;
    const reloadMulti = this.playerMods?.reloadMulti || 1.0;
    const damageMulti = this.playerMods?.damageMulti || 1.0;
    this.rpgCooldown = 0.55 / reloadMulti;
    this.recoilOffset = 0.14;
    audio.playRpgLaunch();

    const dir = this.camera.getWorldDirection(new THREE.Vector3());
    const pos = this.camera.position.clone().addScaledVector(dir, 1.1);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.42, 10),
      new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.7, roughness: 0.3 })
    );
    mesh.position.copy(pos);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    this.scene.add(mesh);

    this.rockets.push({
      mesh,
      pos: pos.clone(),
      vel: dir.clone().multiplyScalar(32),
      life: 6,
      splashRadius: 11.5,
      force: 920,
      dmg: Math.round(240 * damageMulti)
    });
  }

  toggleSuperGravGun() {
    this.gravSupercharged = !this.gravSupercharged;
    const gg = this.vmModels.gravgun;
    if (gg?.userData?.bodyMat && gg?.userData?.glowMat) {
      gg.userData.bodyMat.color.setHex(this.gravSupercharged ? 0x3b4d63 : 0x5c6066);
      gg.userData.glowMat.color.setHex(this.gravSupercharged ? 0x38bdf8 : 0xf97316);
    }
    WEAPONS[5].name = this.gravSupercharged ? 'Super Gravity Gun' : 'Gravity Gun';
    audio.playPhysFreeze();
    return this.gravSupercharged;
  }

  fireGravPunt() {
    const isSuper = this.gravSupercharged;
    const wasHeld = !!this.gravHeld;
    const target = this.gravHeld ? { prop: this.gravHeld, hit: { point: this.gravHeld.mesh.position.clone() }, distance: 2.5 } : this.getTargetProp();
    this.recoilOffset = isSuper ? 0.14 : 0.1;
    audio.playGravPunt();
    this.gravHeld = null;
    if (!target) return;
    const { prop } = target;
    const maxDist = isSuper ? 42 : 18;
    if (!wasHeld && target.hit?.distance > maxDist) return;
    if (prop.frozen) return;

    const dir = this.camera.getWorldDirection(new THREE.Vector3());
    const isLiving = prop.def.kind === 'npc' || prop.def.kind === 'nextbot';
    const power = isSuper ? 2200 : 880;
    prop.body.applyImpulse(new CANNON.Vec3(dir.x * power, dir.y * power + (isSuper ? 380 : 190), dir.z * power));
    prop.body.wakeUp();
    prop.puntedUntil = performance.now() + 2600;
    this.spawnParticles(prop.mesh.position.clone(), isSuper ? 18 : 12, isSuper ? 0x38bdf8 : 0xf97316, isSuper ? 6.0 : 4.5, 0.34);

    // Authentic GMod combat damage: direct punt on enemy deals 1 HP (or 85 HP in Supercharged Blue mode!)
    if (isLiving) {
      this.propManager.damageProp(prop, isSuper ? 85 : 1, dir);
    }
  }

  fireGravPull() {
    if (this.gravHeld) {
      // Clicking RMB again drops the held object gently
      this.gravHeld.body.velocity.scale(0.25, this.gravHeld.body.velocity);
      this.gravHeld = null;
      audio.playUiTick();
      return;
    }
    const isSuper = this.gravSupercharged;
    const target = this.getTargetProp();
    if (!target || target.prop.frozen) return;
    const dist = target.hit?.distance ?? 99;
    const maxRange = isSuper ? 40 : 16;
    if (dist > maxRange) return;

    const { prop } = target;
    const isLiving = prop.def.kind === 'npc' || prop.def.kind === 'nextbot';
    if (!isSuper && (isLiving || (prop.baseMass || 10) > 120)) {
      this.onNotify?.('Too heavy/living for Orange Gravity Gun — press R for Supercharged Blue mode!', 'warn');
      return;
    }
    this.gravHeld = prop;
    audio.playPhysPickup();
  }

  updateToolgunScreen() {
    if (!this.tgScreenCanvas || !this.tgScreenTex) return;
    if (this.lastRenderedTool === this.activeTool) return;
    this.lastRenderedTool = this.activeTool;
    const toolObj = TOOLS.find(t => t.id === this.activeTool);
    const label = toolObj ? toolObj.name : this.activeTool;
    const ctx = this.tgScreenCanvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 192);
    grad.addColorStop(0, '#93c5fd');
    grad.addColorStop(0.55, '#334155');
    grad.addColorStop(1, '#84cc16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 256, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('GMOD TOOLGUN v2', 10, 18);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 62, 256, 62);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label.slice(0, 13), 128, 105);
    this.tgScreenTex.needsUpdate = true;
  }

  update(dt, time, player) {
    if (this.lastRenderedTool !== this.activeTool) this.updateToolgunScreen();
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.rpgCooldown > 0) this.rpgCooldown -= dt;
    if (this.lmbHeld && this.currentWeapon.id === 'pistol' && this.activeGun.auto) {
      this.fireActiveGun();
    }

    // RMB Aim Down Sights (ADS) for all 50 guns + RPG
    const canAds = this.rmbHeld && !player.isDead && (this.currentWeapon.id === 'pistol' || this.currentWeapon.id === 'rpg');
    this.adsAmount = THREE.MathUtils.lerp(this.adsAmount || 0, canAds ? 1 : 0, Math.min(1, dt * 14));
    const zoomFov = (this.currentWeapon.id === 'pistol' && this.activeGun?.scope) ? 28 : 48;
    const targetFov = THREE.MathUtils.lerp(75, zoomFov, this.adsAmount);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    // Update viewmodel sway, ADS centering & recoil
    const vm = this.vmModels[this.currentWeapon.id];
    if (vm) {
      const base = vm.userData.basePos;
      this.recoilOffset = THREE.MathUtils.lerp(this.recoilOffset, 0, Math.min(1, dt * 14));
      const speed = Math.hypot(player.body.velocity.x, player.body.velocity.z);
      const adsDamp = 1 - this.adsAmount * 0.85;
      const bob = speed > 1.0 && !player.noclip ? Math.sin(player.bobPhase) * 0.012 * adsDamp : 0;
      const idle = Math.sin(time * 2.1) * 0.004 * adsDamp;

      const curX = THREE.MathUtils.lerp(base.x, 0, this.adsAmount);
      const curY = THREE.MathUtils.lerp(base.y, base.y + 0.085, this.adsAmount);
      const curZ = THREE.MathUtils.lerp(base.z, base.z + 0.08, this.adsAmount);

      vm.position.set(
        curX + this.swayX * adsDamp,
        curY + bob + idle + this.swayY * adsDamp,
        curZ + this.recoilOffset * (1 - this.adsAmount * 0.45)
      );

      if (this.currentWeapon.id === 'crowbar') {
        if (this.swingTimer > 0) {
          this.swingTimer = Math.max(0, this.swingTimer - dt);
          const t = Math.sin((1 - this.swingTimer / 0.28) * Math.PI);
          vm.rotation.set(-t * 0.9, t * 0.85, t * 0.45);
        } else {
          vm.rotation.set(0, 0, 0);
        }
      }

      if (this.currentWeapon.id === 'pistol' && vm.userData.flash) {
        this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
        vm.userData.flash.visible = this.muzzleFlashTimer > 0;
      }
    }
    this.swayX = THREE.MathUtils.lerp(this.swayX, 0, Math.min(1, dt * 10));
    this.swayY = THREE.MathUtils.lerp(this.swayY, 0, Math.min(1, dt * 10));

    // Spiderman Web swinging & reeling physics
    if (this.webAnchor && !player.isDead) {
      const muzzlePos = this.getMuzzleWorldPos('toolgun');
      const attr = this.webLine.geometry.attributes.position;
      attr.setXYZ(0, muzzlePos.x, muzzlePos.y, muzzlePos.z);
      attr.setXYZ(1, this.webAnchor.x, this.webAnchor.y, this.webAnchor.z);
      attr.needsUpdate = true;
      this.webLine.visible = true;

      const mid = muzzlePos.clone().add(this.webAnchor).multiplyScalar(0.5);
      const webLen = muzzlePos.distanceTo(this.webAnchor);
      this.webStrand.position.copy(mid);
      this.webStrand.scale.set(1, webLen, 1);
      this.webStrand.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        this.webAnchor.clone().sub(muzzlePos).normalize()
      );
      this.webStrand.visible = true;

      if (!player.noclip) {
        const pPos = new THREE.Vector3(player.body.position.x, player.body.position.y, player.body.position.z);
        const toAnchor = this.webAnchor.clone().sub(pPos);
        const dist = toAnchor.length();
        if (dist > 1.2) {
          const dir = toAnchor.divideScalar(dist);
          // Smooth reel-in & pendulum swing tension
          const pullAccel = dist > this.webRestLen ? 36 : 20;
          player.body.velocity.x += dir.x * pullAccel * dt;
          player.body.velocity.y += (dir.y * pullAccel + 10.5) * dt;
          player.body.velocity.z += dir.z * pullAccel * dt;
          // Spacebar web-zip boost!
          if (player.keys['Space']) {
            player.body.velocity.x += dir.x * 16;
            player.body.velocity.y = Math.max(player.body.velocity.y + 11, 12);
            player.body.velocity.z += dir.z * 16;
            audio.playWebThwip();
            this.releaseWeb();
          }
          // Cap swing speed smoothly so it feels heroic and controllable
          const spd = Math.hypot(player.body.velocity.x, player.body.velocity.y, player.body.velocity.z);
          if (spd > 34) {
            const s = 34 / spd;
            player.body.velocity.x *= s;
            player.body.velocity.y *= s;
            player.body.velocity.z *= s;
          }
          player.maxFallSpeed = 0; // Swinging cushions fall damage!
          player.body.wakeUp();
        }
      }
    }

    // Physgun spring pull + curved Bezier beam
    if (this.grabbedProp) {
      if (!this.grabbedProp.alive) {
        this.releasePhysgun();
      } else {
        const dir = this.camera.getWorldDirection(new THREE.Vector3());
        const targetCenter = this.camera.position.clone().addScaledVector(dir, this.grabDistance);
        const propPos = new THREE.Vector3(
          this.grabbedProp.body.position.x,
          this.grabbedProp.body.position.y,
          this.grabbedProp.body.position.z
        );
        const diff = targetCenter.clone().sub(propPos);
        this.grabbedProp.body.velocity.set(diff.x * 11, diff.y * 11, diff.z * 11);
        this.grabbedProp.body.angularVelocity.scale(0.65, this.grabbedProp.body.angularVelocity);
        this.grabbedProp.body.quaternion.slerp(
          new CANNON.Quaternion(this.grabTargetQuat.x, this.grabTargetQuat.y, this.grabTargetQuat.z, this.grabTargetQuat.w),
          0.35,
          this.grabbedProp.body.quaternion
        );
        this.grabbedProp.body.wakeUp();

        // Update curved Bezier beam from muzzle to grabbed prop
        const muzzlePos = this.getMuzzleWorldPos('physgun');
        const hitWorld = this.grabLocalOffset.clone().applyQuaternion(this.grabbedProp.mesh.quaternion).add(this.grabbedProp.mesh.position);
        const ctrl = this.camera.position.clone().addScaledVector(dir, this.grabDistance * 0.52);

        const posAttr = this.beamLine.geometry.attributes.position;
        for (let i = 0; i < this.beamPoints; i++) {
          const t = i / (this.beamPoints - 1);
          const u = 1 - t;
          const x = u * u * muzzlePos.x + 2 * u * t * ctrl.x + t * t * hitWorld.x;
          const y = u * u * muzzlePos.y + 2 * u * t * ctrl.y + t * t * hitWorld.y;
          const z = u * u * muzzlePos.z + 2 * u * t * ctrl.z + t * t * hitWorld.z;
          posAttr.setXYZ(i, x, y, z);
        }
        posAttr.needsUpdate = true;
        this.beamLine.visible = true;

        // Straight glow core
        const mid = muzzlePos.clone().add(hitWorld).multiplyScalar(0.5);
        const len = muzzlePos.distanceTo(hitWorld);
        this.beamCore.position.copy(mid);
        this.beamCore.scale.set(1, len, 1);
        this.beamCore.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          hitWorld.clone().sub(muzzlePos).normalize()
        );
        this.beamCore.visible = true;

        this.grabHighlight.setFromObject(this.grabbedProp.mesh);
        this.grabHighlight.visible = true;
      }
    }

    // Gravity Gun hold
    if (this.gravHeld) {
      if (!this.gravHeld.alive) {
        this.gravHeld = null;
      } else {
        const dir = this.camera.getWorldDirection(new THREE.Vector3());
        const holdPos = this.camera.position.clone().addScaledVector(dir, 2.6);
        const p = this.gravHeld.body.position;
        this.gravHeld.body.velocity.set((holdPos.x - p.x) * 12, (holdPos.y - p.y) * 12, (holdPos.z - p.z) * 12);
        this.gravHeld.body.wakeUp();
      }
    }

    // Temp laser/tracer beams
    for (let i = this.tempBeams.length - 1; i >= 0; i--) {
      const b = this.tempBeams[i];
      b.life -= dt;
      b.line.material.opacity = Math.max(0, b.life / b.maxLife);
      if (b.life <= 0) {
        this.scene.remove(b.line);
        b.line.geometry.dispose();
        b.line.material.dispose();
        this.tempBeams.splice(i, 1);
      }
    }

    // Rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.life -= dt;
      if (r.gravity) {
        r.vel.y -= r.gravity * dt;
        const speed = r.vel.length();
        if (speed > 0.1) {
          r.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), r.vel.clone().divideScalar(speed));
        }
      }
      const step = r.vel.clone().multiplyScalar(dt);
      const nextPos = r.pos.clone().add(step);

      // Raycast step
      this.raycaster.set(r.pos, r.vel.clone().normalize());
      this.raycaster.far = step.length() + (r.isNuke ? 0.55 : 0.35);
      const hits = this.raycaster.intersectObjects(this.scene.children, true).filter(h => {
        let cur = h.object;
        while (cur) {
          if (cur === r.mesh || cur === this.vmRoot || cur.userData?.isWater || cur.userData?.isParticle) return false;
          cur = cur.parent;
        }
        return true;
      });

      if (hits.length > 0 || r.life <= 0) {
        const expPos = hits.length > 0 ? hits[0].point : nextPos;
        this.scene.remove(r.mesh);
        this.rockets.splice(i, 1);
        this.onExplode(expPos, r.splashRadius || 11.5, r.force || 920, r.dmg || 240);
        continue;
      }

      r.pos.copy(nextPos);
      r.mesh.position.copy(r.pos);
      if (Math.random() < 0.85) {
        this.spawnParticles(r.pos.clone(), r.isNuke ? 2 : 1, r.isNuke ? 0xfde047 : 0xd1d5db, r.isNuke ? 2.2 : 1.4, r.isNuke ? 0.48 : 0.35);
      }
    }
  }
}
