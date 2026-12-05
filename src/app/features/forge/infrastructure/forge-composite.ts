import { FORGE_BACKGROUNDS } from '@features/forge/domain/forge.data';
import type { ForgeProject, ForgeTextCue } from '@features/forge/domain/forge.interface';
import { easeOutBack, easeOutCubic } from '@shared/util/easing';

export function drawForgeComposite(
  ctx: CanvasRenderingContext2D,
  glCanvas: HTMLCanvasElement,
  project: ForgeProject,
  time: number,
  renderScene: (time: number) => void,
): void {
  renderScene(time);
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  ctx.clearRect(0, 0, width, height);
  const [inner, mid, outer] = FORGE_BACKGROUNDS[project.bgTheme];
  const gradient = ctx.createRadialGradient(width * 0.5, height * 0.45, width * 0.05, width * 0.5, height * 0.5, width * 0.75);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.55, mid);
  gradient.addColorStop(1, outer);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  const glow = Number.isFinite(project.emblemGlow) ? project.emblemGlow : 1;
  if (glow > 0.02) {
    const minDim = Math.min(width, height);
    const halo = ctx.createRadialGradient(width * 0.5, height * 0.46, minDim * 0.04, width * 0.5, height * 0.46, minDim * 0.42);
    halo.addColorStop(0, `rgba(255, 214, 140, ${Math.min(0.55, glow * 0.22)})`);
    halo.addColorStop(1, 'rgba(255, 214, 140, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(glCanvas, 0, 0, width, height);
  const darkness = Number.isFinite(project.ambientDarkness) ? project.ambientDarkness : 0.35;
  if (darkness > 0.01) {
    ctx.fillStyle = `rgba(8, 6, 5, ${Math.min(0.62, darkness * 0.55)})`;
    ctx.fillRect(0, 0, width, height);
  }

  const minDim = Math.min(width, height);
  const titleSize = Math.round(minDim * 0.068);
  const subSize = Math.round(minDim * 0.052);
  let titleY = height * 0.8;
  if (project.textPos === 'top') titleY = height * 0.12;
  else if (project.textPos === 'center') titleY = height * 0.48;
  drawCue(ctx, project.title, time, width * 0.5, titleY, titleSize, project.title.font, false);
  drawCue(ctx, project.subtitle, time, width * 0.5, titleY + titleSize * 1.08, subSize, project.title.font, true);
}

function drawCue(
  ctx: CanvasRenderingContext2D,
  cue: ForgeTextCue,
  time: number,
  x: number,
  y: number,
  fontSize: number,
  font: string,
  subtitle: boolean,
): void {
  if (!cue.text.trim() || time < cue.start || time > cue.end) return;
  const progress = Math.min(1, (time - cue.start) / 0.55);
  const fade = time > cue.end - 0.35 ? Math.max(0, (cue.end - time) / 0.35) : 1;
  let alpha = fade;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let glow = 0;

  if (cue.anim === 'slam') {
    const eased = easeOutCubic(progress);
    scale = 2.4 - 1.4 * eased;
    alpha *= Math.min(1, progress * 2.5);
    glow = (1 - progress) * 28;
  } else if (cue.anim === 'fire') {
    const eased = easeOutBack(progress);
    scale = 0.7 + 0.3 * eased;
    alpha *= Math.min(1, progress * 2);
    glow = 14 + Math.sin(time * 10) * 8;
  } else if (cue.anim === 'rise') {
    const eased = easeOutCubic(progress);
    offsetY = (1 - eased) * 38;
    alpha *= eased;
  } else if (cue.anim === 'slideLeft') {
    const eased = easeOutCubic(progress);
    offsetX = -(1 - eased) * 180;
    alpha *= eased;
  } else {
    const eased = easeOutCubic(progress);
    offsetX = (1 - eased) * 180;
    alpha *= eased;
  }

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x + offsetX, y + offsetY);
  ctx.scale(scale, scale);
  ctx.font = `${subtitle ? '800' : '900'} ${fontSize}px "${font}", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = subtitle ? 'rgba(255, 70, 0, 0.9)' : 'rgba(0, 0, 0, 0.95)';
  ctx.shadowBlur = 18 + glow;
  ctx.shadowOffsetY = 4;
  ctx.lineWidth = Math.max(4, fontSize * 0.1);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.strokeText(cue.text, 0, 0);
  ctx.fillStyle = cue.color;
  ctx.fillText(cue.text, 0, 0);
  ctx.restore();
}
