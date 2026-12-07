import * as THREE from 'three';
import { ACTIONS, DIFFICULTIES, GAME, PALETTE, mulberry32 } from './game/config.js';
import { createPerson, createBossBadge, createVisionCone } from './game/characters.js';
import { createOffice, PLAYER_POSITION } from './game/office.js';
import { BossAI, OfficeGame } from './game/game.js';

const params = new URLSearchParams(location.search);
const CAPTURE = params.get('capture') === '1';
const random = mulberry32(41027);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.16;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('scene').appendChild(renderer.domElement);
renderer.domElement.setAttribute('aria-label', '可点击工位物品的体素夜景办公室');
renderer.domElement.setAttribute('role', 'img');

const scene = new THREE.Scene();
const sky = new THREE.Color(0x070d18);
scene.background = sky;
scene.fog = new THREE.Fog(sky, 38, 110);

const camera = new THREE.OrthographicCamera(-12, 12, 8, -8, 0.1, 220);
camera.position.set(17, 20, 22);
camera.lookAt(0, 0.9, 0);

scene.add(new THREE.HemisphereLight(0x91a9c4, 0x101723, 1.34));
const sun = new THREE.DirectionalLight(0xffdfae, 2.25);
sun.position.set(-10, 22, 13);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
sun.shadow.camera.left = -14;
sun.shadow.camera.right = 14;
sun.shadow.camera.top = 14;
sun.shadow.camera.bottom = -14;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 55;
sun.shadow.normalBias = 0.035;
scene.add(sun);
const fill = new THREE.DirectionalLight(0x72d9ee, 1.18);
fill.position.set(12, 9, -14);
scene.add(fill);
const deskGlow = new THREE.PointLight(0x67e8f2, 14, 13, 2);
deskGlow.position.set(0, 4.2, 0);
scene.add(deskGlow);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(18, 64).rotateX(-Math.PI / 2),
  new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.28 }),
);
ground.position.y = -0.68;
ground.receiveShadow = true;
scene.add(ground);

const starCount = 720;
const stars = new THREE.InstancedMesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false }),
  starCount,
);
const starMatrix = new THREE.Matrix4();
const starColor = new THREE.Color();
camera.updateMatrixWorld(true);
const starOrigin = camera.position.clone().add(new THREE.Vector3(0, 0, -75).applyQuaternion(camera.quaternion));
const starRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
const starUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
for (let i = 0; i < starCount; i += 1) {
  const size = 0.025 + random() * (i % 17 === 0 ? 0.13 : 0.065);
  const position = starOrigin.clone()
    .addScaledVector(starRight, (random() - 0.5) * 74)
    .addScaledVector(starUp, (random() - 0.5) * 48);
  starMatrix.makeScale(size, size, size);
  starMatrix.setPosition(position);
  stars.setMatrixAt(i, starMatrix);
  starColor.setHex(i % 19 === 0 ? 0xffd166 : i % 13 === 0 ? 0x8d9cff : 0xd9f3ff);
  stars.setColorAt(i, starColor);
}
scene.add(stars);

const skyline = new THREE.Group();
for (let i = 0; i < 16; i += 1) {
  const width = 3 + random() * 5;
  const height = 3 + random() * 9;
  const building = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 3 + random() * 4),
    new THREE.MeshStandardMaterial({ color: i % 2 ? 0x111e2c : 0x152536, roughness: 1 }),
  );
  building.position.set((i - 8) * 7, height / 2 - 0.65, -32 - random() * 24);
  skyline.add(building);
}
scene.add(skyline);

const environment = createOffice(scene);
const player = createPerson({ shirt: 0xd8855e, seated: true });
player.root.position.copy(PLAYER_POSITION);
scene.add(player.root);

const sleepTarget = new THREE.Mesh(
  new THREE.BoxGeometry(0.95, 1.0, 0.85),
  new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
);
sleepTarget.position.set(0, 1.88, 0);
sleepTarget.userData.action = 'sleep';
sleepTarget.userData.label = '打瞌睡 · 更高收益';
player.root.add(sleepTarget);
environment.clickTargets.push(sleepTarget);

