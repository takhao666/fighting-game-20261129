// Ember Clash — staged screenshot scenes.
// One job: arrange a real, running game state for a screenshot. The game
// itself renders every scene — this file only sets positions, health and
// a mid-action pose, then the normal loop draws it. Used with ?shot=
// on the page URL, e.g. index.html?shot=cover.

import { FighterState } from './fighter.js';

// Apply one named scene to a fresh match. Returns true when the name is
// known; unknown names leave the game alone.
export function applyShot(game, name) {
  const { ember, rime } = game.fighters;
  const combat = game.combat;

  const midFight = () => {
    game.mode = 'fight';
    game.round = 2;
    ember.reset(520, true);
    rime.reset(760, false);
    ember.roundsWon = 1;
    rime.roundsWon = 0;
    ember.health = 62;
    rime.health = 71;
    ember.meter = 58;
    rime.meter = 34;
    game.timerSeconds = 41;
    game.banner = null;
    combat.reset();
  };

  switch (name) {
    case 'title':
      game.mode = 'title';
      game.vsCpu = false;
      return true;
    case 'cover': {
      // Both fighters close in, Ember's roundhouse mid-swing with a spark.
      midFight();
      ember.x = 560;
      rime.x = 700;
      ember.startAttack('kick');
      ember.moveFrame = 12; // inside the active frames
      rime.state = FighterState.HITSTUN;
      rime.stateFrames = 14;
      rime.flashFrames = 6;
      combat.burst(668, rime.y - 100, '#ffb347', 26, 7);
      combat.burst(668, rime.y - 100, '#ffffff', 10, 4);
      combat.burst(668, rime.y - 100, '#ffd166', 12, 3);
      return true;
    }
    case 'special': {
      // Rime's Shard Volley flying at Ember while Ember throws Foxfire back.
      midFight();
      ember.x = 470;
      rime.x = 810;
      ember.health = 78;
      rime.health = 55;
      ember.meter = 12;
      rime.meter = 8;
      combat.projectiles.push({
        id: 9001, owner: ember, kind: 'emberball',
        x: 620, y: ember.y - 92, vx: 9.5, radius: 15,
        damage: 11, chipDamage: 3, color: '#ff7a2f', life: 120,
      });
      combat.projectiles.push({
        id: 9002, owner: rime, kind: 'shard',
        x: 700, y: rime.y - 104, vx: -8, radius: 13,
        damage: 13, chipDamage: 4, color: '#7fe3ff', life: 120,
      });
      ember.startAttack('special');
      ember.moveFrame = 15;
      rime.startAttack('special');
      rime.moveFrame = 15;
      return true;
    }
    case 'ko': {
      // The round just ended: Rime down, Ember in a victory pose, K.O. up.
      midFight();
      ember.x = 600;
      rime.x = 780;
      rime.health = 0;
      rime.setState(FighterState.KO);
      ember.health = 44;
      ember.roundsWon = 1;
      ember.setState(FighterState.WIN);
      game.banner = { text: 'K.O.!', sub: 'EMBER TAKES THE ROUND', color: '#ffd166', age: 10 };
      combat.burst(780, rime.y - 60, '#7fe3ff', 22, 6);
      return true;
    }
    default:
      return false;
  }
}
