import * as THREE from 'three';

export interface ProceduralTexturePack {
  brushedBump: THREE.CanvasTexture;
  frostedRoughness: THREE.CanvasTexture;
  leatherBump: THREE.CanvasTexture;
  knurledBump: THREE.CanvasTexture;
  carbonFiberMap: THREE.CanvasTexture;
  lensOpticsMap: THREE.CanvasTexture;
  periscopeOpticsMap: THREE.CanvasTexture;
  fresnelFlashMap: THREE.CanvasTexture;
  vivoZeissDialMap: THREE.CanvasTexture;
  vivoZeissProDialMap: THREE.CanvasTexture;
  oneplusHasselbladDialMap: THREE.CanvasTexture;
}

let cachedPack: ProceduralTexturePack | null = null;
const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();

/**
 * Photographic Apple-Keynote Studio Environment Map with crisp softbox light strips
 * and balanced front/rear bounce cards for realistic metallic chamfers & sapphire lenses.
 */
export function createKeynoteStudioEnv(renderer: THREE.WebGLRenderer): THREE.Texture {
  const existing = envCache.get(renderer);
  if (existing) return existing;

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x040507);

  const tempResources: Array<{ dispose: () => void }> = [];

  const addSoftbox = (
    color: number,
    intensity: number,
    pos: [number, number, number],
    rot: [number, number, number],
    scale: [number, number, number]
  ) => {
    const geom = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    tempResources.push(geom, mat);
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    mesh.scale.set(...scale);
    envScene.add(mesh);
  };

  // Sharp primary overhead studio softbox strip (sweeps across glass & bevels)
  addSoftbox(0xffffff, 7.0, [0, 11, 3], [Math.PI / 2.2, 0, 0], [18, 2.4, 1]);
  // Crisp thin left titanium edge rim strip
  addSoftbox(0xf8fafc, 7.2, [-10, 1.5, 2], [0, Math.PI / 2.1, 0], [2.2, 20, 1]);
  // Crisp thin right warm-silver rim strip
  addSoftbox(0xfff7ed, 6.4, [10, 1.0, -2], [0, -Math.PI / 2.1, 0], [2.2, 20, 1]);
  // Rear key & fill bounce cards so rear camera rings, back glass & logos read cleanly
  addSoftbox(0xf1f5f9, 5.2, [-2.5, 5, -11], [0.32, 0.22, 0], [16, 4.5, 1]);
  addSoftbox(0xffffff, 3.4, [2.5, -1.5, -11], [-0.15, -0.2, 0], [10, 6, 1]);
  // Front-top angled key card for screen glass sheen
  addSoftbox(0xffffff, 4.0, [4, 5, 11], [0.45, Math.PI - 0.3, 0], [8, 2.4, 1]);
  // Subtle lower bounce so bottom USB-C cavity & speaker pinholes remain crisp
  addSoftbox(0x475569, 2.4, [0, -10, 0], [-Math.PI / 2, 0, 0], [22, 22, 1]);

  const renderTarget = pmremGenerator.fromScene(envScene, 0.02);
  tempResources.forEach((res) => res.dispose());
  pmremGenerator.dispose();
  envCache.set(renderer, renderTarget.texture);
  return renderTarget.texture;
}

export function disposeKeynoteStudioEnv(renderer: THREE.WebGLRenderer): void {
  const tex = envCache.get(renderer);
  if (tex) {
    tex.dispose();
    envCache.delete(renderer);
  }
}