const coworkers = [
  { x: -3.8, z: -3.25, shirt: 0x5d9a8a },
  { x: 0.65, z: -3.5, shirt: 0x6f929f },
  { x: -3.95, z: 1.05, shirt: 0xa58b67 },
].map((data) => {
  const person = createPerson({ shirt: data.shirt, seated: true });
  person.root.position.set(data.x, 0, data.z);
  scene.add(person.root);
  return person;
});

const boss = createPerson({ shirt: 0x35534e, seated: false, boss: true });
boss.root.scale.setScalar(1.07);
scene.add(boss.root);
const visionCones = Object.fromEntries(Object.values(DIFFICULTIES).map((rules) => [
  rules.id, createVisionCone(rules.visionDistance, rules.visionHalfAngle),
]));
let visionCone = visionCones.easy;
for (const [difficulty, cone] of Object.entries(visionCones)) {
  cone.visible = difficulty === 'easy';
  boss.root.add(cone);
}
const bossBadge = createBossBadge();
boss.root.add(bossBadge.sprite);
const bossAI = new BossAI(boss.root, bossBadge);

const playerRing = new THREE.Mesh(
  new THREE.RingGeometry(0.55, 0.67, 32).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: PALETTE.mint, transparent: true, opacity: 0.7, depthWrite: false }),
);
playerRing.position.set(PLAYER_POSITION.x, 0.105, PLAYER_POSITION.z);
scene.add(playerRing);

const game = new OfficeGame();
const ui = Object.fromEntries([
  'timer', 'score', 'score-target', 'score-fill', 'score-progress', 'combo', 'strikes',
  'suspicion-label', 'suspicion-fill', 'suspicion-progress', 'suspicion-panel',
  'risk-hint', 'boss-status', 'boss-status-text', 'intro-modal', 'help-modal',
  'pause-modal', 'end-modal', 'toast', 'tooltip', 'caught-flash', 'performance',
  'end-title', 'end-copy', 'end-tag', 'end-score', 'end-combo', 'end-stops',
  'difficulty-label', 'progress-note', 'easy-best', 'hard-best', 'difficulty-description',
  'start-label', 'advance-button',
].map((id) => [id, document.getElementById(id)]));
const actionButtons = [...document.querySelectorAll('[data-action]')];
let lastAction = '';
let lastStatus = '';
let toastTimer = 0;
let simTime = 0;
let visibleToBoss = false;
let frozen = false;
let helpShouldResume = false;
let frameEMA = 1 / 60;
let frameCount = 0;
let qualityReduced = false;

const PROGRESS_KEY = 'moyu-progress-v1';
const defaultProgress = () => ({ hardUnlocked: false, easyBest: 0, hardBest: 0, easyWins: 0, hardWins: 0 });
function loadProgress() {
  const fallback = defaultProgress();
  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null');
    if (!saved || saved.version !== 1) return fallback;
    const safeNumber = (value) => Number.isFinite(value) ? Math.max(0, Math.min(9999, Math.floor(value))) : 0;
    const easyWins = safeNumber(saved.easyWins);
    return {
      hardUnlocked: saved.hardUnlocked === true || easyWins > 0,
      easyBest: safeNumber(saved.easyBest), hardBest: safeNumber(saved.hardBest),
      easyWins, hardWins: safeNumber(saved.hardWins),
    };
  } catch {
    return fallback;
  }
}
let progress = loadProgress();
let selectedDifficulty = params.get('difficulty') === 'hard' && progress.hardUnlocked ? 'hard' : 'easy';

function saveProgress() {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify({ version: 1, ...progress })); } catch { /* Storage can be unavailable in private contexts. */ }
}

function updateDifficultyUI() {
  for (const button of document.querySelectorAll('[data-difficulty]')) {
    const difficulty = button.dataset.difficulty;
    const locked = difficulty === 'hard' && !progress.hardUnlocked;
    const active = difficulty === selectedDifficulty;
    button.classList.toggle('active', active);
    button.classList.toggle('locked', locked);
    button.setAttribute('aria-pressed', active);
    button.setAttribute('aria-disabled', locked);
  }
  setText(ui['easy-best'], progress.easyWins > 0 ? `已通关 ${progress.easyWins} 次 · 最佳 ${progress.easyBest}` : progress.easyBest > 0 ? `最佳 ${progress.easyBest}` : '暂无记录');
  setText(ui['hard-best'], !progress.hardUnlocked ? '通关简单后解锁' : progress.hardWins > 0 ? `已通关 ${progress.hardWins} 次 · 最佳 ${progress.hardBest}` : progress.hardBest > 0 ? `最佳 ${progress.hardBest}` : '等待进阶挑战');
  setText(ui['progress-note'], progress.hardUnlocked ? '困难已解锁 · 记录自动保存' : '通关简单，解锁困难');
  setText(ui['difficulty-description'], selectedDifficulty === 'easy'
    ? '适合熟悉视线与收手节奏，先完成今日 KPI。'
    : '老板更快、视线更广，怀疑增长 +28%；需要更果断地收手。');
  setText(ui['start-label'], `开始${DIFFICULTIES[selectedDifficulty].label}挑战`);
}

