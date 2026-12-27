(function (globalScope) {
  'use strict';

  const WORLD_SIZE = 100;
  const TILE_SIZE = 48;
  const WORLD_PX = WORLD_SIZE * TILE_SIZE;

  const TILE = {
    DEEP_WATER: 0,
    WATER: 1,
    SAND: 2,
    GRASS: 3,
    FOREST_FLOOR: 4,
    DIRT: 5,
  };

  const OBJ_TYPE = {
    TREE: 'tree',
    PINE: 'pine',
    ROCK: 'rock',
    BUSH: 'bush',
    CAMPFIRE: 'campfire',
    WALL: 'wall',
  };

  const ITEMS = {
    hand: { id: 'hand', name: 'Tangan', short: 'Tangan', stackable: false, damage: 10, range: 58, chopPower: 12, minePower: 8, cooldown: 0.36 },
    axe: { id: 'axe', name: 'Kapak', short: 'Kapak', stackable: false, damage: 22, range: 68, chopPower: 34, minePower: 18, cooldown: 0.38 },
    spear: { id: 'spear', name: 'Tombak', short: 'Tombak', stackable: false, damage: 34, range: 94, chopPower: 14, minePower: 10, cooldown: 0.44 },
    wood: { id: 'wood', name: 'Kayu', short: 'Kayu', stackable: true },
    stone: { id: 'stone', name: 'Batu', short: 'Batu', stackable: true },
    berry: { id: 'berry', name: 'Beri', short: 'Beri', stackable: true, hunger: 18, hp: 6 },
    meat: { id: 'meat', name: 'Daging', short: 'Daging', stackable: true, hunger: 16, hp: 2 },
    cookedMeat: { id: 'cookedMeat', name: 'Panggang', short: 'Panggang', stackable: true, hunger: 44, hp: 22 },
    campfire: { id: 'campfire', name: 'Api Unggun', short: 'Api', stackable: true, placeable: 'campfire' },
    wall: { id: 'wall', name: 'Dinding', short: 'Dinding', stackable: true, placeable: 'wall' },
  };

  const HOTBAR_ORDER = [
    'hand',
    'axe',
    'spear',
    'wood',
    'stone',
    'berry',
    'meat',
    'cookedMeat',
    'campfire',
    'wall',
  ];

  const RECIPES = [
    {
      id: 'axe',
      name: 'Kapak Batu',
      desc: 'Tebang pohon 3× lebih cepat & serangan jarak dekat lebih kuat.',
      output: { item: 'axe', qty: 1 },
      costs: { wood: 3, stone: 2 },
      unique: true,
    },
    {
      id: 'spear',
      name: 'Tombak Tajam',
      desc: 'Jangkauan serangan jauh & damage tinggi untuk berburu dan bertahan.',
      output: { item: 'spear', qty: 1 },
      costs: { wood: 4, stone: 2 },
      unique: true,
    },
    {
      id: 'campfire',
      name: 'Api Unggun',
      desc: 'Menerangi malam, menghangatkan tubuh, & tempat memanggang/berbagi.',
      output: { item: 'campfire', qty: 1 },
      costs: { wood: 4, stone: 2 },
    },
    {
      id: 'wall',
      name: 'Dinding Kayu',
      desc: 'Menghalangi serigala dan zombie malam masuk ke markas.',
      output: { item: 'wall', qty: 2 },
      costs: { wood: 3 },
    },
    {
      id: 'cookedMeat',
      name: 'Daging Panggang',
      desc: 'Pulihkan +44 lapar dan +22 darah. Butuh api unggun di dekatmu.',
      output: { item: 'cookedMeat', qty: 1 },
      costs: { meat: 1 },
      requiresCampfire: true,
    },
  ];

  const SHAREABLE_ITEMS = ['wood', 'stone', 'berry', 'meat', 'cookedMeat', 'campfire', 'wall'];

  const DAY_DURATION = 160; // seconds per full in-game day
  const CAMPFIRE_WARM_RADIUS = 195;
  const CAMPFIRE_LIGHT_RADIUS = 245;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2D(x, y, seed) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
    h = (h ^ (h >>> 13)) | 0;
    h = Math.imul(h, 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function smoothstep(t) {
    return t * t * (3 - 2 * t);
  }

  function valueNoise(x, y, seed) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = smoothstep(x - xi);
    const yf = smoothstep(y - yi);

    const n00 = hash2D(xi, yi, seed);
    const n10 = hash2D(xi + 1, yi, seed);
    const n01 = hash2D(xi, yi + 1, seed);
    const n11 = hash2D(xi + 1, yi + 1, seed);

    const nx0 = n00 + (n10 - n00) * xf;
    const nx1 = n01 + (n11 - n01) * xf;
    return nx0 + (nx1 - nx0) * yf;
  }

  function fbm(x, y, seed, octaves) {
    let total = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      total += valueNoise(x * freq, y * freq, seed + i * 97) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return total / norm;
  }

  function isWaterTile(tile) {
    return tile === TILE.DEEP_WATER || tile === TILE.WATER;
  }

  function generateWorld(seed) {
    const rng = mulberry32(seed);
    const tiles = new Uint8Array(WORLD_SIZE * WORLD_SIZE);
    const tileVariants = new Uint8Array(WORLD_SIZE * WORLD_SIZE);
    const objects = [];
    let nextObjId = 1;

    const cx = WORLD_SIZE / 2;
    const cy = WORLD_SIZE / 2;

    // 1) Base terrain elevation + moisture
    for (let y = 0; y < WORLD_SIZE; y++) {
      for (let x = 0; x < WORLD_SIZE; x++) {
        const idx = y * WORLD_SIZE + x;
        const dx = (x - cx) / (WORLD_SIZE * 0.52);
        const dy = (y - cy) / (WORLD_SIZE * 0.52);
        const distFromCenter = Math.sqrt(dx * dx + dy * dy);

        let elevation = fbm(x * 0.065, y * 0.065, seed, 4);
        const moisture = fbm(x * 0.08 + 19.3, y * 0.08 + 7.1, seed + 511, 3);

        // Island falloff at outer border + safe clearing near spawn center
        elevation -= Math.pow(Math.max(0, distFromCenter - 0.62), 1.8) * 1.35;
        const spawnDist = Math.hypot(x - cx, y - cy);
        if (spawnDist < 7.5) {
          elevation = Math.max(elevation, 0.56);
        }

        let tile = TILE.GRASS;
        if (elevation < 0.27) {
          tile = TILE.DEEP_WATER;
        } else if (elevation < 0.34) {
          tile = TILE.WATER;
        } else if (elevation < 0.40) {
          tile = TILE.SAND;
        } else if (moisture > 0.56 && elevation > 0.44 && spawnDist > 6.5) {
          tile = TILE.FOREST_FLOOR;
        } else if (moisture < 0.31 && elevation > 0.48 && spawnDist > 9) {
          tile = TILE.DIRT;
        }

        tiles[idx] = tile;
        tileVariants[idx] = Math.floor(rng() * 12);
      }
    }

    // 2) Ensure a guaranteed scenic pond near spawn clearing
    const lakeAngle = rng() * Math.PI * 2;
    const lx = Math.round(cx + Math.cos(lakeAngle) * 11);
    const ly = Math.round(cy + Math.sin(lakeAngle) * 11);
    for (let y = ly - 4; y <= ly + 4; y++) {
      for (let x = lx - 5; x <= lx + 5; x++) {
        if (x <= 2 || y <= 2 || x >= WORLD_SIZE - 3 || y >= WORLD_SIZE - 3) continue;
        const d = Math.hypot((x - lx) * 0.85, y - ly);
        const idx = y * WORLD_SIZE + x;
        if (d < 2.2) tiles[idx] = TILE.DEEP_WATER;
        else if (d < 3.2) tiles[idx] = TILE.WATER;
        else if (d < 4.3 && tiles[idx] !== TILE.DEEP_WATER) tiles[idx] = TILE.SAND;
      }
    }

    // 3) Spawn clearing safety: always grass/dirt in center
    const spawnCenterX = cx * TILE_SIZE;
    const spawnCenterY = cy * TILE_SIZE;

    // 4) Procedural world objects (trees, pines, rocks, berry bushes)
    for (let y = 2; y < WORLD_SIZE - 2; y++) {
      for (let x = 2; x < WORLD_SIZE - 2; x++) {
        const idx = y * WORLD_SIZE + x;
        const tile = tiles[idx];
        if (tile === TILE.DEEP_WATER || tile === TILE.WATER) continue;

        const wx = (x + 0.5) * TILE_SIZE;
        const wy = (y + 0.5) * TILE_SIZE;
        const spawnDist = Math.hypot(wx - spawnCenterX, wy - spawnCenterY);
        if (spawnDist < 120) continue; // open starter camp clearing

        const jitterX = (rng() - 0.5) * 12;
        const jitterY = (rng() - 0.5) * 12;
        const r = rng();

        if (tile === TILE.FOREST_FLOOR) {
          if (r < 0.25) {
            objects.push({
              id: nextObjId++,
              type: rng() < 0.45 ? OBJ_TYPE.PINE : OBJ_TYPE.TREE,
              x: wx + jitterX,
              y: wy + jitterY,
              radius: 17,
              hp: 75,
              maxHp: 75,
              variant: Math.floor(rng() * 3),
              scale: 0.9 + rng() * 0.28,
            });
          } else if (r < 0.29) {
            objects.push({
              id: nextObjId++,
              type: OBJ_TYPE.BUSH,
              x: wx + jitterX,
              y: wy + jitterY,
              radius: 14,
              hp: 30,
              maxHp: 30,
              berries: 3,
              maxBerries: 3,
              regrowTimer: 0,
              variant: Math.floor(rng() * 3),
            });
          } else if (r < 0.315) {
            objects.push({
              id: nextObjId++,
              type: OBJ_TYPE.ROCK,
              x: wx + jitterX,
              y: wy + jitterY,
              radius: 18,
              hp: 95,
              maxHp: 95,
              variant: Math.floor(rng() * 3),
              scale: 0.85 + rng() * 0.32,
            });
          }
        } else if (tile === TILE.GRASS) {
          if (r < 0.068) {
            objects.push({
              id: nextObjId++,
              type: OBJ_TYPE.TREE,
              x: wx + jitterX,
              y: wy + jitterY,
              radius: 17,
              hp: 70,
              maxHp: 70,
              variant: Math.floor(rng() * 3),
              scale: 0.88 + rng() * 0.26,
            });
          } else if (r < 0.098) {
            objects.push({
              id: nextObjId++,
              type: OBJ_TYPE.BUSH,
              x: wx + jitterX,
              y: wy + jitterY,
              radius: 14,
              hp: 30,
              maxHp: 30,
              berries: 3,
              maxBerries: 3,
              regrowTimer: 0,
              variant: Math.floor(rng() * 3),
            });
          } else if (r < 0.12) {
            objects.push({
              id: nextObjId++,
              type: OBJ_TYPE.ROCK,
              x: wx + jitterX,
              y: wy + jitterY,
              radius: 17,
              hp: 90,
              maxHp: 90,
              variant: Math.floor(rng() * 3),
              scale: 0.82 + rng() * 0.3,
            });
          }
        } else if (tile === TILE.DIRT) {
          if (r < 0.10) {
            objects.push({
              id: nextObjId++,
              type: OBJ_TYPE.ROCK,
              x: wx + jitterX,
              y: wy + jitterY,
              radius: 19,
              hp: 110,
              maxHp: 110,
              variant: Math.floor(rng() * 3),
              scale: 0.92 + rng() * 0.35,
            });
          }
        } else if (tile === TILE.SAND) {
          if (r < 0.025) {
            objects.push({
              id: nextObjId++,
              type: OBJ_TYPE.ROCK,
              x: wx + jitterX,
              y: wy + jitterY,
              radius: 15,
              hp: 80,
              maxHp: 80,
              variant: Math.floor(rng() * 3),
              scale: 0.78 + rng() * 0.25,
            });
          }
        }
      }
    }

    // 5) Place a welcoming starter campfire and nearby berries/trees near clearing
    objects.push({
      id: nextObjId++,
      type: OBJ_TYPE.CAMPFIRE,
      x: spawnCenterX,
      y: spawnCenterY,
      radius: 16,
      hp: 100,
      maxHp: 100,
      fuel: 100,
      isStarter: true,
    });

    // Guarantee starter berry bushes & trees right outside clearing
    const starterRing = [
      { angle: 0.4, dist: 165, type: OBJ_TYPE.BUSH },
      { angle: 2.3, dist: 175, type: OBJ_TYPE.BUSH },
      { angle: 4.1, dist: 185, type: OBJ_TYPE.TREE },
      { angle: 5.2, dist: 195, type: OBJ_TYPE.ROCK },
      { angle: 1.2, dist: 210, type: OBJ_TYPE.TREE },
    ];
    for (const s of starterRing) {
      const sx = spawnCenterX + Math.cos(s.angle) * s.dist;
      const sy = spawnCenterY + Math.sin(s.angle) * s.dist;
      const tx = Math.floor(sx / TILE_SIZE);
      const ty = Math.floor(sy / TILE_SIZE);
      if (tx > 1 && ty > 1 && tx < WORLD_SIZE - 2 && ty < WORLD_SIZE - 2) {
        if (!isWaterTile(tiles[ty * WORLD_SIZE + tx])) {
          objects.push({
            id: nextObjId++,
            type: s.type,
            x: sx,
            y: sy,
            radius: s.type === OBJ_TYPE.BUSH ? 14 : 17,
            hp: s.type === OBJ_TYPE.ROCK ? 90 : s.type === OBJ_TYPE.BUSH ? 30 : 70,
            maxHp: s.type === OBJ_TYPE.ROCK ? 90 : s.type === OBJ_TYPE.BUSH ? 30 : 70,
            berries: s.type === OBJ_TYPE.BUSH ? 3 : undefined,
            maxBerries: s.type === OBJ_TYPE.BUSH ? 3 : undefined,
            regrowTimer: s.type === OBJ_TYPE.BUSH ? 0 : undefined,
            variant: 0,
            scale: 1,
          });
        }
      }
    }

    return {
      seed,
      size: WORLD_SIZE,
      tileSize: TILE_SIZE,
      tiles,
      tileVariants,
      objects,
      nextObjId,
      spawnX: spawnCenterX,
      spawnY: spawnCenterY + 58,
    };
  }

  function getTileAt(world, wx, wy) {
    const tx = Math.floor(wx / TILE_SIZE);
    const ty = Math.floor(wy / TILE_SIZE);
    if (tx < 0 || ty < 0 || tx >= WORLD_SIZE || ty >= WORLD_SIZE) {
      return TILE.DEEP_WATER;
    }
    return world.tiles[ty * WORLD_SIZE + tx];
  }

  function isSolidObject(obj) {
    return (
      obj.type === OBJ_TYPE.TREE ||
      obj.type === OBJ_TYPE.PINE ||
      obj.type === OBJ_TYPE.ROCK ||
      obj.type === OBJ_TYPE.WALL ||
      obj.type === OBJ_TYPE.CAMPFIRE
    );
  }

  function getDayPhase(timeOfDay) {
    // timeOfDay in [0, 1): 0.0 = 06:00 sunrise, 0.25 = 12:00 noon, 0.5 = 18:00 sunset, 0.75 = 00:00 midnight
    const totalHours = (timeOfDay * 24 + 6) % 24;
    const hour = Math.floor(totalHours);
    const minute = Math.floor((totalHours - hour) * 60);
    const clock = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

    let label = 'Siang';
    let icon = '☀️';
    let darkness = 0;
    let isNight = false;

    if (timeOfDay < 0.12) {
      label = 'Pagi';
      icon = '🌅';
      darkness = (1 - timeOfDay / 0.12) * 0.42;
    } else if (timeOfDay < 0.42) {
      label = 'Siang';
      icon = '☀️';
      darkness = 0;
    } else if (timeOfDay < 0.56) {
      label = 'Sore';
      icon = '🌇';
      darkness = ((timeOfDay - 0.42) / 0.14) * 0.56;
    } else if (timeOfDay < 0.90) {
      label = 'Malam';
      icon = '🌙';
      isNight = true;
      darkness = 0.76;
    } else {
      label = 'Fajar';
      icon = '🌄';
      isNight = true;
      darkness = 0.76 - ((timeOfDay - 0.90) / 0.10) * 0.34;
    }

    return { clock, label, icon, darkness, isNight };
  }

  const shared = {
    WORLD_SIZE,
    TILE_SIZE,
    WORLD_PX,
    TILE,
    OBJ_TYPE,
    ITEMS,
    HOTBAR_ORDER,
    RECIPES,
    SHAREABLE_ITEMS,
    DAY_DURATION,
    CAMPFIRE_WARM_RADIUS,
    CAMPFIRE_LIGHT_RADIUS,
    mulberry32,
    isWaterTile,
    isSolidObject,
    generateWorld,
    getTileAt,
    getDayPhase,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = shared;
  } else {
    globalScope.RIMBA_WORLD = shared;
  }
})(typeof window !== 'undefined' ? window : globalThis);
