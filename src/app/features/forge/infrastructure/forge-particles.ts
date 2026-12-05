import * as THREE from 'three';
import type { ForgeParticleSeed } from '@features/forge/infrastructure/forge-rig.interface';
import type { ForgeTemplate } from '@features/forge/domain/forge.interface';

const COUNT = 220;

function glowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible.');
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.3, 'rgba(255,200,100,0.8)');
  gradient.addColorStop(0.7, 'rgba(255,80,10,0.25)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export class ForgeParticles {
  readonly points: THREE.Points;
  private readonly position: THREE.BufferAttribute;
  private readonly color: THREE.BufferAttribute;
  private readonly material: THREE.PointsMaterial;
  private readonly seeds: ForgeParticleSeed[];

  constructor(scene: THREE.Scene) {
    const positions = new Float32Array(COUNT * 3);
    const colors = new Float32Array(COUNT * 3);
    this.seeds = Array.from({ length: COUNT }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 0.25 + Math.random() * 2.8,
      speed: 0.4 + Math.random() * 1.4,
      phase: Math.random() * 10,
      yOffset: Math.random() * 4.2,
      wobble: 0.2 + Math.random() * 0.6,
    }));
    this.position = new THREE.BufferAttribute(positions, 3);
    this.color = new THREE.BufferAttribute(colors, 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', this.position);
    geometry.setAttribute('color', this.color);
    this.material = new THREE.PointsMaterial({
      size: 0.2,
      map: glowTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.points = new THREE.Points(geometry, this.material);
    scene.add(this.points);
  }

  update(time: number, burst: number, mode: ForgeTemplate, fx: number): void {
    const pos = this.position.array as Float32Array;
    const col = this.color.array as Float32Array;
    this.material.opacity = Math.min(1, 0.55 * fx);
    this.material.size = 0.14 + 0.08 * fx;

    for (let index = 0; index < COUNT; index++) {
      const seed = this.seeds[index];
      if (!seed) continue;
      const cursor = index * 3;
      const life = (time * seed.speed + seed.phase) % 3.2;
      const norm = life / 3.2;
      if (mode === 'armagedon' || mode === 'forja') {
        const radial = seed.radius * (0.4 + norm * 0.85) + burst * 0.9;
        pos[cursor] = Math.cos(seed.angle + time * 0.4 * seed.wobble) * radial;
        pos[cursor + 1] = -1.6 + norm * 4.6 + Math.sin(time * 3 + seed.phase) * 0.15;
        pos[cursor + 2] = Math.sin(seed.angle + time * 0.4 * seed.wobble) * radial * 0.7;
        const fade = (1 - norm) * Math.min(1, norm * 4);
        col[cursor] = fade;
        col[cursor + 1] = (0.3 + 0.6 * (1 - norm)) * fade;
        col[cursor + 2] = 0.08 * fade;
      } else if (mode === 'orbita') {
        const angle = seed.angle + time * 0.65 * seed.speed;
        pos[cursor] = Math.cos(angle) * (1.3 + seed.radius * 0.6);
        pos[cursor + 1] = -1.2 + ((seed.yOffset + time * 0.4) % 3.5);
        pos[cursor + 2] = Math.sin(angle) * (1.3 + seed.radius * 0.6);
        const fade = 0.7 + 0.3 * Math.sin(time * 4 + seed.phase);
        col[cursor] = fade;
        col[cursor + 1] = 0.82 * fade;
        col[cursor + 2] = 0.25 * fade;
      } else if (mode === 'espectral') {
        const angle = seed.angle - time * 1.2;
        const radius = seed.radius * (1 - norm * 0.4);
        pos[cursor] = Math.cos(angle) * radius;
        pos[cursor + 1] = -1.6 + norm * 4.2;
        pos[cursor + 2] = Math.sin(angle) * radius;
        const fade = 1 - norm;
        col[cursor] = 0.2 * fade;
        col[cursor + 1] = 0.75 * fade;
        col[cursor + 2] = fade;
      } else {
        pos[cursor] = Math.cos(seed.angle) * (0.9 + seed.radius * 0.8);
        pos[cursor + 1] = Math.sin(seed.angle) * (0.9 + seed.radius * 0.8);
        pos[cursor + 2] = ((seed.phase * 2 + time * 12) % 14) - 10;
        col[cursor] = 1;
        col[cursor + 1] = 0.65;
        col[cursor + 2] = 0.35;
      }
    }
    this.position.needsUpdate = true;
    this.color.needsUpdate = true;
  }

  dispose(): void {
    this.points.geometry.dispose();
    this.material.map?.dispose();
    this.material.dispose();
  }
}