function selectDifficulty(difficulty) {
  if (!DIFFICULTIES[difficulty]) return false;
  if (difficulty === 'hard' && !progress.hardUnlocked) {
    setText(ui['difficulty-description'], '困难尚未解锁：先在简单模式达到 100 KPI。');
    return false;
  }
  selectedDifficulty = difficulty;
  updateDifficultyUI();
  return true;
}

function applyDifficulty() {
  bossAI.setDifficulty(selectedDifficulty);
  for (const [difficulty, cone] of Object.entries(visionCones)) cone.visible = difficulty === selectedDifficulty;
  visionCone = visionCones[selectedDifficulty];
  visibleToBoss = bossAI.canSee(PLAYER_POSITION, environment.occluders);
}

function startRun() {
  game.reset(selectedDifficulty);
  applyDifficulty();
  game.start(selectedDifficulty);
  simTime = 0;
  processEvents();
  updateUI();
}

function showIntro() {
  game.reset(selectedDifficulty);
  applyDifficulty();
  simTime = 0;
  ui['end-modal'].hidden = true;
  ui['pause-modal'].hidden = true;
  ui['caught-flash'].hidden = true;
  ui['intro-modal'].hidden = false;
  updateDifficultyUI();
  updateUI();
  document.getElementById('start-button').focus();
}

function setText(element, value) {
  const text = String(value);
  if (element.textContent !== text) element.textContent = text;
}

function showToast(message) {
  if (CAPTURE) return;
  setText(ui.toast, message);
  ui.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ui.toast.classList.remove('show'), 1700);
}

function hideCaughtIfNeeded() {
  if (game.mode !== 'caught') ui['caught-flash'].hidden = true;
}

function showEnd() {
  ui['caught-flash'].hidden = true;
  ui['end-modal'].hidden = false;
  const newlyUnlocked = game.success && game.difficulty === 'easy' && !progress.hardUnlocked;
  const bestKey = `${game.difficulty}Best`;
  const winsKey = `${game.difficulty}Wins`;
  progress[bestKey] = Math.max(progress[bestKey], Math.floor(game.score));
  if (game.success) {
    progress[winsKey] += 1;
    if (game.difficulty === 'easy') progress.hardUnlocked = true;
  }
  saveProgress();
  updateDifficultyUI();
  const canAdvance = game.success && game.difficulty === 'easy';
  setText(ui['end-tag'], `今日总结 · ${game.rules.label} · ${game.success ? '安全下班' : '摸鱼失败'}`);
  setText(ui['end-title'], game.success
    ? game.difficulty === 'hard' ? '进阶挑战达成' : '摸鱼 KPI 达成'
    : game.strikes >= game.rules.maxStrikes ? '警告次数用尽' : '下班时间到了');
  setText(ui['end-copy'], game.success
    ? game.difficulty === 'hard' ? '你征服了更快的巡逻和更宽的视线，已完成最高阶挑战。' : newlyUnlocked ? '简单挑战完成，困难模式已解锁。老板会更快、更频繁地回头。' : '简单目标再次完成，随时可以进入困难模式刷新纪录。'
    : game.strikes >= game.rules.maxStrikes ? '老板已经记住你的工位。下次早点收手。' : '摸鱼值还未达标。别只盯着手机，观察巡逻空档再行动。');
  setText(ui['end-score'], Math.floor(game.score));
  setText(ui['end-combo'], `×${game.bestCombo}`);
  setText(ui['end-stops'], game.safeStops);
  ui['advance-button'].hidden = !canAdvance;
  const retry = document.getElementById('retry-button');
  retry.className = canAdvance ? 'text-button' : 'primary-button';
  setText(retry, canAdvance ? '重玩简单' : '再摸一天');
  (canAdvance ? ui['advance-button'] : retry).focus();
}

