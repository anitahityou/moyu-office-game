export const GAME = Object.freeze({
  shiftSeconds: 90,
  targetSlack: 100,
  maxStrikes: 3,
  fixedStep: 1 / 60,
  bossSpeed: 1.55,
  bossTurnSpeed: 2.8,
  visionDistance: 8.4,
  visionHalfAngle: Math.PI * 0.22,
  suspicionDecay: 0.62,
});

export const DIFFICULTIES = Object.freeze({
  easy: Object.freeze({
    id: 'easy', label: '简单', shiftSeconds: 90, targetSlack: 100, maxStrikes: 3,
    bossSpeed: 1.55, bossTurnSpeed: 2.8, visionDistance: 8.4, visionHalfAngle: Math.PI * 0.22,
    suspicionMultiplier: 1, decayMultiplier: 1, scoreMultiplier: 1,
    watchChance: 0.48, pauseMin: 1.25, pauseRange: 1.65,
  }),
  hard: Object.freeze({
    id: 'hard', label: '困难', shiftSeconds: 75, targetSlack: 120, maxStrikes: 2,
    bossSpeed: 2.05, bossTurnSpeed: 3.8, visionDistance: 9.3, visionHalfAngle: Math.PI * 0.25,
    suspicionMultiplier: 1.28, decayMultiplier: 0.82, scoreMultiplier: 1,
    watchChance: 0.68, pauseMin: 0.85, pauseRange: 1.15,
  }),
});

export const ACTIONS = Object.freeze({
  work: {
    id: 'work', label: '认真工作', short: '工作', key: '空格',
    scoreRate: 0, suspicionRate: 0, hint: '安全第一，怀疑值持续下降',
  },
  phone: {
    id: 'phone', label: '刷手机', short: '手机', key: '1',
    scoreRate: 3, suspicionRate: 0.72, hint: '收益稳妥，暴露速度较慢',
  },
  sleep: {
    id: 'sleep', label: '打瞌睡', short: '瞌睡', key: '2',
    scoreRate: 4.5, suspicionRate: 1.02, hint: '收益更高，睡着很容易被发现',
  },
  game: {
    id: 'game', label: '玩电脑游戏', short: '游戏', key: '3',
    scoreRate: 6, suspicionRate: 1.36, hint: '收益最高，屏幕也最容易暴露',
  },
});

export const PALETTE = Object.freeze({
  ink: 0x152c2a,
  wall: 0xdde4dc,
  wallTrim: 0x9eaea4,
  floor: 0xaebbb1,
  floorLine: 0x93a49a,
  wood: 0xb97f56,
  woodLight: 0xd2a379,
  metal: 0x425b58,
  screen: 0x183c3b,
  mint: 0x77d6a4,
  yellow: 0xf4c95d,
  orange: 0xe77c53,
  red: 0xd94f45,
  paper: 0xf1f0df,
  blue: 0x6d9ea6,
});

export function mulberry32(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function damp(current, target, lambda, dt) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export function dampAngle(current, target, lambda, dt) {
  let delta = (target - current + Math.PI) % (Math.PI * 2) - Math.PI;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return current + delta * (1 - Math.exp(-lambda * dt));
}
