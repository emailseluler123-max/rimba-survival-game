(() => {
  'use strict';

  const W = window.RIMBA_WORLD;
  if (!W) {
    alert('Gagal memuat modul dunia (/world.js). Pastikan server Node.js berjalan.');
    return;
  }

  const SAVE_KEY = 'rimba_survival_save_v1';
  const PROFILE_KEY = 'rimba_survival_profile_v1';

  /* ==================== SVG ITEM ICONS ==================== */
  const ITEM_ICONS = {
    hand: `<svg viewBox="0 0 32 32" width="24" height="24"><path fill="#f3cfa4" stroke="#6c4b2a" stroke-width="1.8" stroke-linejoin="round" d="M11 16V9a2 2 0 1 1 4 0v5-7a2 2 0 1 1 4 0v7-5a2 2 0 1 1 4 0v10c0 5-3 8-8 8s-8-3-8-7v-5a2 2 0 1 1 4 0v1"/></svg>`,
    axe: `<svg viewBox="0 0 32 32" width="24" height="24"><path stroke="#8b5a2b" stroke-width="4" stroke-linecap="round" d="M8 26 L21 11"/><path fill="#b8c4d0" stroke="#475569" stroke-width="1.8" d="M14 6c4-1 9 2 11 7l-6 4c-2-3-4-5-7-6z"/></svg>`,
    spear: `<svg viewBox="0 0 32 32" width="24" height="24"><path stroke="#8b5a2b" stroke-width="3.2" stroke-linecap="round" d="M6 26 L22 10"/><path fill="#d5e0eb" stroke="#475569" stroke-width="1.6" d="M27 5l-3 9-6-6z"/></svg>`,
    wood: `<svg viewBox="0 0 32 32" width="24" height="24"><rect x="5" y="10" width="22" height="12" rx="4" fill="#9c6633" stroke="#4e3015" stroke-width="2"/><ellipse cx="9" cy="16" rx="3" ry="5.5" fill="#d9a873" stroke="#4e3015" stroke-width="1.5"/><path stroke="#6e441e" stroke-width="1.5" d="M14 14h9M15 18h7"/></svg>`,
    stone: `<svg viewBox="0 0 32 32" width="24" height="24"><path fill="#9aa5b1" stroke="#3e4c59" stroke-width="2" stroke-linejoin="round" d="M7 22l3-10 8-5 8 6-2 10-9 3z"/><path fill="#cbd2d9" d="M10 12l8-4 4 4-6 3z"/></svg>`,
    berry: `<svg viewBox="0 0 32 32" width="24" height="24"><path fill="#47a447" d="M15 12c-3-5-8-5-9-2 4 1 6 3 9 2zm2 0c3-5 8-5 9-2-4 1-6 3-9 2z"/><circle cx="12" cy="19" r="5" fill="#e53955" stroke="#7a1628" stroke-width="1.6"/><circle cx="20" cy="19" r="5" fill="#f04a64" stroke="#7a1628" stroke-width="1.6"/><circle cx="16" cy="23" r="4.8" fill="#c92a46" stroke="#7a1628" stroke-width="1.6"/><circle cx="14.5" cy="21" r="1.2" fill="#ffd6dd"/></svg>`,
    meat: `<svg viewBox="0 0 32 32" width="24" height="24"><path fill="#d9534f" stroke="#6d2220" stroke-width="2" d="M7 18c0-6 6-10 13-10 4 0 7 3 6 7-1 6-6 10-12 10-4 0-7-3-7-7z"/><ellipse cx="18" cy="16" rx="4.5" ry="3" fill="#f7d6d0"/><circle cx="18" cy="16" r="1.8" fill="#fff"/></svg>`,
    cookedMeat: `<svg viewBox="0 0 32 32" width="24" height="24"><path fill="#964920" stroke="#4a220c" stroke-width="2" d="M7 18c0-6 6-10 13-10 4 0 7 3 6 7-1 6-6 10-12 10-4 0-7-3-7-7z"/><ellipse cx="18" cy="16" rx="4.5" ry="3" fill="#e8b88a"/><path stroke="#f7e29a" stroke-width="1.5" stroke-linecap="round" d="M12 6c0-2 2-2 2-4M17 6c0-2 2-2 2-4"/></svg>`,
    campfire: `<svg viewBox="0 0 32 32" width="24" height="24"><path stroke="#7d4b23" stroke-width="3.6" stroke-linecap="round" d="M7 25l18-5M7 20l18 5"/><path fill="#ff7b29" d="M16 5c4 5 7 9 6 14-1 4-4 6-6 6s-5-2-6-6c-1-5 2-9 6-14z"/><path fill="#ffd95e" d="M16 11c2 3 3.5 5 3 8-.5 2-2 3-3 3s-2.5-1-3-3c-.5-3 1-5 3-8z"/></svg>`,
    wall: `<svg viewBox="0 0 32 32" width="24" height="24"><rect x="4" y="7" width="24" height="18" rx="3" fill="#8b5a2b" stroke="#4a2d12" stroke-width="2"/><path stroke="#4a2d12" stroke-width="2" d="M10 7v18M16 7v18M22 7v18"/></svg>`,
  };

  /* ==================== PROCEDURAL WEB AUDIO ==================== */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.noiseBuf = null;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.4, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    playTone(freq, endFreq, dur, type = 'sine', vol = 0.14) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    playNoise(freq, dur, vol = 0.1, q = 1.5) {
      if (this.muted || !this.ctx || !this.noiseBuf || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq, now);
      filter.Q.setValueAtTime(q, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.02);
    }

    chop() {
      this.playTone(170, 68, 0.1, 'triangle', 0.22);
      this.playNoise(900, 0.07, 0.12, 1.4);
    }

    mine() {
      this.playTone(1350, 620, 0.09, 'square', 0.07);
      this.playTone(540, 220, 0.08, 'triangle', 0.12);
      this.playNoise(2400, 0.06, 0.1, 2.2);
    }

    pick() {
      this.playTone(460, 740, 0.09, 'sine', 0.11);
      this.playNoise(1800, 0.05, 0.06, 1.8);
    }

    step(sprint) {
      this.playNoise(sprint ? 360 : 260, 0.045, sprint ? 0.055 : 0.032, 0.9);
    }

    swing() {
      this.playNoise(520, 0.11, 0.085, 0.7);
    }

    hit() {
      this.playTone(185, 58, 0.12, 'sawtooth', 0.13);
      this.playNoise(650, 0.08, 0.14, 1.1);
    }

    hurt() {
      this.playTone(145, 52, 0.19, 'sawtooth', 0.18);
    }

    place() {
      this.playTone(140, 55, 0.14, 'triangle', 0.22);
      this.playNoise(400, 0.09, 0.09, 1.2);
    }

    eat() {
      this.playNoise(1200, 0.06, 0.08, 1.6);
      setTimeout(() => this.playNoise(1400, 0.05, 0.06, 1.8), 75);
    }

    craft() {
      this.playTone(523, 523, 0.11, 'triangle', 0.12);
      setTimeout(() => this.playTone(659, 659, 0.14, 'triangle', 0.12), 75);
      setTimeout(() => this.playTone(784, 784, 0.2, 'sine', 0.13), 150);
    }

    share() {
      this.playTone(587, 880, 0.14, 'sine', 0.12);
      setTimeout(() => this.playTone(784, 1046, 0.18, 'sine', 0.11), 90);
    }

    gameOver() {
      this.playTone(300, 180, 0.28, 'triangle', 0.16);
      setTimeout(() => this.playTone(210, 95, 0.48, 'sawtooth', 0.12), 200);
    }
  }

  /* ==================== HELPERS ==================== */
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  function lerpAngle(a, b, t) {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  function defaultInv() {
    return {
      hand: 1,
      axe: 0,
      spear: 0,
      wood: 2,
      stone: 1,
      berry: 2,
      meat: 0,
      cookedMeat: 0,
      campfire: 0,
      wall: 0,
    };
  }

  /* ==================== DOM REFERENCES ==================== */
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  const lightCtx = lightCanvas.getContext('2d');
  const minimapCanvas = document.getElementById('minimapCanvas');
  const mmCtx = minimapCanvas.getContext('2d');
  const mmTerrain = document.createElement('canvas');
  mmTerrain.width = W.WORLD_SIZE;
  mmTerrain.height = W.WORLD_SIZE;
  const mmTerrainCtx = mmTerrain.getContext('2d');

  const ui = {
    hud: document.getElementById('hud'),
    dayLabel: document.getElementById('dayLabel'),
    phaseLabel: document.getElementById('phaseLabel'),
    timeIcon: document.getElementById('timeIcon'),
    tempBadge: document.getElementById('tempBadge'),
    timeProgressFill: document.getElementById('timeProgressFill'),
    netBadge: document.getElementById('netBadge'),
    playerCountLabel: document.getElementById('playerCountLabel'),
    hpBar: document.getElementById('hpBar'),
    hpValue: document.getElementById('hpValue'),
    hungerBar: document.getElementById('hungerBar'),
    hungerValue: document.getElementById('hungerValue'),
    staminaBar: document.getElementById('staminaBar'),
    staminaValue: document.getElementById('staminaValue'),
    hotbar: document.getElementById('hotbar'),
    contextHint: document.getElementById('contextHint'),
    toast: document.getElementById('toast'),
    vignette: document.getElementById('screenVignette'),
    btnCraft: document.getElementById('btnCraft'),
    btnShare: document.getElementById('btnShare'),
    btnMute: document.getElementById('btnMute'),
    muteGlyph: document.getElementById('muteGlyph'),
    btnPause: document.getElementById('btnPause'),
    craftOverlay: document.getElementById('craftOverlay'),
    btnCloseCraft: document.getElementById('btnCloseCraft'),
    recipeList: document.getElementById('recipeList'),
    campfireHint: document.getElementById('campfireHint'),
    shareOverlay: document.getElementById('shareOverlay'),
    btnCloseShare: document.getElementById('btnCloseShare'),
    shareBody: document.getElementById('shareBody'),
    chatBox: document.getElementById('chatBox'),
    chatRoomTag: document.getElementById('chatRoomTag'),
    chatMessages: document.getElementById('chatMessages'),
    chatForm: document.getElementById('chatForm'),
    chatInput: document.getElementById('chatInput'),
    mainMenu: document.getElementById('mainMenu'),
    inputPlayerName: document.getElementById('inputPlayerName'),
    inputRoomCode: document.getElementById('inputRoomCode'),
    inputServerUrl: document.getElementById('inputServerUrl'),
    touchControls: document.getElementById('touchControls'),
    joystickZone: document.getElementById('joystickZone'),
    joystickKnob: document.getElementById('joystickKnob'),
    btnTouchSprint: document.getElementById('btnTouchSprint'),
    btnTouchAction: document.getElementById('btnTouchAction'),
    btnJoinServer: document.getElementById('btnJoinServer'),
    lobbyStatus: document.getElementById('lobbyStatus'),
    btnNewGame: document.getElementById('btnNewGame'),
    btnContinue: document.getElementById('btnContinue'),
    saveSummary: document.getElementById('saveSummary'),
    pauseMenu: document.getElementById('pauseMenu'),
    pauseMeta: document.getElementById('pauseMeta'),
    btnResume: document.getElementById('btnResume'),
    btnSaveNow: document.getElementById('btnSaveNow'),
    btnToggleMutePause: document.getElementById('btnToggleMutePause'),
    btnRestartFromPause: document.getElementById('btnRestartFromPause'),
    btnMainMenuFromPause: document.getElementById('btnMainMenuFromPause'),
    gameOverMenu: document.getElementById('gameOverMenu'),
    deathReason: document.getElementById('deathReason'),
    gameOverStats: document.getElementById('gameOverStats'),
    btnRetry: document.getElementById('btnRetry'),
    btnMainMenuFromOver: document.getElementById('btnMainMenuFromOver'),
  };

  /* ==================== GAME STATE ==================== */
  const sfx = new SoundEngine();

  let screenMode = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'
  let netMode = 'offline'; // 'offline' | 'online'
  let socket = null;
  let selfId = 'local';
  let currentRoom = 'rimba-1';

  let world = null;
  let objectsById = new Map();
  let day = 1;
  let timeOfDay = 0.14;
  let wasNight = false;

  const cam = { x: 2400, y: 2400, shake: 0 };
  const keys = new Set();
  const mouse = { sx: 0, sy: 0, wx: 0, wy: 0, down: false };
  const touchState = {
    isTouch: ('ontouchstart' in window) || (navigator.maxTouchPoints > 0),
    activeId: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
    sprint: false,
    actionHeld: false,
  };
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Local player
  let localPlayer = createLocalPlayer('Penjelajah', '#f4b956');
  // Remote players (interpolated)
  const remotePlayers = new Map();
  // Creatures (animals & enemies)
  const entities = new Map();
  let nextLocalEntityId = 1;
  let localSpawnTimer = 0;
  let localRegrowTimer = 0;

  // Effects
  const particles = [];
  const floatingTexts = [];
  const swingArcs = []; // { x, y, angle, item, t, maxT }
  const objShakes = new Map(); // objId -> timer
  let toastTimer = null;
  let footstepTimer = 0;
  let autosaveTimer = 0;
  let netSendTimer = 0;
  let smokeTimer = 0;
  let hudDirtyTimer = 0;
  let selectedShareTarget = null;
  let chatFocused = false;
  let menuPanTime = 0;

  function createLocalPlayer(name, color) {
    return {
      id: 'local',
      name,
      color,
      x: 2400,
      y: 2458,
      angle: 0,
      moving: false,
      sprinting: false,
      selectedItem: 'hand',
      hp: 100,
      maxHp: 100,
      hunger: 100,
      stamina: 100,
      warm: true,
      alive: true,
      hitFlash: 0,
      invuln: 0,
      actionCooldown: 0,
      inv: defaultInv(),
      score: 0,
      kills: 0,
      gathered: 0,
      deathReason: '',
      walkPhase: 0,
    };
  }

  /* ==================== TERRAIN & MINIMAP ==================== */
  function buildMinimapTerrain() {
    const img = mmTerrainCtx.createImageData(W.WORLD_SIZE, W.WORLD_SIZE);
    const d = img.data;
    for (let i = 0; i < world.tiles.length; i++) {
      const t = world.tiles[i];
      let r = 74;
      let g = 138;
      let b = 76;
      if (t === W.TILE.DEEP_WATER) { r = 24; g = 74; b = 122; }
      else if (t === W.TILE.WATER) { r = 42; g = 114; b = 166; }
      else if (t === W.TILE.SAND) { r = 216; g = 194; b = 132; }
      else if (t === W.TILE.FOREST_FLOOR) { r = 48; g = 104; b = 60; }
      else if (t === W.TILE.DIRT) { r = 136; g = 112; b = 82; }
      const p = i * 4;
      d[p] = r;
      d[p + 1] = g;
      d[p + 2] = b;
      d[p + 3] = 255;
    }
    mmTerrainCtx.putImageData(img, 0, 0);
  }

  function loadWorldFromSeed(seed, removedIds = [], addedObjs = [], bushUpdates = []) {
    world = W.generateWorld(seed);
    objectsById = new Map();
    const removed = new Set(removedIds);
    for (const obj of world.objects) {
      if (removed.has(obj.id)) continue;
      objectsById.set(obj.id, obj);
    }
    for (const obj of addedObjs) {
      objectsById.set(obj.id, { ...obj });
      if (obj.id >= world.nextObjId) world.nextObjId = obj.id + 1;
    }
    for (const [id, berries] of bushUpdates) {
      const b = objectsById.get(id);
      if (b) b.berries = berries;
    }
    buildMinimapTerrain();
  }

  /* ==================== SAVE / LOAD (LOCALSTORAGE) ==================== */
  function loadProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (p.name) ui.inputPlayerName.value = p.name;
      if (p.room) ui.inputRoomCode.value = p.room;
      if (p.serverUrl && ui.inputServerUrl) ui.inputServerUrl.value = p.serverUrl;
    } catch (_e) { /* ignore */ }
  }

  function saveProfile() {
    try {
      localStorage.setItem(
        PROFILE_KEY,
        JSON.stringify({
          name: ui.inputPlayerName.value.trim() || 'Penjelajah',
          room: ui.inputRoomCode.value.trim() || 'rimba-1',
          serverUrl: ui.inputServerUrl ? ui.inputServerUrl.value.trim() : '',
        })
      );
    } catch (_e) { /* ignore */ }
  }

  function readSoloSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_e) {
      return null;
    }
  }

  function saveSoloProgress(showNotice = false) {
    if (netMode !== 'offline' || !world || !localPlayer.alive) return;
    const removedIds = [];
    const baseObjIds = new Set(world.objects.map((o) => o.id));
    for (const o of world.objects) {
      if (!objectsById.has(o.id)) removedIds.push(o.id);
    }
    const addedObjs = [];
    const bushUpdates = [];
    for (const o of objectsById.values()) {
      if (!baseObjIds.has(o.id)) addedObjs.push(o);
      else if (o.type === W.OBJ_TYPE.BUSH && o.berries < o.maxBerries) {
        bushUpdates.push([o.id, o.berries]);
      }
    }
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          seed: world.seed,
          day,
          timeOfDay,
          player: {
            name: localPlayer.name,
            x: localPlayer.x,
            y: localPlayer.y,
            hp: localPlayer.hp,
            hunger: localPlayer.hunger,
            stamina: localPlayer.stamina,
            inv: localPlayer.inv,
            score: localPlayer.score,
            kills: localPlayer.kills,
            gathered: localPlayer.gathered,
            selectedItem: localPlayer.selectedItem,
          },
          removedIds,
          addedObjs,
          bushUpdates,
        })
      );
      if (showNotice) showToast('Progres solo disimpan ke browser.');
      refreshSaveButton();
    } catch (_e) { /* ignore quota */ }
  }

  function refreshSaveButton() {
    const save = readSoloSave();
    if (save && save.player) {
      ui.btnContinue.disabled = false;
      ui.saveSummary.textContent = `Hari ${save.day || 1} • HP ${Math.round(save.player.hp || 100)}`;
    } else {
      ui.btnContinue.disabled = true;
      ui.saveSummary.textContent = 'Belum ada simpanan';
    }
  }

  /* ==================== TOAST & CHAT ==================== */
  function showToast(text, duration = 2600) {
    ui.toast.textContent = text;
    ui.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ui.toast.classList.add('hidden'), duration);
  }

  function appendChatMessage(msg) {
    const el = document.createElement('div');
    el.className = 'chat-msg' + (msg.system ? ' system' : '');
    if (msg.system) {
      el.textContent = msg.text;
    } else {
      const strong = document.createElement('strong');
      strong.style.color = msg.color || '#ffd794';
      strong.textContent = `${msg.name}:`;
      el.appendChild(strong);
      el.appendChild(document.createTextNode(msg.text));
    }
    ui.chatMessages.appendChild(el);
    while (ui.chatMessages.children.length > 50) {
      ui.chatMessages.removeChild(ui.chatMessages.firstChild);
    }
    ui.chatMessages.scrollTop = ui.chatMessages.scrollHeight;
  }

  /* ==================== PARTICLES & FX ==================== */
  function spawnBurst(x, y, color, count = 8, speed = 110, size = 4, life = 0.45, gravity = 160) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.4 + Math.random() * 0.85);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (gravity > 0 ? 35 : 0),
        size: size * (0.7 + Math.random() * 0.7),
        color,
        life: life * (0.65 + Math.random() * 0.55),
        maxLife: life,
        gravity,
      });
    }
  }

  function spawnSmoke(x, y) {
    particles.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y - 8,
      vx: (Math.random() - 0.5) * 16 + 8,
      vy: -26 - Math.random() * 20,
      size: 6 + Math.random() * 5,
      color: 'rgba(215, 222, 228, 0.42)',
      life: 1.4,
      maxLife: 1.4,
      gravity: -8,
      isSmoke: true,
    });
    if (Math.random() < 0.55) {
      particles.push({
        x: x + (Math.random() - 0.5) * 12,
        y: y - 6,
        vx: (Math.random() - 0.5) * 28,
        vy: -42 - Math.random() * 34,
        size: 2.2 + Math.random() * 1.6,
        color: Math.random() < 0.5 ? '#ffbe4d' : '#ff6b2b',
        life: 0.65,
        maxLife: 0.65,
        gravity: -14,
      });
    }
  }

  function addFloatingText(x, y, text, color = '#fff2c2') {
    floatingTexts.push({ x, y, text, color, life: 1.05, maxLife: 1.05 });
  }

  function isNearCampfire(x, y, radius = W.CAMPFIRE_WARM_RADIUS) {
    for (const obj of objectsById.values()) {
      if (obj.type === W.OBJ_TYPE.CAMPFIRE && dist(x, y, obj.x, obj.y) <= radius) {
        return obj;
      }
    }
    return null;
  }

  /* ==================== COLLISION ==================== */
  function resolveWorldCollision(x, y, radius, prevX, prevY) {
    let nx = clamp(x, 48, W.WORLD_PX - 48);
    let ny = clamp(y, 48, W.WORLD_PX - 48);

    if (W.isWaterTile(W.getTileAt(world, nx, prevY))) nx = prevX;
    if (W.isWaterTile(W.getTileAt(world, prevX, ny))) ny = prevY;
    if (W.isWaterTile(W.getTileAt(world, nx, ny))) { nx = prevX; ny = prevY; }

    for (const obj of objectsById.values()) {
      if (!W.isSolidObject(obj)) continue;
      if (Math.abs(obj.x - nx) > 64 || Math.abs(obj.y - ny) > 64) continue;
      const minDist = radius + obj.radius;
      const dx = nx - obj.x;
      const dy = ny - obj.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.001 && d < minDist) {
        const push = minDist - d;
        nx += (dx / d) * push;
        ny += (dy / d) * push;
      }
    }
    return { x: nx, y: ny };
  }

  /* ==================== HOTBAR, CRAFTING & SHARE UI ==================== */
  function buildHotbar() {
    ui.hotbar.innerHTML = '';
    W.HOTBAR_ORDER.forEach((id, i) => {
      const def = W.ITEMS[id];
      const count = localPlayer.inv[id] || 0;
      const isSelected = localPlayer.selectedItem === id;
      const slot = document.createElement('button');
      slot.className = 'slot' + (isSelected ? ' active' : '') + (id !== 'hand' && count <= 0 ? ' empty' : '');
      slot.type = 'button';
      slot.title = def.name;
      const keyNum = i === 9 ? '0' : String(i + 1);
      slot.innerHTML = `
        <span class="slot-key">${keyNum}</span>
        <span class="slot-icon">${ITEM_ICONS[id] || ''}</span>
        <span class="slot-label">${def.short}</span>
        ${id !== 'hand' && count > 0 ? `<span class="slot-count">${count}</span>` : ''}
      `;
      slot.addEventListener('click', () => {
        sfx.unlock();
        selectSlot(id);
      });
      ui.hotbar.appendChild(slot);
    });
  }

  function selectSlot(itemId) {
    localPlayer.selectedItem = itemId;
    buildHotbar();
    const def = W.ITEMS[itemId];
    if (def.hunger && (localPlayer.inv[itemId] || 0) > 0) {
      showToast(`Klik kiri / tekan E untuk memakan ${def.name}`);
    } else if (def.placeable && (localPlayer.inv[itemId] || 0) > 0) {
      showToast(`Klik kiri / tekan E untuk menempatkan ${def.name}`);
    }
  }

  function renderCraftModal() {
    const nearFire = Boolean(isNearCampfire(localPlayer.x, localPlayer.y));
    ui.campfireHint.textContent = nearFire
      ? 'Api unggun terdeteksi! Kamu bisa memanggang daging.'
      : 'Dekati api unggun untuk memanggang daging.';
    ui.campfireHint.style.color = nearFire ? '#ffd794' : '';

    ui.recipeList.innerHTML = '';
    for (const r of W.RECIPES) {
      const ownedUnique = r.unique && (localPlayer.inv[r.output.item] || 0) >= 1;
      let canAfford = !ownedUnique && (!r.requiresCampfire || nearFire);

      const costHtml = Object.entries(r.costs)
        .map(([k, qty]) => {
          const have = localPlayer.inv[k] || 0;
          const ok = have >= qty;
          if (!ok) canAfford = false;
          return `<span class="cost-pill ${ok ? 'ok' : 'missing'}">${W.ITEMS[k].name}: ${have}/${qty}</span>`;
        })
        .join('');

      const fireBadge = r.requiresCampfire
        ? `<span class="cost-pill ${nearFire ? 'ok' : 'missing'}">Api Unggun</span>`
        : '';

      const card = document.createElement('div');
      card.className = 'recipe-card';
      card.innerHTML = `
        <div class="recipe-icon">${ITEM_ICONS[r.output.item] || ''}</div>
        <div>
          <div class="recipe-name">${r.name}${r.output.qty > 1 ? ` ×${r.output.qty}` : ''}</div>
          <div class="recipe-desc">${r.desc}</div>
          <div class="recipe-costs">${costHtml}${fireBadge}</div>
        </div>
        <button class="craft-btn" ${canAfford ? '' : 'disabled'}>${ownedUnique ? 'Dimiliki' : 'Buat'}</button>
      `;
      card.querySelector('button').addEventListener('click', () => {
        sfx.unlock();
        doCraft(r.id);
      });
      ui.recipeList.appendChild(card);
    }
  }

  function renderShareModal() {
    const allies = [...remotePlayers.values()].filter((p) => p.alive);
    const nearFire = Boolean(isNearCampfire(localPlayer.x, localPlayer.y, 240));
    ui.shareBody.innerHTML = '';

    if (netMode !== 'online' || allies.length === 0) {
      ui.shareBody.innerHTML = `<p class="subtle">Belum ada pemain lain di room ini. Ajak teman masuk ke room <strong>${currentRoom}</strong>!</p>`;
      return;
    }

    if (!selectedShareTarget || !remotePlayers.has(selectedShareTarget)) {
      selectedShareTarget = allies[0].id;
    }

    const targetsRow = document.createElement('div');
    targetsRow.className = 'share-targets';
    for (const ally of allies) {
      const d = Math.round(dist(localPlayer.x, localPlayer.y, ally.x, ally.y));
      const chip = document.createElement('button');
      chip.className = 'target-chip' + (selectedShareTarget === ally.id ? ' active' : '');
      chip.textContent = `${ally.name} (${d}px)`;
      chip.addEventListener('click', () => {
        selectedShareTarget = ally.id;
        renderShareModal();
      });
      targetsRow.appendChild(chip);
    }
    ui.shareBody.appendChild(targetsRow);

    if (!nearFire) {
      const warn = document.createElement('div');
      warn.className = 'cost-pill missing';
      warn.textContent = 'Dekati api unggun terlebih dahulu untuk berbagi item co-op!';
      ui.shareBody.appendChild(warn);
    }

    const target = remotePlayers.get(selectedShareTarget);
    const closeEnough = target && dist(localPlayer.x, localPlayer.y, target.x, target.y) <= 220;

    for (const id of W.SHAREABLE_ITEMS) {
      const count = localPlayer.inv[id] || 0;
      if (count <= 0) continue;
      const card = document.createElement('div');
      card.className = 'share-card';
      card.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;">
          <div class="recipe-icon">${ITEM_ICONS[id]}</div>
          <div>
            <div class="recipe-name">${W.ITEMS[id].name}</div>
            <div class="recipe-desc">Dimiliki: ${count}</div>
          </div>
        </div>
        <button class="craft-btn" ${nearFire && closeEnough ? '' : 'disabled'}>Beri 1</button>
      `;
      card.querySelector('button').addEventListener('click', () => {
        if (socket) {
          socket.emit('shareItem', { targetId: selectedShareTarget, item: id, qty: 1 });
          setTimeout(renderShareModal, 120);
        }
      });
      ui.shareBody.appendChild(card);
    }
  }

  function toggleCraftModal(force) {
    const show = force !== undefined ? force : ui.craftOverlay.classList.contains('hidden');
    ui.craftOverlay.classList.toggle('hidden', !show);
    if (show) {
      ui.shareOverlay.classList.add('hidden');
      renderCraftModal();
    }
  }

  function toggleShareModal(force) {
    if (netMode !== 'online') return;
    const show = force !== undefined ? force : ui.shareOverlay.classList.contains('hidden');
    ui.shareOverlay.classList.toggle('hidden', !show);
    if (show) {
      ui.craftOverlay.classList.add('hidden');
      renderShareModal();
    }
  }

  /* ==================== ACTIONS (ONLINE & OFFLINE) ==================== */
  function triggerPrimaryAction() {
    if (screenMode !== 'playing' || !localPlayer.alive) return;
    const item = localPlayer.selectedItem;
    const def = W.ITEMS[item];

    if (def.hunger && (localPlayer.inv[item] || 0) > 0) {
      doEat(item);
      return;
    }
    if (def.placeable && (localPlayer.inv[item] || 0) > 0) {
      const tx = localPlayer.x + Math.cos(localPlayer.angle) * 58;
      const ty = localPlayer.y + Math.sin(localPlayer.angle) * 58;
      doPlace(item, tx, ty);
      return;
    }
    doAttackOrGather();
  }

  function doEat(item) {
    if (netMode === 'online' && socket) {
      socket.emit('playerAction', { type: 'eat', item });
      return;
    }
    const def = W.ITEMS[item];
    if ((localPlayer.inv[item] || 0) <= 0) return;
    localPlayer.inv[item] -= 1;
    localPlayer.hunger = clamp(localPlayer.hunger + def.hunger, 0, 100);
    localPlayer.hp = clamp(localPlayer.hp + def.hp, 0, localPlayer.maxHp);
    sfx.eat();
    addFloatingText(localPlayer.x, localPlayer.y - 24, `+${def.hunger} Lapar`, '#ffd089');
    spawnBurst(localPlayer.x, localPlayer.y - 10, '#8df0c4', 6, 55, 3, 0.4, 20);
    buildHotbar();
  }

  function doPlace(item, x, y) {
    if (netMode === 'online' && socket) {
      socket.emit('playerAction', { type: 'place', item, x, y });
      return;
    }
    if ((localPlayer.inv[item] || 0) <= 0) return;
    if (W.isWaterTile(W.getTileAt(world, x, y))) {
      showToast('Tidak bisa membangun di atas air!');
      return;
    }
    const radius = item === 'campfire' ? 16 : 20;
    for (const obj of objectsById.values()) {
      if (W.isSolidObject(obj) && dist(x, y, obj.x, obj.y) < obj.radius + radius + 4) {
        showToast('Lokasi terhalang objek lain.');
        return;
      }
    }
    localPlayer.inv[item] -= 1;
    const newObj = {
      id: world.nextObjId++,
      type: item === 'campfire' ? W.OBJ_TYPE.CAMPFIRE : W.OBJ_TYPE.WALL,
      x,
      y,
      radius,
      hp: item === 'campfire' ? 120 : 140,
      maxHp: item === 'campfire' ? 120 : 140,
      fuel: item === 'campfire' ? 100 : undefined,
      isPlaced: true,
    };
    objectsById.set(newObj.id, newObj);
    localPlayer.score += 20;
    sfx.place();
    spawnBurst(x, y, item === 'campfire' ? '#ff9d3b' : '#b8854f', 10, 80, 4, 0.45, 90);
    buildHotbar();
    saveSoloProgress(false);
  }

  function doCraft(recipeId) {
    if (netMode === 'online' && socket) {
      socket.emit('playerAction', { type: 'craft', recipeId });
      setTimeout(renderCraftModal, 140);
      return;
    }
    const r = W.RECIPES.find((rec) => rec.id === recipeId);
    if (!r) return;
    if (r.unique && (localPlayer.inv[r.output.item] || 0) >= 1) return;
    if (r.requiresCampfire && !isNearCampfire(localPlayer.x, localPlayer.y)) return;
    for (const [k, qty] of Object.entries(r.costs)) {
      if ((localPlayer.inv[k] || 0) < qty) return;
    }
    for (const [k, qty] of Object.entries(r.costs)) {
      localPlayer.inv[k] -= qty;
    }
    localPlayer.inv[r.output.item] = (localPlayer.inv[r.output.item] || 0) + r.output.qty;
    localPlayer.score += 25;
    sfx.craft();
    addFloatingText(localPlayer.x, localPlayer.y - 26, `+${r.output.qty} ${W.ITEMS[r.output.item].name}`, '#ffe28d');
    buildHotbar();
    renderCraftModal();
    saveSoloProgress(false);
  }

  function doAttackOrGather() {
    if (localPlayer.actionCooldown > 0) return;
    const def = W.ITEMS[localPlayer.selectedItem] || W.ITEMS.hand;
    localPlayer.actionCooldown = def.cooldown || 0.36;

    if (netMode === 'online' && socket) {
      socket.emit('playerAction', { type: 'attack', angle: localPlayer.angle });
      return;
    }

    // Local Solo Execution
    localPlayer.stamina = Math.max(0, localPlayer.stamina - 4);
    swingArcs.push({
      x: localPlayer.x,
      y: localPlayer.y,
      angle: localPlayer.angle,
      item: localPlayer.selectedItem,
      t: 0,
      maxT: 0.2,
    });
    sfx.swing();

    const reach = def.range || 62;
    const hitX = localPlayer.x + Math.cos(localPlayer.angle) * (reach * 0.58);
    const hitY = localPlayer.y + Math.sin(localPlayer.angle) * (reach * 0.58);

    // 1) Entities
    let hitEnt = null;
    let bestD = Infinity;
    for (const e of entities.values()) {
      const d = dist(hitX, hitY, e.x, e.y);
      if (d <= e.radius + reach * 0.52 && d < bestD) {
        bestD = d;
        hitEnt = e;
      }
    }
    if (hitEnt) {
      const dmg = def.damage || 10;
      hitEnt.hp -= dmg;
      hitEnt.hitFlash = 0.22;
      const kbA = Math.atan2(hitEnt.y - localPlayer.y, hitEnt.x - localPlayer.x);
      hitEnt.vx += Math.cos(kbA) * 280;
      hitEnt.vy += Math.sin(kbA) * 280;
      if (hitEnt.hostile) hitEnt.state = 'CHASE';
      else { hitEnt.state = 'FLEE'; hitEnt.stateTimer = 2.6; }

      sfx.hit();
      cam.shake = Math.max(cam.shake, 5.5);
      spawnBurst(hitEnt.x, hitEnt.y, '#e64242', 9, 130, 3.8, 0.42, 160);
      addFloatingText(hitEnt.x, hitEnt.y - 18, `-${dmg}`, '#ff8080');

      if (hitEnt.hp <= 0) {
        entities.delete(hitEnt.id);
        localPlayer.inv.meat += hitEnt.meat;
        localPlayer.kills += 1;
        localPlayer.gathered += hitEnt.meat;
        localPlayer.score += hitEnt.score;
        addFloatingText(hitEnt.x, hitEnt.y - 34, `+${hitEnt.meat} Daging`, '#ffb8a0');
        buildHotbar();
      }
      return;
    }

    // 2) World objects
    let targetObj = null;
    let bestObjD = Infinity;
    for (const obj of objectsById.values()) {
      if (obj.type === W.OBJ_TYPE.CAMPFIRE) continue;
      const d = dist(hitX, hitY, obj.x, obj.y);
      if (d <= obj.radius + reach * 0.56 && d < bestObjD) {
        bestObjD = d;
        targetObj = obj;
      }
    }
    if (!targetObj) return;

    objShakes.set(targetObj.id, 0.18);
    if (targetObj.type === W.OBJ_TYPE.BUSH) {
      if (targetObj.berries > 0) {
        targetObj.berries -= 1;
        targetObj.regrowTimer = 42;
        localPlayer.inv.berry += 1;
        localPlayer.gathered += 1;
        localPlayer.score += 8;
        sfx.pick();
        spawnBurst(targetObj.x, targetObj.y - 6, '#f04a64', 6, 85, 3, 0.4, 120);
        spawnBurst(targetObj.x, targetObj.y - 6, '#4cb848', 4, 70, 3.5, 0.45, 90);
        addFloatingText(targetObj.x, targetObj.y - 22, '+1 Beri', '#ff9db0');
        buildHotbar();
      } else {
        showToast('Semak beri ini sedang tumbuh kembali.');
      }
      return;
    }

    const isRock = targetObj.type === W.OBJ_TYPE.ROCK;
    const isTree = targetObj.type === W.OBJ_TYPE.TREE || targetObj.type === W.OBJ_TYPE.PINE;
    const power = isRock ? (def.minePower || 8) : (def.chopPower || 12);
    targetObj.hp -= power;

    if (isRock) {
      sfx.mine();
      spawnBurst(targetObj.x, targetObj.y - 8, '#ffe79e', 6, 155, 2.6, 0.3, 180);
      spawnBurst(targetObj.x, targetObj.y - 8, '#b0bac6', 5, 110, 3.5, 0.42, 200);
    } else {
      sfx.chop();
      spawnBurst(targetObj.x, targetObj.y - 8, '#b0733d', 7, 115, 3.6, 0.44, 190);
      spawnBurst(targetObj.x, targetObj.y - 16, '#56a64c', 4, 90, 3.2, 0.5, 70);
    }
    cam.shake = Math.max(cam.shake, 3.4);

    if (targetObj.hp <= 0) {
      objectsById.delete(targetObj.id);
      if (isTree) {
        localPlayer.inv.wood += 3;
        localPlayer.gathered += 3;
        localPlayer.score += 18;
        addFloatingText(targetObj.x, targetObj.y - 24, '+3 Kayu', '#f4c77b');
        spawnBurst(targetObj.x, targetObj.y - 12, '#8b5a2b', 12, 130, 4.5, 0.55, 210);
      } else if (isRock) {
        localPlayer.inv.stone += 3;
        localPlayer.gathered += 3;
        localPlayer.score += 22;
        addFloatingText(targetObj.x, targetObj.y - 24, '+3 Batu', '#d4dce6');
        spawnBurst(targetObj.x, targetObj.y - 10, '#9aa5b1', 12, 135, 4.5, 0.55, 220);
      } else if (targetObj.type === W.OBJ_TYPE.WALL) {
        localPlayer.inv.wood += 1;
      }
      buildHotbar();
    }
  }

  /* ==================== OFFLINE SOLO AI & SURVIVAL ==================== */
  function spawnSoloEntity(kind, nearX, nearY) {
    let x = 0;
    let y = 0;
    let found = false;
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = nearX != null ? 360 + Math.random() * 240 : 240 + Math.random() * 1400;
      const tx = clamp((nearX ?? world.spawnX) + Math.cos(a) * d, 180, W.WORLD_PX - 180);
      const ty = clamp((nearY ?? world.spawnY) + Math.sin(a) * d, 180, W.WORLD_PX - 180);
      if (!W.isWaterTile(W.getTileAt(world, tx, ty))) {
        x = tx;
        y = ty;
        found = true;
        break;
      }
    }
    if (!found) return;
    const stats = {
      rabbit: { hp: 28, speed: 122, radius: 11, detect: 155, damage: 0, hostile: false, meat: 1, score: 15 },
      deer: { hp: 56, speed: 108, radius: 16, detect: 180, damage: 0, hostile: false, meat: 3, score: 35 },
      wolf: { hp: 68, speed: 124, radius: 15, detect: 280, damage: 11, hostile: true, meat: 2, score: 65 },
      zombie: { hp: 96, speed: 84, radius: 15, detect: 320, damage: 15, hostile: true, meat: 1, score: 80 },
    }[kind];
    const id = nextLocalEntityId++;
    entities.set(id, {
      id,
      kind,
      x,
      y,
      tx: x,
      ty: y,
      vx: 0,
      vy: 0,
      angle: Math.random() * Math.PI * 2,
      hp: stats.hp,
      maxHp: stats.hp,
      speed: stats.speed,
      radius: stats.radius,
      detect: stats.detect,
      damage: stats.damage,
      hostile: stats.hostile,
      meat: stats.meat,
      score: stats.score,
      state: 'IDLE',
      stateTimer: 1 + Math.random() * 2.5,
      attackCooldown: 0,
      targetAngle: Math.random() * Math.PI * 2,
      hitFlash: 0,
    });
  }

  function updateSoloSimulation(dt) {
    // Day/Night
    timeOfDay += dt / W.DAY_DURATION;
    if (timeOfDay >= 1) {
      timeOfDay -= 1;
      day += 1;
      showToast(`Hari ${day} dimulai!`);
      saveSoloProgress(false);
    }
    const phase = W.getDayPhase(timeOfDay);
    if (phase.isNight && !wasNight) showToast('Malam tiba! Nyalakan atau dekati api unggun.');
    else if (!phase.isNight && wasNight) showToast('Matahari terbit. Bahaya malam mereda.');
    wasNight = phase.isNight;

    // Regrow berries
    localRegrowTimer += dt;
    if (localRegrowTimer >= 1) {
      const step = localRegrowTimer;
      localRegrowTimer = 0;
      for (const obj of objectsById.values()) {
        if (obj.type === W.OBJ_TYPE.BUSH && obj.berries < obj.maxBerries) {
          obj.regrowTimer -= step;
          if (obj.regrowTimer <= 0) {
            obj.berries += 1;
            obj.regrowTimer = 42;
          }
        }
      }
    }

    // Player stats
    const nearFire = Boolean(isNearCampfire(localPlayer.x, localPlayer.y));
    localPlayer.warm = nearFire || !phase.isNight;
    localPlayer.hunger = clamp(localPlayer.hunger - (localPlayer.sprinting ? 1.5 : 0.72) * dt, 0, 100);
    if (localPlayer.moving && localPlayer.sprinting) {
      localPlayer.stamina = clamp(localPlayer.stamina - 22 * dt, 0, 100);
    } else {
      localPlayer.stamina = clamp(localPlayer.stamina + (localPlayer.moving ? 10 : 18) * dt, 0, 100);
    }

    if (localPlayer.hunger <= 0) {
      localPlayer.hp -= 3.6 * dt;
      if (localPlayer.hp <= 0) localPlayer.deathReason = 'Kelaparan di tengah alam liar.';
    } else if (!localPlayer.warm && phase.isNight) {
      localPlayer.hp -= 2.1 * dt;
      if (localPlayer.hp <= 0) localPlayer.deathReason = 'Kedinginan di malam hari tanpa api unggun.';
    } else if (localPlayer.hunger >= 60 && localPlayer.hp < localPlayer.maxHp) {
      localPlayer.hp = clamp(localPlayer.hp + (nearFire ? 2.6 : 0.8) * dt, 0, localPlayer.maxHp);
    }

    if (localPlayer.hp <= 0 && localPlayer.alive) {
      triggerGameOver(localPlayer.deathReason || 'Tumbang di alam liar.');
      return;
    }

    // Spawn creatures
    localSpawnTimer += dt;
    if (localSpawnTimer >= 3) {
      localSpawnTimer = 0;
      let r = 0, d = 0, wf = 0, z = 0;
      for (const e of entities.values()) {
        if (e.kind === 'rabbit') r++;
        else if (e.kind === 'deer') d++;
        else if (e.kind === 'wolf') wf++;
        else if (e.kind === 'zombie') z++;
      }
      if (r < 14) spawnSoloEntity('rabbit');
      if (d < 8) spawnSoloEntity('deer');
      if (phase.isNight) {
        if (wf < 5) spawnSoloEntity('wolf', localPlayer.x, localPlayer.y);
        if (z < 4) spawnSoloEntity('zombie', localPlayer.x, localPlayer.y);
      } else if (z > 0) {
        for (const [id, e] of entities) {
          if (e.kind === 'zombie') {
            spawnBurst(e.x, e.y, '#9be880', 7, 70, 3.5, 0.5, 20);
            entities.delete(id);
          }
        }
      }
    }

    // Entity AI
    for (const e of entities.values()) {
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.attackCooldown > 0) e.attackCooldown -= dt;

      const pd = dist(e.x, e.y, localPlayer.x, localPlayer.y);
      const detect = e.hostile && phase.isNight ? e.detect * 1.25 : e.detect;
      let spd = 0;

      if (!e.hostile) {
        if (pd < detect) {
          e.state = 'FLEE';
          e.targetAngle = Math.atan2(e.y - localPlayer.y, e.x - localPlayer.x);
          e.stateTimer = 1.4;
        } else if (e.state === 'FLEE') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) e.state = 'IDLE';
        } else {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            e.state = Math.random() < 0.55 ? 'PATROL' : 'IDLE';
            e.targetAngle = Math.random() * Math.PI * 2;
            e.stateTimer = 1.6 + Math.random() * 2.8;
          }
        }
        if (e.state === 'FLEE') spd = e.speed;
        else if (e.state === 'PATROL') spd = e.speed * 0.42;
      } else {
        if (pd <= e.radius + 26) {
          e.state = 'ATTACK';
          e.targetAngle = Math.atan2(localPlayer.y - e.y, localPlayer.x - e.x);
          if (e.attackCooldown <= 0) {
            e.attackCooldown = e.kind === 'wolf' ? 1.05 : 1.3;
            if (localPlayer.invuln <= 0) {
              localPlayer.hp -= e.damage;
              localPlayer.invuln = 0.55;
              localPlayer.hitFlash = 0.25;
              localPlayer.deathReason = e.kind === 'wolf' ? 'Diserang serigala liar.' : 'Dikalahkan zombie malam.';
              sfx.hurt();
              cam.shake = Math.max(cam.shake, 7);
              spawnBurst(localPlayer.x, localPlayer.y, '#ef5b5b', 8, 120, 3.6, 0.4, 150);
              addFloatingText(localPlayer.x, localPlayer.y - 24, `-${e.damage}`, '#ff6b6b');
            }
          }
        } else if (pd < detect) {
          e.state = 'CHASE';
          e.targetAngle = Math.atan2(localPlayer.y - e.y, localPlayer.x - e.x);
          spd = e.speed * (phase.isNight ? 1.06 : 0.85);
        } else {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            e.state = Math.random() < 0.65 ? 'PATROL' : 'IDLE';
            e.targetAngle = Math.random() * Math.PI * 2;
            e.stateTimer = 1.5 + Math.random() * 2.5;
          }
          if (e.state === 'PATROL') spd = e.speed * 0.45;
        }
      }

      if (spd > 0) {
        e.angle = e.targetAngle;
        e.vx += Math.cos(e.angle) * spd * dt * 6;
        e.vy += Math.sin(e.angle) * spd * dt * 6;
      }
      const drag = Math.pow(0.06, dt);
      e.vx *= drag;
      e.vy *= drag;
      const res = resolveWorldCollision(e.x + e.vx * dt, e.y + e.vy * dt, e.radius, e.x, e.y);
      e.x = res.x;
      e.y = res.y;
    }

    autosaveTimer += dt;
    if (autosaveTimer >= 15) {
      autosaveTimer = 0;
      saveSoloProgress(false);
    }
  }

  function triggerGameOver(reason) {
    localPlayer.alive = false;
    screenMode = 'gameover';
    sfx.gameOver();
    ui.deathReason.textContent = reason || 'Kamu gagal bertahan hidup.';
    ui.gameOverStats.innerHTML = `
      <div class="summary-box"><strong>Hari ${day}</strong><span>Bertahan Hidup</span></div>
      <div class="summary-box"><strong>${localPlayer.kills}</strong><span>Makhluk Dikalahkan</span></div>
      <div class="summary-box"><strong>${localPlayer.gathered}</strong><span>Resource Terkumpul</span></div>
      <div class="summary-box"><strong>${localPlayer.score}</strong><span>Skor Akhir</span></div>
    `;
    ui.craftOverlay.classList.add('hidden');
    ui.shareOverlay.classList.add('hidden');
    ui.pauseMenu.classList.add('hidden');
    ui.gameOverMenu.classList.remove('hidden');
  }

  /* ==================== START MODES ==================== */
  function enterPlayingUI() {
    screenMode = 'playing';
    ui.mainMenu.classList.add('hidden');
    ui.pauseMenu.classList.add('hidden');
    ui.gameOverMenu.classList.add('hidden');
    ui.hud.classList.remove('hidden');
    if (ui.touchControls) {
      ui.touchControls.classList.toggle('hidden', !touchState.isTouch);
    }
    ui.chatBox.classList.toggle('hidden', netMode !== 'online');
    ui.btnShare.classList.toggle('hidden', netMode !== 'online');
    ui.netBadge.className = 'net-badge ' + (netMode === 'online' ? 'online' : 'offline');
    ui.netBadge.textContent = netMode === 'online' ? `Room: ${currentRoom}` : 'Solo Offline';
    buildHotbar();
  }

  function startSoloNew() {
    sfx.unlock();
    disconnectSocket();
    netMode = 'offline';
    const seed = Math.floor(Math.random() * 900000) + 100000;
    loadWorldFromSeed(seed);
    day = 1;
    timeOfDay = 0.14;
    wasNight = false;
    const name = ui.inputPlayerName.value.trim() || 'Penjelajah';
    saveProfile();
    localPlayer = createLocalPlayer(name, '#f4b956');
    localPlayer.x = world.spawnX;
    localPlayer.y = world.spawnY;
    remotePlayers.clear();
    entities.clear();
    particles.length = 0;
    floatingTexts.length = 0;
    for (let i = 0; i < 14; i++) spawnSoloEntity('rabbit');
    for (let i = 0; i < 9; i++) spawnSoloEntity('deer');
    cam.x = localPlayer.x;
    cam.y = localPlayer.y;
    enterPlayingUI();
    showToast('Selamat bertahan hidup! Tebang pohon & petik beri.');
    saveSoloProgress(false);
  }

  function startSoloContinue() {
    const save = readSoloSave();
    if (!save) return;
    sfx.unlock();
    disconnectSocket();
    netMode = 'offline';
    loadWorldFromSeed(save.seed, save.removedIds || [], save.addedObjs || [], save.bushUpdates || []);
    day = save.day || 1;
    timeOfDay = save.timeOfDay ?? 0.14;
    wasNight = W.getDayPhase(timeOfDay).isNight;
    localPlayer = createLocalPlayer(save.player.name || 'Penjelajah', '#f4b956');
    Object.assign(localPlayer, {
      x: save.player.x,
      y: save.player.y,
      hp: save.player.hp,
      hunger: save.player.hunger,
      stamina: save.player.stamina,
      inv: { ...defaultInv(), ...(save.player.inv || {}) },
      score: save.player.score || 0,
      kills: save.player.kills || 0,
      gathered: save.player.gathered || 0,
      selectedItem: save.player.selectedItem || 'hand',
    });
    remotePlayers.clear();
    entities.clear();
    particles.length = 0;
    floatingTexts.length = 0;
    for (let i = 0; i < 12; i++) spawnSoloEntity('rabbit');
    for (let i = 0; i < 7; i++) spawnSoloEntity('deer');
    cam.x = localPlayer.x;
    cam.y = localPlayer.y;
    enterPlayingUI();
    showToast(`Melanjutkan Hari ${day}`);
  }

  function disconnectSocket() {
    if (socket) {
      socket.disconnect();
      socket = null;
    }
    remotePlayers.clear();
  }

  function joinMultiplayer() {
    sfx.unlock();
    if (typeof window.io !== 'function') {
      ui.lobbyStatus.textContent = 'Server Socket.io tidak terdeteksi. Jalankan "node server.js" lalu buka http://localhost:3000';
      return;
    }
    saveProfile();
    const name = ui.inputPlayerName.value.trim() || 'Penjelajah';
    const room = ui.inputRoomCode.value.trim() || 'rimba-1';
    ui.lobbyStatus.style.color = '#ffe08a';
    ui.lobbyStatus.textContent = 'Menghubungkan ke server...';
    ui.btnJoinServer.disabled = true;

    disconnectSocket();
    const customUrl = ui.inputServerUrl ? ui.inputServerUrl.value.trim().replace(/\/+$/, '') : '';
    const isFileOrApp = location.protocol === 'file:' || location.hostname === 'localhost' && !location.port;
    if (!customUrl && isFileOrApp) {
      ui.lobbyStatus.style.color = '#ffb8b8';
      ui.lobbyStatus.textContent = 'Isi URL Server multiplayer (misal https://...) atau pilih Mulai Baru (Solo).';
      ui.btnJoinServer.disabled = false;
      return;
    }
    socket = customUrl
      ? window.io(customUrl, { timeout: 6000, reconnectionAttempts: 3 })
      : window.io({ timeout: 6000, reconnectionAttempts: 3 });

    socket.on('connect', () => {
      socket.emit('joinRoom', { name, room });
    });

    socket.on('connect_error', () => {
      ui.lobbyStatus.style.color = '#ffb8b8';
      ui.lobbyStatus.textContent = 'Gagal terhubung ke server. Pastikan server Node.js aktif.';
      ui.btnJoinServer.disabled = false;
      disconnectSocket();
    });

    socket.on('roomJoined', (data) => {
      netMode = 'online';
      selfId = data.selfId;
      currentRoom = data.room;
      day = data.day;
      timeOfDay = data.timeOfDay;
      wasNight = W.getDayPhase(timeOfDay).isNight;
      loadWorldFromSeed(data.seed, data.removedObjIds, data.addedObjects, data.updatedBushes);

      entities.clear();
      for (const e of data.entities) {
        entities.set(e.id, { ...e, tx: e.x, ty: e.y, tAngle: e.angle });
      }
      remotePlayers.clear();
      for (const p of data.players) {
        if (p.id === selfId) {
          localPlayer = createLocalPlayer(p.name, p.color);
          Object.assign(localPlayer, p);
          localPlayer.walkPhase = 0;
        } else {
          remotePlayers.set(p.id, { ...p, tx: p.x, ty: p.y, tAngle: p.angle, walkPhase: 0 });
        }
      }

      ui.chatMessages.innerHTML = '';
      ui.chatRoomTag.textContent = currentRoom;
      for (const m of data.chatHistory || []) appendChatMessage(m);

      cam.x = localPlayer.x;
      cam.y = localPlayer.y;
      ui.btnJoinServer.disabled = false;
      ui.lobbyStatus.textContent = '';
      enterPlayingUI();
      showToast(`Terhubung ke room "${currentRoom}"!`);
    });

    socket.on('playerJoined', (p) => {
      if (p.id === selfId) return;
      remotePlayers.set(p.id, { ...p, tx: p.x, ty: p.y, tAngle: p.angle, walkPhase: 0 });
      showToast(`${p.name} bergabung!`);
    });

    socket.on('playerLeft', ({ id }) => {
      const rp = remotePlayers.get(id);
      if (rp) showToast(`${rp.name} keluar.`);
      remotePlayers.delete(id);
    });

    socket.on('stateSnapshot', (snap) => {
      day = snap.day;
      timeOfDay = snap.timeOfDay;

      const aliveIds = new Set();
      for (const sp of snap.players) {
        aliveIds.add(sp.id);
        if (sp.id === selfId) {
          const prevInvStr = JSON.stringify(localPlayer.inv);
          localPlayer.hp = sp.hp;
          localPlayer.maxHp = sp.maxHp;
          localPlayer.hunger = sp.hunger;
          localPlayer.stamina = sp.stamina;
          localPlayer.warm = sp.warm;
          localPlayer.alive = sp.alive;
          localPlayer.score = sp.score;
          localPlayer.kills = sp.kills;
          localPlayer.gathered = sp.gathered;
          localPlayer.deathReason = sp.deathReason;
          localPlayer.inv = sp.inv;
          if (sp.hitFlash) localPlayer.hitFlash = 0.16;
          if (prevInvStr !== JSON.stringify(sp.inv)) buildHotbar();
        } else {
          const cur = remotePlayers.get(sp.id);
          if (cur) {
            cur.tx = sp.x;
            cur.ty = sp.y;
            cur.tAngle = sp.angle;
            cur.moving = sp.moving;
            cur.sprinting = sp.sprinting;
            cur.selectedItem = sp.selectedItem;
            cur.hp = sp.hp;
            cur.maxHp = sp.maxHp;
            cur.alive = sp.alive;
            cur.hitFlash = sp.hitFlash ? 0.16 : cur.hitFlash;
          } else {
            remotePlayers.set(sp.id, { ...sp, tx: sp.x, ty: sp.y, tAngle: sp.angle, walkPhase: 0 });
          }
        }
      }
      for (const id of remotePlayers.keys()) {
        if (!aliveIds.has(id)) remotePlayers.delete(id);
      }

      const entIds = new Set();
      for (const se of snap.entities) {
        entIds.add(se.id);
        const cur = entities.get(se.id);
        if (cur) {
          cur.tx = se.x;
          cur.ty = se.y;
          cur.tAngle = se.angle;
          cur.hp = se.hp;
          cur.maxHp = se.maxHp;
          cur.state = se.state;
          if (se.hitFlash) cur.hitFlash = 0.18;
        } else {
          entities.set(se.id, { ...se, tx: se.x, ty: se.y, tAngle: se.angle });
        }
      }
      for (const id of entities.keys()) {
        if (!entIds.has(id)) entities.delete(id);
      }
    });

    socket.on('objectAdded', (obj) => {
      objectsById.set(obj.id, obj);
    });

    socket.on('objectRemoved', ({ id }) => {
      objectsById.delete(id);
    });

    socket.on('objectUpdated', ({ id, berries }) => {
      const o = objectsById.get(id);
      if (o && berries !== undefined) o.berries = berries;
    });

    socket.on('worldEvent', (ev) => {
      const isMe = ev.playerId === selfId;
      if (ev.type === 'swing') {
        swingArcs.push({ x: ev.x, y: ev.y, angle: ev.angle, item: ev.item, t: 0, maxT: 0.2 });
        if (isMe || dist(ev.x, ev.y, localPlayer.x, localPlayer.y) < 380) sfx.swing();
      } else if (ev.type === 'gather') {
        if (ev.objId) objShakes.set(ev.objId, 0.18);
        if (ev.kind === 'berry') {
          if (isMe) sfx.pick();
          spawnBurst(ev.x, ev.y - 6, '#f04a64', 6, 85, 3, 0.4, 120);
          if (ev.text && isMe) addFloatingText(ev.x, ev.y - 22, ev.text, '#ff9db0');
        } else if (ev.kind === 'rock') {
          if (dist(ev.x, ev.y, localPlayer.x, localPlayer.y) < 420) sfx.mine();
          spawnBurst(ev.x, ev.y - 8, '#ffe79e', 6, 150, 2.6, 0.3, 180);
          spawnBurst(ev.x, ev.y - 8, '#b0bac6', 5, 110, 3.5, 0.42, 200);
          if (isMe) cam.shake = Math.max(cam.shake, 3.2);
        } else if (ev.kind === 'wood') {
          if (dist(ev.x, ev.y, localPlayer.x, localPlayer.y) < 420) sfx.chop();
          spawnBurst(ev.x, ev.y - 8, '#b0733d', 7, 115, 3.6, 0.44, 190);
          if (isMe) cam.shake = Math.max(cam.shake, 3.2);
        }
      } else if (ev.type === 'hitEntity') {
        if (dist(ev.x, ev.y, localPlayer.x, localPlayer.y) < 420) sfx.hit();
        spawnBurst(ev.x, ev.y, '#e64242', ev.killed ? 14 : 8, 130, 3.6, 0.45, 160);
        if (ev.dmg > 0) addFloatingText(ev.x, ev.y - 18, `-${ev.dmg}`, '#ff8080');
        if (isMe) cam.shake = Math.max(cam.shake, 5.5);
      } else if (ev.type === 'playerHit') {
        spawnBurst(ev.x, ev.y, '#ef5b5b', 8, 120, 3.6, 0.4, 150);
        addFloatingText(ev.x, ev.y - 24, `-${ev.dmg}`, '#ff6b6b');
        if (isMe) {
          sfx.hurt();
          cam.shake = Math.max(cam.shake, 7.5);
        }
      } else if (ev.type === 'loot' && isMe) {
        addFloatingText(ev.x, ev.y - 30, ev.text, ev.color || '#ffe5a3');
      } else if (ev.type === 'place') {
        if (dist(ev.x, ev.y, localPlayer.x, localPlayer.y) < 420) sfx.place();
        spawnBurst(ev.x, ev.y, ev.kind === 'campfire' ? '#ff9d3b' : '#b8854f', 10, 80, 4, 0.45, 90);
      } else if (ev.type === 'craft' && isMe) {
        sfx.craft();
        addFloatingText(ev.x, ev.y - 26, ev.text, '#ffe28d');
      } else if (ev.type === 'eat' && isMe) {
        sfx.eat();
        addFloatingText(ev.x, ev.y - 24, ev.text, '#ffd089');
      } else if (ev.type === 'share') {
        sfx.share();
        spawnBurst(ev.toX, ev.toY - 10, '#ffcb6b', 12, 95, 3.5, 0.55, 20);
        addFloatingText(ev.toX, ev.toY - 26, ev.text, '#8df0c4');
      }
    });

    socket.on('playerDied', ({ id, reason }) => {
      if (id === selfId) triggerGameOver(reason);
    });

    socket.on('chatMessage', appendChatMessage);
    socket.on('toast', ({ text }) => showToast(text));
    socket.on('disconnect', () => {
      if (netMode === 'online' && screenMode !== 'menu') {
        showToast('Koneksi server terputus.');
      }
    });
  }

  /* ==================== INPUT EVENTS ==================== */
  function resizeCanvas() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    canvas.style.width = viewW + 'px';
    canvas.style.height = viewH + 'px';
    lightCanvas.width = Math.max(1, Math.floor(viewW * 0.5));
    lightCanvas.height = Math.max(1, Math.floor(viewH * 0.5));
  }
  window.addEventListener('resize', resizeCanvas);

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (chatFocused) {
      if (code === 'Escape') {
        ui.chatInput.blur();
      }
      return;
    }

    if (screenMode === 'playing' && code === 'Enter' && netMode === 'online') {
      e.preventDefault();
      ui.chatInput.focus();
      return;
    }

    if (code === 'Escape') {
      if (!ui.craftOverlay.classList.contains('hidden')) {
        toggleCraftModal(false);
        return;
      }
      if (!ui.shareOverlay.classList.contains('hidden')) {
        toggleShareModal(false);
        return;
      }
      if (screenMode === 'playing') {
        screenMode = 'paused';
        ui.pauseMeta.textContent = `Hari ${day} • ${netMode === 'online' ? `Room ${currentRoom}` : 'Solo Offline'}`;
        ui.pauseMenu.classList.remove('hidden');
      } else if (screenMode === 'paused') {
        screenMode = 'playing';
        ui.pauseMenu.classList.add('hidden');
      }
      return;
    }

    if (screenMode !== 'playing') return;

    sfx.unlock();
    keys.add(code);

    if (code === 'KeyC') {
      toggleCraftModal();
    } else if (code === 'KeyG' && netMode === 'online') {
      toggleShareModal();
    } else if (code === 'KeyM') {
      toggleMute();
    } else if (code === 'KeyE' || code === 'Space') {
      e.preventDefault();
      triggerPrimaryAction();
    } else if (code.startsWith('Digit')) {
      const idx = code === 'Digit0' ? 9 : Number(code.slice(5)) - 1;
      if (idx >= 0 && idx < W.HOTBAR_ORDER.length) {
        selectSlot(W.HOTBAR_ORDER[idx]);
      }
    }
  });

  window.addEventListener('keyup', (e) => keys.delete(e.code));

  canvas.addEventListener('mousemove', (e) => {
    mouse.sx = e.clientX;
    mouse.sy = e.clientY;
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || screenMode !== 'playing') return;
    if (!ui.craftOverlay.classList.contains('hidden') || !ui.shareOverlay.classList.contains('hidden')) return;
    sfx.unlock();
    mouse.down = true;
    triggerPrimaryAction();
  });

  window.addEventListener('mouseup', () => { mouse.down = false; });

  // Mobile Touch Controls (virtual joystick + sprint + action)
  if (ui.joystickZone && ui.joystickKnob) {
    const maxR = 36;
    const resetJoy = () => {
      touchState.activeId = null;
      touchState.dx = 0;
      touchState.dy = 0;
      ui.joystickKnob.style.transform = 'translate(-50%, -50%)';
    };
    ui.joystickZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      sfx.unlock();
      const t = e.changedTouches[0];
      const rect = ui.joystickZone.getBoundingClientRect();
      touchState.activeId = t.identifier;
      touchState.originX = rect.left + rect.width / 2;
      touchState.originY = rect.top + rect.height / 2;
      touchState.isTouch = true;
    }, { passive: false });
    ui.joystickZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier !== touchState.activeId) continue;
        let dx = t.clientX - touchState.originX;
        let dy = t.clientY - touchState.originY;
        const d = Math.hypot(dx, dy);
        if (d > maxR) {
          dx = (dx / d) * maxR;
          dy = (dy / d) * maxR;
        }
        touchState.dx = dx / maxR;
        touchState.dy = dy / maxR;
        ui.joystickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      }
    }, { passive: false });
    ui.joystickZone.addEventListener('touchend', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === touchState.activeId) resetJoy();
      }
    });
    ui.joystickZone.addEventListener('touchcancel', resetJoy);
  }
  if (ui.btnTouchSprint) {
    ui.btnTouchSprint.addEventListener('touchstart', (e) => {
      e.preventDefault();
      touchState.sprint = !touchState.sprint;
      ui.btnTouchSprint.classList.toggle('active', touchState.sprint);
    }, { passive: false });
  }
  if (ui.btnTouchAction) {
    ui.btnTouchAction.addEventListener('touchstart', (e) => {
      e.preventDefault();
      sfx.unlock();
      touchState.actionHeld = true;
      ui.btnTouchAction.classList.add('active');
      triggerPrimaryAction();
    }, { passive: false });
    const endAction = () => {
      touchState.actionHeld = false;
      ui.btnTouchAction.classList.remove('active');
    };
    ui.btnTouchAction.addEventListener('touchend', endAction);
    ui.btnTouchAction.addEventListener('touchcancel', endAction);
  }

  ui.chatInput.addEventListener('focus', () => { chatFocused = true; keys.clear(); });
  ui.chatInput.addEventListener('blur', () => { chatFocused = false; });
  ui.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = ui.chatInput.value.trim();
    if (text && socket && netMode === 'online') {
      socket.emit('chatMessage', { text });
    }
    ui.chatInput.value = '';
    ui.chatInput.blur();
  });

  function toggleMute() {
    const m = sfx.toggleMute();
    ui.muteGlyph.textContent = m ? '🔇' : '🔊';
    ui.btnToggleMutePause.textContent = `Suara: ${m ? 'Mati' : 'Aktif'}`;
  }

  ui.btnMute.addEventListener('click', toggleMute);
  ui.btnToggleMutePause.addEventListener('click', toggleMute);
  ui.btnCraft.addEventListener('click', () => toggleCraftModal());
  ui.btnCloseCraft.addEventListener('click', () => toggleCraftModal(false));
  ui.btnShare.addEventListener('click', () => toggleShareModal());
  ui.btnCloseShare.addEventListener('click', () => toggleShareModal(false));
  ui.btnPause.addEventListener('click', () => {
    if (screenMode === 'playing') {
      screenMode = 'paused';
      ui.pauseMeta.textContent = `Hari ${day} • ${netMode === 'online' ? `Room ${currentRoom}` : 'Solo Offline'}`;
      ui.pauseMenu.classList.remove('hidden');
    }
  });
  ui.btnResume.addEventListener('click', () => {
    screenMode = 'playing';
    ui.pauseMenu.classList.add('hidden');
  });
  ui.btnSaveNow.addEventListener('click', () => {
    if (netMode === 'offline') saveSoloProgress(true);
    else showToast('Progres room dikelola otomatis oleh server.');
  });
  ui.btnRestartFromPause.addEventListener('click', () => {
    if (netMode === 'online' && socket) {
      socket.emit('respawn');
      screenMode = 'playing';
      ui.pauseMenu.classList.add('hidden');
    } else {
      startSoloNew();
    }
  });
  ui.btnMainMenuFromPause.addEventListener('click', returnToMainMenu);
  ui.btnMainMenuFromOver.addEventListener('click', returnToMainMenu);
  ui.btnRetry.addEventListener('click', () => {
    if (netMode === 'online' && socket) {
      socket.emit('respawn');
      localPlayer.alive = true;
      localPlayer.hp = 100;
      localPlayer.hunger = 100;
      localPlayer.stamina = 100;
      screenMode = 'playing';
      ui.gameOverMenu.classList.add('hidden');
    } else {
      startSoloNew();
    }
  });
  ui.btnNewGame.addEventListener('click', startSoloNew);
  ui.btnContinue.addEventListener('click', startSoloContinue);
  ui.btnJoinServer.addEventListener('click', joinMultiplayer);

  function returnToMainMenu() {
    if (netMode === 'offline') saveSoloProgress(false);
    disconnectSocket();
    netMode = 'offline';
    screenMode = 'menu';
    ui.hud.classList.add('hidden');
    ui.pauseMenu.classList.add('hidden');
    ui.gameOverMenu.classList.add('hidden');
    ui.craftOverlay.classList.add('hidden');
    ui.shareOverlay.classList.add('hidden');
    ui.mainMenu.classList.remove('hidden');
    refreshSaveButton();
  }

  /* ==================== UPDATE LOOP ==================== */
  function update(dt) {
    // Animate campfire smoke even on main menu
    smokeTimer += dt;
    if (smokeTimer >= 0.14) {
      smokeTimer = 0;
      for (const obj of objectsById.values()) {
        if (obj.type === W.OBJ_TYPE.CAMPFIRE && Math.abs(obj.x - cam.x) < viewW * 0.65 && Math.abs(obj.y - cam.y) < viewH * 0.65) {
          spawnSmoke(obj.x, obj.y);
        }
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.isSmoke) p.size += dt * 7;
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt;
      ft.y -= 32 * dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    for (let i = swingArcs.length - 1; i >= 0; i--) {
      const s = swingArcs[i];
      s.t += dt;
      if (s.t >= s.maxT) swingArcs.splice(i, 1);
    }

    for (const [id, t] of objShakes) {
      if (t - dt <= 0) objShakes.delete(id);
      else objShakes.set(id, t - dt);
    }

    if (screenMode === 'menu') {
      menuPanTime += dt * 0.22;
      cam.x = world.spawnX + Math.cos(menuPanTime) * 140;
      cam.y = world.spawnY + Math.sin(menuPanTime * 0.7) * 85;
      timeOfDay = 0.48 + Math.sin(menuPanTime * 0.25) * 0.08;
      return;
    }

    if (screenMode !== 'playing' && netMode !== 'online') return;

    // Local player movement & aiming
    if (screenMode === 'playing' && localPlayer.alive) {
      if (localPlayer.actionCooldown > 0) localPlayer.actionCooldown -= dt;
      if (localPlayer.hitFlash > 0) localPlayer.hitFlash -= dt;
      if (localPlayer.invuln > 0) localPlayer.invuln -= dt;

      let ix = 0;
      let iy = 0;
      if (!chatFocused && ui.craftOverlay.classList.contains('hidden') && ui.shareOverlay.classList.contains('hidden')) {
        if (keys.has('KeyW') || keys.has('ArrowUp')) iy -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) iy += 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
        if (Math.hypot(touchState.dx, touchState.dy) > 0.14) {
          ix += touchState.dx;
          iy += touchState.dy;
        }
      }

      const moving = ix !== 0 || iy !== 0;
      if (moving) {
        const len = Math.hypot(ix, iy);
        ix /= len;
        iy /= len;
      }

      const sprinting = moving && (keys.has('ShiftLeft') || keys.has('ShiftRight') || touchState.sprint) && localPlayer.stamina > 2;
      const moveSpeed = sprinting ? 235 : 158;
      localPlayer.moving = moving;
      localPlayer.sprinting = sprinting;

      if (moving) {
        const res = resolveWorldCollision(
          localPlayer.x + ix * moveSpeed * dt,
          localPlayer.y + iy * moveSpeed * dt,
          14,
          localPlayer.x,
          localPlayer.y
        );
        localPlayer.x = res.x;
        localPlayer.y = res.y;
        localPlayer.walkPhase += dt * (sprinting ? 14 : 9);

        footstepTimer -= dt;
        if (footstepTimer <= 0) {
          footstepTimer = sprinting ? 0.24 : 0.38;
          sfx.step(sprinting);
          if (sprinting) {
            spawnBurst(localPlayer.x, localPlayer.y + 10, 'rgba(218, 206, 178, 0.55)', 2, 35, 3.2, 0.35, 0);
          }
        }
      }

      mouse.wx = cam.x - viewW / 2 + mouse.sx;
      mouse.wy = cam.y - viewH / 2 + mouse.sy;
      if (touchState.isTouch && moving) {
        localPlayer.angle = Math.atan2(iy, ix);
      } else if (!touchState.isTouch) {
        localPlayer.angle = Math.atan2(mouse.wy - localPlayer.y, mouse.wx - localPlayer.x);
      }

      if ((mouse.down || touchState.actionHeld) && ui.craftOverlay.classList.contains('hidden') && ui.shareOverlay.classList.contains('hidden')) {
        triggerPrimaryAction();
      }
    }

    // Online interpolation & outbound sync
    if (netMode === 'online' && socket) {
      netSendTimer += dt;
      if (netSendTimer >= 0.05) {
        netSendTimer = 0;
        socket.emit('playerMove', {
          x: localPlayer.x,
          y: localPlayer.y,
          angle: localPlayer.angle,
          moving: localPlayer.moving,
          sprinting: localPlayer.sprinting,
          selectedItem: localPlayer.selectedItem,
        });
      }

      const k = Math.min(1, dt * 12);
      for (const rp of remotePlayers.values()) {
        rp.x = lerp(rp.x, rp.tx ?? rp.x, k);
        rp.y = lerp(rp.y, rp.ty ?? rp.y, k);
        rp.angle = lerpAngle(rp.angle, rp.tAngle ?? rp.angle, k);
        if (rp.moving) rp.walkPhase += dt * (rp.sprinting ? 13 : 9);
        if (rp.hitFlash > 0) rp.hitFlash -= dt;
      }
      for (const e of entities.values()) {
        e.x = lerp(e.x, e.tx ?? e.x, k);
        e.y = lerp(e.y, e.ty ?? e.y, k);
        e.angle = lerpAngle(e.angle, e.tAngle ?? e.angle, k);
        if (e.hitFlash > 0) e.hitFlash -= dt;
      }
    } else if (screenMode === 'playing') {
      updateSoloSimulation(dt);
    }

    // Smooth camera follow + screen shake
    cam.x = lerp(cam.x, localPlayer.x, Math.min(1, dt * 7.5));
    cam.y = lerp(cam.y, localPlayer.y, Math.min(1, dt * 7.5));
    cam.x = clamp(cam.x, viewW * 0.5, W.WORLD_PX - viewW * 0.5);
    cam.y = clamp(cam.y, viewH * 0.5, W.WORLD_PX - viewH * 0.5);
    if (cam.shake > 0) cam.shake = Math.max(0, cam.shake - dt * 26);

    // Throttled HUD DOM update
    hudDirtyTimer += dt;
    if (hudDirtyTimer >= 0.08) {
      hudDirtyTimer = 0;
      updateHUD();
    }
  }

  function updateHUD() {
    const phase = W.getDayPhase(timeOfDay);
    ui.dayLabel.textContent = `Hari ${day}`;
    ui.phaseLabel.textContent = `${phase.clock} • ${phase.label}`;
    ui.timeIcon.textContent = phase.icon;
    ui.timeProgressFill.style.width = `${Math.round(timeOfDay * 100)}%`;

    ui.tempBadge.className = 'temp-badge ' + (localPlayer.warm ? 'warm' : 'cold');
    ui.tempBadge.textContent = localPlayer.warm ? 'Hangat' : 'Dingin!';

    const pCount = netMode === 'online' ? remotePlayers.size + 1 : 1;
    ui.playerCountLabel.textContent = `${pCount} Pemain`;

    const hp = Math.round(clamp(localPlayer.hp, 0, 100));
    const hu = Math.round(clamp(localPlayer.hunger, 0, 100));
    const st = Math.round(clamp(localPlayer.stamina, 0, 100));
    ui.hpBar.style.width = `${hp}%`;
    ui.hpValue.textContent = hp;
    ui.hungerBar.style.width = `${hu}%`;
    ui.hungerValue.textContent = hu;
    ui.staminaBar.style.width = `${st}%`;
    ui.staminaValue.textContent = st;

    document.querySelector('[data-stat="hp"]').classList.toggle('low', hp <= 28);
    document.querySelector('[data-stat="hunger"]').classList.toggle('low', hu <= 25);

    // Vignette warning
    if (localPlayer.hitFlash > 0) {
      ui.vignette.style.opacity = '0.7';
      ui.vignette.style.boxShadow = 'inset 0 0 110px rgba(235, 55, 55, 0.8)';
    } else if (!localPlayer.warm && phase.isNight) {
      ui.vignette.style.opacity = '0.55';
      ui.vignette.style.boxShadow = 'inset 0 0 120px rgba(96, 185, 255, 0.55)';
    } else if (hp <= 25) {
      ui.vignette.style.opacity = '0.45';
      ui.vignette.style.boxShadow = 'inset 0 0 110px rgba(220, 40, 40, 0.55)';
    } else {
      ui.vignette.style.opacity = '0';
    }

    // Context action hint
    let hint = '';
    const sel = W.ITEMS[localPlayer.selectedItem];
    if (sel.placeable && (localPlayer.inv[sel.id] || 0) > 0) {
      hint = `[Klik Kiri / E] Pasang ${sel.name}`;
    } else if (sel.hunger && (localPlayer.inv[sel.id] || 0) > 0) {
      hint = `[Klik Kiri / E] Makan ${sel.name}`;
    } else {
      for (const obj of objectsById.values()) {
        if (dist(localPlayer.x, localPlayer.y, obj.x, obj.y) < 76) {
          if (obj.type === W.OBJ_TYPE.BUSH && obj.berries > 0) { hint = '[E / Klik] Petik Beri'; break; }
          if (obj.type === W.OBJ_TYPE.TREE || obj.type === W.OBJ_TYPE.PINE) { hint = '[E / Klik] Tebang Pohon'; break; }
          if (obj.type === W.OBJ_TYPE.ROCK) { hint = '[E / Klik] Tambang Batu'; break; }
          if (obj.type === W.OBJ_TYPE.CAMPFIRE) {
            hint = netMode === 'online' && remotePlayers.size > 0
              ? '[C] Panggang Daging • [G] Berbagi Item'
              : '[C] Panggang Daging di Api Unggun';
            break;
          }
        }
      }
    }
    ui.contextHint.textContent = hint;
    ui.contextHint.classList.toggle('hidden', !hint);
  }

  /* ==================== RENDERING ==================== */
  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#153b59';
    ctx.fillRect(0, 0, viewW, viewH);

    const shakeX = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake * 2 : 0;
    const shakeY = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake * 2 : 0;
    const offsetX = Math.floor(viewW / 2 - cam.x + shakeX);
    const offsetY = Math.floor(viewH / 2 - cam.y + shakeY);

    ctx.save();
    ctx.translate(offsetX, offsetY);

    const ts = W.TILE_SIZE;
    const startX = Math.max(0, Math.floor((cam.x - viewW / 2) / ts) - 1);
    const endX = Math.min(W.WORLD_SIZE - 1, Math.ceil((cam.x + viewW / 2) / ts) + 1);
    const startY = Math.max(0, Math.floor((cam.y - viewH / 2) / ts) - 1);
    const endY = Math.min(W.WORLD_SIZE - 1, Math.ceil((cam.y + viewH / 2) / ts) + 1);
    const nowSec = performance.now() * 0.001;

    // 1) Viewport-culled tiles
    for (let ty = startY; ty <= endY; ty++) {
      for (let tx = startX; tx <= endX; tx++) {
        const idx = ty * W.WORLD_SIZE + tx;
        const tile = world.tiles[idx];
        const v = world.tileVariants[idx];
        const px = tx * ts;
        const py = ty * ts;

        if (tile === W.TILE.DEEP_WATER) {
          ctx.fillStyle = '#1a4c78';
          ctx.fillRect(px, py, ts + 1, ts + 1);
          if ((v + Math.floor(nowSec * 1.4)) % 5 === 0) {
            ctx.fillStyle = 'rgba(130, 195, 240, 0.14)';
            ctx.fillRect(px + 8 + Math.sin(nowSec + tx) * 4, py + 20, 18, 3);
          }
        } else if (tile === W.TILE.WATER) {
          ctx.fillStyle = '#2d72a6';
          ctx.fillRect(px, py, ts + 1, ts + 1);
          ctx.fillStyle = 'rgba(180, 232, 255, 0.18)';
          ctx.fillRect(px + 6 + Math.sin(nowSec * 2 + ty) * 5, py + 12 + (v % 3) * 10, 22, 2.5);
        } else if (tile === W.TILE.SAND) {
          ctx.fillStyle = v % 2 === 0 ? '#dcc688' : '#d4bc7d';
          ctx.fillRect(px, py, ts + 1, ts + 1);
          if (v === 2 || v === 7) {
            ctx.fillStyle = 'rgba(155, 130, 74, 0.32)';
            ctx.fillRect(px + 12 + v, py + 22, 4, 3);
          }
        } else if (tile === W.TILE.FOREST_FLOOR) {
          ctx.fillStyle = v % 2 === 0 ? '#326d3e' : '#2e6539';
          ctx.fillRect(px, py, ts + 1, ts + 1);
          if (v % 3 === 0) {
            ctx.fillStyle = 'rgba(110, 180, 96, 0.25)';
            ctx.fillRect(px + 14, py + 18, 3, 6);
            ctx.fillRect(px + 18, py + 16, 2, 7);
          }
        } else if (tile === W.TILE.DIRT) {
          ctx.fillStyle = v % 2 === 0 ? '#8c7252' : '#836a4c';
          ctx.fillRect(px, py, ts + 1, ts + 1);
          if (v === 4) {
            ctx.fillStyle = 'rgba(70, 52, 34, 0.26)';
            ctx.fillRect(px + 20, py + 14, 5, 4);
          }
        } else {
          // GRASS
          ctx.fillStyle = v % 2 === 0 ? '#4e914e' : '#4a8a4b';
          ctx.fillRect(px, py, ts + 1, ts + 1);
          if (v === 1 || v === 8) {
            ctx.fillStyle = 'rgba(160, 224, 120, 0.35)';
            ctx.fillRect(px + 12, py + 28, 2, 7);
            ctx.fillRect(px + 15, py + 26, 2, 8);
          } else if (v === 5) {
            ctx.fillStyle = '#ffe97d';
            ctx.beginPath();
            ctx.arc(px + 22, py + 20, 2.3, 0, Math.PI * 2);
            ctx.fill();
          } else if (v === 10) {
            ctx.fillStyle = '#fff5f7';
            ctx.beginPath();
            ctx.arc(px + 16, py + 18, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // 2) Collect visible renderables sorted by Y (proper top-down depth!)
    const drawList = [];
    const pad = 90;
    const minVX = cam.x - viewW / 2 - pad;
    const maxVX = cam.x + viewW / 2 + pad;
    const minVY = cam.y - viewH / 2 - pad;
    const maxVY = cam.y + viewH / 2 + pad;

    for (const obj of objectsById.values()) {
      if (obj.x >= minVX && obj.x <= maxVX && obj.y >= minVY && obj.y <= maxVY) {
        drawList.push({ y: obj.y, kind: 'obj', data: obj });
      }
    }
    for (const e of entities.values()) {
      if (e.x >= minVX && e.x <= maxVX && e.y >= minVY && e.y <= maxVY) {
        drawList.push({ y: e.y, kind: 'ent', data: e });
      }
    }
    for (const rp of remotePlayers.values()) {
      if (rp.alive && rp.x >= minVX && rp.x <= maxVX && rp.y >= minVY && rp.y <= maxVY) {
        drawList.push({ y: rp.y, kind: 'player', data: rp, isRemote: true });
      }
    }
    if (localPlayer.alive && screenMode !== 'menu') {
      drawList.push({ y: localPlayer.y, kind: 'player', data: localPlayer, isRemote: false });
    }

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) {
      if (item.kind === 'obj') drawWorldObject(item.data, nowSec);
      else if (item.kind === 'ent') drawEntity(item.data, nowSec);
      else if (item.kind === 'player') drawPlayer(item.data, item.isRemote);
    }

    // Placement ghost preview when holding campfire / wall
    if (screenMode === 'playing' && localPlayer.alive) {
      const sel = W.ITEMS[localPlayer.selectedItem];
      if (sel.placeable && (localPlayer.inv[sel.id] || 0) > 0) {
        const px = localPlayer.x + Math.cos(localPlayer.angle) * 58;
        const py = localPlayer.y + Math.sin(localPlayer.angle) * 58;
        const blocked = W.isWaterTile(W.getTileAt(world, px, py));
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = blocked ? '#ff5555' : '#8df0c4';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(px, py, sel.placeable === 'campfire' ? 18 : 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3) Swing arcs
    for (const s of swingArcs) {
      const p = s.t / s.maxT;
      const alpha = 1 - p;
      const radius = s.item === 'spear' ? 56 : s.item === 'axe' ? 42 : 34;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.strokeStyle = s.item === 'spear' ? `rgba(235, 248, 255, ${alpha})` : `rgba(255, 232, 175, ${alpha})`;
      ctx.lineWidth = s.item === 'spear' ? 5 : 8 * (1 - p * 0.4);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, radius, s.angle - 0.85, s.angle + 0.85);
      ctx.stroke();
      ctx.restore();
    }

    // 4) Particles
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5) Floating texts
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    for (const ft of floatingTexts) {
      ctx.save();
      ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();

    // 6) Dynamic Day/Night Lighting Layer
    renderLighting(offsetX, offsetY, nowSec);

    // 7) Minimap
    if (screenMode !== 'menu') renderMinimap();
  }

  function drawWorldObject(obj, nowSec) {
    const shake = objShakes.get(obj.id) || 0;
    const sx = shake > 0 ? Math.sin(nowSec * 65) * 4 * (shake / 0.18) : 0;
    const x = obj.x + sx;
    const y = obj.y;

    ctx.save();
    if (obj.type === W.OBJ_TYPE.TREE) {
      const sc = obj.scale || 1;
      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.beginPath();
      ctx.ellipse(x + 4, y + 6, 26 * sc, 13 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      // Trunk
      ctx.fillStyle = '#6f4726';
      ctx.fillRect(x - 6 * sc, y - 16 * sc, 12 * sc, 22 * sc);
      // Layered foliage
      ctx.fillStyle = '#255c2e';
      ctx.beginPath();
      ctx.arc(x, y - 24 * sc, 26 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#367d3d';
      ctx.beginPath();
      ctx.arc(x - 4 * sc, y - 30 * sc, 20 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4da14c';
      ctx.beginPath();
      ctx.arc(x + 5 * sc, y - 33 * sc, 13 * sc, 0, Math.PI * 2);
      ctx.fill();
    } else if (obj.type === W.OBJ_TYPE.PINE) {
      const sc = obj.scale || 1;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.beginPath();
      ctx.ellipse(x + 3, y + 6, 22 * sc, 11 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c3a1f';
      ctx.fillRect(x - 5 * sc, y - 14 * sc, 10 * sc, 20 * sc);
      const layers = [
        { dy: -10, w: 28, h: 30, col: '#1f4d34' },
        { dy: -24, w: 23, h: 28, col: '#286442' },
        { dy: -36, w: 17, h: 24, col: '#347d51' },
      ];
      for (const l of layers) {
        ctx.fillStyle = l.col;
        ctx.beginPath();
        ctx.moveTo(x, y + (l.dy - l.h) * sc);
        ctx.lineTo(x - l.w * sc, y + l.dy * sc);
        ctx.lineTo(x + l.w * sc, y + l.dy * sc);
        ctx.closePath();
        ctx.fill();
      }
    } else if (obj.type === W.OBJ_TYPE.ROCK) {
      const sc = obj.scale || 1;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.beginPath();
      ctx.ellipse(x + 3, y + 6, 21 * sc, 11 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6f7b87';
      ctx.beginPath();
      ctx.moveTo(x - 18 * sc, y + 4 * sc);
      ctx.lineTo(x - 14 * sc, y - 13 * sc);
      ctx.lineTo(x + 2 * sc, y - 18 * sc);
      ctx.lineTo(x + 17 * sc, y - 9 * sc);
      ctx.lineTo(x + 19 * sc, y + 6 * sc);
      ctx.lineTo(x - 2 * sc, y + 10 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#9aa6b2';
      ctx.beginPath();
      ctx.moveTo(x - 12 * sc, y - 11 * sc);
      ctx.lineTo(x + 2 * sc, y - 17 * sc);
      ctx.lineTo(x + 11 * sc, y - 7 * sc);
      ctx.lineTo(x - 3 * sc, y - 3 * sc);
      ctx.closePath();
      ctx.fill();
    } else if (obj.type === W.OBJ_TYPE.BUSH) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.beginPath();
      ctx.ellipse(x + 2, y + 6, 17, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2d6e35';
      ctx.beginPath();
      ctx.arc(x - 6, y - 2, 11, 0, Math.PI * 2);
      ctx.arc(x + 6, y - 2, 11, 0, Math.PI * 2);
      ctx.arc(x, y - 8, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#409446';
      ctx.beginPath();
      ctx.arc(x, y - 9, 8.5, 0, Math.PI * 2);
      ctx.fill();
      if (obj.berries > 0) {
        const pts = [[-6, -5], [5, -6], [0, -13]];
        ctx.fillStyle = '#ff4361';
        for (let i = 0; i < Math.min(obj.berries, 3); i++) {
          ctx.beginPath();
          ctx.arc(x + pts[i][0], y + pts[i][1], 3.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (obj.type === W.OBJ_TYPE.CAMPFIRE) {
      // Soft ground glow
      const flicker = 1 + Math.sin(nowSec * 14) * 0.08;
      const g = ctx.createRadialGradient(x, y, 4, x, y, 64 * flicker);
      g.addColorStop(0, 'rgba(255, 168, 56, 0.35)');
      g.addColorStop(1, 'rgba(255, 120, 20, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 64 * flicker, 0, Math.PI * 2);
      ctx.fill();
      // Stone ring
      ctx.fillStyle = '#6c757d';
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 16, y + Math.sin(a) * 12, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crossed logs
      ctx.strokeStyle = '#6e401e';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 11, y + 6); ctx.lineTo(x + 11, y - 5);
      ctx.moveTo(x - 11, y - 5); ctx.lineTo(x + 11, y + 6);
      ctx.stroke();
      // Animated flame
      ctx.fillStyle = '#ff6d1f';
      ctx.beginPath();
      ctx.moveTo(x, y - 24 * flicker);
      ctx.quadraticCurveTo(x + 13, y - 4, x, y + 6);
      ctx.quadraticCurveTo(x - 13, y - 4, x, y - 24 * flicker);
      ctx.fill();
      ctx.fillStyle = '#ffd95e';
      ctx.beginPath();
      ctx.moveTo(x, y - 15 * flicker);
      ctx.quadraticCurveTo(x + 7, y - 2, x, y + 4);
      ctx.quadraticCurveTo(x - 7, y - 2, x, y - 15 * flicker);
      ctx.fill();
    } else if (obj.type === W.OBJ_TYPE.WALL) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(x - 20, y + 6, 44, 10);
      ctx.fillStyle = '#8b5a2b';
      ctx.strokeStyle = '#472a10';
      ctx.lineWidth = 2;
      ctx.fillRect(x - 22, y - 18, 44, 28);
      ctx.strokeRect(x - 22, y - 18, 44, 28);
      ctx.strokeStyle = '#5c3818';
      for (let lx = -12; lx <= 12; lx += 11) {
        ctx.beginPath();
        ctx.moveTo(x + lx, y - 18);
        ctx.lineTo(x + lx, y + 10);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawEntity(e, nowSec) {
    const x = e.x;
    const y = e.y;
    const hop = e.kind === 'rabbit' && (e.state === 'PATROL' || e.state === 'FLEE') ? Math.abs(Math.sin(nowSec * 12 + e.id)) * 4 : 0;

    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, e.radius * 0.9, e.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(x, y - hop);
    const flip = Math.cos(e.angle) < 0 ? -1 : 1;
    ctx.scale(flip, 1);

    if (e.kind === 'rabbit') {
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#ede7dc';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(7, -4, 5.5, 0, Math.PI * 2);
      ctx.fill();
      // Ears
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#e5c1be';
      ctx.beginPath();
      ctx.ellipse(5, -11, 2.5, 6, -0.2, 0, Math.PI * 2);
      ctx.ellipse(8.5, -11, 2.2, 5.5, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(9.5, -5, 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'deer') {
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#a87042';
      ctx.beginPath();
      ctx.ellipse(0, -4, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-10, 0, 3.5, 9);
      ctx.fillRect(6, 0, 3.5, 9);
      ctx.beginPath();
      ctx.ellipse(12, -13, 7, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // Antlers
      ctx.strokeStyle = '#634329';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(11, -17); ctx.lineTo(8, -26);
      ctx.moveTo(10, -22); ctx.lineTo(14, -25);
      ctx.stroke();
      ctx.fillStyle = '#1b1b1b';
      ctx.beginPath();
      ctx.arc(15, -14, 1.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'wolf') {
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#555d68';
      ctx.beginPath();
      ctx.ellipse(0, -2, 15, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(12, -6, 7, 0, Math.PI * 2);
      ctx.fill();
      // Ears & glowing eye
      ctx.beginPath();
      ctx.moveTo(9, -12); ctx.lineTo(12, -19); ctx.lineTo(15, -11);
      ctx.fill();
      ctx.fillStyle = e.state === 'CHASE' || e.state === 'ATTACK' ? '#ffeb3b' : '#ffb84d';
      ctx.beginPath();
      ctx.arc(15, -7, 1.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'zombie') {
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#3d5247';
      ctx.beginPath();
      ctx.arc(0, -2, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#6e9e68';
      ctx.fillRect(6, -9, 10, 4);
      ctx.fillRect(6, 2, 10, 4);
      ctx.beginPath();
      ctx.arc(2, -11, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff4444';
      ctx.beginPath();
      ctx.arc(6, -12, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Alert icon when chasing
    if (e.hostile && (e.state === 'CHASE' || e.state === 'ATTACK')) {
      ctx.save();
      ctx.fillStyle = '#ff5252';
      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', x, y - 28);
      ctx.restore();
    }

    // Mini HP bar when damaged
    if (e.hp < e.maxHp) {
      const bw = 30;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x - bw / 2, y - 26, bw, 4);
      ctx.fillStyle = e.hostile ? '#ff5c5c' : '#6be89c';
      ctx.fillRect(x - bw / 2, y - 26, bw * clamp(e.hp / e.maxHp, 0, 1), 4);
    }
  }

  function drawPlayer(p, isRemote) {
    const x = p.x;
    const y = p.y;
    const bob = p.moving ? Math.sin(p.walkPhase) * 2.2 : 0;

    ctx.save();
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y + 10, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Held weapon / tool oriented to aim angle
    ctx.save();
    ctx.translate(x, y - 4 + bob);
    ctx.rotate(p.angle);
    if (p.selectedItem === 'axe') {
      ctx.strokeStyle = '#8b5a2b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(8, 6); ctx.lineTo(26, 6);
      ctx.stroke();
      ctx.fillStyle = '#c8d6e5';
      ctx.fillRect(21, -2, 7, 11);
    } else if (p.selectedItem === 'spear') {
      ctx.strokeStyle = '#8b5a2b';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(2, 6); ctx.lineTo(36, 6);
      ctx.stroke();
      ctx.fillStyle = '#e0ecf7';
      ctx.beginPath();
      ctx.moveTo(43, 6); ctx.lineTo(33, 2); ctx.lineTo(33, 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Body / tunic
    ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : (p.color || '#f4b956');
    ctx.strokeStyle = '#211c17';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 3 + bob, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : '#f5d2ae';
    ctx.beginPath();
    ctx.arc(x, y - 13 + bob, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair / cap
    ctx.fillStyle = '#382920';
    ctx.beginPath();
    ctx.arc(x, y - 16 + bob, 7.6, Math.PI, Math.PI * 2);
    ctx.fill();

    // Direction eye dots
    const ex = Math.cos(p.angle) * 3.5;
    const ey = Math.sin(p.angle) * 2.2;
    ctx.fillStyle = '#1f1f1f';
    ctx.beginPath();
    ctx.arc(x + ex - 2, y - 12 + bob + ey, 1.3, 0, Math.PI * 2);
    ctx.arc(x + ex + 2, y - 12 + bob + ey, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Nameplate & HP bar for remote players (and subtle tag in co-op)
    if (isRemote || netMode === 'online') {
      ctx.textAlign = 'center';
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      const labelY = isRemote ? y - 34 : y - 30;
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.lineWidth = 3;
      ctx.strokeText(p.name, x, labelY);
      ctx.fillStyle = isRemote ? '#ffffff' : '#ffe8a8';
      ctx.fillText(p.name, x, labelY);

      if (isRemote) {
        const bw = 34;
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(x - bw / 2, y - 30, bw, 4.5);
        ctx.fillStyle = p.hp > 35 ? '#4ce39d' : '#ff5e5e';
        ctx.fillRect(x - bw / 2, y - 30, bw * clamp(p.hp / (p.maxHp || 100), 0, 1), 4.5);
      }
    }
    ctx.restore();
  }

  function renderLighting(offsetX, offsetY, nowSec) {
    const phase = W.getDayPhase(timeOfDay);
    if (phase.darkness <= 0.02) return;

    const lw = lightCanvas.width;
    const lh = lightCanvas.height;
    const sx = lw / viewW;
    const sy = lh / viewH;

    lightCtx.globalCompositeOperation = 'source-over';
    lightCtx.clearRect(0, 0, lw, lh);
    lightCtx.fillStyle = `rgba(9, 16, 34, ${phase.darkness})`;
    lightCtx.fillRect(0, 0, lw, lh);

    // Cut out light pools
    lightCtx.globalCompositeOperation = 'destination-out';

    const carveLight = (wx, wy, radius, alpha = 1) => {
      const lx = (wx + offsetX) * sx;
      const ly = (wy + offsetY) * sy;
      const lr = radius * sx;
      if (lx + lr < 0 || ly + lr < 0 || lx - lr > lw || ly - lr > lh) return;
      const g = lightCtx.createRadialGradient(lx, ly, lr * 0.1, lx, ly, lr);
      g.addColorStop(0, `rgba(0,0,0,${alpha})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = g;
      lightCtx.beginPath();
      lightCtx.arc(lx, ly, lr, 0, Math.PI * 2);
      lightCtx.fill();
    };

    if (localPlayer.alive) carveLight(localPlayer.x, localPlayer.y, 130, 0.85);
    for (const rp of remotePlayers.values()) {
      if (rp.alive) carveLight(rp.x, rp.y, 115, 0.72);
    }

    const flicker = 1 + Math.sin(nowSec * 12) * 0.04;
    for (const obj of objectsById.values()) {
      if (obj.type === W.OBJ_TYPE.CAMPFIRE) {
        carveLight(obj.x, obj.y, W.CAMPFIRE_LIGHT_RADIUS * flicker, 0.98);
      }
    }

    ctx.save();
    ctx.drawImage(lightCanvas, 0, 0, viewW, viewH);
    ctx.restore();
  }

  function renderMinimap() {
    const mw = minimapCanvas.width;
    const mh = minimapCanvas.height;
    const scaleX = mw / W.WORLD_PX;
    const scaleY = mh / W.WORLD_PX;

    mmCtx.clearRect(0, 0, mw, mh);
    mmCtx.imageSmoothingEnabled = false;
    mmCtx.drawImage(mmTerrain, 0, 0, mw, mh);

    // Campfires
    mmCtx.fillStyle = '#ff9c38';
    for (const obj of objectsById.values()) {
      if (obj.type === W.OBJ_TYPE.CAMPFIRE) {
        mmCtx.beginPath();
        mmCtx.arc(obj.x * scaleX, obj.y * scaleY, 3.2, 0, Math.PI * 2);
        mmCtx.fill();
      }
    }

    // Hostile enemies within awareness range
    mmCtx.fillStyle = '#ff4d4d';
    for (const e of entities.values()) {
      if (!e.hostile) continue;
      if (dist(e.x, e.y, localPlayer.x, localPlayer.y) < 920) {
        mmCtx.fillRect(e.x * scaleX - 1.5, e.y * scaleY - 1.5, 3, 3);
      }
    }

    // Allies
    mmCtx.fillStyle = '#56d1f4';
    for (const rp of remotePlayers.values()) {
      if (!rp.alive) continue;
      mmCtx.beginPath();
      mmCtx.arc(rp.x * scaleX, rp.y * scaleY, 3.2, 0, Math.PI * 2);
      mmCtx.fill();
    }

    // Local player dot
    const px = localPlayer.x * scaleX;
    const py = localPlayer.y * scaleY;
    mmCtx.fillStyle = '#ffffff';
    mmCtx.beginPath();
    mmCtx.arc(px, py, 3.8, 0, Math.PI * 2);
    mmCtx.fill();
    mmCtx.strokeStyle = '#0f1b17';
    mmCtx.lineWidth = 1.2;
    mmCtx.stroke();
  }

  /* ==================== BOOTSTRAP ==================== */
  let lastFrame = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Optional Capacitor native integration (landscape lock + immersive status bar)
  if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
    const plugins = window.Capacitor.Plugins || {};
    if (plugins.StatusBar && plugins.StatusBar.hide) {
      plugins.StatusBar.hide().catch(() => {});
    }
    if (plugins.ScreenOrientation && plugins.ScreenOrientation.lock) {
      plugins.ScreenOrientation.lock({ orientation: 'landscape' }).catch(() => {});
    }
    touchState.isTouch = true;
  }

  loadProfile();
  refreshSaveButton();
  resizeCanvas();
  loadWorldFromSeed(202612);
  cam.x = world.spawnX;
  cam.y = world.spawnY;
  requestAnimationFrame(loop);
})();
