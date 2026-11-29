// Ember Clash — the match itself.
// One job: run the game. Owns the loop, the match state machine
// (title → round intro → fight → round end → match end), the timer, the
// round and match winners, and the wiring between input, fighters,
// combat, the CPU brain and the renderer.

import { ARENA, MATCH, FIGHTERS, CONTROLS } from './config.js';
import { Fighter, FighterState } from './fighter.js';
import { Combat } from './combat.js';
import { CpuBrain } from './ai.js';
import { installKeyboard, readPlayerInput, anyKeyPressed, clearPresses, makeScriptedInput, takeKey } from './input.js';
import { renderFrame } from './render.js';
import { applyShot } from './shots.js';
import { ensureAudio, sfx } from './audio.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const game = {
  mode: 'title', // title | intro | fight | roundEnd | matchEnd
  vsCpu: false,
  fighters: {
    ember: new Fighter(FIGHTERS.ember, 420, true),
    rime: new Fighter(FIGHTERS.rime, 860, false),
  },
  combat: new Combat(),
  cpu: new CpuBrain(),
  cpuInput: makeScriptedInput(),
  round: 1,
  timerSeconds: MATCH.roundTimeSeconds,
  timerFrames: 0,
  banner: null,
  matchWinner: null,
  roundWinner: null,
  frozenForShot: false,
  frame: 0,
};

const INTRO_FRAMES = 110;
const ROUND_END_FRAMES = 150;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / ARENA.width, window.innerHeight / ARENA.height);
  canvas.width = ARENA.width;
  canvas.height = ARENA.height;
  canvas.style.width = `${Math.floor(ARENA.width * scale)}px`;
  canvas.style.height = `${Math.floor(ARENA.height * scale)}px`;
}

function setBanner(text, sub, color, ttl) {
  game.banner = { text, sub: sub ?? '', color, age: 0, ttl: ttl ?? 70 };
}

function startMatch() {
  game.fighters.ember.roundsWon = 0;
  game.fighters.rime.roundsWon = 0;
  game.round = 1;
  game.matchWinner = null;
  game.combat.reset();
  game.cpu.reset();
  startRound();
}

function startRound() {
  const { ember, rime } = game.fighters;
  ember.reset(420, true);
  rime.reset(860, false);
  game.combat.reset();
  game.timerSeconds = MATCH.roundTimeSeconds;
  game.timerFrames = 0;
  game.roundWinner = null;
  game.mode = 'intro';
  game.frame = 0;
  setBanner(`ROUND ${game.round}`, game.round === 1 ? 'First to two rounds takes the match' : '', '#ffffff', INTRO_FRAMES);
  sfx.roundStart();
  announceStatus(`Round ${game.round}. Fight!`);
}

function endRound(winner, reason) {
  if (game.mode === 'roundEnd') return;
  game.mode = 'roundEnd';
  game.frame = 0;
  game.roundWinner = winner;
  if (winner) {
    winner.roundsWon += 1;
    winner.setState(FighterState.WIN);
    const loser = winner === game.fighters.ember ? game.fighters.rime : game.fighters.ember;
    if (loser.alive) loser.setState(FighterState.KO);
    setBanner(reason === 'timeout' ? 'TIME UP!' : 'K.O.!', `${winner.name} TAKES THE ROUND`, '#ffd166', ROUND_END_FRAMES);
    sfx.ko();
    announceStatus(`${winner.name} takes round ${game.round}.`);
  } else {
    setBanner('DRAW', 'No one takes the round', '#ffffff', ROUND_END_FRAMES);
    announceStatus(`Round ${game.round} is a draw.`);
  }
  clearPresses();
}

function endMatch() {
  game.mode = 'matchEnd';
  const { ember, rime } = game.fighters;
  game.matchWinner = ember.roundsWon > rime.roundsWon ? ember : rime.roundsWon > ember.roundsWon ? rime : null;
  if (game.matchWinner) sfx.roundWin();
  announceStatus(game.matchWinner ? `${game.matchWinner.name} wins the match.` : 'The match is a draw.');
}

