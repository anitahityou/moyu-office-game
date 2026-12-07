import * as THREE from 'three';
import { damp } from './config.js';

const mat = (color, roughness = 0.76) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
const glow = (color) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.4, roughness: 0.55 });
const skin = mat(0xdca77e);
const hair = mat(0x15202b);
const dark = mat(0x111d28);
const shoe = mat(0x101820);
const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x111820 });
const cyanGlow = glow(0x67e8f2);

function mesh(geometry, material, parent, position, shadow = true) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(...position);
  item.castShadow = shadow;
  item.receiveShadow = shadow;
  parent.add(item);
  return item;
}

function voxel(parent, size, position, material, shadow = true) {
  return mesh(new THREE.BoxGeometry(...size), material, parent, position, shadow);
}

function makeLimb(parent, x, y, material, length = 0.7, width = 0.2) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  parent.add(pivot);
  voxel(pivot, [width, length, width], [0, -length * 0.48, 0], material);
  return pivot;
}

function makeTextSprite(text, color = '#bdf8ff', background = '#0b1c29') {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.8, 0.6, 1);
  sprite.renderOrder = 20;
  let previous = '';
  const update = (value, fg = color, bg = background) => {
    const key = `${value}|${fg}|${bg}`;
    if (key === previous) return;
    previous = key;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = bg;
    context.fillRect(24, 18, 336, 90);
    context.strokeStyle = fg;
    context.lineWidth = 4;
    context.strokeRect(24, 18, 336, 90);
    context.fillStyle = fg;
    context.font = '700 40px "Microsoft YaHei", sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(value, 192, 64);
    texture.needsUpdate = true;
  };
  update(text);
  return { sprite, update };
}

