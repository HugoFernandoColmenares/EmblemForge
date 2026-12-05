import * as THREE from 'three';
import type { ForgeEmblemResources } from '@features/forge/infrastructure/forge-rig.interface';

export function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    image.src = url;
  });
}

export function createExampleShield(): Promise<HTMLImageElement> {
  const canvas = document.createElement('canvas');
  canvas.width = 540;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Canvas 2D no disponible.'));

  const shield = (inset = 0): void => {
    const left = 35 + inset;
    const right = 505 - inset;
    const top = 35 + inset;
    const bottom = 685 - inset;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(right, top);
    ctx.lineTo(right, 380);
    ctx.quadraticCurveTo(right, 560, 270, bottom);
    ctx.quadraticCurveTo(left, 560, left, 380);
    ctx.closePath();
  };

  shield(0);
  ctx.fillStyle = '#090909';
  ctx.fill();
  shield(16);
  ctx.fillStyle = '#e8e2c5';
  ctx.fill();
  ctx.save();
  shield(28);
  ctx.clip();
  ctx.fillStyle = '#060707';
  ctx.fillRect(0, 0, 540, 720);
  ctx.fillStyle = '#073b16';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(270, 340);
  ctx.lineTo(0, 340);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(270, 0);
  ctx.lineTo(540, 0);
  ctx.lineTo(270, 340);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(270, 340);
  ctx.lineTo(270, 720);
  ctx.lineTo(0, 620);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(270, 340);
  ctx.lineTo(540, 340);
  ctx.lineTo(540, 660);
  ctx.lineTo(270, 720);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#7c7b72';
  ctx.strokeStyle = '#080808';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(215, 165);
  ctx.lineTo(155, 185);
  ctx.lineTo(165, 200);
  ctx.lineTo(210, 198);
  ctx.lineTo(185, 232);
  ctx.lineTo(222, 238);
  ctx.quadraticCurveTo(210, 275, 195, 290);
  ctx.lineTo(145, 215);
  ctx.lineTo(118, 222);
  ctx.lineTo(132, 250);
  ctx.lineTo(175, 315);
  ctx.lineTo(125, 325);
  ctx.lineTo(128, 345);
  ctx.lineTo(195, 355);
  ctx.quadraticCurveTo(255, 385, 230, 445);
  ctx.lineTo(212, 520);
  ctx.lineTo(185, 535);
  ctx.lineTo(222, 542);
  ctx.lineTo(252, 470);
  ctx.quadraticCurveTo(285, 435, 305, 465);
  ctx.lineTo(340, 548);
  ctx.lineTo(315, 565);
  ctx.lineTo(362, 568);
  ctx.lineTo(372, 535);
  ctx.lineTo(342, 440);
  ctx.quadraticCurveTo(425, 430, 445, 320);
  ctx.quadraticCurveTo(435, 210, 380, 175);
  ctx.quadraticCurveTo(405, 240, 385, 310);
  ctx.quadraticCurveTo(375, 370, 335, 375);
  ctx.quadraticCurveTo(325, 270, 345, 205);
  ctx.lineTo(315, 170);
  ctx.lineTo(322, 130);
  ctx.lineTo(280, 158);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(230, 176, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return loadHtmlImage(canvas.toDataURL('image/png'));
}

export function buildEmblemMeshes(
  group: THREE.Group,
  image: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  depth: number,
  metalness: number,
  previous: ForgeEmblemResources | null,
): ForgeEmblemResources {
  disposeEmblem(previous);
  while (group.children.length > 0) {
    const child = group.children[0];
    if (child) group.remove(child);
  }

  const maxDim = 768;
  const scale = Math.min(maxDim / sourceWidth, maxDim / sourceHeight, 1);
  const width = Math.max(2, Math.round(sourceWidth * scale));
  const height = Math.max(2, Math.round(sourceHeight * scale));
  const texCanvas = document.createElement('canvas');
  texCanvas.width = width;
  texCanvas.height = height;
  const ctx = texCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible.');
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);

  const texture = new THREE.CanvasTexture(texCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  const aspect = width / height;
  let emblemHeight = 2.35;
  let emblemWidth = emblemHeight * aspect;
  if (emblemWidth > 2.8) {
    emblemWidth = 2.8;
    emblemHeight = emblemWidth / aspect;
  }

  const plane = new THREE.PlaneGeometry(emblemWidth, emblemHeight);
  const front = new THREE.MeshStandardMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.15,
    roughness: 0.35,
    metalness,
    side: THREE.FrontSide,
  });
  const frontMesh = new THREE.Mesh(plane, front);
  frontMesh.position.z = depth / 2;
  group.add(frontMesh);

  const back = new THREE.MeshStandardMaterial({
    map: texture,
    color: 0x3b3832,
    transparent: true,
    alphaTest: 0.15,
    roughness: 0.4,
    metalness: Math.min(1, metalness + 0.45),
    side: THREE.FrontSide,
  });
  const backMesh = new THREE.Mesh(plane, back);
  backMesh.rotation.y = Math.PI;
  backMesh.position.z = -depth / 2;
  group.add(backMesh);

  const edge = new THREE.MeshStandardMaterial({
    map: texture,
    color: 0x524c40,
    transparent: true,
    alphaTest: 0.25,
    roughness: 0.45,
    metalness: 0.75,
    side: THREE.DoubleSide,
  });
  const slices = 18;
  for (let index = 1; index < slices; index++) {
    const slice = new THREE.Mesh(plane, edge);
    slice.position.z = -depth / 2 + (depth * index) / slices;
    group.add(slice);
  }

  return { texture, geometries: [plane], materials: [front, back, edge], width: emblemWidth, height: emblemHeight };
}

export function disposeEmblem(resources: ForgeEmblemResources | null): void {
  if (!resources) return;
  resources.texture.dispose();
  for (const geometry of resources.geometries) geometry.dispose();
  for (const material of resources.materials) material.dispose();
}