function processEvents() {
  for (const event of game.events) {
    if (event === 'start') {
      ui['intro-modal'].hidden = true;
      ui['end-modal'].hidden = true;
      ui['pause-modal'].hidden = true;
      ui['caught-flash'].hidden = true;
      showToast(`${game.rules.label}挑战 · 观察老板朝向，选择一种摸鱼方式`);
    } else if (event.startsWith('action:')) {
      const action = event.split(':')[1];
      showToast(`${ACTIONS[action].label}中 · 再点一次或按空格收手`);
    } else if (event === 'safe-stop') {
      showToast(`安全收手 · 收益连击 ×${(1 + (game.combo - 1) * 0.1).toFixed(1)}`);
    } else if (event === 'caught') {
      ui['caught-flash'].hidden = false;
    } else if (event === 'ended') {
      showEnd();
    }
  }
  game.events.length = 0;
}

function updateUI() {
  const state = game.snapshot();
  const seconds = Math.ceil(state.remaining);
  setText(ui.timer, `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`);
  setText(ui.score, Math.floor(state.score));
  setText(ui['score-target'], state.targetSlack);
  setText(ui['difficulty-label'], DIFFICULTIES[state.difficulty].label);
  ui['score-fill'].style.width = `${Math.min(100, state.score / state.targetSlack * 100)}%`;
  ui['score-progress'].setAttribute('aria-valuemax', state.targetSlack);
  ui['score-progress'].setAttribute('aria-valuenow', Math.floor(state.score));
  setText(ui.combo, `连击 ×${(1 + (state.combo - 1) * 0.1).toFixed(1)}`);
  setText(ui.strikes, Array.from({ length: state.maxStrikes }, (_, i) => i < state.strikes ? '●' : '○').join(' '));
  const suspicionPercent = Math.round(state.suspicion * 100);
  setText(ui['suspicion-label'], `${suspicionPercent}%`);
  ui['suspicion-fill'].style.width = `${suspicionPercent}%`;
  ui['suspicion-progress'].setAttribute('aria-valuenow', suspicionPercent);
  ui['suspicion-panel'].classList.toggle('danger', state.suspicion > 0.45);

  let status = 'safe';
  let statusText = '安全窗口 · 不在视线内';
  if (state.mode === 'intro') statusText = '等待上班';
  else if (state.mode === 'paused') statusText = '已暂停';
  else if (state.mode === 'caught') { status = 'danger'; statusText = '老板发现你了'; }
  else if (state.mode === 'ended') statusText = state.success ? '安全下班' : '今日结束';
  else if (visibleToBoss && state.action !== 'work') {
    status = 'danger'; statusText = '暴露中 · 立即恢复工作';
  } else if (visibleToBoss) {
    status = 'watch'; statusText = '老板注视中 · 保持工作';
  } else if (boss.root.position.distanceTo(PLAYER_POSITION) < state.visionDistance) {
    statusText = '视线之外 · 留意老板转身';
  }
  if (statusText !== lastStatus) {
    setText(ui['boss-status-text'], statusText);
    lastStatus = statusText;
  }
  ui['boss-status'].className = `boss-status ${status}`;
  setText(ui['risk-hint'], state.action === 'work'
    ? '老板转身时，才是你的时间。'
    : visibleToBoss ? '正在暴露！怀疑值满格将获得警告。' : ACTIONS[state.action].hint);

  for (const button of actionButtons) {
    const active = button.dataset.action === state.action;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', active);
  }
  if (lastAction !== state.action) {
    environment.setMonitorMode(state.action);
    lastAction = state.action;
  }
  const ringColor = state.action === 'work' ? PALETTE.mint : visibleToBoss ? PALETTE.red : PALETTE.yellow;
  playerRing.material.color.setHex(ringColor);
  const coneColor = state.suspicion > 0.15 ? PALETTE.orange : PALETTE.yellow;
  visionCone.material.color.setHex(coneColor);
  visionCone.userData.borderMaterial.color.setHex(coneColor);
  visionCone.material.opacity = 0.24 + state.suspicion * 0.2;
  hideCaughtIfNeeded();
}