export function createPerson({ shirt = 0x5f9f91, seated = true, boss = false } = {}) {
  const root = new THREE.Group();
  const shirtMaterial = mat(shirt);
  const trouser = mat(boss ? 0x182631 : 0x344653);
  const torsoY = seated ? 1.25 : 1.42;
  const headY = seated ? 1.93 : 2.18;

  const body = voxel(root, [0.72, 0.82, 0.44], [0, torsoY, 0], shirtMaterial);
  voxel(root, [0.76, 0.12, 0.47], [0, torsoY - 0.35, 0], dark);
  voxel(root, [0.17, 0.17, 0.035], [-0.1, torsoY + 0.31, 0.237], mat(0xd9e3df), false).rotation.z = 0.75;
  voxel(root, [0.17, 0.17, 0.035], [0.1, torsoY + 0.31, 0.237], mat(0xd9e3df), false).rotation.z = -0.75;
  if (boss) {
    const tie = voxel(root, [0.1, 0.5, 0.04], [0, torsoY + 0.01, 0.245], glow(0xe75f54));
    tie.rotation.z = 0.035;
    voxel(root, [0.9, 0.13, 0.48], [0, torsoY + 0.28, 0], shirtMaterial);
    voxel(root, [0.1, 0.1, 0.035], [0.23, torsoY + 0.17, 0.245], cyanGlow, false);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, headY, 0);
  root.add(headPivot);
  voxel(headPivot, [0.6, 0.62, 0.57], [0, 0, 0], skin);
  voxel(headPivot, [0.64, 0.18, 0.61], [0, 0.27, -0.005], hair);
  voxel(headPivot, [0.64, 0.34, 0.12], [0, 0.12, -0.275], hair);
  voxel(headPivot, [0.09, 0.22, 0.59], [-0.275, 0.14, 0], hair);
  voxel(headPivot, [0.08, 0.08, 0.09], [0, -0.02, 0.325], skin, false);
  const leftEye = voxel(headPivot, [0.065, 0.075, 0.028], [-0.13, 0.055, 0.295], eyeMaterial, false);
  const rightEye = voxel(headPivot, [0.065, 0.075, 0.028], [0.13, 0.055, 0.295], eyeMaterial, false);
  const closedLeft = voxel(headPivot, [0.11, 0.025, 0.029], [-0.13, 0.04, 0.298], eyeMaterial, false);
  const closedRight = voxel(headPivot, [0.11, 0.025, 0.029], [0.13, 0.04, 0.298], eyeMaterial, false);
  closedLeft.visible = closedRight.visible = false;
  if (boss) voxel(headPivot, [0.66, 0.08, 0.63], [0, 0.38, 0], dark);

  const leftArm = makeLimb(root, -0.46, torsoY + 0.26, shirtMaterial, 0.65, 0.2);
  const rightArm = makeLimb(root, 0.46, torsoY + 0.26, shirtMaterial, 0.65, 0.2);
  voxel(leftArm, [0.21, 0.2, 0.21], [0, -0.65, 0], skin);
  voxel(rightArm, [0.21, 0.2, 0.21], [0, -0.65, 0], skin);

  const legs = [];
  for (const side of [-1, 1]) {
    const leg = makeLimb(root, side * 0.2, seated ? 0.92 : 1.02, trouser, seated ? 0.62 : 0.92, 0.24);
    leg.rotation.x = seated ? -Math.PI * 0.48 : 0;
    voxel(leg, [0.27, 0.17, 0.42], [0, seated ? -0.57 : -0.91, 0.1], shoe);
    legs.push(leg);
  }

  const handPhone = voxel(rightArm, [0.17, 0.29, 0.04], [0, -0.72, 0.1], dark, false);
  voxel(handPhone, [0.12, 0.22, 0.012], [0, 0, 0.026], cyanGlow, false);
  handPhone.rotation.x = -0.35;
  handPhone.visible = false;

  let sleepMark;
  if (seated && !boss) {
    sleepMark = makeTextSprite('Z z', '#67e8f2', '#0b1c29');
    sleepMark.sprite.position.set(0.5, 0.55, 0);
    sleepMark.sprite.scale.set(1.15, 0.38, 1);
    headPivot.add(sleepMark.sprite);
    sleepMark.sprite.visible = false;
  }

  if (boss) {
    const clipboard = voxel(leftArm, [0.44, 0.57, 0.06], [0, -0.63, 0.14], mat(0x8d6848));
    clipboard.rotation.x = -0.25;
    voxel(clipboard, [0.34, 0.42, 0.015], [0, 0, 0.038], mat(0xcbd5cf), false);
    voxel(clipboard, [0.22, 0.045, 0.018], [0, 0.12, 0.05], cyanGlow, false);
  }

  return {
    root, body, headPivot, leftArm, rightArm, legs, handPhone,
    update(time, action, dt, moving = false) {
      const speed = action === 'game' ? 17 : 8;
      const typing = Math.sin(time * speed) * 0.09;
      let leftX = -0.95 + typing;
      let rightX = -0.95 - typing;
      let headX = 0.04;
      let headZ = 0;
      let bodyZ = 0;
      if (action === 'phone') {
        rightX = -1.72;
        leftX = -0.72;
        headX = 0.34;
      } else if (action === 'sleep') {
        leftX = rightX = -0.18;
        headX = 0.24 + Math.sin(time * 1.8) * 0.055;
        headZ = 0.3;
        bodyZ = 0.075;
      } else if (action === 'game') {
        headX = 0.15;
        leftX = -1.08 + typing;
        rightX = -1.08 - typing;
      } else if (moving) {
        leftX = Math.sin(time * 7) * 0.55;
        rightX = -leftX;
      }
      leftArm.rotation.x = damp(leftArm.rotation.x, leftX, 12, dt);
      rightArm.rotation.x = damp(rightArm.rotation.x, rightX, 12, dt);
      headPivot.rotation.x = damp(headPivot.rotation.x, headX, 9, dt);
      headPivot.rotation.z = damp(headPivot.rotation.z, headZ, 8, dt);
      body.rotation.z = damp(body.rotation.z, bodyZ, 8, dt);
      if (moving) {
        legs[0].rotation.x = Math.sin(time * 7) * 0.55;
        legs[1].rotation.x = -legs[0].rotation.x;
        root.position.y = Math.abs(Math.sin(time * 7)) * 0.035;
      } else {
        root.position.y = damp(root.position.y, 0, 12, dt);
      }
      const sleeping = action === 'sleep';
      leftEye.visible = rightEye.visible = !sleeping;
      closedLeft.visible = closedRight.visible = sleeping;
      handPhone.visible = action === 'phone';
      if (sleepMark) sleepMark.sprite.visible = sleeping;
    },
  };
}

export function createBossBadge() {
  const badge = makeTextSprite('巡逻中');
  badge.sprite.position.set(0, 3.02, 0);
  return badge;
}

export function createVisionCone(radius, halfAngle) {
  const segments = 40;
  const positions = [];
  const borderPositions = [];
  const point = (angle) => [Math.sin(angle) * radius, 0.012, Math.cos(angle) * radius];
  for (let index = 0; index < segments; index += 1) {
    const a0 = -halfAngle + (index / segments) * halfAngle * 2;
    const a1 = -halfAngle + ((index + 1) / segments) * halfAngle * 2;
    const p0 = point(a0);
    const p1 = point(a1);
    positions.push(0, 0, 0, ...p0, ...p1);
    borderPositions.push(...p0, ...p1);
  }
  borderPositions.push(0, 0.012, 0, ...point(-halfAngle), 0, 0.012, 0, ...point(halfAngle));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshBasicMaterial({
    color: 0xf4c95d, transparent: true, opacity: 0.24,
    depthWrite: false, side: THREE.DoubleSide,
  });
  const cone = new THREE.Mesh(geometry, material);
  const borderMaterial = new THREE.LineBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9 });
  const borderGeometry = new THREE.BufferGeometry();
  borderGeometry.setAttribute('position', new THREE.Float32BufferAttribute(borderPositions, 3));
  const border = new THREE.LineSegments(borderGeometry, borderMaterial);
  cone.add(border);
  cone.userData.borderMaterial = borderMaterial;
  cone.position.y = 0.095;
  cone.renderOrder = 3;
  return cone;
}
