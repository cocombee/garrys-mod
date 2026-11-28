import { PROP_CATALOG } from './props.js';
import { WEAPONS, TOOLS } from './weapons.js';
import { NEXTBOT_CATALOG, GUN_CATALOG, getNextbotTexture } from './catalog.js';
import { MAP_CATALOG } from './maps.js';
import { audio } from './audio.js';

const COLOR_PALETTE = [
  '#ffffff', '#ef4444', '#f97316', '#facc15', '#22c55e',
  '#38bdf8', '#2563eb', '#a855f7', '#ec4899', '#1f2937'
];

const MATERIAL_CHOICES = [
  { id: 'wood', label: 'Wood Crate' },
  { id: 'metal', label: 'Steel Plate' },
  { id: 'concrete', label: 'Concrete' },
  { id: 'brick', label: 'Red Brick' },
  { id: 'gold', label: 'Shiny Gold' },
  { id: 'glass', label: 'Translucent Glass' },
  { id: 'missing', label: 'Missing Texture (Purple/Black)' }
];

export class GModUI {
  constructor(engine) {
    this.engine = engine;
    this.spawnMenuOpen = false;
    this.activeTab = 'props';
    this.activeCategory = 'All';
    this.searchQuery = '';
    this.switcherTimeout = null;

    this.elSpawnMenu = document.getElementById('spawn-menu');
    this.elOverlay = document.getElementById('overlay');
    this.elCategories = document.getElementById('sm-categories');
    this.elGrid = document.getElementById('sm-grid');
    this.elGridHeader = document.getElementById('sm-grid-header');
    this.elUtilitiesPane = document.getElementById('sm-utilities-pane');
    this.elSearch = document.getElementById('sm-search');
    this.elToolList = document.getElementById('sm-tool-list');
    this.elToolOpts = document.getElementById('sm-tool-options');
    this.elNotifs = document.getElementById('notifications');
    this.elSwitcher = document.getElementById('weapon-switcher');
    this.elToolHud = document.getElementById('tool-hud');
    this.elToolHudTitle = document.getElementById('tool-hud-title');
    this.elToolHudDesc = document.getElementById('tool-hud-desc');

    this.bindEvents();
    this.renderToolsPanel();
    this.renderSpawnMenuContent();
    this.updateWeaponHUD();
  }

