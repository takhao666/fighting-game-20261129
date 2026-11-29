// Ember Clash — tuning constants, fighter stats and move data.
// One job: every number the fight runs on lives here, so balance tweaks
// never touch the combat or rendering code.

export const ARENA = {
  width: 1280,
  height: 720,
  groundY: 612, // y of the arena floor the fighters stand on
  leftWall: 70,
  rightWall: 1210,
  gravity: 0.9,
};

export const MATCH = {
  roundTimeSeconds: 60,
  roundsToWin: 2, // best of 3
  maxHealth: 100,
  maxMeter: 100,
  specialMeterCost: 50,
  meterGainOnHitDealt: 9,
  meterGainOnHitTaken: 6,
  walkSpeedEmber: 4.6,
  walkSpeedRime: 3.4,
  jumpVelocity: -16.5,
};

// A move: how far it reaches, how long it takes to come out and recover,
// how much it hurts, and how far it shoves the opponent. Distinct reach
// and recovery per move is what makes the match-up readable.
export const MOVES = {
  jab: {
    name: 'Jab',
    startupFrames: 5,
    activeFrames: 4,
    recoveryFrames: 9,
    range: 78,
    damage: 4,
    chipDamage: 0,
    knockback: 2.5,
    hitstunFrames: 12,
    blockstunFrames: 8,
    hitstopFrames: 4,
    meterOnHit: 9,
  },
  kick: {
    name: 'Roundhouse',
    startupFrames: 11,
    activeFrames: 5,
    recoveryFrames: 18,
    range: 108,
    damage: 8,
    chipDamage: 1,
    knockback: 7,
    hitstunFrames: 20,
    blockstunFrames: 13,
    hitstopFrames: 6,
    meterOnHit: 12,
  },
  sweep: {
    name: 'Sweep',
    startupFrames: 15,
    activeFrames: 6,
    recoveryFrames: 24,
    range: 132,
    damage: 10,
    chipDamage: 2,
    knockback: 11,
    hitstunFrames: 26,
    blockstunFrames: 16,
    hitstopFrames: 7,
    meterOnHit: 14,
  },
  special: {
    name: 'Fireball',
    startupFrames: 14,
    activeFrames: 3,
    recoveryFrames: 22,
    range: 60,
    damage: 0, // the projectile itself carries the damage
    chipDamage: 0,
    knockback: 0,
    hitstunFrames: 0,
    blockstunFrames: 0,
    hitstopFrames: 3,
    meterOnHit: 0,
  },
};

export const PROJECTILES = {
  emberball: { speed: 9.5, damage: 11, chipDamage: 3, radius: 15, color: '#ff7a2f' },
  shard: { speed: 8.0, damage: 13, chipDamage: 4, radius: 13, color: '#7fe3ff' },
};

// Per-fighter identity: silhouette, palette, speed and which moves they own.
// Ember is the fast fox-fire spirit; Rime is the slow frost golem.
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'Fox-fire Spirit',
    body: '#ff8a3d',
    dark: '#c33d12',
    glow: '#ffb347',
    accent: '#ffe08a',
    height: 148,
    width: 62,
    walkSpeed: MATCH.walkSpeedEmber,
    moves: { jab: 'jab', kick: 'kick', sweep: null, special: 'emberball' },
    specialName: 'Foxfire Burst',
    specialKey: 'H',
  },
  rime: {
    id: 'rime',
    name: 'RIME',
    title: 'Frost Golem',
    body: '#5ec8f2',
    dark: '#1d6fb8',
    glow: '#aee9ff',
    accent: '#e8fbff',
    height: 168,
    width: 84,
    walkSpeed: MATCH.walkSpeedRime,
    moves: { jab: 'jab', kick: 'sweep', sweep: null, special: 'shard' },
    specialName: 'Shard Volley',
    specialKey: '/',
  },
};

export const CONTROLS = {
  ember: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    jab: 'KeyF', kick: 'KeyG', special: 'KeyH',
    labels: { left: 'A', right: 'D', jump: 'W', block: 'S', jab: 'F', kick: 'G', special: 'H' },
  },
  rime: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    jab: 'Comma', kick: 'Period', special: 'Slash',
    labels: { left: '◀', right: '▶', jump: '▲', block: '▼', jab: ',', kick: '.', special: '/' },
  },
};
