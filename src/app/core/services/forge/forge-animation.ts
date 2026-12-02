import { FORGE_FLOOR_HEX } from '@core/data/forge.data';
import type { ForgeAnimationTarget } from '@core/interfaces/forge-rig.interface';
import type { ForgeProject } from '@core/interfaces/forge.interface';
import { easeInCubic, easeOutBack, easeOutCubic } from '@core/services/utils/easing';

export function updateForgeFrame(target: ForgeAnimationTarget, project: ForgeProject, time: number): void {
  const duration = Math.max(2, project.duration);
  const restingY = -1.62 + target.emblemHeight / 2;
  target.floorColor.setHex(FORGE_FLOOR_HEX[project.bgTheme]);
  target.floorTime.value = time;
  target.floorIntensity.value = project.crackIntensity;

  let shakeX = 0;
  let shakeY = 0;
  let burst = 0;
  target.camera.position.copy(target.baseCamera);
  target.emblem.scale.set(1, 1, 1);
  target.emblem.rotation.set(0, 0, 0);
  target.impactLight.intensity = 0;

  if (project.template === 'armagedon') {
    target.floorMode.value = 0;
    const impactTime = Math.min(1.3, duration * 0.28);
    if (time < impactTime) {
      const progress = time / impactTime;
      const fall = easeInCubic(progress);
      target.emblem.position.set(0, 5.8 + (restingY - 5.8) * fall, 0);
      target.emblem.rotation.y = progress * Math.PI * 2;
      target.emblem.rotation.x = (1 - progress) * 0.55;
      target.emblem.rotation.z = Math.sin(progress * Math.PI) * 0.18;
      target.floorProgress.value = 0;
    } else {
      const post = time - impactTime;
      target.floorProgress.value = easeOutCubic(Math.min(1, post / 0.85));
      let bounce = 0;
      if (post < 0.45) {
        bounce = Math.abs(Math.sin((post / 0.45) * Math.PI)) * 0.18 * (1 - post / 0.45);
        const fade = 1 - post / 0.45;
        shakeX = Math.sin(post * 65) * 0.18 * fade;
        shakeY = Math.cos(post * 52) * 0.16 * fade;
      }
      target.emblem.position.set(0, restingY + bounce, 0);
      target.emblem.rotation.y = Math.sin(post * 0.8) * 0.16;
      target.emblem.rotation.x = Math.sin(post * 1.1) * 0.04;
      target.impactLight.color.setHex(0xff5500);
      target.impactLight.intensity = (2.6 + Math.sin(time * 14) * 0.5) * project.fxIntensity;
      burst = Math.max(0, 1 - post / 1.1);
    }
  } else if (project.template === 'orbita') {
    target.floorMode.value = 1;
    target.floorProgress.value = easeOutCubic(Math.min(1, time / 1));
    target.emblem.position.set(0, 0.15 + Math.sin(time * 2) * 0.14, 0);
    target.emblem.rotation.y = (time / duration) * Math.PI * 2;
    target.emblem.rotation.x = Math.sin(time * 1.3) * 0.12;
    target.emblem.rotation.z = Math.cos(time * 1.1) * 0.06;
    target.impactLight.color.setHex(0xffc145);
    target.impactLight.intensity = 1.6 * project.fxIntensity;
  } else if (project.template === 'forja') {
    target.floorMode.value = 0;
    const slam = Math.min(1, duration * 0.22);
    const progress = Math.min(1, time / slam);
    target.floorProgress.value = easeOutCubic(Math.min(1, time / 0.9));
    const flip = easeOutBack(progress);
    target.emblem.position.set(0, restingY + 0.2 + (1 - flip) * 0.8, 0);
    target.emblem.rotation.y = (1 - progress) * Math.PI * 3 + Math.sin(time * 1.4) * 0.18;
    target.emblem.rotation.x = (1 - progress) * 1.2;
    target.camera.position.z = target.baseCamera.z - (time / duration) * 0.7;
    target.impactLight.color.setHex(0xff7711);
    target.impactLight.intensity = (2.2 + Math.sin(time * 20) * 0.7) * project.fxIntensity;
    burst = Math.max(0, 1 - time / 1.5);
  } else if (project.template === 'espectral') {
    target.floorMode.value = 2;
    const portal = easeOutCubic(Math.min(1, time / 0.8));
    target.floorProgress.value = portal;
    const rise = easeOutCubic(Math.min(1, Math.max(0, (time - 0.3) / 1.5)));
    target.emblem.position.set(0, -2.6 + (restingY + 2.85) * rise + Math.sin(time * 2) * 0.08, 0);
    target.emblem.rotation.y = (1 - rise) * Math.PI * 2 + Math.sin(time * 0.9) * 0.2;
    target.emblem.rotation.x = (1 - rise) * 0.6;
    target.impactLight.color.setHex(0x38bdf8);
    target.impactLight.intensity = 2 * portal * project.fxIntensity;
  } else {
    target.floorMode.value = 0;
    const hit = Math.min(1.1, duration * 0.25);
    if (time < hit) {
      const progress = easeOutCubic(time / hit);
      target.emblem.position.set(0, 0.1, -18 + progress * 18.6);
      target.emblem.rotation.y = (1 - progress) * Math.PI * 4;
      target.emblem.rotation.z = (1 - progress) * 0.6;
      target.floorProgress.value = 0;
    } else {
      const post = time - hit;
      target.floorProgress.value = Math.min(1, post / 0.7);
      if (post < 0.35) {
        const fade = 1 - post / 0.35;
        shakeX = Math.sin(post * 70) * 0.22 * fade;
        shakeY = Math.cos(post * 60) * 0.22 * fade;
      }
      target.emblem.position.set(0, 0.1 + Math.sin(time * 2.2) * 0.06, 0.6 - Math.min(0.4, post * 0.2));
      target.emblem.rotation.y = Math.sin(post * 1.1) * 0.14;
      target.impactLight.color.setHex(0xf97316);
      target.impactLight.intensity = 1.8 * project.fxIntensity;
    }
  }

  target.updateParticles(time, burst, project.template, project.fxIntensity);
  target.camera.position.x += shakeX;
  target.camera.position.y += shakeY;
  target.camera.lookAt(shakeX * 0.3, -0.15 + shakeY * 0.3, 0);
}