export function getProceduralTexturePack(): ProceduralTexturePack {
  if (cachedPack) return cachedPack;

  // 1. Fine Brushed Titanium Micro-Grain
  const brushedCanvas = document.createElement('canvas');
  brushedCanvas.width = 256;
  brushedCanvas.height = 256;
  const bCtx = brushedCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const lum = 114 + Math.floor(Math.random() * 28);
    bCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
    bCtx.fillRect(0, y, 256, 1);
  }
  const brushedBump = new THREE.CanvasTexture(brushedCanvas);
  brushedBump.wrapS = THREE.RepeatWrapping;
  brushedBump.wrapT = THREE.RepeatWrapping;
  brushedBump.repeat.set(2, 6);

  // 2. Frosted Satin Ceramic Shield Roughness
  const frostCanvas = document.createElement('canvas');
  frostCanvas.width = 256;
  frostCanvas.height = 256;
  const fCtx = frostCanvas.getContext('2d')!;
  const fImg = fCtx.createImageData(256, 256);
  for (let i = 0; i < fImg.data.length; i += 4) {
    const v = 105 + Math.floor(Math.random() * 45);
    fImg.data[i] = v;
    fImg.data[i + 1] = v;
    fImg.data[i + 2] = v;
    fImg.data[i + 3] = 255;
  }
  fCtx.putImageData(fImg, 0, 0);
  const frostedRoughness = new THREE.CanvasTexture(frostCanvas);
  frostedRoughness.wrapS = THREE.RepeatWrapping;
  frostedRoughness.wrapT = THREE.RepeatWrapping;
  frostedRoughness.repeat.set(5, 10);

  // 3. Vegan Leather Pebble Grain
  const leatherCanvas = document.createElement('canvas');
  leatherCanvas.width = 256;
  leatherCanvas.height = 256;
  const lCtx = leatherCanvas.getContext('2d')!;
  lCtx.fillStyle = '#606060';
  lCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1.3 + Math.random() * 2.5;
    const v = 135 + Math.floor(Math.random() * 85);
    lCtx.fillStyle = `rgb(${v},${v},${v})`;
    lCtx.beginPath();
    lCtx.arc(x, y, r, 0, Math.PI * 2);
    lCtx.fill();
  }
  const leatherBump = new THREE.CanvasTexture(leatherCanvas);
  leatherBump.wrapS = THREE.RepeatWrapping;
  leatherBump.wrapT = THREE.RepeatWrapping;
  leatherBump.repeat.set(4, 8);

  // 4. CNC Knurled Camera Ring Bump
  const knurlCanvas = document.createElement('canvas');
  knurlCanvas.width = 512;
  knurlCanvas.height = 32;
  const kCtx = knurlCanvas.getContext('2d')!;
  for (let x = 0; x < 512; x += 4) {
    kCtx.fillStyle = x % 8 === 0 ? '#ffffff' : '#222222';
    kCtx.fillRect(x, 0, 2, 32);
  }
  const knurledBump = new THREE.CanvasTexture(knurlCanvas);
  knurledBump.wrapS = THREE.RepeatWrapping;
  knurledBump.wrapT = THREE.RepeatWrapping;
  knurledBump.repeat.set(8, 1);

  // 5. Internal Carbon / Graphite Layer
  const cfCanvas = document.createElement('canvas');
  cfCanvas.width = 128;
  cfCanvas.height = 128;
  const cCtx = cfCanvas.getContext('2d')!;
  cCtx.fillStyle = '#0e1015';
  cCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      cCtx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#181c24' : '#101319';
      cCtx.fillRect(x, y, 8, 8);
    }
  }
  const carbonFiberMap = new THREE.CanvasTexture(cfCanvas);
  carbonFiberMap.wrapS = THREE.RepeatWrapping;
  carbonFiberMap.wrapT = THREE.RepeatWrapping;
  carbonFiberMap.repeat.set(6, 12);

  // 6. Multi-Element Camera Lens Optics Map (Realistic Aperture + Glass AR Reflections)
  const lensCanvas = document.createElement('canvas');
  lensCanvas.width = 512;
  lensCanvas.height = 512;
  const lc = lensCanvas.getContext('2d')!;
  const cx = 256;
  const cy = 256;

  lc.fillStyle = '#030406';
  lc.fillRect(0, 0, 512, 512);

  // Concentric anti-glare micro-grooves inside optical barrel
  for (let r = 244; r > 94; r -= 11) {
    lc.strokeStyle = r % 22 === 0 ? '#171b24' : '#080a0e';
    lc.lineWidth = 4.5;
    lc.beginPath();
    lc.arc(cx, cy, r, 0, Math.PI * 2);
    lc.stroke();
  }

  // Deep optical element glass with multi-layer AR coating sheen
  const arGrad = lc.createRadialGradient(cx - 30, cy - 30, 18, cx, cy, 165);
  arGrad.addColorStop(0, 'rgba(30, 64, 175, 0.92)');
  arGrad.addColorStop(0.28, 'rgba(14, 165, 233, 0.55)');
  arGrad.addColorStop(0.55, 'rgba(124, 58, 237, 0.36)');
  arGrad.addColorStop(0.8, 'rgba(16, 185, 129, 0.20)');
  arGrad.addColorStop(1, 'rgba(2, 4, 8, 0.96)');
  lc.fillStyle = arGrad;
  lc.beginPath();
  lc.arc(cx, cy, 164, 0, Math.PI * 2);
  lc.fill();

  // Inner 7-blade optical aperture ring
  lc.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  lc.lineWidth = 3;
  lc.beginPath();
  lc.arc(cx, cy, 102, 0, Math.PI * 2);
  lc.stroke();

  // Deep pitch-black entrance pupil
  const pupilGrad = lc.createRadialGradient(cx, cy, 10, cx, cy, 82);
  pupilGrad.addColorStop(0, '#010103');
  pupilGrad.addColorStop(0.75, '#050814');
  pupilGrad.addColorStop(1, '#1e3a8a');
  lc.fillStyle = pupilGrad;
  lc.beginPath();
  lc.arc(cx, cy, 82, 0, Math.PI * 2);
  lc.fill();

  // Sharp studio curved crescent lens reflections
  lc.strokeStyle = 'rgba(255, 255, 255, 0.62)';
  lc.lineWidth = 7;
  lc.lineCap = 'round';
  lc.beginPath();
  lc.arc(cx, cy, 134, -Math.PI * 0.82, -Math.PI * 0.45);
  lc.stroke();

  lc.fillStyle = 'rgba(186, 230, 253, 0.52)';
  lc.beginPath();
  lc.ellipse(cx + 38, cy + 44, 15, 8, -0.6, 0, Math.PI * 2);
  lc.fill();

  const lensOpticsMap = new THREE.CanvasTexture(lensCanvas);
  lensOpticsMap.colorSpace = THREE.SRGBColorSpace;

  // 7. Rectangular Tetraprism / Periscope Telephoto Optics Map
  const periCanvas = document.createElement('canvas');
  periCanvas.width = 512;
  periCanvas.height = 512;
  const pc = periCanvas.getContext('2d')!;
  pc.fillStyle = '#030407';
  pc.fillRect(0, 0, 512, 512);
  for (let r = 244; r > 110; r -= 12) {
    pc.strokeStyle = r % 24 === 0 ? '#151922' : '#080a0e';
    pc.lineWidth = 5;
    pc.beginPath();
    pc.arc(cx, cy, r, 0, Math.PI * 2);
    pc.stroke();
  }
  const prismGrad = pc.createLinearGradient(130, 140, 380, 370);
  prismGrad.addColorStop(0, '#020617');
  prismGrad.addColorStop(0.38, '#1e40af');
  prismGrad.addColorStop(0.56, '#38bdf8');
  prismGrad.addColorStop(0.75, '#4338ca');
  prismGrad.addColorStop(1, '#020617');
  pc.fillStyle = prismGrad;
  pc.beginPath();
  pc.roundRect(142, 152, 228, 208, 22);
  pc.fill();
  pc.strokeStyle = 'rgba(255,255,255,0.34)';
  pc.lineWidth = 5;
  pc.stroke();

  const periscopeOpticsMap = new THREE.CanvasTexture(periCanvas);
  periscopeOpticsMap.colorSpace = THREE.SRGBColorSpace;

  // 8. TrueTone Fresnel Radial Flash Texture (Realistic Concentric LED Lens)
  const flashCanvas = document.createElement('canvas');
  flashCanvas.width = 256;
  flashCanvas.height = 256;
  const fc = flashCanvas.getContext('2d')!;
  const fg = fc.createRadialGradient(128, 128, 8, 128, 128, 126);
  fg.addColorStop(0, '#fffdf5');
  fg.addColorStop(0.45, '#fde68a');
  fg.addColorStop(0.85, '#f5d08a');
  fg.addColorStop(1, '#c7b89c');
  fc.fillStyle = fg;
  fc.fillRect(0, 0, 256, 256);
  for (let r = 20; r < 120; r += 10) {
    fc.strokeStyle = 'rgba(180, 135, 70, 0.32)';
    fc.lineWidth = 2;
    fc.beginPath();
    fc.arc(128, 128, r, 0, Math.PI * 2);
    fc.stroke();
  }
  const fresnelFlashMap = new THREE.CanvasTexture(flashCanvas);
  fresnelFlashMap.colorSpace = THREE.SRGBColorSpace;

  // 9. Vivo ZEISS Circular Optical Dial Texture (Unified 2.5D Under-Glass Optics)
  const buildVivoDial = (isPro: boolean): THREE.CanvasTexture => {
    const dc = document.createElement('canvas');
    dc.width = 768;
    dc.height = 768;
    const g = dc.getContext('2d')!;
    const c = 384;

    // Deep glossy piano-black interior glass
    const bg = g.createRadialGradient(c - 40, c - 40, 20, c, c, 384);
    bg.addColorStop(0, '#131620');
    bg.addColorStop(0.6, '#07090d');
    bg.addColorStop(1, '#030406');
    g.fillStyle = bg;
    g.fillRect(0, 0, 768, 768);

    // Subtle concentric optical track rings
    [356, 332, 260].forEach((rr, idx) => {
      g.strokeStyle = idx === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)';
      g.lineWidth = idx === 0 ? 3 : 1.5;
      g.beginPath();
      g.arc(c, c, rr, 0, Math.PI * 2);
      g.stroke();
    });

    // Helper to draw a flush recessed under-glass optical lens
    const drawSubLens = (lx: number, ly: number, lr: number, isPeri: boolean) => {
      // Subtle dark-metallic bezel ring flush under glass
      g.strokeStyle = 'rgba(180, 190, 210, 0.25)';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(lx, ly, lr, 0, Math.PI * 2);
      g.stroke();

      g.fillStyle = '#020306';
      g.beginPath();
      g.arc(lx, ly, lr - 3, 0, Math.PI * 2);
      g.fill();

      if (isPeri) {
        const pg = g.createLinearGradient(lx - 45, ly - 45, lx + 45, ly + 45);
        pg.addColorStop(0, '#020617');
        pg.addColorStop(0.45, '#1d4ed8');
        pg.addColorStop(0.65, '#38bdf8');
        pg.addColorStop(1, '#020617');
        g.fillStyle = pg;
        g.beginPath();
        g.roundRect(lx - lr * 0.56, ly - lr * 0.48, lr * 1.12, lr * 0.96, 12);
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.3)';
        g.lineWidth = 2.5;
        g.stroke();
      } else {
        const lg = g.createRadialGradient(lx - 14, ly - 14, 6, lx, ly, lr * 0.72);
        lg.addColorStop(0, 'rgba(37, 99, 235, 0.9)');
        lg.addColorStop(0.35, 'rgba(14, 165, 233, 0.55)');
        lg.addColorStop(0.65, 'rgba(99, 102, 241, 0.3)');
        lg.addColorStop(1, 'rgba(2, 4, 8, 0.96)');
        g.fillStyle = lg;
        g.beginPath();
        g.arc(lx, ly, lr * 0.72, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = '#010204';
        g.beginPath();
        g.arc(lx, ly, lr * 0.34, 0, Math.PI * 2);
        g.fill();

        g.strokeStyle = 'rgba(255,255,255,0.5)';
        g.lineWidth = 4;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(lx, ly, lr * 0.54, -Math.PI * 0.8, -Math.PI * 0.42);
        g.stroke();
      }
    };

    // Authentic Vivo symmetrical 4-position optical layout inside circular glass
    drawSubLens(c - 122, c - 102, 86, false);      // Top-left Main
    drawSubLens(c + 122, c - 102, 92, isPro);      // Top-right 200MP/50MP Periscope
    drawSubLens(c - 122, c + 108, 78, false);      // Bottom-left Ultra-Wide
    drawSubLens(c + 122, c + 108, 56, false);      // Bottom-right Laser / Spectral Sensor

    // Authentic Blue ZEISS Shield + T* Emblem in Center
    g.fillStyle = '#0f4c81';
    g.beginPath();
    g.roundRect(c - 44, c - 26, 88, 52, 8);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.65)';
    g.lineWidth = 2;
    g.stroke();

    g.fillStyle = '#ffffff';
    g.font = '700 22px Inter, Arial, sans-serif';
    g.textAlign = 'center';
    g.fillText('ZEISS', c, c + 8);

    // T* micro engraving at bottom of circle
    g.fillStyle = '#ef4444';
    g.font = '700 22px Inter, sans-serif';
    g.fillText('T*', c, c + 245);

    g.fillStyle = 'rgba(226, 232, 240, 0.58)';
    g.font = '600 15px JetBrains Mono, monospace';
    g.fillText('VARIO-TESSAR 1.57-2.57 / 15-85 ASPH.', c, c - 245);

    const tex = new THREE.CanvasTexture(dc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };

  const vivoZeissDialMap = buildVivoDial(false);
  const vivoZeissProDialMap = buildVivoDial(true);

  // 10. OnePlus 12 / 13 Unified Hasselblad Watch-Dial Optical Texture
  const buildOnePlusDial = (): THREE.CanvasTexture => {
    const dc = document.createElement('canvas');
    dc.width = 768;
    dc.height = 768;
    const g = dc.getContext('2d')!;
    const c = 384;

    const bg = g.createRadialGradient(c - 30, c - 30, 15, c, c, 384);
    bg.addColorStop(0, '#161922');
    bg.addColorStop(0.65, '#090b10');
    bg.addColorStop(1, '#040507');
    g.fillStyle = bg;
    g.fillRect(0, 0, 768, 768);

    // Subtle starry watch-dial concentric engraving
    [352, 326, 290].forEach((rr, idx) => {
      g.strokeStyle = idx === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.06)';
      g.lineWidth = idx === 0 ? 3 : 1.5;
      g.beginPath();
      g.arc(c, c, rr, 0, Math.PI * 2);
      g.stroke();
    });

    const drawSubLens = (lx: number, ly: number, lr: number, isPeri: boolean) => {
      g.strokeStyle = 'rgba(203, 213, 225, 0.28)';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(lx, ly, lr, 0, Math.PI * 2);
      g.stroke();

      g.fillStyle = '#020305';
      g.beginPath();
      g.arc(lx, ly, lr - 3, 0, Math.PI * 2);
      g.fill();

      if (isPeri) {
        const pg = g.createLinearGradient(lx - 45, ly - 45, lx + 45, ly + 45);
        pg.addColorStop(0, '#020617');
        pg.addColorStop(0.45, '#1e40af');
        pg.addColorStop(0.65, '#38bdf8');
        pg.addColorStop(1, '#020617');
        g.fillStyle = pg;
        g.beginPath();
        g.roundRect(lx - lr * 0.56, ly - lr * 0.48, lr * 1.12, lr * 0.96, 12);
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.32)';
        g.lineWidth = 2.5;
        g.stroke();
      } else {
        const lg = g.createRadialGradient(lx - 12, ly - 12, 5, lx, ly, lr * 0.72);
        lg.addColorStop(0, 'rgba(30, 64, 175, 0.9)');
        lg.addColorStop(0.35, 'rgba(14, 165, 233, 0.5)');
        lg.addColorStop(0.7, 'rgba(16, 185, 129, 0.2)');
        lg.addColorStop(1, 'rgba(2, 4, 8, 0.96)');
        g.fillStyle = lg;
        g.beginPath();
        g.arc(lx, ly, lr * 0.72, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = '#010204';
        g.beginPath();
        g.arc(lx, ly, lr * 0.34, 0, Math.PI * 2);
        g.fill();

        g.strokeStyle = 'rgba(255,255,255,0.55)';
        g.lineWidth = 4;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(lx, ly, lr * 0.54, -Math.PI * 0.8, -Math.PI * 0.42);
        g.stroke();
      }
    };

    // 2x2 Quadrant Layout: Top-Left Main, Top-Right Ultra-Wide, Bottom-Left 3x Periscope, Bottom-Right Flash
    drawSubLens(c - 126, c - 118, 96, false);
    drawSubLens(c + 126, c - 118, 86, false);
    drawSubLens(c - 126, c + 118, 92, true);

    // Bottom-Right Dual-Tone Fresnel Flash inside dark ring
    const fx = c + 126;
    const fy = c + 118;
    const fg = g.createRadialGradient(fx, fy, 4, fx, fy, 42);
    fg.addColorStop(0, '#fffdf5');
    fg.addColorStop(0.6, '#fde68a');
    fg.addColorStop(1, '#a89f8c');
    g.fillStyle = fg;
    g.beginPath();
    g.arc(fx, fy, 42, 0, Math.PI * 2);
    g.fill();

    // Crisp Hasselblad "H" emblem in right-center / bottom track
    g.fillStyle = 'rgba(244, 244, 245, 0.85)';
    g.font = '700 32px Inter, Arial, sans-serif';
    g.textAlign = 'center';
    g.fillText('H', c + 245, c + 12);

    g.fillStyle = 'rgba(226, 232, 240, 0.55)';
    g.font = '600 15px JetBrains Mono, monospace';
    g.fillText('HASSELBLAD', c, c + 275);

    const tex = new THREE.CanvasTexture(dc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };

  const oneplusHasselbladDialMap = buildOnePlusDial();

  cachedPack = {
    brushedBump,
    frostedRoughness,
    leatherBump,
    knurledBump,
    carbonFiberMap,
    lensOpticsMap,
    periscopeOpticsMap,
    fresnelFlashMap,
    vivoZeissDialMap,
    vivoZeissProDialMap,
    oneplusHasselbladDialMap,
  };
  return cachedPack;
}
