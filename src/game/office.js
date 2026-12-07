import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from './config.js';

export const PLAYER_POSITION = new THREE.Vector3(3.15, 0, 1.1);

const material = (color, roughness = 0.82, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true });
const glow = (color, intensity = 1.6) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.5 });
const M = {
  wall: material(0x354756), trim: material(0x627387),
  floor: material(0x536170), metal: material(0x334454, 0.58, 0.2),
  dark: material(0x111d29), paper: material(0xc9d4cf),
  desk: material(0x617080), deskEdge: material(0x3c4d5d),
  cyan: glow(0x67e8f2), blueGlow: glow(0x6579ff),
  yellow: glow(0xffd166), orange: material(0xdf7754),
  mint: material(0x65bfa8), blue: material(0x527d9c),
  white: material(0xc9d7d8), plant: material(0x39775d), plantLight: material(0x65a46e),
};

function box(parent, size, position, mat, shadow = true) {
  const item = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  item.position.set(...position);
  item.castShadow = shadow;
  item.receiveShadow = shadow;
  parent.add(item);
  return item;
}

function canvasTexture(draw, width = 768, height = 384) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  draw(context, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapLinearFilter;
  return texture;
}

function makeScreenTextures() {
  const work = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#102331'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#173e4b'; ctx.fillRect(0, 0, w, 54);
    ctx.fillStyle = '#8debf2'; ctx.font = '700 22px monospace';
    ctx.fillText('Q4_SYNERGY_FINAL_28.xlsx', 24, 36);
    ctx.strokeStyle = '#284c58'; ctx.lineWidth = 2;
    for (let x = 20; x < w; x += 94) { ctx.beginPath(); ctx.moveTo(x, 54); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 54; y < h; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.fillStyle = '#4b9ca7'; ctx.fillRect(114, 152, 282, 46);
    ctx.fillStyle = '#d7a94c'; ctx.fillRect(490, 248, 188, 46);
    ctx.fillStyle = '#6e9aa5'; ctx.font = '18px monospace';
    ctx.fillText('ALIGN / SYNERGY / DELIVER', 26, 350);
  });
  const game = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#10152c'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#70ecf5'; ctx.font = '700 25px monospace';
    ctx.fillText('PIXEL FISHING // LEVEL 08', 24, 38);
    ctx.strokeStyle = '#253451'; ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 54); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 54; y < h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    const pixels = [[4,3],[5,3],[8,3],[9,3],[3,4],[4,4],[5,4],[6,4],[7,4],[8,4],[9,4],[10,4],[2,5],[3,5],[4,5],[5,5],[6,5],[7,5],[8,5],[9,5],[10,5],[11,5],[2,6],[3,6],[6,6],[7,6],[10,6],[11,6],[3,7],[4,7],[9,7],[10,7]];
    ctx.fillStyle = '#ffd166';
    pixels.forEach(([x, y]) => ctx.fillRect(210 + x * 28, 48 + y * 28, 24, 24));
    ctx.fillStyle = '#ef7657'; ctx.fillRect(344, 304, 112, 24); ctx.fillRect(372, 280, 56, 24);
  });
  return { work, game };
}

function makeMonitor(parent, position, textures, interactive = false) {
  const group = new THREE.Group();
  group.position.set(...position);
  parent.add(group);
  box(group, [0.13, 0.42, 0.13], [0, 0.21, 0], M.metal);
  box(group, [0.68, 0.07, 0.42], [0, 0.035, 0], M.metal);
  box(group, [1.34, 0.86, 0.13], [0, 0.79, 0], M.dark);
  const screenMaterial = new THREE.MeshStandardMaterial({ map: textures.work, emissive: 0x3d98aa, emissiveIntensity: 0.42, roughness: 0.48 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.7), screenMaterial);
  screen.userData.dynamic = true;
  screen.position.set(0, 0.8, -0.071);
  screen.rotation.y = Math.PI;
  group.add(screen);
  const backGlow = box(group, [0.42, 0.07, 0.025], [0, 0.79, 0.078], M.cyan, false);
  backGlow.userData.dynamic = true;
  for (let i = 0; i < 4; i += 1) box(group, [0.05, 0.2, 0.018], [-0.36 + i * 0.11, 0.77, 0.078], M.metal, false);
  if (interactive) {
    const target = box(group, [1.5, 1.15, 0.4], [0, 0.68, 0], new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), false);
    target.userData.action = 'game';
    target.userData.label = '玩电脑游戏 · 高收益 / 高风险';
    return { group, screenMaterial, backGlow, target };
  }
  return { group, screenMaterial, backGlow };
}

