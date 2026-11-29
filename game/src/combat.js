// Ember Clash — combat resolution.
// One job: decide when attacks and projectiles land, and what a hit does:
// damage, chip through block, hit-stop that freezes the action for a beat,
// knockback, meter, sparks and screen shake. Fighters own their state;
// this file owns the moment two bodies meet.

import { MOVES, ARENA } from './config.js';
import { FighterState } from './fighter.js';
import { sfx } from './audio.js';

export class Combat {
  constructor() {
    this.hitstopFrames = 0; // while > 0 the whole fight freezes
    this.shakeFrames = 0;
    this.shakePower = 0;
    this.projectiles = [];
    this.particles = [];
    this.announcements = []; // floating combat text: "BLOCKED", "COUNTER!"
  }

  get frozen() { return this.hitstopFrames > 0; }

  reset() {
    this.hitstopFrames = 0;
    this.shakeFrames = 0;
    this.shakePower = 0;
    this.projectiles = [];
    this.particles = [];
    this.announcements = [];
  }

  // Keep the two bodies from passing through each other.
  separateBodies(a, b) {
    const overlap = (a.width / 2 + b.width / 2 - 8) - Math.abs(a.x - b.x);
    if (overlap <= 0 || !a.onGround || !b.onGround) return;
    const push = overlap / 2;
    const dir = a.x < b.x ? -1 : 1;
    a.x = Math.max(ARENA.leftWall + a.width / 2, a.x + dir * push);
    b.x = Math.min(ARENA.rightWall - b.width / 2, b.x - dir * push);
  }

  // Is `defender` holding block toward the attacker right now?
  isBlocking(defender, attacker) {
    if (defender.state !== FighterState.BLOCK && defender.state !== FighterState.BLOCKSTUN) return false;
    // Block only works facing the attacker.
    return defender.facingRight === (attacker.x >= defender.x);
  }

  // Resolve one attacker's melee swing against the defender this frame.
  resolveMelee(attacker, defender) {
    if (attacker.attackHasHit || !attacker.currentMove || attacker.currentMove === 'special') return;
    const box = attacker.attackBox();
    if (!box) return;
    const hurt = defender.hurtbox();
    if (!overlaps(box, hurt)) return;
    attacker.attackHasHit = true;
    const move = MOVES[attacker.currentMove];
    const blocked = this.isBlocking(defender, attacker);
    const dir = attacker.facingRight ? 1 : -1;
    defender.vx = dir * move.knockback;
    defender.takeHit(move, blocked);
    attacker.gainMeter(move.meterOnHit);
    defender.gainMeter(6);
    if (blocked) {
      sfx.block();
      this.burst(defender.x - dir * defender.width / 2, defender.y - defender.height * 0.6, '#9fd8ff', 8, 3);
      this.announce(defender.x, defender.y - defender.height - 18, 'BLOCKED', '#9fd8ff');
    } else {
      this.playHitSound(attacker.currentMove);
      this.hitstopFrames = Math.max(this.hitstopFrames, move.hitstopFrames);
      this.shakeFrames = 6;
      this.shakePower = move.damage >= 8 ? 7 : 4;
      this.burst(defender.x - dir * 10, defender.y - defender.height * 0.6, attacker.def.glow, 16, 5);
      this.burst(defender.x, defender.y - defender.height * 0.6, '#ffffff', 6, 3);
      if (move.damage >= 8) this.announce(defender.x, defender.y - defender.height - 18, 'HEAVY HIT', '#ffd166');
    }
  }

  playHitSound(moveKey) {
    if (moveKey === 'jab') sfx.jab();
    else if (moveKey === 'kick') sfx.kick();
    else sfx.sweep();
  }

  // Spawn a special's projectile on its active frame, once.
  spawnSpecials(attacker) {
    if (attacker.state !== FighterState.ATTACK || attacker.currentMove !== 'special') return;
    const move = MOVES.special;
    if (attacker.moveFrame === move.startupFrames && !attacker.attackHasHit) {
      attacker.attackHasHit = true;
      this.projectiles.push(attacker.spawnProjectile());
      sfx.special();
    }
  }

  updateProjectiles(defenders) {
    for (const p of this.projectiles) {
      p.x += p.vx;
      p.life--;
      for (const d of defenders) {
        if (d === p.owner || d.state === FighterState.KO) continue;
        const hurt = d.hurtbox();
        if (p.x + p.radius > hurt.x && p.x - p.radius < hurt.x + hurt.w && p.y > hurt.y && p.y < hurt.y + hurt.h) {
          const blocked = this.isBlocking(d, p.owner);
          const dir = p.vx > 0 ? 1 : -1;
          d.vx = dir * 6;
          d.takeProjectileHit(p, blocked);
          d.gainMeter(6);
          p.owner.gainMeter(10);
          if (blocked) {
            sfx.block();
            this.burst(p.x, p.y, '#9fd8ff', 8, 3);
          } else {
            sfx.projectileHit();
            this.hitstopFrames = Math.max(this.hitstopFrames, 5);
            this.shakeFrames = 5;
            this.shakePower = 5;
            this.burst(p.x, p.y, p.color, 18, 5);
          }
          p.life = 0;
          break;
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0 && p.x > -40 && p.x < ARENA.width + 40);
  }

  // One combat frame: hit-stop freezes everything, otherwise resolve.
  step(attackerA, attackerB) {
    if (this.hitstopFrames > 0) { this.hitstopFrames--; return; }
    if (this.shakeFrames > 0) this.shakeFrames--;
    this.resolveMelee(attackerA, attackerB);
    this.resolveMelee(attackerB, attackerA);
    this.spawnSpecials(attackerA);
    this.spawnSpecials(attackerB);
    this.updateProjectiles([attackerA, attackerB]);
    this.updateParticles();
    this.announcements = this.announcements.filter((a) => --a.life > 0);
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = (0.4 + Math.random() * 0.6) * speed;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 1,
        life: 14 + Math.floor(Math.random() * 12),
        maxLife: 26,
        size: 3 + Math.random() * 5, // chunky sparks, readable at a glance
        color,
      });
    }
  }

  updateParticles() {
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.25;
      p.life--;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  announce(x, y, text, color) {
    this.announcements.push({ x, y, text, color, life: 40 });
  }

  shakeOffset() {
    if (this.shakeFrames <= 0) return { x: 0, y: 0 };
    return {
      x: (Math.random() * 2 - 1) * this.shakePower,
      y: (Math.random() * 2 - 1) * this.shakePower * 0.6,
    };
  }
}

export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
