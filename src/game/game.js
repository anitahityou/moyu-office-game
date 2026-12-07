import { ACTIONS, DIFFICULTIES, GAME, dampAngle, mulberry32 } from './config.js';

const angleTo = (from, target) => Math.atan2(target.x - from.x, target.z - from.z);

export class OfficeGame {
  constructor(seed = 20261203) {
    this.random = mulberry32(seed);
    this.events = [];
    this.difficulty = 'easy';
    this.reset();
  }

  reset(difficulty = this.difficulty) {
    this.difficulty = DIFFICULTIES[difficulty] ? difficulty : 'easy';
    this.rules = DIFFICULTIES[this.difficulty];
    this.mode = 'intro';
    this.action = 'work';
    this.score = 0;
    this.strikes = 0;
    this.remaining = this.rules.shiftSeconds;
    this.suspicion = 0;
    this.combo = 1;
    this.bestCombo = 1;
    this.safeStops = 0;
    this.actionTime = 0;
    this.caughtTimer = 0;
    this.success = false;
    this.events.length = 0;
    this.random = mulberry32(20261203);
  }

  start(difficulty = this.difficulty) {
    if (this.mode === 'intro' || this.mode === 'ended' || difficulty !== this.difficulty) this.reset(difficulty);
    this.mode = 'playing';
    this.events.push('start');
  }

  togglePause() {
    if (this.mode === 'playing') this.mode = 'paused';
    else if (this.mode === 'paused') this.mode = 'playing';
  }

  choose(action) {
    if (this.mode !== 'playing' || !ACTIONS[action]) return;
    if (action === 'work' || action === this.action) {
      this.work();
      return;
    }
    this.action = action;
    this.actionTime = 0;
    this.events.push(`action:${action}`);
  }

  work() {
    if (this.action !== 'work') {
      if (this.actionTime >= 1.1 && this.suspicion < 0.95) {
        this.combo = Math.min(5, this.combo + 1);
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        this.safeStops += 1;
        this.events.push('safe-stop');
      } else {
        this.combo = 1;
      }
    }
    this.action = 'work';
    this.actionTime = 0;
  }

  update(dt, visible) {
    if (this.mode === 'caught') {
      this.caughtTimer -= dt;
      if (this.caughtTimer <= 0) {
        if (this.strikes >= this.rules.maxStrikes) {
          this.mode = 'ended';
          this.success = false;
          this.events.push('ended');
        } else {
          this.mode = 'playing';
          this.suspicion = 0;
        }
      }
      return;
    }
    if (this.mode !== 'playing') return;

    this.remaining = Math.max(0, this.remaining - dt);
    if (this.action !== 'work') {
      this.actionTime += dt;
      this.score += ACTIONS[this.action].scoreRate * this.rules.scoreMultiplier * (1 + (this.combo - 1) * 0.1) * dt;
      if (visible) this.suspicion += ACTIONS[this.action].suspicionRate * this.rules.suspicionMultiplier * dt;
      else this.suspicion -= GAME.suspicionDecay * this.rules.decayMultiplier * dt;
    } else {
      this.suspicion -= GAME.suspicionDecay * this.rules.decayMultiplier * 1.35 * dt;
    }
    this.suspicion = Math.max(0, Math.min(1, this.suspicion));

    if (this.suspicion >= 1) {
      this.strikes += 1;
      this.mode = 'caught';
      this.caughtTimer = 1.65;
      this.action = 'work';
      this.actionTime = 0;
      this.combo = 1;
      this.events.push('caught');
      return;
    }
    if (this.score >= this.rules.targetSlack - 1e-9) {
      this.score = this.rules.targetSlack;
      this.mode = 'ended';
      this.success = true;
      this.events.push('ended');
    } else if (this.remaining <= 0) {
      this.mode = 'ended';
      this.success = false;
      this.events.push('ended');
    }
  }

  snapshot() {
    return {
      mode: this.mode, action: this.action, score: this.score,
      strikes: this.strikes, remaining: this.remaining,
      suspicion: this.suspicion, combo: this.combo,
      bestCombo: this.bestCombo, safeStops: this.safeStops,
      success: this.success, difficulty: this.difficulty,
      targetSlack: this.rules.targetSlack, maxStrikes: this.rules.maxStrikes,
      visionDistance: this.rules.visionDistance, shiftSeconds: this.rules.shiftSeconds,
    };
  }
}