function makeChair(parent, x, z, rotation = 0, color = M.blue) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotation;
  parent.add(group);
  box(group, [0.12, 0.55, 0.12], [0, 0.42, 0], M.metal);
  box(group, [0.78, 0.18, 0.72], [0, 0.77, 0], color);
  const back = box(group, [0.8, 0.86, 0.16], [0, 1.22, -0.33], color);
  back.rotation.x = -0.08;
  box(group, [0.52, 0.08, 0.04], [0, 1.25, -0.23], M.cyan, false);
  for (const side of [-1, 1]) {
    box(group, [0.09, 0.09, 0.68], [side * 0.47, 1.02, 0], M.metal);
    box(group, [0.08, 0.35, 0.08], [side * 0.47, 0.88, 0], M.metal);
  }
  for (const side of [-1, 1]) box(group, [1.0, 0.08, 0.12], [0, 0.16, side * 0.2], M.metal).rotation.y = side * 0.7;
  return group;
}

function makePlant(parent, x, z, scale = 1) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  parent.add(group);
  box(group, [0.68, 0.58, 0.68], [0, 0.3, 0], M.orange);
  box(group, [0.76, 0.12, 0.76], [0, 0.57, 0], M.deskEdge);
  box(group, [0.12, 1.2, 0.12], [0, 1.12, 0], M.plant);
  const leaves = [[0,1.65,0],[-.34,1.42,.05],[.34,1.48,0],[0,1.38,.34],[.05,1.5,-.32],[-.25,1.82,-.12],[.25,1.88,.1]];
  leaves.forEach((p, index) => box(group, [0.42, 0.58, 0.24], p, index % 2 ? M.plant : M.plantLight).rotation.z = p[0] * 1.4);
  return group;
}

function makeDesk(parent, { x, z, rotation = 0, player = false, textures }) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotation;
  parent.add(group);
  box(group, [3.2, 0.18, 1.4], [0, 1.14, 0], M.desk);
  box(group, [3.22, 0.12, 0.09], [0, 1.08, 0.7], M.deskEdge);
  box(group, [2.5, 0.045, 0.025], [0, 1.1, 0.755], player ? M.yellow : M.cyan, false);
  for (const side of [-1, 1]) box(group, [0.14, 1.08, 1.15], [side * 1.38, 0.56, 0], M.metal);
  box(group, [0.52, 0.85, 0.92], [-1.03, 0.58, 0], M.deskEdge);
  for (let i = 0; i < 3; i += 1) {
    box(group, [0.42, 0.2, 0.04], [-1.03, 0.34 + i * 0.25, 0.48], M.metal);
    box(group, [0.14, 0.035, 0.025], [-1.03, 0.34 + i * 0.25, 0.51], M.cyan, false);
  }
  box(group, [0.75, 0.04, 0.27], [0, 1.25, -0.38], M.dark);
  for (let row = 0; row < 2; row += 1) for (let i = 0; i < 8; i += 1) {
    box(group, [0.065, 0.018, 0.055], [-0.29 + i * 0.083, 1.28, -0.45 + row * 0.09], i === 6 ? M.yellow : M.white, false);
  }
  const monitor = makeMonitor(group, [0, 1.23, 0.12], textures, player);
  const mug = box(group, [0.22, 0.28, 0.22], [-1.05, 1.36, -0.12], player ? M.orange : M.mint);
  box(mug, [0.1, 0.14, 0.08], [-0.15, 0, 0], M.metal, false);
  const paper = box(group, [0.54, 0.025, 0.7], [0.95, 1.25, -0.05], M.paper, false);
  paper.rotation.y = 0.12;
  box(group, [0.22, 0.012, 0.2], [1.1, 1.275, -0.22], M.yellow, false).rotation.y = -0.1;
  box(group, [0.42, 0.68, 0.65], [1.05, 0.43, -0.1], M.dark);
  box(group, [0.2, 0.2, 0.025], [1.05, 0.52, 0.235], player ? M.orange : M.blueGlow, false);
  box(group, [0.26, 0.04, 0.025], [1.05, 0.26, 0.235], M.cyan, false);
  box(group, [0.07, 0.6, 0.07], [-1.35, 1.52, -0.42], M.metal);
  box(group, [0.5, 0.12, 0.3], [-1.16, 1.84, -0.42], M.dark);
  box(group, [0.4, 0.035, 0.22], [-1.16, 1.77, -0.42], M.cyan, false);
  return { group, monitor };
}

