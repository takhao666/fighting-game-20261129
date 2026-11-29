// Ember Clash — the CPU opponent.
// One job: decide what the second fighter does when no human is on the
// second pad. A simple readable state machine: close the distance, strike
// when in range, block when the player winds up, and spend meter on a
// special when the moment is right. It plays fair — it reacts, it does
// not read the player's inputs.

import { MOVES } from './config.js';

export class CpuBrain {
  constructor() {
    this.thinkTimer = 0; // frames until the next decision
    this.plan = 'approach';
    this.blockTimer = 0;
  }

  reset() {
    this.thinkTimer = 0;
    this.plan = 'approach';
    this.blockTimer = 0;
  }

  // Fill a scripted-input state for `me` against `foe`, then return it.
  // `out` is the mutable state object from makeScriptedInput.
  decide(me, foe, out) {
    const distance = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 1 : -1;
    const myRange = me.def.id === 'rime' ? MOVES.sweep.range : MOVES.kick.range;

    out.left = false;
    out.right = false;
    out.block = false;

    if (this.blockTimer > 0) {
      this.blockTimer--;
      out.block = true;
      return;
    }

    // If the foe is mid-swing and close, sometimes raise a block.
    if (foe.state === 'attack' && foe.currentMove && distance < 220 && Math.random() < 0.06) {
      this.blockTimer = 14 + Math.floor(Math.random() * 14);
      out.block = true;
      return;
    }

    this.thinkTimer--;
    if (this.thinkTimer <= 0) {
      this.thinkTimer = 12 + Math.floor(Math.random() * 18);
      if (distance > myRange + 30) this.plan = 'approach';
      else if (me.meter >= 50 && distance > 150 && Math.random() < 0.5) this.plan = 'special';
      else if (distance <= myRange) this.plan = Math.random() < 0.55 ? 'jab' : 'heavy';
      else this.plan = Math.random() < 0.7 ? 'approach' : 'jump-in';
    }

    switch (this.plan) {
      case 'approach':
        if (toward > 0) out.right = true; else out.left = true;
        break;
      case 'jump-in':
        if (toward > 0) out.right = true; else out.left = true;
        out.jump = true;
        this.plan = 'approach';
        break;
      case 'jab':
        out.jab = true;
        this.plan = 'approach';
        break;
      case 'heavy':
        out.kick = true;
        this.plan = 'approach';
        break;
      case 'special':
        out.special = true;
        this.plan = 'approach';
        break;
      default:
        break;
    }
  }
}