function announceStatus(text) {
  statusEl.textContent = text;
}

function updateFight() {
  const { ember, rime } = game.fighters;
  const combat = game.combat;

  // Inputs: Ember always on keys; Rime on keys or on the CPU brain.
  const emberInput = readPlayerInput(CONTROLS.ember);
  let rimeInput;
  if (game.vsCpu) {
    game.cpu.decide(rime, ember, game.cpuInput.state);
    rimeInput = game.cpuInput.read();
  } else {
    rimeInput = readPlayerInput(CONTROLS.rime);
  }

  if (combat.frozen) {
    combat.step(ember, rime); // ticks the hit-stop down, nothing else moves
    return;
  }

  ember.update(emberInput, rime);
  rime.update(rimeInput, ember);
  combat.separateBodies(ember, rime);
  combat.step(ember, rime);

  // Timer: one second per 60 frames.
  game.timerFrames++;
  if (game.timerFrames >= 60) {
    game.timerFrames = 0;
    game.timerSeconds--;
  }

  // Round end: a KO, or the clock running out.
  if (!ember.alive || !rime.alive) {
    endRound(ember.alive ? ember : rime, 'ko');
  } else if (game.timerSeconds <= 0) {
    if (ember.health === rime.health) endRound(null, 'timeout');
    else endRound(ember.health > rime.health ? ember : rime, 'timeout');
  }
}

function update() {
  game.frame++;
  if (game.banner) {
    game.banner.age++;
    if (game.banner.age > game.banner.ttl) game.banner = null;
  }

  if (game.mode === 'title') {
    if (takeKey('Digit1')) { game.vsCpu = false; clearPresses(); }
    if (takeKey('Digit2')) { game.vsCpu = true; clearPresses(); }
    if (takeKey('Enter') || takeKey('NumpadEnter')) { ensureAudio(); startMatch(); }
    return;
  }
  if (game.mode === 'intro') {
    if (game.frame >= INTRO_FRAMES) {
      game.mode = 'fight';
      game.frame = 0;
      setBanner('FIGHT!', '', '#ff5a3c', 40);
      clearPresses();
    }
    return;
  }
  if (game.mode === 'fight') {
    updateFight();
    return;
  }
  if (game.mode === 'roundEnd') {
    // Let the KO pose and banner play out, then the next round or the match end.
    game.combat.updateParticles();
    if (game.frame >= ROUND_END_FRAMES) {
      if (game.roundWinner && game.roundWinner.roundsWon >= MATCH.roundsToWin) endMatch();
      else {
        game.round++;
        startRound();
      }
    }
    return;
  }
  if (game.mode === 'matchEnd') {
    if (takeKey('KeyR')) { startMatch(); }
    else if (takeKey('KeyT')) { game.mode = 'title'; clearPresses(); }
  }
}

// Clicks: the title screen and the match-end screen are clickable too.
canvas.addEventListener('pointerdown', () => {
  ensureAudio();
  if (game.mode === 'title') startMatch();
  else if (game.mode === 'matchEnd') startMatch();
});

window.addEventListener('resize', fitCanvas);
window.addEventListener('keydown', ensureAudio, { once: false });

installKeyboard();
fitCanvas();

// Staged screenshot scenes: ?shot=title|cover|special|ko freezes the
// simulation and shows one real rendered state of the game.
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName && applyShot(game, shotName)) {
  game.frozenForShot = true;
  document.title = `Ember Clash — ${shotName}`;
}

function loop() {
  if (!game.frozenForShot) update();
  renderFrame(ctx, game, performance.now() / 16.7);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Test and automation hook: read-only state for play-testing scripts.
window.__emberClash = {
  game,
  fighters: game.fighters,
  startMatch,
  version: '1.0.0',
};