function addWallSign(parent) {
  const texture = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#0b1b29'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#62dce9'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#d9f1ed'; ctx.font = '700 62px "Microsoft YaHei", sans-serif'; ctx.fillText('远见无限科技', 52, 108);
    ctx.fillStyle = '#67e8f2'; ctx.font = '24px monospace'; ctx.fillText('NIGHT SHIFT // ALWAYS BUSY', 56, 160);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(56, 198, 190, 10);
    for (let i = 0; i < 8; i += 1) { ctx.fillStyle = i % 2 ? '#67e8f2' : '#6579ff'; ctx.fillRect(570 + i * 15, 202 - i * 7, 10, 10); }
  }, 768, 256);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.5), new THREE.MeshStandardMaterial({ map: texture, emissive: 0x2c7e88, emissiveIntensity: 0.5, roughness: 0.65 }));
  sign.position.set(1.8, 2.75, -6.405);
  parent.add(sign);
}

function addPatrolMap(parent) {
  const texture = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#091723'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1d4654'; ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.fillStyle = '#67e8f2'; ctx.font = '700 34px monospace'; ctx.fillText('PATROL MAP', 28, 48);
    const points = [[75,110],[185,90],[290,140],[245,250],[120,270],[65,210]];
    ctx.strokeStyle = '#67e8f2'; ctx.lineWidth = 6; ctx.beginPath();
    points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y)); ctx.closePath(); ctx.stroke();
    points.forEach(([x,y], i) => { ctx.fillStyle = i === 2 ? '#ffd166' : '#67e8f2'; ctx.fillRect(x - 9, y - 9, 18, 18); });
    ctx.fillStyle = '#ef7657'; ctx.fillRect(300, 280, 26, 26);
    ctx.fillStyle = '#87a8b2'; ctx.font = '20px monospace'; ctx.fillText('BOSS // LIVE', 28, 350);
  }, 384, 384);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), new THREE.MeshStandardMaterial({ map: texture, emissive: 0x2b8794, emissiveIntensity: 0.55 }));
  screen.position.set(6.25, 2.68, -6.4);
  parent.add(screen);
  box(parent, [1.95, 0.08, 0.08], [6.25, 3.6, -6.37], M.yellow, false);
}

function addClock(parent) {
  const group = new THREE.Group();
  group.position.set(-3.4, 2.85, -6.36);
  parent.add(group);
  box(group, [0.94, 0.94, 0.12], [0, 0, 0], M.dark);
  box(group, [0.78, 0.78, 0.025], [0, 0, 0.075], M.paper, false);
  for (const [x,y] of [[0,.31],[.31,0],[0,-.31],[-.31,0]]) box(group, [0.07,0.07,0.02], [x,y,0.095], M.cyan, false);
  const hour = box(group, [0.04, 0.26, 0.025], [0, 0.1, 0.105], M.dark, false); hour.rotation.z = -0.7;
  const minute = box(group, [0.03, 0.33, 0.025], [0.12, 0.08, 0.11], M.orange, false); minute.rotation.z = 1.05;
}

function addVoxelFloor(parent, random) {
  const columns = 18;
  const rows = 13;
  const geometry = new THREE.BoxGeometry(0.97, 0.08, 0.97);
  const tiles = new THREE.InstancedMesh(geometry, M.floor, columns * rows);
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  let index = 0;
  for (let x = 0; x < columns; x += 1) {
    for (let z = 0; z < rows; z += 1) {
      matrix.makeTranslation(x - 8.5, 0.005, z - 6);
      tiles.setMatrixAt(index, matrix);
      const tone = 0.29 + random() * 0.085;
      color.setHSL(0.57, 0.13, tone);
      if (x >= 2 && x <= 6 && z >= 7 && z <= 10) color.offsetHSL(0.04, 0.08, -0.025);
      tiles.setColorAt(index, color);
      index += 1;
    }
  }
  tiles.receiveShadow = true;
  parent.add(tiles);
}

function addAisleLights(parent) {
  const points = [];
  for (let z = -5; z <= 5; z += 1) { points.push([-6.65,z],[6.9,z]); }
  for (let x = -5; x <= 5; x += 1) { points.push([x,-5.25],[x,5.65]); }
  const lights = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14,0.06,0.14), M.cyan, points.length);
  const matrix = new THREE.Matrix4();
  points.forEach(([x,z], index) => { matrix.makeTranslation(x,0.09,z); lights.setMatrixAt(index,matrix); });
  parent.add(lights);
}