export class BossAI {
  constructor(root, badge, seed = 7719) {
    this.root = root;
    this.badge = badge;
    this.random = mulberry32(seed);
    this.difficulty = 'easy';
    this.rules = DIFFICULTIES.easy;
    this.points = [
      { x: -5.9, z: -4.25 }, { x: 0.2, z: -4.45 },
      { x: 6.15, z: -3.7 }, { x: 6.35, z: 0.65 },
      { x: 5.4, z: 4.65 }, { x: -0.8, z: 4.75 },
      { x: -6.15, z: 3.85 }, { x: -6.4, z: -0.25 },
    ];
    this.reset();
  }

  reset() {
    this.root.position.set(this.points[0].x, 0, this.points[0].z);
    this.root.rotation.y = Math.PI * 0.5;
    this.index = 1;
    this.state = 'pause';
    this.timer = 2.8;
    this.targetAngle = Math.PI * 0.5;
    this.moving = false;
    this.label = '熟悉环境';
    this.random = mulberry32(7719);
  }

  setDifficulty(difficulty) {
    this.difficulty = DIFFICULTIES[difficulty] ? difficulty : 'easy';
    this.rules = DIFFICULTIES[this.difficulty];
    this.reset();
  }

  beginPause(playerPosition) {
    this.state = 'pause';
    const watchesPlayer = this.random() < this.rules.watchChance;
    this.targetAngle = watchesPlayer
      ? angleTo(this.root.position, playerPosition)
      : this.root.rotation.y + (this.random() - 0.5) * Math.PI * 1.5;
    this.timer = this.rules.pauseMin + this.random() * this.rules.pauseRange;
    this.label = watchesPlayer ? '回头巡视' : '驻足观察';
  }

  update(dt, playerPosition, confronting = false) {
    this.moving = false;
    if (confronting) {
      this.state = 'confronting';
      this.label = '发现你了';
      this.targetAngle = angleTo(this.root.position, playerPosition);
      this.root.rotation.y = dampAngle(this.root.rotation.y, this.targetAngle, 8, dt);
      return;
    }
    if (this.state === 'confronting') this.state = 'pause';

    if (this.state === 'pause') {
      this.timer -= dt;
      this.root.rotation.y = dampAngle(this.root.rotation.y, this.targetAngle, this.rules.bossTurnSpeed, dt);
      if (this.timer <= 0) this.state = 'patrol';
    } else {
      const target = this.points[this.index];
      const dx = target.x - this.root.position.x;
      const dz = target.z - this.root.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 0.12) {
        this.index = (this.index + 1) % this.points.length;
        this.beginPause(playerPosition);
      } else {
        const step = Math.min(distance, this.rules.bossSpeed * dt);
        this.root.position.x += (dx / distance) * step;
        this.root.position.z += (dz / distance) * step;
        this.targetAngle = Math.atan2(dx, dz);
        this.root.rotation.y = dampAngle(this.root.rotation.y, this.targetAngle, 9, dt);
        this.moving = true;
        this.label = '巡逻中';
      }
    }
    this.badge.update(this.label, this.state === 'confronting' ? '#fff7e8' : '#17332f', this.state === 'confronting' ? '#d94f45' : '#eff5df');
  }

  canSee(playerPosition, occluders = []) {
    const dx = playerPosition.x - this.root.position.x;
    const dz = playerPosition.z - this.root.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance > this.rules.visionDistance || distance < 0.001) return false;
    const targetAngle = Math.atan2(dx, dz);
    let delta = (targetAngle - this.root.rotation.y + Math.PI) % (Math.PI * 2) - Math.PI;
    if (delta < -Math.PI) delta += Math.PI * 2;
    if (Math.abs(delta) > this.rules.visionHalfAngle) return false;
    return !occluders.some((box) => segmentHitsBox(this.root.position, playerPosition, box));
  }
}

function segmentHitsBox(start, end, box) {
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  let near = 0;
  let far = 1;
  for (const [origin, direction, min, max] of [
    [start.x, dx, box.minX, box.maxX],
    [start.z, dz, box.minZ, box.maxZ],
  ]) {
    if (Math.abs(direction) < 0.00001) {
      if (origin < min || origin > max) return false;
    } else {
      const a = (min - origin) / direction;
      const b = (max - origin) / direction;
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
      if (near > far) return false;
    }
  }
  return far > 0.04 && near < 0.96;
}
