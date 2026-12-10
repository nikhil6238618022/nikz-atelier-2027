import * as THREE from 'three';
import { FlagshipPhone, PhoneFinish } from '../data/flagships';

const rearTexCache = new Map<string, { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture }>();

function drawApplePath(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number) {
  ctx.save();
  ctx.translate(cx - 12 * scale, cy - 14 * scale);
  ctx.scale(scale, scale);
  const p = new Path2D(
    'M19.66 14.84c-.03-3.22 2.63-4.78 2.75-4.85-1.5-2.19-3.83-2.49-4.65-2.53-1.96-.2-3.86 1.17-4.86 1.17-1.01 0-2.55-1.15-4.2-1.12-2.14.03-4.13 1.26-5.23 3.18-2.25 3.9-.57 9.65 1.6 12.8 1.07 1.54 2.34 3.27 4.01 3.21 1.62-.07 2.23-1.04 4.18-1.04 1.95 0 2.51 1.04 4.21 1.01 1.74-.03 2.84-1.56 3.89-3.11 1.24-1.8 1.74-3.55 1.77-3.64-.04-.02-3.44-1.32-3.47-5.08zM16.47 5.38c.88-1.07 1.48-2.55 1.31-4.04-1.27.05-2.83.85-3.74 1.91-.81.94-1.53 2.46-1.34 3.9 1.42.11 2.88-.71 3.77-1.77z'
  );
  ctx.fill(p);
  ctx.restore();
}

function drawMotorolaBatwing(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.strokeStyle = 'rgba(245, 245, 250, 0.82)';
  ctx.lineWidth = r * 0.14;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.translate(cx - r * 1.1, cy - r * 1.1);
  ctx.scale((r * 2.2) / 28, (r * 2.2) / 28);
  const p = new Path2D(
    'M7.5 21.5L11.2 7.5L14 14.5L16.8 7.5L20.5 21.5C19.2 18.2 17.8 17 16.4 17C15.1 17 14.5 18.3 14 19.6C13.5 18.3 12.9 17 11.6 17C10.2 17 8.8 18.2 7.5 21.5Z'
  );
  ctx.fill(p);
  ctx.restore();
}

/**
 * Generates high-resolution, studio-authentic rear backplate maps (albedo + roughness)
 * with realistic satin gradients, two-tone Ceramic Shield / vegan leather finishes,
 * and laser-etched / mirror-chrome brand logos.
 */