function addLamp(parent, x, z, accent = M.cyan) {
  const group = new THREE.Group(); group.position.set(x,0,z); parent.add(group);
  box(group,[0.5,0.12,0.5],[0,0.09,0],M.metal);
  box(group,[0.12,2.75,0.12],[0,1.43,0],M.metal);
  box(group,[0.62,0.28,0.62],[0,2.85,0],M.dark);
  box(group,[0.46,0.18,0.46],[0,2.74,0],accent,false);
  box(group,[0.18,0.08,0.18],[0,3.06,0],M.yellow,false);
}

function mergeStaticMeshes(office) {
  office.updateMatrixWorld(true);
  const buckets = new Map();
  const candidates = [];
  office.traverse((item) => {
    if (!item.isMesh || item.isInstancedMesh || Array.isArray(item.material) || item.material.transparent) return;
    let ancestor = item;
    while (ancestor && ancestor !== office) {
      if (ancestor.userData.dynamic) return;
      ancestor = ancestor.parent;
    }
    const key = `${item.material.uuid}|${item.castShadow}|${item.receiveShadow}`;
    if (!buckets.has(key)) buckets.set(key, { material: item.material, cast: item.castShadow, receive: item.receiveShadow, geometries: [] });
    const geometry = item.geometry.clone().applyMatrix4(item.matrixWorld);
    buckets.get(key).geometries.push(geometry);
    candidates.push(item);
  });
  for (const item of candidates) item.removeFromParent();
  for (const bucket of buckets.values()) {
    const geometry = mergeGeometries(bucket.geometries, false);
    if (!geometry) continue;
    const combined = new THREE.Mesh(geometry, bucket.material);
    combined.castShadow = bucket.cast;
    combined.receiveShadow = bucket.receive;
    office.add(combined);
    bucket.geometries.forEach((item) => item.dispose());
  }
}

