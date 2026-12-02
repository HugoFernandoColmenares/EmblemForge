import type { BufferGeometry, CanvasTexture, Group, Material, PerspectiveCamera, PointLight, Vector3 } from 'three';
import type { ForgeTemplate } from '@core/interfaces/forge.interface';

export interface ForgeParticleSeed {
  readonly angle: number;
  readonly radius: number;
  readonly speed: number;
  readonly phase: number;
  readonly yOffset: number;
  readonly wobble: number;
}

export interface ForgeEmblemResources {
  readonly texture: CanvasTexture;
  readonly geometries: readonly BufferGeometry[];
  readonly materials: readonly Material[];
  readonly width: number;
  readonly height: number;
}

export interface ForgeAnimationTarget {
  emblem: Group;
  emblemHeight: number;
  camera: PerspectiveCamera;
  baseCamera: Vector3;
  impactLight: PointLight;
  floorTime: { value: number };
  floorProgress: { value: number };
  floorIntensity: { value: number };
  floorMode: { value: number };
  floorColor: { setHex(hex: number): void };
  updateParticles(time: number, burst: number, mode: ForgeTemplate, fx: number): void;
}

export interface ForgeAspectMetrics {
  readonly width: number;
  readonly height: number;
  readonly cameraZ: number;
}