export function getRearBackplateTextures(
  phone: FlagshipPhone,
  finish: PhoneFinish
): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const key = `${phone.id}::${finish.name}::v2`;
  const cached = rearTexCache.get(key);
  if (cached) return cached;

  const w = 768;
  const h = 1536;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const ctx = cCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = w;
  rCanvas.height = h;
  const rCtx = rCanvas.getContext('2d')!;

  const baseCol = new THREE.Color(finish.backHex);
  const lightCol = baseCol.clone().offsetHSL(0, 0, 0.05).getStyle();
  const darkCol = baseCol.clone().offsetHSL(0, 0, -0.025).getStyle();

  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, lightCol);
  bgGrad.addColorStop(0.55, finish.backHex);
  bgGrad.addColorStop(1, darkCol);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  const baseRoughVal = Math.round(THREE.MathUtils.clamp(finish.roughness * 255, 65, 195));
  rCtx.fillStyle = `rgb(${baseRoughVal},${baseRoughVal},${baseRoughVal})`;
  rCtx.fillRect(0, 0, w, h);

  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const a = 0.022;
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Visible Vegan Leather Pebble Grain or Nordic Wood Grain in albedo for realistic macro look
  if (finish.finishType === 'vegan-leather') {
    if (finish.name.includes('Wood')) {
      for (let y = 0; y < h; y += 6) {
        const wave = Math.sin(y * 0.014) * 28;
        ctx.strokeStyle = y % 12 === 0 ? 'rgba(255,230,200,0.06)' : 'rgba(15,8,4,0.12)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.35, y + wave, w * 0.65, y - wave, w, y + 8);
        ctx.stroke();
      }
    } else {
      for (let i = 0; i < 3800; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const r = 1.6 + Math.random() * 2.4;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Authentic Apple 17 Pro / 18 Pro Max two-tone Ceramic Shield lower inset panel
  if (phone.archetype === 'apple-pro-bar' || phone.archetype === 'apple-duo-fold') {
    const insetGrad = ctx.createLinearGradient(0, h * 0.35, w, h * 0.96);
    insetGrad.addColorStop(0, 'rgba(255,255,255,0.075)');
    insetGrad.addColorStop(1, 'rgba(0,0,0,0.09)');
    ctx.fillStyle = insetGrad;
    ctx.beginPath();
    ctx.roundRect(w * 0.07, h * 0.35, w * 0.86, h * 0.59, 68);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Subtle metallic edge highlight inside glass perimeter
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  const isLightBack = baseCol.r * 0.299 + baseCol.g * 0.587 + baseCol.b * 0.114 > 0.45;
  const logoFill = isLightBack ? 'rgba(38, 40, 46, 0.78)' : 'rgba(236, 240, 248, 0.84)';
  const logoHighlight = isLightBack ? 'rgba(90, 92, 100, 0.35)' : 'rgba(255, 255, 255, 0.96)';

  ctx.save();
  if (phone.brand === 'Apple') {
    const appleY = phone.archetype === 'apple-pro-bar' ? h * 0.61 : h * 0.53;
    const logoGrad = ctx.createLinearGradient(w * 0.4, appleY - 75, w * 0.6, appleY + 75);
    logoGrad.addColorStop(0, logoHighlight);
    logoGrad.addColorStop(0.5, logoFill);
    logoGrad.addColorStop(1, isLightBack ? '#18181b' : '#9ca3af');
    ctx.fillStyle = logoGrad;
    drawApplePath(ctx, w / 2, appleY, 5.0);

    rCtx.fillStyle = 'rgb(14,14,14)';
    drawApplePath(rCtx, w / 2, appleY, 5.0);
  } else if (phone.brand === 'Samsung') {
    ctx.fillStyle = logoFill;
    ctx.font = '800 44px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('S A M S U N G', w / 2, h * 0.79);

    rCtx.fillStyle = 'rgb(22,22,22)';
    rCtx.font = '800 44px Inter, Arial, sans-serif';
    rCtx.textAlign = 'center';
    rCtx.fillText('S A M S U N G', w / 2, h * 0.79);
  } else if (phone.brand === 'OnePlus') {
    const cy = h * 0.54;
    ctx.strokeStyle = logoFill;
    ctx.lineWidth = 6;
    ctx.strokeRect(w / 2 - 26, cy - 24, 48, 48);
    ctx.fillStyle = '#F50514';
    ctx.fillRect(w / 2 + 18, cy - 36, 8, 28);
    ctx.fillRect(w / 2 + 8, cy - 26, 28, 8);
    ctx.fillStyle = logoFill;
    ctx.font = '700 32px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1', w / 2 - 2, cy + 12);

    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText('O N E P L U S', w / 2, h * 0.80);

    rCtx.fillStyle = 'rgb(22,22,22)';
    rCtx.fillRect(w / 2 - 26, cy - 24, 48, 48);
  } else if (phone.brand === 'Vivo') {
    // Subtle Sunburst / Wave glass light reflection for Vivo X100/X200 series
    if (!phone.modelName.includes('X300')) {
      const sunGrad = ctx.createRadialGradient(w * 0.5, h * 0.28, 30, w * 0.5, h * 0.45, w * 0.9);
      sunGrad.addColorStop(0, 'rgba(255,255,255,0.09)');
      sunGrad.addColorStop(0.5, 'rgba(255,255,255,0.02)');
      sunGrad.addColorStop(1, 'rgba(0,0,0,0.04)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.fillStyle = logoFill;
    ctx.font = '700 58px Space Grotesk, Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('v i v o', w / 2, h * 0.80);

    rCtx.fillStyle = 'rgb(20,20,20)';
    rCtx.font = '700 58px Space Grotesk, Inter, sans-serif';
    rCtx.textAlign = 'center';
    rCtx.fillText('v i v o', w / 2, h * 0.80);
  } else if (phone.brand === 'Motorola') {
    const my = phone.archetype === 'moto-razr' ? h * 0.72 : h * 0.54;
    ctx.fillStyle = logoFill;
    drawMotorolaBatwing(ctx, w / 2, my, 48);
    ctx.font = '600 24px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('m o t o r o l a', w / 2, h * 0.84);

    rCtx.fillStyle = 'rgb(22,22,22)';
    drawMotorolaBatwing(rCtx, w / 2, my, 48);
  }
  ctx.restore();

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.anisotropy = 4;

  const result = { map, roughnessMap };
  rearTexCache.set(key, result);
  return result;
}