export function createOffice(scene) {
  const office = new THREE.Group();
  scene.add(office);
  const random = mulberry32(90210);
  const clickTargets = [];
  const occluders = [];
  const textures = makeScreenTextures();

  box(office, [18.6, 0.62, 13.6], [0, -0.34, 0], M.dark);
  box(office, [18.65, 0.13, 0.16], [0, -0.1, 6.77], M.cyan, false);
  box(office, [0.16, 0.13, 13.5], [9.25, -0.1, 0], M.blueGlow, false);
  addVoxelFloor(office, random);
  addAisleLights(office);

  box(office, [18.5, 4.3, 0.25], [0, 2.12, -6.55], M.wall);
  box(office, [0.25, 4.3, 13.2], [-9.12, 2.12, 0], M.wall);
  box(office, [18.5, 0.18, 0.18], [0, 0.25, -6.37], M.trim);
  box(office, [0.18, 0.18, 13.2], [-8.94, 0.25, 0], M.trim);
  box(office, [18.2, 0.07, 0.06], [0, 0.42, -6.23], M.cyan, false);
  box(office, [0.06, 0.07, 12.8], [-8.8, 0.42, 0], M.cyan, false);
  for (let x = -8; x <= 8; x += 2) box(office,[0.1,3.5,0.12],[x,2.05,-6.35],M.metal);

  for (let i = 0; i < 3; i += 1) {
    const windowGroup = new THREE.Group();
    windowGroup.position.set(-8.96, 2.45, -3.8 + i * 3.25);
    windowGroup.rotation.y = Math.PI / 2;
    office.add(windowGroup);
    box(windowGroup, [2.5, 2.25, 0.09], [0, 0, 0], M.dark);
    box(windowGroup, [2.28, 2.03, 0.04], [0, 0, 0.06], material(0x0b1830), false);
    for (let s = 0; s < 16; s += 1) {
      const sx = (random() - 0.5) * 2.05;
      const sy = (random() - 0.5) * 1.8;
      const size = s % 5 === 0 ? 0.08 : 0.045;
      box(windowGroup,[size,size,0.025],[sx,sy,0.09],s % 4 === 0 ? M.yellow : M.cyan,false);
    }
    box(windowGroup, [0.08, 2.1, 0.12], [0, 0, 0.1], M.trim);
    box(windowGroup, [2.35, 0.08, 0.12], [0, 0, 0.1], M.trim);
  }

  addWallSign(office);
  addPatrolMap(office);
  addClock(office);

  const playerDesk = makeDesk(office, { x: PLAYER_POSITION.x, z: 2.18, player: true, textures });
  makeChair(office, PLAYER_POSITION.x, 0.98, 0, M.orange);
  clickTargets.push(playerDesk.monitor.target);

  const phone = box(office, [0.27, 0.06, 0.48], [4.25, 1.28, 2.05], M.dark);
  phone.userData.dynamic = true;
  phone.rotation.y = -0.22;
  const phoneScreen = box(phone, [0.21, 0.015, 0.37], [0, 0.038, 0], M.cyan, false);
  const phoneTarget = box(office, [0.75, 0.5, 0.85], [4.25, 1.42, 2.05], new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), false);
  phoneTarget.userData.action = 'phone';
  phoneTarget.userData.label = '刷手机 · 稳健收益';
  clickTargets.push(phoneTarget);

  makeDesk(office, { x: -3.8, z: -2.2, textures });
  makeDesk(office, { x: 0.65, z: -2.45, textures });
  makeDesk(office, { x: -3.95, z: 2.15, textures });
  makeChair(office, -3.8, -3.25, 0, M.mint);
  makeChair(office, 0.65, -3.5, 0, M.blue);
  makeChair(office, -3.95, 1.05, 0, M.mint);

  const cabinet = new THREE.Group(); cabinet.position.set(-7.55, 0, -1.25); office.add(cabinet);
  box(cabinet, [1.45, 2.35, 2.5], [0, 1.18, 0], M.metal);
  for (let y = 0.45; y < 2.2; y += 0.55) {
    box(cabinet, [0.07, 0.45, 2.2], [0.755, y, 0], M.deskEdge);
    for (const z of [-0.65,0.65]) box(cabinet,[0.03,0.09,0.28],[0.8,y,z],M.cyan,false);
  }
  box(cabinet,[1.1,0.08,2.1],[0,2.4,0],M.cyan,false);
  occluders.push({ minX: -8.3, maxX: -6.8, minZ: -2.5, maxZ: 0 });

  makePlant(office, -7.7, 5.1, 1.05);
  makePlant(office, 7.65, -5.25, 0.9);
  const cooler = new THREE.Group(); cooler.position.set(7.6, 0, 3.8); office.add(cooler);
  box(cooler, [0.88, 1.3, 0.75], [0, 0.67, 0], M.white);
  box(cooler, [0.62, 0.82, 0.58], [0, 1.68, 0], material(0x538a9b));
  box(cooler, [0.48, 0.18, 0.13], [0, 0.9, 0.43], M.dark);
  box(cooler, [0.12, 0.08, 0.04], [-0.14, 0.9, 0.51], M.cyan, false);
  box(cooler, [0.12, 0.08, 0.04], [0.14, 0.9, 0.51], M.orange, false);

  const sofa = new THREE.Group(); sofa.position.set(-5.5, 0, 5.15); office.add(sofa);
  box(sofa, [3.4, 0.5, 1.05], [0, 0.52, 0], M.blue);
  box(sofa, [3.4, 1.0, 0.3], [0, 1.0, 0.46], M.blue);
  box(sofa, [0.3, 0.72, 1.1], [-1.58, 0.72, 0], M.blue);
  box(sofa, [0.3, 0.72, 1.1], [1.58, 0.72, 0], M.blue);
  box(sofa, [2.8, 0.05, 0.04], [0, 0.62, -0.54], M.cyan, false);
  for (let i = 0; i < 5; i += 1) box(office,[0.28,0.28,0.28],[-7.5 + (i%3)*.34,0.2 + Math.floor(i/3)*.28,4.1],i%2 ? M.yellow : M.orange);

  const server = new THREE.Group(); server.position.set(7.85,0,-2.1); office.add(server);
  box(server,[1.05,2.65,1.25],[0,1.34,0],M.dark);
  for (let y=.35;y<2.5;y+=.35) {
    box(server,[.82,.24,.05],[0,y,.65],M.metal);
    for (let x=-.25;x<=.25;x+=.25) box(server,[.08,.07,.025],[x,y,.69],y>.8?M.cyan:M.yellow,false);
  }
  box(server,[1.1,.08,1.3],[0,2.7,0],M.blueGlow,false);

  addLamp(office,-6.65,4.6);
  addLamp(office,6.85,4.75,M.yellow);
  addLamp(office,-6.6,-4.7);
  addLamp(office,6.8,-4.75);
  mergeStaticMeshes(office);

  return {
    office, clickTargets, occluders, phone, phoneScreen, playerDesk,
    setMonitorMode(action) {
      const playing = action === 'game';
      playerDesk.monitor.screenMaterial.map = playing ? textures.game : textures.work;
      playerDesk.monitor.screenMaterial.emissive.setHex(playing ? 0x4865c5 : 0x3d98aa);
      playerDesk.monitor.screenMaterial.needsUpdate = true;
      playerDesk.monitor.backGlow.material = playing ? M.orange : M.cyan;
      phone.visible = action !== 'phone';
    },
  };
}