function simulate(dt) {
  simTime += dt;
  const activeScene = game.mode !== 'paused' && game.mode !== 'ended';
  if (activeScene) {
    bossAI.update(dt, PLAYER_POSITION, game.mode === 'caught');
    visibleToBoss = bossAI.canSee(PLAYER_POSITION, environment.occluders);
    game.update(dt, visibleToBoss);
  }
  player.update(simTime, game.action, dt, false);
  boss.update(simTime, 'work', dt, bossAI.moving);
  coworkers.forEach((person, index) => person.update(simTime + index * 0.8, 'work', dt, false));
  processEvents();
}

function render() {
  updateUI();
  renderer.render(scene, camera);
}

function resize() {
  const aspect = innerWidth / innerHeight;
  const height = aspect >= 1.35 ? 17.2 : 23.5 / aspect;
  const width = height * aspect;
  camera.left = -width / 2;
  camera.right = width / 2;
  camera.top = height / 2;
  camera.bottom = -height / 2;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  if (frozen || CAPTURE) render();
}
addEventListener('resize', resize);
resize();

function chooseAction(action) {
  if (game.mode === 'intro' || game.mode === 'ended') return;
  game.choose(action);
  processEvents();
  updateUI();
}

actionButtons.forEach((button) => button.addEventListener('click', () => chooseAction(button.dataset.action)));
document.querySelectorAll('[data-difficulty]').forEach((button) => button.addEventListener('click', () => selectDifficulty(button.dataset.difficulty)));
document.getElementById('reset-progress').addEventListener('click', () => {
  progress = defaultProgress();
  selectedDifficulty = 'easy';
  saveProgress();
  updateDifficultyUI();
  setText(ui['progress-note'], '记录已重置 · 通关简单可重新解锁');
});
document.getElementById('start-button').addEventListener('click', startRun);
document.getElementById('retry-button').addEventListener('click', startRun);
document.getElementById('restart-button').addEventListener('click', startRun);
ui['advance-button'].addEventListener('click', () => { if (selectDifficulty('hard')) startRun(); });
document.getElementById('choose-difficulty-button').addEventListener('click', showIntro);

function setPaused(paused) {
  if (paused && game.mode === 'playing') game.mode = 'paused';
  else if (!paused && game.mode === 'paused') game.mode = 'playing';
  ui['pause-modal'].hidden = game.mode !== 'paused';
  if (game.mode === 'paused') document.getElementById('resume-button').focus();
  updateUI();
}
document.getElementById('pause-button').addEventListener('click', () => setPaused(game.mode === 'playing'));
document.getElementById('resume-button').addEventListener('click', () => setPaused(false));

function openHelp() {
  helpShouldResume = game.mode === 'playing';
  if (helpShouldResume) game.mode = 'paused';
  ui['help-modal'].hidden = false;
  ui['pause-modal'].hidden = true;
  document.querySelector('[data-close="help"]').focus();
}
function closeHelp() {
  ui['help-modal'].hidden = true;
  if (helpShouldResume && game.mode === 'paused') game.mode = 'playing';
  helpShouldResume = false;
  document.getElementById('help-button').focus();
}
document.getElementById('help-button').addEventListener('click', openHelp);
document.querySelectorAll('[data-close="help"]').forEach((button) => button.addEventListener('click', closeHelp));

