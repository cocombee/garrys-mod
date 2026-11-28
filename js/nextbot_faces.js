import * as THREE from 'three';

function addVhsGrain(ctx, w, h, seed, alpha = 0.09) {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 1400; i++) {
    const v = rand() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * rand()})`;
    ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 3, 1.5);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1);
  }
}

function drawRealisticEye(ctx, x, y, rx, ry, opts = {}) {
  // Sunken socket shadow
  const sock = ctx.createRadialGradient(x, y, rx * 0.4, x, y, rx * 1.75);
  sock.addColorStop(0, opts.socket || 'rgba(0,0,0,0.65)');
  sock.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sock;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 1.75, ry * 1.65, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sclera
  ctx.fillStyle = opts.sclera || '#f2efe9';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bloodshot veins if creepy
  if (opts.bloodshot) {
    ctx.strokeStyle = 'rgba(185, 28, 28, 0.55)';
    ctx.lineWidth = 1.2;
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(ang) * rx * 0.9, y + Math.sin(ang) * ry * 0.9);
      ctx.lineTo(x + Math.cos(ang) * rx * 0.42, y + Math.sin(ang) * ry * 0.42);
      ctx.stroke();
    }
  }

  // Iris & pupil
  const px = x + (opts.lookX || 0);
  const py = y + (opts.lookY || 0);
  const ir = Math.min(rx, ry) * (opts.irisScale || 0.62);
  ctx.fillStyle = opts.iris || '#2a1d14';
  ctx.beginPath();
  ctx.arc(px, py, ir, 0, Math.PI * 2);
  ctx.fill();

  const pr = ir * (opts.pupilScale || 0.45);
  ctx.fillStyle = opts.pupil || '#040406';
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.fill();

  // Specular catchlight
  if (opts.catchlight !== false) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(px - ir * 0.32, py - ir * 0.32, Math.max(2, ir * 0.22), 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyelid crease
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
}

function drawTeethMouth(ctx, cx, cy, w, h, teethCount = 8, dark = true) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2);
  ctx.fillStyle = dark ? '#080406' : '#2a0b10';
  ctx.fill();
  ctx.clip();

  // Upper & lower teeth rows
  const tw = (w * 2) / teethCount;
  ctx.fillStyle = '#e7e2d3';
  ctx.strokeStyle = '#3f352c';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < teethCount; i++) {
    const tx = cx - w + i * tw;
    ctx.fillRect(tx + 1, cy - h, tw - 2, h * 0.55);
    ctx.strokeRect(tx + 1, cy - h, tw - 2, h * 0.55);
    ctx.fillRect(tx + 1, cy + h * 0.45, tw - 2, h * 0.55);
    ctx.strokeRect(tx + 1, cy + h * 0.45, tw - 2, h * 0.55);
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawVignette(ctx, w, h, strength = 0.85) {
  const vg = ctx.createRadialGradient(w / 2, h * 0.45, w * 0.22, w / 2, h * 0.5, w * 0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
}

function drawObunga(ctx, w, h, golden = false) {
  // Iconic stretched uncanny dark-vignette Obunga morph
  ctx.fillStyle = golden ? '#2a1c05' : '#09090b';
  ctx.fillRect(0, 0, w, h);

  const skin = ctx.createRadialGradient(w / 2, h * 0.42, 16, w / 2, h * 0.48, 130);
  if (golden) {
    skin.addColorStop(0, '#fcd34d');
    skin.addColorStop(0.65, '#b45309');
    skin.addColorStop(1, '#2a1c05');
  } else {
    skin.addColorStop(0, '#8d6e5c');
    skin.addColorStop(0.55, '#4b382f');
    skin.addColorStop(1, '#0d0908');
  }
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.5, 92, 132, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ears
  ctx.fillStyle = golden ? '#92400e' : '#3a2a23';
  ctx.beginPath();
  ctx.ellipse(32, h * 0.48, 12, 26, -0.1, 0, Math.PI * 2);
  ctx.ellipse(w - 32, h * 0.48, 12, 26, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Short dark hair dome
  ctx.fillStyle = golden ? '#451a03' : '#110f10';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.16, 82, 42, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Sunken gaunt cheek shadows
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(w * 0.27, h * 0.58, 18, 36, 0.25, 0, Math.PI * 2);
  ctx.ellipse(w * 0.73, h * 0.58, 18, 36, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Giant wide staring Obunga eyes
  drawRealisticEye(ctx, w * 0.34, h * 0.39, 24, 22, { bloodshot: true, iris: '#1c120d', pupilScale: 0.42, irisScale: 0.5 });
  drawRealisticEye(ctx, w * 0.66, h * 0.39, 24, 22, { bloodshot: true, iris: '#1c120d', pupilScale: 0.42, irisScale: 0.5 });

  // Heavy furrowed brows
  ctx.strokeStyle = '#0e0a09';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(w * 0.2, h * 0.3);
  ctx.quadraticCurveTo(w * 0.34, h * 0.26, w * 0.45, h * 0.31);
  ctx.moveTo(w * 0.8, h * 0.3);
  ctx.quadraticCurveTo(w * 0.66, h * 0.26, w * 0.55, h * 0.31);
  ctx.stroke();

  // Wide nose bridge + nostrils
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.moveTo(w / 2, h * 0.41);
  ctx.lineTo(w / 2 - 16, h * 0.56);
  ctx.lineTo(w / 2 + 16, h * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#090606';
  ctx.beginPath();
  ctx.ellipse(w / 2 - 10, h * 0.56, 6, 4, 0.2, 0, Math.PI * 2);
  ctx.ellipse(w / 2 + 10, h * 0.56, 6, 4, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Iconic stretched hollow vertical Obunga mouth
  ctx.fillStyle = '#050304';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.74, 30, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = golden ? '#f59e0b' : '#5e4338';
  ctx.lineWidth = 5;
  ctx.stroke();

  drawVignette(ctx, w, h, 0.75);
  addVhsGrain(ctx, w, h, 77, 0.11);
}

function drawSanic(ctx, w, h) {
  // Transparent cutout MS-Paint Sanic!
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  // Spiky electric blue hair/quills
  ctx.fillStyle = '#1d4ed8';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 30);
  ctx.lineTo(228, 52);
  ctx.lineTo(188, 108);
  ctx.lineTo(246, 134);
  ctx.lineTo(192, 168);
  ctx.lineTo(234, 218);
  ctx.lineTo(175, 232);
  ctx.lineTo(165, 295);
  ctx.lineTo(92, 295);
  ctx.lineTo(74, 224);
  ctx.lineTo(26, 178);
  ctx.lineTo(44, 112);
  ctx.lineTo(72, 62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ears
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.moveTo(64, 88); ctx.lineTo(48, 28); ctx.lineTo(106, 64); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(148, 66); ctx.lineTo(182, 20); ctx.lineTo(186, 84); ctx.fill(); ctx.stroke();

  // Tan muzzle
  ctx.fillStyle = '#fcd5a6';
  ctx.beginPath();
  ctx.ellipse(112, 185, 58, 38, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Conjoined Sonic white eyes
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(92, 126, 26, 36, 0, 0, Math.PI * 2);
  ctx.ellipse(134, 124, 26, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tiny cocky pupils
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.ellipse(98, 128, 7, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(130, 126, 7, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pointy nose
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.ellipse(78, 160, 14, 9, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Jagged Sanic smirk
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(76, 194);
  ctx.quadraticCurveTo(118, 214, 152, 182);
  ctx.stroke();
  ctx.restore();
}

function drawSelene(ctx, w, h) {
  // Iconic Selene Delgado greyscale uncanny police-sketch face
  ctx.fillStyle = '#0a0a0c';
  ctx.fillRect(0, 0, w, h);

  // Dark parted hair
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.44, 108, 136, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pale greyscale skin
  const face = ctx.createRadialGradient(w / 2, h * 0.46, 15, w / 2, h * 0.5, 110);
  face.addColorStop(0, '#e5e7eb');
  face.addColorStop(0.75, '#9ca3af');
  face.addColorStop(1, '#1f2937');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.5, 76, 108, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair strands framing sides
  ctx.fillStyle = '#0f0f12';
  ctx.beginPath();
  ctx.moveTo(w / 2, h * 0.14);
  ctx.quadraticCurveTo(36, h * 0.25, 42, h * 0.78);
  ctx.lineTo(18, h * 0.78);
  ctx.lineTo(24, h * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w / 2, h * 0.14);
  ctx.quadraticCurveTo(w - 36, h * 0.25, w - 42, h * 0.78);
  ctx.lineTo(w - 18, h * 0.78);
  ctx.lineTo(w - 24, h * 0.14);
  ctx.closePath();
  ctx.fill();

  // Wide hollow staring eyes with dark rings
  drawRealisticEye(ctx, w * 0.35, h * 0.43, 21, 18, { sclera: '#e5e7eb', iris: '#111827', pupilScale: 0.55, socket: 'rgba(0,0,0,0.85)' });
  drawRealisticEye(ctx, w * 0.65, h * 0.43, 21, 18, { sclera: '#e5e7eb', iris: '#111827', pupilScale: 0.55, socket: 'rgba(0,0,0,0.85)' });

  // Faint thin brows
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.23, h * 0.34); ctx.lineTo(w * 0.44, h * 0.35);
  ctx.moveTo(w * 0.77, h * 0.34); ctx.lineTo(w * 0.56, h * 0.35);
  ctx.stroke();

  // Sharp nose shadow
  ctx.strokeStyle = 'rgba(30,30,35,0.65)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(w / 2, h * 0.43);
  ctx.lineTo(w / 2 - 4, h * 0.6);
  ctx.lineTo(w / 2 + 8, h * 0.61);
  ctx.stroke();

  // Subtle unnerving closed mouth
  ctx.fillStyle = '#374151';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.72, 22, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawVignette(ctx, w, h, 0.78);
  addVhsGrain(ctx, w, h, 303, 0.14);
}

function drawNicoSmile(ctx, w, h) {
  ctx.fillStyle = '#030305';
  ctx.fillRect(0, 0, w, h);

  // Huge glowing staring eyes in total void
  drawRealisticEye(ctx, w * 0.32, h * 0.34, 28, 30, { sclera: '#ffffff', iris: '#111', pupilScale: 0.32, irisScale: 0.35, socket: 'rgba(255,255,255,0.12)' });
  drawRealisticEye(ctx, w * 0.68, h * 0.34, 28, 30, { sclera: '#ffffff', iris: '#111', pupilScale: 0.32, irisScale: 0.35, socket: 'rgba(255,255,255,0.12)' });

  // Huge curved white-toothed smile
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(32, h * 0.56);
  ctx.quadraticCurveTo(w / 2, h * 0.92, w - 32, h * 0.56);
  ctx.quadraticCurveTo(w / 2, h * 0.68, 32, h * 0.56);
  ctx.closePath();
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.clip();

  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 2.5;
  for (let tx = 44; tx < w - 36; tx += 18) {
    ctx.beginPath();
    ctx.moveTo(tx, h * 0.52);
    ctx.lineTo(tx, h * 0.88);
    ctx.stroke();
  }
  ctx.restore();
  addVhsGrain(ctx, w, h, 505, 0.08);
}

function drawTrollge(ctx, w, h) {
  ctx.fillStyle = '#070709';
  ctx.fillRect(0, 0, w, h);

  // Pale skull-like trollface outline
  const g = ctx.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h * 0.5, 130);
  g.addColorStop(0, '#f3f4f6');
  g.addColorStop(0.7, '#9ca3af');
  g.addColorStop(1, '#09090b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.48, 92, 114, 0, 0, Math.PI * 2);
  ctx.fill();

  // Squinting shadowed eyes
  drawRealisticEye(ctx, w * 0.33, h * 0.35, 22, 11, { sclera: '#f8fafc', iris: '#000', pupilScale: 0.4, socket: 'rgba(0,0,0,0.9)' });
  drawRealisticEye(ctx, w * 0.67, h * 0.35, 22, 11, { sclera: '#f8fafc', iris: '#000', pupilScale: 0.4, socket: 'rgba(0,0,0,0.9)' });

  // Huge Trollface nose & cheek wrinkles
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 8, h * 0.38);
  ctx.quadraticCurveTo(w / 2 + 18, h * 0.48, w / 2 - 4, h * 0.52);
  ctx.stroke();

  // Giant manic double-row toothed crescent grin
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(38, h * 0.56);
  ctx.quadraticCurveTo(w / 2, h * 0.88, w - 38, h * 0.56);
  ctx.quadraticCurveTo(w / 2, h * 0.64, 38, h * 0.56);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.clip();
  ctx.lineWidth = 2;
  for (let tx = 48; tx < w - 40; tx += 15) {
    ctx.beginPath(); ctx.moveTo(tx, h * 0.54); ctx.lineTo(tx, h * 0.84); ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(34, h * 0.68); ctx.quadraticCurveTo(w / 2, h * 0.74, w - 34, h * 0.68);
  ctx.stroke();
  ctx.restore();

  drawVignette(ctx, w, h, 0.82);
  addVhsGrain(ctx, w, h, 808, 0.12);
}

function drawGman(ctx, w, h) {
  ctx.fillStyle = '#0b1020';
  ctx.fillRect(0, 0, w, h);

  // Dark blue suit & black tie
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(20, h); ctx.lineTo(58, h * 0.74); ctx.lineTo(w - 58, h * 0.74); ctx.lineTo(w - 20, h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath(); ctx.moveTo(w / 2 - 22, h * 0.74); ctx.lineTo(w / 2, h); ctx.lineTo(w / 2 + 22, h * 0.74); ctx.fill();
  ctx.fillStyle = '#09090b';
  ctx.beginPath(); ctx.moveTo(w / 2 - 7, h * 0.76); ctx.lineTo(w / 2 + 7, h * 0.76); ctx.lineTo(w / 2 + 10, h); ctx.lineTo(w / 2 - 10, h); ctx.fill();

  // Gaunt HL2 G-Man face
  const skin = ctx.createRadialGradient(w / 2, h * 0.42, 10, w / 2, h * 0.45, 95);
  skin.addColorStop(0, '#e2cbbd');
  skin.addColorStop(0.75, '#a88c7d');
  skin.addColorStop(1, '#3b2e2a');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.44, 68, 92, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iconic widow's-peak hair
  ctx.fillStyle = '#27272a';
  ctx.beginPath();
  ctx.moveTo(58, h * 0.34);
  ctx.quadraticCurveTo(65, h * 0.12, w / 2, h * 0.14);
  ctx.quadraticCurveTo(w - 65, h * 0.12, w - 58, h * 0.34);
  ctx.lineTo(w - 68, h * 0.25);
  ctx.lineTo(w / 2, h * 0.28);
  ctx.lineTo(68, h * 0.25);
  ctx.closePath();
  ctx.fill();

  // Piercing cyan-blue HL2 eyes
  drawRealisticEye(ctx, w * 0.38, h * 0.41, 16, 11, { iris: '#38bdf8', pupilScale: 0.42 });
  drawRealisticEye(ctx, w * 0.62, h * 0.41, 16, 11, { iris: '#38bdf8', pupilScale: 0.42 });

  // Subtle smirk
  ctx.strokeStyle = '#4a3028';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.39, h * 0.62);
  ctx.quadraticCurveTo(w / 2, h * 0.66, w * 0.62, h * 0.6);
  ctx.stroke();

  drawVignette(ctx, w, h, 0.65);
}

function drawAmogus(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  // Backpack
  ctx.fillStyle = '#991b1b';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(24, 115, 48, 125, 18);
  ctx.fill();
  ctx.stroke();

  // Main crewmate body
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.roundRect(56, 36, 150, 215, 68);
  ctx.fill();
  ctx.stroke();

  // Legs
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.roundRect(62, 224, 58, 76, 16);
  ctx.roundRect(142, 224, 58, 76, 16);
  ctx.fill();
  ctx.stroke();

  // Glossy cyan visor
  const vg = ctx.createLinearGradient(96, 74, 206, 146);
  vg.addColorStop(0, '#e0f2fe');
  vg.addColorStop(0.4, '#38bdf8');
  vg.addColorStop(1, '#0369a1');
  ctx.fillStyle = vg;
  ctx.beginPath();
  ctx.roundRect(96, 76, 118, 68, 28);
  ctx.fill();
  ctx.stroke();

  // Visor highlight
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(134, 94, 28, 9, -0.1, 0, Math.PI * 2);
  ctx.fill();
}

function drawHeadcrab(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = '#3f2214';
  ctx.lineWidth = 5;
  // 4 curved legs
  ctx.fillStyle = '#b9825c';
  for (const [lx, dir] of [[68, -1], [94, -0.5], [162, 0.5], [188, 1]]) {
    ctx.beginPath();
    ctx.moveTo(lx, 178);
    ctx.quadraticCurveTo(lx + dir * 48, 225, lx + dir * 32, 288);
    ctx.lineTo(lx + dir * 14, 288);
    ctx.quadraticCurveTo(lx + dir * 24, 228, lx - dir * 10, 185);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Fleshy dome body
  const bg = ctx.createRadialGradient(w / 2, 128, 16, w / 2, 145, 92);
  bg.addColorStop(0, '#e2a982');
  bg.addColorStop(0.75, '#b6744c');
  bg.addColorStop(1, '#5e3420');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(w / 2, 142, 82, 68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Under-maw
  ctx.fillStyle = '#450a0a';
  ctx.beginPath();
  ctx.ellipse(w / 2, 188, 30, 16, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawGenericCharacter(ctx, w, h, nb) {
  const name = nb.name;

  if (name === 'Missing PNG') {
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#ff00ff' : '#060608';
        ctx.fillRect(x * 32, y * 32, 32, 32);
      }
    }
    return;
  }

  if (name === 'Omega ERROR') {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#b91c1c';
    ctx.strokeStyle = '#ff6b6b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(12, 86, w - 24, 136, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ERROR', w / 2, 168);
    drawRealisticEye(ctx, w * 0.34, 112, 14, 12, { iris: '#ef4444', sclera: '#fef08a' });
    drawRealisticEye(ctx, w * 0.66, 112, 14, 12, { iris: '#ef4444', sclera: '#fef08a' });
    return;
  }

  // Rich shaded portrait background
  const bgGrad = ctx.createRadialGradient(w / 2, h * 0.44, 16, w / 2, h * 0.5, 165);
  bgGrad.addColorStop(0, nb.bg);
  bgGrad.addColorStop(1, '#040407');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Special features per recognizable meme/horror character
  const isFrog = name === 'Kermit Stare' || name === 'Shrek Stare';
  const isSponge = name === 'Spongegar';
  const isCat = name === 'Maxwell Cat' || name === 'Bingus' || name === 'Popcat';
  const isDog = name === 'Walter Dog';
  const isSkull = name === 'Glitch Skull' || name === 'Neon Reaper' || name === 'Speed Demon';
  const isCombine = name === 'Combine Bot';
  const isBear = name === 'Fazbear';
  const isBlueFur = name === 'Huggy Stare' || name === 'Ao Oni';
  const isRabbit = name === 'Big Chungus';
  const isLobster = name === 'Blue Lobster';
  const isGlasses = name === 'Kleiner Scream' || name === 'Gordon Stare';
  const isBacteria = name === 'Backrooms Bacteria';

  if (isBacteria) {
    // Tangled black wire humanoid silhouette
    ctx.strokeStyle = '#050505';
    ctx.lineWidth = 10;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.sin(i) * 45, 30);
      ctx.bezierCurveTo(w / 2 - 80, 120, w / 2 + 80, 210, w / 2 + Math.cos(i * 2) * 55, 310);
      ctx.stroke();
    }
    drawRealisticEye(ctx, w * 0.41, h * 0.32, 12, 12, { sclera: '#fde047', iris: '#000', pupilScale: 0.4 });
    drawRealisticEye(ctx, w * 0.59, h * 0.32, 12, 12, { sclera: '#fde047', iris: '#000', pupilScale: 0.4 });
    addVhsGrain(ctx, w, h, nb.seed, 0.14);
    return;
  }

  // Head shape
  const headY = h * 0.48;
  const headW = isSponge ? 84 : isRabbit ? 92 : 82;
  const headH = isSponge ? 96 : isDog ? 105 : 108;

  let skinTone = '#d8b094';
  if (isFrog) skinTone = name === 'Kermit Stare' ? '#4d9b3b' : '#7ea844';
  else if (isSponge) skinTone = '#eab308';
  else if (isCat) skinTone = name === 'Bingus' ? '#f3b6c6' : name === 'Maxwell Cat' ? '#1f2937' : '#d6b48a';
  else if (isDog) skinTone = '#f3f4f6';
  else if (isSkull) skinTone = '#d4d4d8';
  else if (isCombine) skinTone = '#27313d';
  else if (isBear) skinTone = '#7c4a24';
  else if (isBlueFur) skinTone = name === 'Ao Oni' ? '#6d4c9c' : '#1d4ed8';
  else if (isRabbit) skinTone = '#9ca3af';
  else if (isLobster) skinTone = '#2563eb';
  else if (name === 'Angry Munci') skinTone = '#dc2626';
  else if (name === 'Yoshie' || name === 'Alternate' || name === 'The Intruder') skinTone = '#d1d5db';
  else if (name === 'Baller') skinTone = '#facc15';
  else if (name === 'Gigachad') skinTone = '#9ca3af';

  // Ears / Horns / Hats
  ctx.fillStyle = skinTone;
  if (isBear || isCat || isRabbit) {
    const earH = isRabbit ? 78 : 38;
    ctx.beginPath();
    ctx.ellipse(w * 0.24, h * 0.2 - earH * 0.3, 18, earH, -0.18, 0, Math.PI * 2);
    ctx.ellipse(w * 0.76, h * 0.2 - earH * 0.3, 18, earH, 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  if (name === 'Shrek Stare') {
    ctx.beginPath();
    ctx.ellipse(34, h * 0.38, 22, 10, -0.4, 0, Math.PI * 2);
    ctx.ellipse(w - 34, h * 0.38, 22, 10, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (isBear) {
    // Top hat
    ctx.fillStyle = '#09090b';
    ctx.fillRect(w / 2 - 36, 12, 72, 42);
    ctx.fillRect(w / 2 - 52, 50, 104, 12);
  }

  // Head fill with 3D spherical shading
  const sg = ctx.createRadialGradient(w / 2 - 14, headY - 24, 14, w / 2, headY, headH * 1.1);
  sg.addColorStop(0, skinTone);
  sg.addColorStop(0.8, skinTone);
  sg.addColorStop(1, '#0d0d12');
  ctx.fillStyle = sg;
  if (isSponge) {
    ctx.beginPath();
    ctx.roundRect(w / 2 - headW, headY - headH, headW * 2, headH * 2, 16);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(w / 2, headY, headW, headH, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sponge holes / Combine goggles / Cat snout
  if (isSponge) {
    ctx.fillStyle = '#a16207';
    for (const [hx, hy, hr] of [[68, 92, 10], [186, 102, 12], [58, 210, 9], [192, 225, 11]]) {
      ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (isCombine) {
    drawRealisticEye(ctx, w * 0.34, h * 0.42, 22, 22, { sclera: '#38bdf8', iris: '#e0f2fe', pupil: '#ffffff', irisScale: 0.4 });
    drawRealisticEye(ctx, w * 0.66, h * 0.42, 22, 22, { sclera: '#38bdf8', iris: '#e0f2fe', pupil: '#ffffff', irisScale: 0.4 });
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.64, 34, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    drawVignette(ctx, w, h, 0.6);
    return;
  }

  // Eyes
  const eyeY = isFrog ? h * 0.34 : h * 0.41;
  const eyeSpread = isLobster ? 0.25 : 0.17;
  drawRealisticEye(ctx, w * (0.5 - eyeSpread), eyeY, 21, nb.style === 'wide' ? 22 : 16, {
    bloodshot: nb.style === 'rage',
    sclera: name === 'Kermit Stare' ? '#e5e7eb' : isSkull ? '#09090b' : '#f8fafc',
    iris: isSkull ? nb.fg : nb.style === 'rage' ? '#ef4444' : '#291c14',
    pupilScale: nb.style === 'wide' ? 0.38 : 0.48
  });
  drawRealisticEye(ctx, w * (0.5 + eyeSpread), eyeY, 21, nb.style === 'wide' ? 22 : 16, {
    bloodshot: nb.style === 'rage',
    sclera: name === 'Kermit Stare' ? '#e5e7eb' : isSkull ? '#09090b' : '#f8fafc',
    iris: isSkull ? nb.fg : nb.style === 'rage' ? '#ef4444' : '#291c14',
    pupilScale: nb.style === 'wide' ? 0.38 : 0.48
  });

  if (isGlasses) {
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 5;
    ctx.strokeRect(w * 0.22, eyeY - 20, 62, 40);
    ctx.strokeRect(w * 0.54, eyeY - 20, 62, 40);
    ctx.beginPath();
    ctx.moveTo(w * 0.22 + 62, eyeY);
    ctx.lineTo(w * 0.54, eyeY);
    ctx.stroke();
  }

  if (name === 'Quandale Dingle') {
    // Huge signature curved nose
    ctx.fillStyle = '#b4744c';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.53, 24, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (isDog) {
    // Bull-terrier pink nose tip
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.62, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.55, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mouth
  if (nb.style === 'grin' || nb.style === 'rage' || name === 'Yoshie' || name === 'Spongegar' || name === 'Huggy Stare') {
    drawTeethMouth(ctx, w / 2, h * 0.72, 46, nb.style === 'rage' ? 28 : 22, 10, true);
  } else if (name === 'Popcat' || nb.style === 'wide' || nb.style === 'hollow') {
    ctx.fillStyle = '#090507';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.73, 26, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#1f1612';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.34, h * 0.71);
    ctx.quadraticCurveTo(w / 2, h * 0.76, w * 0.66, h * 0.7);
    ctx.stroke();
  }

  drawVignette(ctx, w, h, 0.72);
  addVhsGrain(ctx, w, h, nb.seed, 0.08);
}

function drawBizcochito(ctx, w, h) {
  // Fallback matching exact Rosalía Bizcochito cursed Obunga-morph cutout while bizcochito.jpg loads
  ctx.clearRect(0, 0, w, h);
  // Black blazer shoulders
  ctx.fillStyle = '#0e0e12';
  ctx.beginPath();
  ctx.moveTo(16, h);
  ctx.lineTo(34, h * 0.64);
  ctx.lineTo(w - 34, h * 0.64);
  ctx.lineTo(w - 16, h);
  ctx.closePath();
  ctx.fill();

  // Long black parted hair
  ctx.fillStyle = '#0a0a0d';
  ctx.beginPath();
  ctx.moveTo(w / 2, 18);
  ctx.quadraticCurveTo(36, 30, 26, h * 0.72);
  ctx.lineTo(w - 26, h * 0.72);
  ctx.quadraticCurveTo(w - 36, 30, w / 2, 18);
  ctx.closePath();
  ctx.fill();

  // Neck & morphed stretched face
  const skin = ctx.createRadialGradient(w / 2, h * 0.38, 12, w / 2, h * 0.42, 80);
  skin.addColorStop(0, '#f4c7ab');
  skin.addColorStop(0.75, '#d59374');
  skin.addColorStop(1, '#7c3f2e');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.roundRect(w / 2 - 42, h * 0.14, 84, 134, 34);
  ctx.fill();

  // Hollow sunken black eye sockets
  ctx.fillStyle = '#060405';
  ctx.beginPath();
  ctx.ellipse(w * 0.41, h * 0.24, 15, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(w * 0.59, h * 0.24, 15, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wide lower mouth
  ctx.fillStyle = '#a35143';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.47, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function renderNextbotFaceCanvas(nb) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  const w = 256;
  const h = 320;

  switch (nb.name) {
    case 'Obunga': drawObunga(ctx, w, h, false); break;
    case 'Golden Obunga': drawObunga(ctx, w, h, true); break;
    case 'Sanic': drawSanic(ctx, w, h); break;
    case 'Selene Delgado': drawSelene(ctx, w, h); break;
    case 'Nico Smile': drawNicoSmile(ctx, w, h); break;
    case 'Trollge': drawTrollge(ctx, w, h); break;
    case 'G-Man Stare': drawGman(ctx, w, h); break;
    case 'Amogus': drawAmogus(ctx, w, h); break;
    case 'Headcrab PNG': drawHeadcrab(ctx, w, h); break;
    case 'Rosalia Bizcochito': drawBizcochito(ctx, w, h); break;
    default: drawGenericCharacter(ctx, w, h, nb); break;
  }

  return canvas;
}

export function createHumanoidFaceTexture(type) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (type === 'combine') {
    // HL2 Combine Metrocop / Overwatch mask face
    ctx.fillStyle = '#232830';
    ctx.fillRect(0, 0, 128, 128);
    // Helmet brow & side plates
    ctx.fillStyle = '#151920';
    ctx.fillRect(0, 0, 128, 28);
    // Iconic glowing cyan circular goggle optics
    for (const ex of [38, 90]) {
      ctx.fillStyle = '#0c4a6e';
      ctx.beginPath(); ctx.arc(ex, 50, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(ex, 50, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath(); ctx.arc(ex - 4, 46, 5, 0, Math.PI * 2); ctx.fill();
    }
    // Respirator filter snout
    ctx.fillStyle = '#11151b';
    ctx.beginPath(); ctx.roundRect(42, 76, 44, 42, 10); ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.fillRect(50, 86, 28, 6);
    ctx.fillRect(50, 98, 28, 6);
  } else if (type === 'ragdoll') {
    // Classic crash-test / GMod dummy head
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillRect(64, 64, 64, 64);
    drawRealisticEye(ctx, 40, 48, 11, 9, { sclera: '#fff', iris: '#111' });
    drawRealisticEye(ctx, 88, 48, 11, 9, { sclera: '#fff', iris: '#111' });
    ctx.fillStyle = '#18181b';
    ctx.fillRect(46, 90, 36, 8);
  } else {
    // HL2 Citizen (male_07)
    ctx.fillStyle = '#dfb394';
    ctx.fillRect(0, 0, 128, 128);
    // Hairline
    ctx.fillStyle = '#3f2a1d';
    ctx.fillRect(0, 0, 128, 24);
    drawRealisticEye(ctx, 40, 52, 11, 8, { iris: '#3b82f6' });
    drawRealisticEye(ctx, 88, 52, 11, 8, { iris: '#3b82f6' });
    // Nose & brows
    ctx.fillStyle = '#3f2a1d';
    ctx.fillRect(26, 36, 26, 5);
    ctx.fillRect(76, 36, 26, 5);
    ctx.fillStyle = '#c49272';
    ctx.fillRect(58, 56, 12, 22);
    // Mouth & subtle stubble
    ctx.fillStyle = '#8c4b3e';
    ctx.fillRect(48, 92, 32, 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
