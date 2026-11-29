// Ember Clash — keyboard input for both players.
// One job: turn raw key events into per-player held / just-pressed state.
// Held keys drive movement and blocking; just-pressed keys fire attacks
// and jumps exactly once per press, so inputs come out when meant.

const held = new Set();
const pressed = new Set(); // codes pressed since the last frame was consumed

export function installKeyboard() {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    // Keep the page from scrolling on arrows / space while fighting.
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    held.add(event.code);
    pressed.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
}

// Read one player's keys. `mapping` is one entry of CONTROLS from config.js.
// Returns { left, right, jump, block, jab, kick, special } where each attack
// field is true only on the frame its key went down.
export function readPlayerInput(mapping) {
  const take = (code) => {
    if (pressed.has(code)) { pressed.delete(code); return true; }
    return false;
  };
  return {
    left: held.has(mapping.left),
    right: held.has(mapping.right),
    jump: take(mapping.jump),
    block: held.has(mapping.block),
    jab: take(mapping.jab),
    kick: take(mapping.kick),
    special: take(mapping.special),
    anyKey: pressed.size > 0,
  };
}

// True once, on the frame the named key went down (menus use this for
// Enter, 1, 2, R and T, which belong to no fighter's mapping).
export function takeKey(code) {
  if (pressed.has(code)) { pressed.delete(code); return true; }
  return false;
}

// True when any key went down since the last frame (menus use this).
export function anyKeyPressed() {
  return pressed.size > 0;
}

// Discard stale presses, e.g. keys tapped while a banner was up.
export function clearPresses() {
  pressed.clear();
}

// A scripted input source for the CPU opponent and for automated tests:
// it speaks the same shape readPlayerInput returns.
export function makeScriptedInput() {
  const state = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
  return {
    state,
    read() {
      const out = { ...state, anyKey: false };
      state.jump = false; state.jab = false; state.kick = false; state.special = false;
      return out;
    },
  };
}
