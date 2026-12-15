import * as THREE from 'three';
import { FlagshipPhone } from '../data/flagships';

const screenCache = new Map<string, THREE.CanvasTexture>();

function drawFlagshipOLEDWallpaper(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  c1: string,
  c2: string,
  c3: string,
  seed: number,
  isApple: boolean
) {
  // Deep pure OLED obsidian base
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#020305');
  bg.addColorStop(0.45, c3);
  bg.addColorStop(0.8, c1);
  bg.addColorStop(1, '#020305');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  if (isApple) {
    // Authentic Apple Pro Titanium overlapping sculptural glass arcs
    for (let i = 0; i < 4; i++) {
      const cx = w * (0.3 + ((seed * 11 + i * 23) % 45) / 100);
      const cy = h * (0.42 + (i - 1.5) * 0.11);
      const rad = ctx.createRadialGradient(cx, cy, w * 0.04, cx, cy, w * 0.68);
      rad.addColorStop(0, i % 2 === 0 ? c2 + 'cc' : '#ffffff44');
      rad.addColorStop(0.4, c2 + '55');
      rad.addColorStop(0.75, c1 + '1a');
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.65, h * 0.2, (i - 1.5) * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }

    // Precision bright titanium rim curves sweeping across center
    for (let k = 0; k < 6; k++) {
      ctx.strokeStyle =
        k === 3 ? 'rgba(255,255,255,0.55)' : `rgba(255,255,255,${0.08 + k * 0.04})`;
      ctx.lineWidth = k === 3 ? w * 0.007 : w * 0.012;
      ctx.beginPath();
      const y0 = h * (0.48 + k * 0.025);
      ctx.moveTo(-w * 0.08, y0 + h * 0.14);
      ctx.bezierCurveTo(
        w * 0.3,
        y0 - h * 0.18,
        w * 0.72,
        y0 + h * 0.14,
        w * 1.08,
        y0 - h * 0.1
      );
      ctx.stroke();
    }
  } else {
    // Flagship Android Fluid AMOLED Glass Waves
    for (let i = 0; i < 3; i++) {
      const cx = w * (0.5 + (i - 1) * 0.22);
      const cy = h * (0.48 + (i % 2 === 0 ? -0.08 : 0.1));
      const rad = ctx.createRadialGradient(cx, cy, w * 0.05, cx, cy, w * 0.75);
      rad.addColorStop(0, c2 + 'cc');
      rad.addColorStop(0.5, c1 + '55');
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(cx, cy, w * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Generates an authentic, clean flagship lockscreen texture with zero bulky UI overlays,
 * matching real Apple / Samsung / OnePlus / Vivo / Motorola product photography.
 */
export function getPhoneScreenTexture(
  phone: FlagshipPhone,
  variantMode: 'main' | 'inner-duo' | 'cover-razr' = 'main'
): THREE.CanvasTexture {
  const key = `${phone.id}::${variantMode}::real_v3`;
  const existing = screenCache.get(key);
  if (existing) return existing;

  const isWideInner = variantMode === 'inner-duo';
  const isCoverRazr = variantMode === 'cover-razr';
  const w = isWideInner ? 1024 : 640;
  const h = isWideInner ? 1120 : isCoverRazr ? 640 : 1360;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const [c1, c2, c3] = phone.wallpaperGradient;
  const seed = phone.modelName.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  drawFlagshipOLEDWallpaper(ctx, w, h, c1, c2, c3, seed, phone.brand === 'Apple');

  // Subtle corner vignette for bezel blend
  const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, h * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  if (isCoverRazr) {
    // Position QuickView clock cleanly on the RIGHT side so top-left dual camera lenses never overlap digits
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.font = '700 112px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('18', w - 52, 162);
    ctx.fillStyle = c2;
    ctx.fillText('04', w - 52, 266);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '500 22px Inter, system-ui, sans-serif';
    ctx.fillText('TUE, NOV 25', w - 52, 318);
  } else {
    // Status Bar
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '600 20px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('18:04', 48, 56);
    ctx.textAlign = 'right';
    ctx.fillText('5G   99%', w - 48, 56);

    // Authentic Dynamic Island (Apple) or Pin-Hole Selfie Optic (Android)
    if (phone.brand === 'Apple') {
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.roundRect(w / 2 - 86, 28, 172, 48, 24);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // TrueDepth front sapphire lens reflection
      const fl = ctx.createRadialGradient(w / 2 + 46, 52, 1, w / 2 + 46, 52, 10);
      fl.addColorStop(0, '#60a5fa');
      fl.addColorStop(0.5, '#1e3a8a');
      fl.addColorStop(1, '#02040a');
      ctx.fillStyle = fl;
      ctx.beginPath();
      ctx.arc(w / 2 + 46, 52, 9.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#010204';
      ctx.beginPath();
      ctx.arc(w / 2, 48, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Minimalist Authentic Lockscreen Date & Time (left display on wide foldable so crease never splits text)
    const lockCenterX = isWideInner ? w * 0.25 : w / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = '500 25px Inter, system-ui, sans-serif';
    ctx.fillText('Tuesday, November 25', lockCenterX, isWideInner ? 168 : 196);

    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = isWideInner
      ? '600 116px Inter, system-ui, sans-serif'
      : '600 148px Inter, system-ui, sans-serif';
    ctx.fillText('18:04', lockCenterX, isWideInner ? 286 : 330);

    if (isWideInner) {
      // Right foldable pane: Clean NIKZ Atelier Dual-Canvas Widget
      const rx = w * 0.75;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.roundRect(rx - 150, 150, 300, 180, 26);
      ctx.fill();
      ctx.strokeStyle = 'rgba(230,198,125,0.32)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#E6C67D';
      ctx.font = '600 18px Inter, system-ui, sans-serif';
      ctx.fillText('ATELIER WORKSPACE', rx, 196);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '600 32px Inter, system-ui, sans-serif';
      ctx.fillText('Jan 01, 2027', rx, 246);
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.font = '500 18px Inter, system-ui, sans-serif';
      ctx.fillText('Dual ProMotion OLED', rx, 290);
    }

    // Lockscreen Flashlight & Camera Quick-Action Circles (bottom corners)
    const btnY = h - 92;
    [82, w - 82].forEach((bx, idx) => {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.arc(bx, btnY, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Minimal icon inside button
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      if (idx === 0) {
        ctx.fillRect(bx - 5, btnY - 9, 10, 18);
      } else {
        ctx.beginPath();
        ctx.arc(bx, btnY + 1, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Subtle tiny model footer pill above Home Bar
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.font = '500 16px Inter, system-ui, sans-serif';
    ctx.fillText(phone.modelName, w / 2, h - 78);

    // Home Indicator Bar
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 108, h - 34, 216, 8, 4);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  screenCache.set(key, tex);
  return tex;
}