  bindEvents() {
    const splashSel = document.getElementById('splash-map-select');
    if (splashSel) {
      splashSel.innerHTML = MAP_CATALOG.map(m => `<option value="${m.id}">${m.name} (${m.id})</option>`).join('');
      splashSel.value = this.engine.currentMapId;
      splashSel.addEventListener('change', () => {
        audio.init();
        audio.playUiTick();
        this.engine.loadMap(splashSel.value);
      });
    }

    document.getElementById('btn-play').addEventListener('click', () => {
      audio.init();
      this.engine.lockPointer();
    });

    document.getElementById('btn-close-menu').addEventListener('click', () => {
      this.setSpawnMenuOpen(false);
      this.engine.lockPointer();
    });

    document.getElementById('btn-undo').addEventListener('click', () => {
      audio.playUiTick();
      this.engine.propManager.undo();
    });

    document.getElementById('btn-cleanup').addEventListener('click', () => {
      audio.playUiTick();
      this.engine.propManager.cleanupAll();
    });

    document.querySelectorAll('.sm-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        audio.playUiTick();
        document.querySelectorAll('.sm-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeTab = btn.dataset.tab;
        this.activeCategory = 'All';
        this.renderSpawnMenuContent();
      });
    });

    this.elSearch.addEventListener('input', () => {
      this.searchQuery = this.elSearch.value.trim().toLowerCase();
      this.renderSpawnGrid();
    });
  }

  setSpawnMenuOpen(open) {
    this.spawnMenuOpen = open;
    if (open) {
      this.elSpawnMenu.classList.remove('hidden');
      this.elOverlay.classList.add('hidden');
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
      this.renderSpawnMenuContent();
    } else {
      this.elSpawnMenu.classList.add('hidden');
    }
  }

  notify(text, kind = 'info') {
    const div = document.createElement('div');
    div.className = `gmod-notif ${kind === 'warn' ? 'warn' : kind === 'error' ? 'error' : ''}`;
    div.textContent = text;
    this.elNotifs.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.25s';
      setTimeout(() => div.remove(), 260);
    }, 2800);
  }

  showWeaponSwitcher() {
    this.elSwitcher.innerHTML = '';
    const activeIdx = this.engine.weapons.currentWeaponIdx;
    WEAPONS.forEach((w, idx) => {
      const slot = document.createElement('div');
      slot.className = `ws-slot ${idx === activeIdx ? 'active' : ''}`;
      slot.innerHTML = `<div class="ws-num">${w.slot}</div><div class="ws-name">${w.name}</div>`;
      this.elSwitcher.appendChild(slot);
    });
    this.elSwitcher.classList.remove('hidden');
    clearTimeout(this.switcherTimeout);
    this.switcherTimeout = setTimeout(() => {
      this.elSwitcher.classList.add('hidden');
    }, 1700);
  }

  updateWeaponHUD() {
    const w = this.engine.weapons.currentWeapon;
    document.getElementById('hud-weapon-name').textContent = w.name.toUpperCase();
    document.getElementById('hud-ammo').textContent = w.ammo;

    if (w.id === 'toolgun') {
      const t = TOOLS.find(x => x.id === this.engine.weapons.activeTool);
      this.elToolHudTitle.textContent = `TOOL: ${t.name.toUpperCase()}`;
      this.elToolHudDesc.textContent = t.desc;
      this.elToolHud.classList.remove('hidden');
    } else if (w.id === 'physgun') {
      this.elToolHudTitle.textContent = 'PHYSICS GUN';
      this.elToolHudDesc.textContent = 'LMB: Grab · Scroll: Distance · E+Mouse: Rotate · RMB: Freeze';
      this.elToolHud.classList.remove('hidden');
    } else {
      this.elToolHud.classList.add('hidden');
    }
  }

  renderSpawnMenuContent() {
    if (this.activeTab === 'mods') {
      this.elCategories.innerHTML = '<div style="padding:10px;font-size:12px;color:#555;">Player-Only Mods (Only affects YOU)</div>';
      this.elGrid.classList.add('hidden');
      this.elUtilitiesPane.classList.remove('hidden');
      this.elGridHeader.textContent = 'Player Mods (Only Works On Me)';
      this.renderModsPane();
      return;
    }

    if (this.activeTab === 'utilities') {
      this.elCategories.innerHTML = '<div style="padding:10px;font-size:12px;color:#555;">World &amp; Physics Settings</div>';
      this.elGrid.classList.add('hidden');
      this.elUtilitiesPane.classList.remove('hidden');
      this.elGridHeader.textContent = 'Utilities & Sandbox Settings';
      this.renderUtilitiesPane();
      return;
    }

    this.elUtilitiesPane.classList.add('hidden');
    this.elGrid.classList.remove('hidden');

    if (this.activeTab === 'maps') {
      this.elCategories.innerHTML = `<button class="sm-cat-btn active">All 920×920 Maps (${MAP_CATALOG.length})</button>`;
      this.elGridHeader.textContent = `Select Map (All ${MAP_CATALOG.length} Maps are 920×920 / 15x Size)`;
      this.elGrid.innerHTML = '';
      for (const m of MAP_CATALOG) {
        const card = document.createElement('button');
        card.className = `map-card ${this.engine.currentMapId === m.id ? 'active' : ''}`;
        card.innerHTML = `
          <div class="map-banner" style="background:${m.color}">${m.id}</div>
          <div class="spawn-label" style="margin-top:6px;">${m.name}</div>
          <div class="map-desc">${m.desc}</div>
        `;
        card.addEventListener('click', () => {
          audio.init();
          audio.playUiTick();
          this.engine.loadMap(m.id);
          this.setSpawnMenuOpen(false);
          this.engine.lockPointer();
        });
        this.elGrid.appendChild(card);
      }
      return;
    }

    if (this.activeTab === 'weapons') {
      const categories = ['All Guns', 'Sandbox Tools', ...new Set(GUN_CATALOG.map(g => g.category))];
      if (!categories.includes(this.activeCategory)) this.activeCategory = 'All Guns';

      this.elCategories.innerHTML = '';
      for (const cat of categories) {
        const btn = document.createElement('button');
        btn.className = `sm-cat-btn ${cat === this.activeCategory ? 'active' : ''}`;
        const count = cat === 'All Guns'
          ? GUN_CATALOG.length
          : cat === 'Sandbox Tools'
            ? WEAPONS.length
            : GUN_CATALOG.filter(g => g.category === cat).length;
        btn.innerHTML = `<span>${cat}</span><span style="opacity:0.7;font-size:11px;">${count}</span>`;
        btn.addEventListener('click', () => {
          audio.playUiTick();
          this.activeCategory = cat;
          this.renderSpawnMenuContent();
        });
        this.elCategories.appendChild(btn);
      }

      this.renderWeaponsGrid();
      return;
    }

    const tabItems = this.activeTab === 'nextbots'
      ? NEXTBOT_CATALOG
      : PROP_CATALOG.filter(p => p.tab === this.activeTab && p.kind !== 'nextbot');
    const categories = ['All', ...new Set(tabItems.map(p => p.category))];
    if (!categories.includes(this.activeCategory)) this.activeCategory = 'All';

    this.elCategories.innerHTML = '';
    for (const cat of categories) {
      const btn = document.createElement('button');
      btn.className = `sm-cat-btn ${cat === this.activeCategory ? 'active' : ''}`;
      const count = cat === 'All' ? tabItems.length : tabItems.filter(p => p.category === cat).length;
      btn.innerHTML = `<span>${cat}</span><span style="opacity:0.7;font-size:11px;">${count}</span>`;
      btn.addEventListener('click', () => {
        audio.playUiTick();
        this.activeCategory = cat;
        this.renderSpawnMenuContent();
      });
      this.elCategories.appendChild(btn);
    }

    this.renderSpawnGrid();
  }

  renderWeaponsGrid() {
    this.elGrid.innerHTML = '';
    if (this.activeCategory === 'Sandbox Tools' && !this.searchQuery) {
      this.elGridHeader.textContent = `Sandbox Quick Slots (${WEAPONS.length})`;
      WEAPONS.forEach((w, idx) => {
        const card = document.createElement('button');
        card.className = 'spawn-icon';
        card.innerHTML = `
          <div class="spawn-thumb" style="display:flex;align-items:center;justify-content:center;font-weight:800;font-size:22px;color:#1e3a5f;">#${w.slot}</div>
          <div class="spawn-label">${w.name}</div>
        `;
        card.addEventListener('click', () => {
          this.engine.weapons.selectWeapon(idx);
          this.updateWeaponHUD();
          this.showWeaponSwitcher();
          this.setSpawnMenuOpen(false);
          this.engine.lockPointer();
        });
        this.elGrid.appendChild(card);
      });
      return;
    }

    let guns = GUN_CATALOG;
    if (this.activeCategory !== 'All Guns' && this.activeCategory !== 'Sandbox Tools') {
      guns = guns.filter(g => g.category === this.activeCategory);
    }
    if (this.searchQuery) {
      guns = GUN_CATALOG.filter(g => g.name.toLowerCase().includes(this.searchQuery));
    }

    this.elGridHeader.textContent = this.searchQuery
      ? `Gun Search: "${this.searchQuery}" (${guns.length})`
      : `${this.activeCategory} (${guns.length})`;

    for (const gun of guns) {
      const card = document.createElement('button');
      card.className = 'spawn-icon';
      const hex = '#' + gun.bodyColor.toString(16).padStart(6, '0');
      const acc = '#' + gun.accent.toString(16).padStart(6, '0');
      card.innerHTML = `
        <div class="gun-thumb">
          <div class="gun-arch">${gun.arch}</div>
          <div class="gun-bar" style="background:linear-gradient(90deg, ${hex} 65%, ${acc} 100%)"></div>
          <div class="gun-stats">DMG ${gun.dmg}${gun.pellets > 1 ? 'x' + gun.pellets : ''}</div>
        </div>
        <div class="spawn-label" title="${gun.name}">${gun.name}</div>
      `;
      card.addEventListener('click', () => {
        this.engine.weapons.equipGun(gun.id);
        this.updateWeaponHUD();
        this.showWeaponSwitcher();
        this.notify(`Equipped ${gun.name}`);
        this.setSpawnMenuOpen(false);
        this.engine.lockPointer();
      });
      this.elGrid.appendChild(card);
    }
  }

  renderSpawnGrid() {
    if (this.activeTab === 'utilities') return;
    if (this.activeTab === 'maps') {
      this.elCategories.innerHTML = `<button class="sm-cat-btn active">All 920×920 Maps (${MAP_CATALOG.length})</button>`;
      this.elGridHeader.textContent = `Select Map (All ${MAP_CATALOG.length} Maps are 920×920 / 15x Size)`;
      this.elGrid.innerHTML = '';
      for (const m of MAP_CATALOG) {
        const card = document.createElement('button');
        card.className = `map-card ${this.engine.currentMapId === m.id ? 'active' : ''}`;
        card.innerHTML = `
          <div class="map-banner" style="background:${m.color}">${m.id}</div>
          <div class="spawn-label" style="margin-top:6px;">${m.name}</div>
          <div class="map-desc">${m.desc}</div>
        `;
        card.addEventListener('click', () => {
          audio.init();
          audio.playUiTick();
          this.engine.loadMap(m.id);
          this.setSpawnMenuOpen(false);
          this.engine.lockPointer();
        });
        this.elGrid.appendChild(card);
      }
      return;
    }

    if (this.activeTab === 'weapons') {
      this.renderWeaponsGrid();
      return;
    }

    const basePool = this.activeTab === 'nextbots'
      ? NEXTBOT_CATALOG
      : PROP_CATALOG.filter(p => p.tab === this.activeTab && p.kind !== 'nextbot');

    let items = basePool;
    if (this.activeCategory !== 'All') {
      items = items.filter(p => p.category === this.activeCategory);
    }
    if (this.searchQuery) {
      items = (this.activeTab === 'nextbots' ? NEXTBOT_CATALOG : PROP_CATALOG)
        .filter(p => p.name.toLowerCase().includes(this.searchQuery));
    }

    const suffix = this.activeTab === 'nextbots' ? ' · Chases at Sprint Speed (10.6 m/s)' : '';
    this.elGridHeader.textContent = this.searchQuery
      ? `Search: "${this.searchQuery}" (${items.length})`
      : `${this.activeCategory} (${items.length})${suffix}`;

    this.elGrid.innerHTML = '';
    for (const item of items) {
      const btn = document.createElement('button');
      btn.className = 'spawn-icon';
      const thumbSrc = item.kind === 'nextbot'
        ? getNextbotTexture(item).thumb
        : (this.engine.propManager.thumbnails[item.id] || '');
      btn.innerHTML = `
        <img class="spawn-thumb" data-nb-id="${item.id}" src="${thumbSrc}" alt="${item.name}" />
        <div class="spawn-label" title="${item.name}">${item.name}</div>
      `;
      btn.addEventListener('click', () => {
        audio.init();
        audio.playUiTick();
        this.engine.spawnPropInFront(item.id);
        this.notify(`Spawned ${item.name}`);
      });
      this.elGrid.appendChild(btn);
    }
  }

  renderModsPane() {
    const m = this.engine.player.mods;
    this.elUtilitiesPane.innerHTML = `
      <div class="util-card">
        <h4>Player Multipliers (Only Works On Me)</h4>
        <div class="util-row">
          <span style="min-width:145px;">HP Multi: <b id="mod-hp-val">${m.hpMulti.toFixed(1)}x</b> (${Math.round(100 * m.hpMulti)} HP)</span>
          <input type="range" id="mod-hp" min="0.5" max="10" step="0.5" value="${m.hpMulti}" />
        </div>
        <div class="util-row">
          <span style="min-width:145px;">Reload / Fire Rate: <b id="mod-reload-val">${m.reloadMulti.toFixed(1)}x</b></span>
          <input type="range" id="mod-reload" min="0.5" max="5" step="0.25" value="${m.reloadMulti}" />
        </div>
        <div class="util-row">
          <span style="min-width:145px;">Damage Multi: <b id="mod-dmg-val">${m.damageMulti.toFixed(1)}x</b></span>
          <input type="range" id="mod-dmg" min="0.5" max="10" step="0.5" value="${m.damageMulti}" />
        </div>
        <div class="util-row">
          <span style="min-width:145px;">Speed Multi: <b id="mod-spd-val">${m.speedMulti.toFixed(1)}x</b></span>
          <input type="range" id="mod-spd" min="0.5" max="5" step="0.25" value="${m.speedMulti}" />
        </div>
        <div class="util-row">
          <span style="min-width:145px;">My Gravity: <b id="mod-grav-val">${m.gravity.toFixed(1)}</b> m/s²</span>
          <input type="range" id="mod-grav" min="0.5" max="35" step="0.5" value="${m.gravity}" />
        </div>
      </div>
      <div class="util-card">
        <h4>Quick Mod Presets</h4>
        <div class="util-row">
          <button class="util-btn" id="preset-default">Reset All (1x)</button>
          <button class="util-btn" id="preset-super">Super Soldier</button>
          <button class="util-btn" id="preset-moon">Moon Jumper</button>
          <button class="util-btn" id="preset-hyper">Hyper Speed</button>
        </div>
      </div>
    `;

    const bind = (id, cb) => document.getElementById(id).addEventListener('input', (e) => cb(Number(e.target.value)));
    bind('mod-hp', (v) => {
      this.engine.player.setHpMulti(v);
      document.getElementById('mod-hp-val').textContent = `${v.toFixed(1)}x (${Math.round(100 * v)} HP)`;
    });
    bind('mod-reload', (v) => {
      m.reloadMulti = v;
      document.getElementById('mod-reload-val').textContent = `${v.toFixed(2)}x`;
    });
    bind('mod-dmg', (v) => {
      m.damageMulti = v;
      document.getElementById('mod-dmg-val').textContent = `${v.toFixed(1)}x`;
    });
    bind('mod-spd', (v) => {
      m.speedMulti = v;
      document.getElementById('mod-spd-val').textContent = `${v.toFixed(2)}x`;
    });
    bind('mod-grav', (v) => {
      m.gravity = v;
      document.getElementById('mod-grav-val').textContent = `${v.toFixed(1)}`;
    });

    const applyPreset = (hp, rel, dmg, spd, grav, label) => {
      this.engine.player.setHpMulti(hp);
      m.reloadMulti = rel;
      m.damageMulti = dmg;
      m.speedMulti = spd;
      m.gravity = grav;
      this.renderModsPane();
      this.notify(`Applied Mod Preset: ${label}`);
    };
    document.getElementById('preset-default').addEventListener('click', () => applyPreset(1.0, 1.0, 1.0, 1.0, 15.5, 'Default (1x)'));
    document.getElementById('preset-super').addEventListener('click', () => applyPreset(5.0, 2.5, 4.0, 2.0, 12.0, 'Super Soldier'));
    document.getElementById('preset-moon').addEventListener('click', () => applyPreset(2.0, 1.5, 1.5, 1.5, 3.0, 'Moon Jumper'));
    document.getElementById('preset-hyper').addEventListener('click', () => applyPreset(2.0, 4.0, 2.0, 4.0, 15.5, 'Hyper Speed'));
  }

  renderUtilitiesPane() {
    const curGrav = Math.round(Math.abs(this.engine.world.gravity.y) * 10) / 10;
    this.elUtilitiesPane.innerHTML = `
      <div class="util-card">
        <h4>Physics &amp; World Controls</h4>
        <div class="util-row">
          <span>Gravity: <b id="val-grav">${curGrav}</b> m/s²</span>
          <input type="range" id="rng-grav" min="0" max="30" step="0.5" value="${curGrav}" />
          <button class="util-btn" id="btn-moon-grav">Moon (2.5)</button>
          <button class="util-btn" id="btn-norm-grav">Default (15.5)</button>
        </div>
        <div class="util-row">
          <span>Time Scale: <b id="val-time">${this.engine.timeScale.toFixed(2)}</b>x</span>
          <input type="range" id="rng-time" min="0.1" max="1.5" step="0.05" value="${this.engine.timeScale}" />
        </div>
      </div>
      <div class="util-card">
        <h4>Player &amp; Map Actions</h4>
        <div class="util-row">
          <button class="util-btn" id="util-noclip">Toggle Noclip (V)</button>
          <button class="util-btn" id="util-supergrav">Supercharged Gravity Gun (Blue)</button>
          <button class="util-btn" id="util-respawn">Respawn at Pad</button>
          <button class="util-btn" id="util-thrusters">Toggle Thrusters (T)</button>
          <button class="util-btn" id="util-reset-scene">Reset Starter Props</button>
        </div>
      </div>
    `;

    const rngGrav = document.getElementById('rng-grav');
    const valGrav = document.getElementById('val-grav');
    rngGrav.addEventListener('input', () => {
      const g = Number(rngGrav.value);
      this.engine.world.gravity.set(0, -g, 0);
      valGrav.textContent = g;
    });
    document.getElementById('btn-moon-grav').addEventListener('click', () => {
      this.engine.world.gravity.set(0, -2.5, 0);
      rngGrav.value = 2.5;
      valGrav.textContent = '2.5';
    });
    document.getElementById('btn-norm-grav').addEventListener('click', () => {
      this.engine.world.gravity.set(0, -15.5, 0);
      rngGrav.value = 15.5;
      valGrav.textContent = '15.5';
    });

    const rngTime = document.getElementById('rng-time');
    const valTime = document.getElementById('val-time');
    rngTime.addEventListener('input', () => {
      this.engine.timeScale = Number(rngTime.value);
      valTime.textContent = this.engine.timeScale.toFixed(2);
    });

    document.getElementById('util-noclip').addEventListener('click', () => {
      this.engine.toggleNoclip();
    });
    document.getElementById('util-supergrav').addEventListener('click', () => {
      const isSuper = this.engine.weapons.toggleSuperGravGun();
      this.updateWeaponHUD();
      this.notify(isSuper ? 'Supercharged Gravity Gun ON (Blue)' : 'Gravity Gun Normal Mode (Orange)');
    });
    document.getElementById('util-respawn').addEventListener('click', () => {
      this.engine.player.respawn();
      this.notify('Respawned at spawn pad');
    });
    document.getElementById('util-thrusters').addEventListener('click', () => {
      this.engine.toggleThrusters();
    });
    document.getElementById('util-reset-scene').addEventListener('click', () => {
      this.engine.propManager.cleanupAll();
      this.engine.spawnStarterProps();
      this.notify('Reset gm_construct starter props');
    });
  }

  renderToolsPanel() {
    this.elToolList.innerHTML = '';
    const activeTool = this.engine.weapons.activeTool;
    for (const tool of TOOLS) {
      const btn = document.createElement('button');
      btn.className = `sm-tool-btn ${tool.id === activeTool ? 'active' : ''}`;
      btn.textContent = tool.name;
      btn.addEventListener('click', () => {
        audio.playUiTick();
        this.engine.weapons.activeTool = tool.id;
        this.engine.weapons.selectWeapon(2, false); // Auto-equip Tool Gun
        this.renderToolsPanel();
        this.updateWeaponHUD();
      });
      this.elToolList.appendChild(btn);
    }

    const tDef = TOOLS.find(t => t.id === activeTool);
    let extraHtml = '';
    if (activeTool === 'color' || activeTool === 'balloon' || activeTool === 'lamp' || activeTool === 'trail' || activeTool === 'emitter') {
      extraHtml = `<div class="tool-opt-title" style="margin-top:8px;">Select Color</div><div class="color-swatches">`;
      for (const c of COLOR_PALETTE) {
        extraHtml += `<div class="color-swatch ${this.engine.weapons.toolColor === c ? 'active' : ''}" data-color="${c}" style="background:${c}"></div>`;
      }
      extraHtml += `</div>`;
    } else if (activeTool === 'material') {
      extraHtml = `<div class="tool-opt-title" style="margin-top:8px;">Surface Material</div><select class="mat-select" id="sel-tool-mat">`;
      for (const m of MATERIAL_CHOICES) {
        extraHtml += `<option value="${m.id}" ${this.engine.weapons.toolMaterial === m.id ? 'selected' : ''}>${m.label}</option>`;
      }
      extraHtml += `</select>`;
    }

    this.elToolOpts.innerHTML = `
      <div class="tool-opt-title">${tDef.name}</div>
      <div class="tool-opt-desc">${tDef.desc}</div>
      ${extraHtml}
    `;

    this.elToolOpts.querySelectorAll('.color-swatch').forEach(el => {
      el.addEventListener('click', () => {
        audio.playUiTick();
        this.engine.weapons.toolColor = el.dataset.color;
        this.renderToolsPanel();
      });
    });

    const selMat = document.getElementById('sel-tool-mat');
    if (selMat) {
      selMat.addEventListener('change', () => {
        this.engine.weapons.toolMaterial = selMat.value;
      });
    }
  }

  updateVitals(health, suit, fps, propCount, targetText) {
    document.getElementById('hud-health').textContent = health > 0 ? Math.ceil(health) : 0;
    document.getElementById('hud-suit').textContent = Math.round(suit);
    document.getElementById('wm-stats').textContent = `${this.engine.currentMapId} · ${fps} FPS · ${propCount} Props`;

    const elTarget = document.getElementById('target-info');
    if (targetText) {
      elTarget.textContent = targetText;
      elTarget.classList.remove('hidden');
    } else {
      elTarget.classList.add('hidden');
    }
  }
}
