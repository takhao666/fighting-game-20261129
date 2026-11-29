// Ember Clash — the fighter.
// One job: one fighter's body, state machine and physics. A fighter is
// idle, walking, jumping, blocking, attacking, stunned, or knocked out;
// combat.js decides when hits land, this file decides how a fighter moves
// and what its body is doing on each frame.

import { ARENA, MOVES, PROJECTILES } from './config.js';

export const FighterState = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  BLOCK: 'block',
  ATTACK: 'attack',
  HITSTUN: 'hitstun',
  BLOCKSTUN: 'blockstun',
  KO: 'ko',
  WIN: 'win',
};

let nextProjectileId = 1;

export class Fighter {
  constructor(def, x, facingRight) {
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facingRight = facingRight;
    this.state = FighterState.IDLE;
    this.stateFrames = 0; // frames spent in the current state
    this.health = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.currentMove = null; // key of MOVES while attacking
    this.moveFrame = 0;
    this.attackHasHit = false;
    this.onGround = true;
    this.walkCycle = 0; // drives the walk animation
    this.flashFrames = 0; // white flash while taking a hit
    this.blockFlashFrames = 0;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get alive() { return this.health > 0; }
  get busy() { return this.state === FighterState.ATTACK || this.state === FighterState.HITSTUN || this.state === FighterState.BLOCKSTUN; }

  // The body's hurtbox, in arena coordinates.
  hurtbox() {
    const crouch = this.state === FighterState.BLOCK ? 10 : 0;
    return { x: this.x - this.width / 2, y: this.y - this.height + crouch, w: this.width, h: this.height - crouch };
  }

  // Where an attack can connect right now, or null outside its active frames.
  attackBox() {
    if (this.state !== FighterState.ATTACK || !this.currentMove) return null;
    const move = MOVES[this.currentMove];
    if (this.moveFrame < move.startupFrames || this.moveFrame >= move.startupFrames + move.activeFrames) return null;
    const dir = this.facingRight ? 1 : -1;
    const reach = move.range;
    return {
      x: this.facingRight ? this.x + this.width / 2 - 6 : this.x - this.width / 2 + 6 - reach,
      y: this.y - this.height * 0.72,
      w: reach,
      h: 34,
    };
  }

  startAttack(moveKey) {
    if (this.busy || !this.onGround) return false;
    if (!MOVES[moveKey]) return false;
    this.currentMove = moveKey;
    this.moveFrame = 0;
    this.attackHasHit = false;
    this.setState(FighterState.ATTACK);
    return true;
  }

  startSpecial() {
    if (this.busy || !this.onGround || this.meter < 50) return null;
    this.meter -= 50;
    this.startAttack('special');
    return true;
  }

  // Called on the special's active frame: spawn the projectile.
  spawnProjectile() {
    const kind = this.def.moves.special;
    const spec = PROJECTILES[kind];
    const dir = this.facingRight ? 1 : -1;
    return {
      id: nextProjectileId++,
      owner: this,
      kind,
      x: this.x + dir * (this.width / 2 + spec.radius + 4),
      y: this.y - this.height * 0.62,
      vx: dir * spec.speed,
      radius: spec.radius,
      damage: spec.damage,
      chipDamage: spec.chipDamage,
      color: spec.color,
      life: 130,
    };
  }

  takeHit(move, blocked) {
    if (blocked) {
      this.health = Math.max(1, this.health - move.chipDamage);
      this.blockFlashFrames = 6;
      this.setState(FighterState.BLOCKSTUN, move.blockstunFrames);
    } else {
      this.health = Math.max(0, this.health - move.damage);
      this.flashFrames = 7;
      this.setState(FighterState.HITSTUN, move.hitstunFrames);
      this.vx = 0;
    }
    if (this.health <= 0) this.setState(FighterState.KO);
  }

  takeProjectileHit(projectile, blocked) {
    if (blocked) {
      this.health = Math.max(1, this.health - projectile.chipDamage);
      this.blockFlashFrames = 6;
      this.setState(FighterState.BLOCKSTUN, 12);
    } else {
      this.health = Math.max(0, this.health - projectile.damage);
      this.flashFrames = 8;
      this.setState(FighterState.HITSTUN, 18);
      this.vx = 0;
    }
    if (this.health <= 0) this.setState(FighterState.KO);
  }

  gainMeter(amount) {
    this.meter = Math.min(100, this.meter + amount);
  }

  setState(state, frames = 0) {
    this.state = state;
    this.stateFrames = frames;
    if (state !== FighterState.ATTACK) { this.currentMove = null; this.moveFrame = 0; }
  }

  // One frame of movement and state timers. `input` is this fighter's
  // read input; `opponent` is used only to face the right way.
  update(input, opponent) {
    if (this.flashFrames > 0) this.flashFrames--;
    if (this.blockFlashFrames > 0) this.blockFlashFrames--;
    if (this.state === FighterState.KO || this.state === FighterState.WIN) return;

    // Face the opponent while free to act.
    if (!this.busy && this.onGround) this.facingRight = opponent.x >= this.x;

    if (this.state === FighterState.ATTACK) {
      this.moveFrame++;
      const move = MOVES[this.currentMove];
      const total = move.startupFrames + move.activeFrames + move.recoveryFrames;
      if (this.moveFrame >= total) this.setState(FighterState.IDLE);
      this.vx = 0;
    } else if (this.state === FighterState.HITSTUN || this.state === FighterState.BLOCKSTUN) {
      this.stateFrames--;
      if (this.stateFrames <= 0) this.setState(FighterState.IDLE);
      this.vx *= 0.86; // slide back while stunned
    } else {
      // Free to act: walk, jump, block, or start an attack.
      let moveDir = 0;
      if (input.left) moveDir -= 1;
      if (input.right) moveDir += 1;
      if (input.block && this.onGround) {
        this.setState(FighterState.BLOCK);
        moveDir = 0;
      } else if (this.state === FighterState.BLOCK && !input.block) {
        this.setState(FighterState.IDLE);
      }
      if (this.state === FighterState.BLOCK) {
        this.vx = 0;
      } else if (this.onGround) {
        this.vx = moveDir * this.def.walkSpeed;
        if (moveDir !== 0) {
          this.setState(FighterState.WALK);
          this.walkCycle += 0.22;
        } else if (this.state === FighterState.WALK) {
          this.setState(FighterState.IDLE);
        }
      }
      if (input.jump && this.onGround) {
        this.vy = -16.5;
        this.onGround = false;
        this.setState(FighterState.JUMP);
      }
      if (input.jab) this.startAttack('jab');
      else if (input.kick) this.startAttack(this.def.id === 'rime' ? 'sweep' : 'kick');
      else if (input.special) this.startSpecial();
    }

    // Gravity and floor.
    if (!this.onGround) {
      this.vy += ARENA.gravity;
      this.y += this.vy;
      if (this.y >= ARENA.groundY) {
        this.y = ARENA.groundY;
        this.vy = 0;
        this.onGround = true;
        if (this.state === FighterState.JUMP) this.setState(FighterState.IDLE);
      }
    }
    this.x += this.vx;
    const half = this.width / 2;
    this.x = Math.max(ARENA.leftWall + half, Math.min(ARENA.rightWall - half, this.x));
  }

  reset(x, facingRight) {
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facingRight = facingRight;
    this.health = 100;
    this.meter = 0;
    this.onGround = true;
    this.setState(FighterState.IDLE);
    this.flashFrames = 0;
    this.blockFlashFrames = 0;
  }
}