addEventListener('keydown', (event) => {
  const visibleModal = [ui['help-modal'], ui['pause-modal'], ui['end-modal'], ui['intro-modal']].find((modal) => !modal.hidden);
  if (event.key === 'Tab' && visibleModal) {
    const focusable = [...visibleModal.querySelectorAll('button:not([disabled]):not([hidden])')];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    return;
  }
  if (event.key === 'Escape') {
    if (!ui['help-modal'].hidden) closeHelp();
    else if (game.mode === 'paused') setPaused(false);
    else if (game.mode === 'playing') setPaused(true);
    return;
  }
  if (game.mode !== 'playing') return;
  if (event.code === 'Space') { event.preventDefault(); chooseAction('work'); }
  else if (event.key === '1') chooseAction('phone');
  else if (event.key === '2') chooseAction('sleep');
  else if (event.key === '3') chooseAction('game');
  else if (event.key.toLowerCase() === 'p') setPaused(true);
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let hovered = null;
function pick(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  return raycaster.intersectObjects(environment.clickTargets, false)[0]?.object ?? null;
}
renderer.domElement.addEventListener('pointermove', (event) => {
  if (game.mode !== 'playing') { hovered = null; ui.tooltip.hidden = true; return; }
  hovered = pick(event);
  renderer.domElement.style.cursor = hovered ? 'pointer' : 'default';
  ui.tooltip.hidden = !hovered;
  if (hovered) {
    setText(ui.tooltip, hovered.userData.label);
    ui.tooltip.style.left = `${Math.min(innerWidth - 220, event.clientX + 15)}px`;
    ui.tooltip.style.top = `${Math.max(10, event.clientY - 42)}px`;
  }
});
renderer.domElement.addEventListener('pointerleave', () => { hovered = null; ui.tooltip.hidden = true; });
renderer.domElement.addEventListener('pointerdown', (event) => {
  if (game.mode !== 'playing') return;
  const target = pick(event);
  if (target) { event.preventDefault(); chooseAction(target.userData.action); }
});

const clock = new THREE.Clock();
let accumulator = 0;
function frame() {
  const rawDt = Math.min(clock.getDelta(), 0.05);
  if (!frozen) {
    frameEMA = frameEMA * 0.96 + rawDt * 0.04;
    frameCount += 1;
    if (!qualityReduced && frameCount > 240 && frameEMA > 0.03) {
      qualityReduced = true;
      renderer.setPixelRatio(1);
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.map?.dispose();
    }
    accumulator += rawDt;
    while (accumulator >= GAME.fixedStep) {
      simulate(GAME.fixedStep);
      accumulator -= GAME.fixedStep;
    }
    if (frameCount % 20 === 0) setText(ui.performance, `WEBGL · ${Math.round(1 / Math.max(frameEMA, 0.001))} FPS · ${renderer.info.render.calls} CALLS`);
  }
  render();
}

window.__seek = (time) => {
  frozen = true;
  accumulator = 0;
  simTime = 0;
  game.reset(selectedDifficulty);
  applyDifficulty();
  game.start(selectedDifficulty);
  ui['intro-modal'].hidden = true;
  ui['end-modal'].hidden = true;
  const requestedAction = params.get('action');
  if (ACTIONS[requestedAction] && requestedAction !== 'work') game.choose(requestedAction);
  const steps = Math.max(0, Math.min(10800, Math.round(Number(time || 0) / GAME.fixedStep)));
  for (let i = 0; i < steps; i += 1) simulate(GAME.fixedStep);
  game.events.length = 0;
  ui['caught-flash'].hidden = true;
  render();
};
window.__play = () => { frozen = false; clock.getDelta(); };
window.__officeGame = {
  snapshot: () => ({ ...game.snapshot(), visibleToBoss, boss: { x: boss.root.position.x, z: boss.root.position.z, angle: boss.root.rotation.y, state: bossAI.state } }),
  choose: chooseAction,
  start: startRun,
  work: () => chooseAction('work'),
  selectDifficulty,
  progress: () => ({ ...progress }),
  setBossPose: (x, z, angle) => {
    boss.root.position.set(x, 0, z);
    boss.root.rotation.y = angle;
    bossAI.state = 'pause';
    bossAI.timer = 99;
    bossAI.targetAngle = angle;
    visibleToBoss = bossAI.canSee(PLAYER_POSITION, environment.occluders);
    render();
  },
  tick: (seconds) => {
    const steps = Math.min(10800, Math.round(seconds / GAME.fixedStep));
    for (let i = 0; i < steps; i += 1) simulate(GAME.fixedStep);
    render();
    return window.__officeGame.snapshot();
  },
};
window.__GAME_METRICS__ = () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, fps: Math.round(1 / Math.max(frameEMA, 0.001)), pixelRatio: renderer.getPixelRatio() });

updateDifficultyUI();
render();
if (CAPTURE) {
  frozen = true;
  window.__seek(Number(params.get('t') || 5));
} else {
  const timeParam = params.get('t');
  if (timeParam !== null) window.__seek(Number(timeParam));
  renderer.setAnimationLoop(frame);
}
window.__SCENE_READY__ = true;
