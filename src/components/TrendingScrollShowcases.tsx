import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, Calendar, Rotate3d, Sparkles, Zap } from 'lucide-react';
import { NikzLogo } from './NikzLogo';
import { BrandLogo } from './BrandLogo';
import { BrandName } from '../data/flagships';
import { soundEngine } from '../utils/soundEngine';

const TARGET_LAUNCH_MS = new Date('2027-01-01T00:00:00+05:30').getTime();

function useLaunchCountdown() {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const diff = Math.max(0, TARGET_LAUNCH_MS - nowMs);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return { days, hours, mins, secs };
}

const LaunchCountdownPill: React.FC = () => {
  const countdown = useLaunchCountdown();
  return (
    <a
      href="#atelier-lab"
      className="inline-flex items-center gap-1.5 rounded-full border border-[#E6C67D]/45 bg-[#E6C67D]/10 px-4 py-1.5 font-mono text-[11px] font-semibold tracking-[0.14em] text-[#FFF7DF] transition hover:bg-[#E6C67D]/20"
    >
      <Calendar className="h-3.5 w-3.5 text-[#E6C67D]" />
      JAN 1, 2027 • {String(countdown.days).padStart(2, '0')}D:{String(countdown.hours).padStart(2, '0')}H:{String(countdown.mins).padStart(2, '0')}M:{String(countdown.secs).padStart(2, '0')}S
    </a>
  );
};

const BRANDS: { brand: BrandName; leadModelId: string; accent: string }[] = [
  { brand: 'Apple', leadModelId: 'iphone-18-pro-max', accent: 'hover:shadow-[0_0_24px_-4px_rgba(230,198,125,0.45)]' },
  { brand: 'Samsung', leadModelId: 'galaxy-s26-ultra', accent: 'hover:shadow-[0_0_24px_-4px_rgba(230,198,125,0.45)]' },
  { brand: 'OnePlus', leadModelId: 'oneplus-15', accent: 'hover:shadow-[0_0_24px_-4px_rgba(230,198,125,0.45)]' },
  { brand: 'Vivo', leadModelId: 'vivo-x300-pro', accent: 'hover:shadow-[0_0_24px_-4px_rgba(230,198,125,0.45)]' },
  { brand: 'Motorola', leadModelId: 'motorola-razr-60-ultra', accent: 'hover:shadow-[0_0_24px_-4px_rgba(230,198,125,0.45)]' },
];

interface BeamRay {
  baseX: number;
  width: number;
  angle: number;
  speed: number;
  color: string;
  phase: number;
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  alpha: number;
  color: string;
}

interface BeamSweep {
  x: number;
  speed: number;
  width: number;
  alpha: number;
  color: string;
}

interface NikzKineticSplitShutterProps {
  onSelectBrandPhone?: (phoneId: string) => void;
  onAudioEnabled?: () => void;
}

/**
 * LIQUID GLASS & CHROMATIC LIGHT BEAMS TOP HERO
 * Floating translucent glass architectural panes + volumetric diagonal prismatic light beams (ZERO circles).
 * All 5 brands (Apple, Samsung, OnePlus, Vivo, Motorola) appear together at equal priority.
 */
export const NikzKineticSplitShutter: React.FC<NikzKineticSplitShutterProps> = ({
  onSelectBrandPhone,
  onAudioEnabled,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageTiltRef = useRef<HTMLDivElement>(null);
  const flareQueueRef = useRef<Array<{ strength: number }>>([]);
  const pointerRef = useRef<{ nx: number; ny: number }>({ nx: 0, ny: 0 });
  const [overdrive, setOverdrive] = useState(false);

  const triggerChromaticFlare = (playIgnitionSound = true, strength = 1) => {
    flareQueueRef.current.push({ strength });
    setOverdrive(true);
    window.setTimeout(() => setOverdrive(false), 780);
    if (playIgnitionSound) {
      if (!soundEngine.isEnabled()) {
        soundEngine.setEnabled(true);
        onAudioEnabled?.();
      }
      soundEngine.playAuraIgnition();
    }
  };

  useEffect(() => {
    const sectionEl = sectionRef.current;
    const canvas = canvasRef.current;
    if (!sectionEl || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = sectionEl.clientWidth || window.innerWidth;
    let height = sectionEl.clientHeight || window.innerHeight;
    let dpr = 1;

    const resize = () => {
      width = sectionEl.clientWidth || window.innerWidth;
      height = sectionEl.clientHeight || window.innerHeight;
      dpr = 1;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const palette = ['#E6C67D', '#FFF7DF', '#93C5FD', '#F5E1A4', '#E2E8F0'];

    // Volumetric diagonal champagne-gold & silk-ivory light beams
    const beams: BeamRay[] = Array.from({ length: 4 }, (_, i) => ({
      baseX: (i / 3) * 1.1 - 0.05,
      width: 110 + (i % 2) * 70,
      angle: -0.34 + (i % 2 === 0 ? 0.03 : -0.02),
      speed: 0.008 + i * 0.0022,
      color: palette[i % palette.length],
      phase: i * 1.1,
    }));

    // Linear prism dust streaks gliding along light beams (zero circles)
    const shards: Shard[] = Array.from({ length: 24 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: -0.35 - Math.random() * 0.65,
      vy: 0.8 + Math.random() * 1.4,
      len: 10 + Math.random() * 24,
      alpha: 0.16 + Math.random() * 0.42,
      color: palette[i % palette.length],
    }));

    // Sweeping horizontal luxury gold specular beam waves
    const sweeps: BeamSweep[] = [
      { x: -width * 0.2, speed: 18, width: 140, alpha: 0.42, color: '#E6C67D' },
    ];

    let isVisible = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    observer.observe(sectionEl);
    window.addEventListener('resize', resize);

    let rafId = 0;
    let tick = 0;
    let lastDraw = 0;

    const renderFrame = (now: number) => {
      rafId = window.requestAnimationFrame(renderFrame);
      if (!isVisible) return;
      if (now - lastDraw < 32) return;
      lastDraw = now;

      tick += 1;

      while (flareQueueRef.current.length > 0) {
        const { strength } = flareQueueRef.current.shift()!;
        sweeps.push(
          { x: -160, speed: 24 * strength, width: 180, alpha: 0.88, color: '#E6C67D' },
          { x: width + 160, speed: -22 * strength, width: 150, alpha: 0.78, color: '#FFF7DF' }
        );
        for (let b = 0; b < 18; b += 1) {
          shards.push({
            x: width * 0.25 + Math.random() * width * 0.5,
            y: -10,
            vx: (Math.random() - 0.5) * 4,
            vy: 4 + Math.random() * 5,
            len: 28 + Math.random() * 44,
            alpha: 0.85,
            color: palette[b % palette.length],
          });
        }
        if (shards.length > 96) shards.splice(0, shards.length - 96);
      }

      if (tick % 240 === 0) {
        sweeps.push({
          x: -140,
          speed: 14,
          width: 110,
          alpha: 0.36,
          color: tick % 480 === 0 ? '#FFF7DF' : '#E6C67D',
        });
      }

      // Deep Spatial Obsidian-Sapphire Atmospheric Void clear
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#05070e';
      ctx.fillRect(0, 0, width, height);

      ctx.globalCompositeOperation = 'lighter';
      const parallaxX = pointerRef.current.nx * 55;

      // 1. Diagonal Volumetric Prismatic Light Beams
      beams.forEach((ray) => {
        const sway = Math.sin(tick * ray.speed + ray.phase) * 48;
        const topX = ray.baseX * width + sway + parallaxX;
        const botX = topX + Math.sin(ray.angle) * height * 1.1;

        const grad = ctx.createLinearGradient(topX, 0, botX + ray.width, height);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.25, `${ray.color}18`);
        grad.addColorStop(0.55, `${ray.color}24`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(topX, -20);
        ctx.lineTo(topX + ray.width, -20);
        ctx.lineTo(botX + ray.width * 1.4, height + 20);
        ctx.lineTo(botX, height + 20);
        ctx.closePath();
        ctx.fill();

        // Crisp specular refraction edge along left border of light beam
        ctx.strokeStyle = ray.color;
        ctx.globalAlpha = 0.14;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(topX, -20);
        ctx.lineTo(botX, height + 20);
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      // 2. Sweeping Horizontal Chromatic Light Curtain Bars
      for (let i = sweeps.length - 1; i >= 0; i -= 1) {
        const s = sweeps[i];
        s.x += s.speed;
        s.alpha *= 0.985;

        const sg = ctx.createLinearGradient(s.x - s.width, 0, s.x + s.width, 0);
        sg.addColorStop(0, 'rgba(0,0,0,0)');
        sg.addColorStop(0.5, s.color);
        sg.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(s.x - s.width * 0.5, 0);
        ctx.lineTo(s.x + s.width * 0.5, 0);
        ctx.lineTo(s.x - s.width * 0.2, height);
        ctx.lineTo(s.x - s.width * 1.2, height);
        ctx.closePath();
        ctx.fill();

        if (s.alpha < 0.02 || s.x < -300 || s.x > width + 300) {
          sweeps.splice(i, 1);
        }
      }

      // 3. Linear Refraction Light Streaks
      shards.forEach((sh) => {
        sh.x += sh.vx;
        sh.y += sh.vy;
        if (sh.y > height + 30 || sh.x < -30 || sh.x > width + 30) {
          sh.x = Math.random() * width;
          sh.y = -20;
        }
        ctx.globalAlpha = sh.alpha;
        ctx.strokeStyle = sh.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(sh.x - sh.vx * sh.len * 0.45, sh.y - sh.vy * sh.len * 0.45);
        ctx.stroke();
      });

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      observer.disconnect();
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerRef.current = { nx: nx * 2, ny: ny * 2 };

    if (stageTiltRef.current) {
      stageTiltRef.current.style.transform = `perspective(1300px) rotateX(${(-ny * 6.5).toFixed(2)}deg) rotateY(${(
        nx * 8
      ).toFixed(2)}deg)`;
    }
  };

  const handlePointerLeave = () => {
    pointerRef.current = { nx: 0, ny: 0 };
    if (stageTiltRef.current) {
      stageTiltRef.current.style.transform = 'perspective(1300px) rotateX(0deg) rotateY(0deg)';
    }
  };

  return (
    <section
      ref={sectionRef}
      id="nikz-aperture"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button, a')) return;
        triggerChromaticFlare(true, 1.0);
      }}
      className="nikz-aperture-pin relative flex min-h-screen w-full items-center justify-center overflow-hidden border-b border-white/10 bg-[#05070e] pt-20 pb-8"
    >
      {/* Live 60fps Volumetric Luxury Champagne-Gold Light Beams Canvas (Zero Circles) */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Sweeping Specular Light Scan Bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-24 bg-gradient-to-b from-transparent via-[#E6C67D]/[0.07] to-transparent animate-scan-sweep" />

      {/* Floating 3D Translucent Spatial Satellite Panes (Non-overlapping perimeter depth anchors) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="glass-pane-tl liquid-glass-pane absolute left-[2%] top-[14%] hidden h-36 w-56 flex-col justify-between rounded-[26px] p-4 opacity-80 xl:flex 2xl:left-[4%] 2xl:w-64">
          <div className="flex items-center justify-between font-mono text-[10px] tracking-widest text-[#93C5FD]">
            <span>LAYER 01 • OPTICS</span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#93C5FD]" />
          </div>
          <div className="font-display text-lg text-white">200MP Periscope Glass</div>
          <div className="h-1 w-14 rounded-full bg-white/25" />
        </div>
        <div className="glass-pane-tr liquid-glass-pane absolute right-[2%] top-[14%] hidden h-36 w-56 flex-col justify-between rounded-[26px] p-4 opacity-75 xl:flex 2xl:right-[4%] 2xl:w-64">
          <div className="flex items-center justify-between font-mono text-[10px] tracking-widest text-[#F5E1A4]">
            <span>LAYER 02 • SILICON</span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#E6C67D]" />
          </div>
          <div className="font-display text-lg text-white">2nm Neural Compute</div>
          <div className="h-1 w-14 rounded-full bg-white/25" />
        </div>
        <div className="glass-pane-bl liquid-glass-pane absolute bottom-[7%] left-[2%] hidden h-32 w-56 flex-col justify-between rounded-[24px] p-4 opacity-70 xl:flex 2xl:left-[4%] 2xl:w-64">
          <div className="font-mono text-[10px] tracking-widest text-zinc-400">LAYER 03 • CHASSIS</div>
          <div className="font-display text-base text-zinc-100">Aerospace Grade-5 Titanium</div>
        </div>
        <div className="glass-pane-br liquid-glass-pane absolute bottom-[7%] right-[2%] hidden h-32 w-56 flex-col justify-between rounded-[24px] p-4 opacity-75 xl:flex 2xl:right-[4%] 2xl:w-64">
          <div className="font-mono text-[10px] tracking-widest text-[#E6C67D]">LAYER 04 • RESERVE</div>
          <div className="font-display text-base text-zinc-100">Up to 7,300mAh Endurance</div>
        </div>

        {/* Horizontal Engraved Spatial Horizon Laser Beams (framed clear of satellite cards) */}
        <div className="glass-beam-top absolute left-0 right-0 top-[8.5%] h-px bg-gradient-to-r from-transparent via-[#93C5FD]/40 to-transparent" />
        <div className="glass-beam-bot absolute bottom-[3.5%] left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#E6C67D]/40 to-transparent" />
      </div>

      {/* Primary Spatial Computing Hero Window + Bottom Window Grab Handle */}
      <div className="nikz-core-zoom relative z-20 mx-4 flex flex-col items-center">
        <div
          ref={stageTiltRef}
          className="liquid-glass-pane relative flex w-full max-w-[740px] flex-col items-center rounded-[34px] px-5 py-8 text-center transition-transform duration-150 ease-out sm:px-10 sm:py-10"
        >
        <div className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#E6C67D] to-transparent" />
        <div className="pointer-events-none absolute inset-x-16 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-[#F5E1A4]/60 to-transparent" />

        <div className="mb-5 flex flex-wrap items-center justify-center gap-2.5">
          <LaunchCountdownPill />
          <button
            type="button"
            onClick={() => triggerChromaticFlare(true, 1.25)}
            onMouseEnter={() => soundEngine.playHoverTick(3)}
            aria-pressed={overdrive}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-[0.14em] transition ${
              overdrive
                ? 'border-[#FFF7DF] bg-[#E6C67D]/35 text-[#FFF7DF] shadow-[0_0_24px_-4px_rgba(230,198,125,0.85)]'
                : 'border-[#F5E1A4]/45 bg-[#E6C67D]/15 text-[#F5E1A4] hover:bg-[#E6C67D]/25'
            }`}
            title="Illuminate Atelier"
          >
            <Zap className={`h-3 w-3 ${overdrive ? 'text-[#FFF7DF]' : 'text-[#E6C67D]'}`} />
            {overdrive ? 'ILLUMINATED' : 'ILLUMINATE'}
          </button>
        </div>

        {/* Winged Sovereign Crest Logo with Levitation Parallax */}
        <div className="lux-crest-float py-1">
          <NikzLogo
            size="hero"
            showTagline
            auraIntensity="god"
            overdrive={overdrive}
            onIgnite={() => triggerChromaticFlare(true, 1.25)}
          />
        </div>

        <h1 className="mt-6 max-w-md font-display text-2xl italic leading-tight text-[#E7DFCE] sm:text-3xl">
          Five houses. <span className="font-semibold not-italic text-[#F5E1A4]">One 4K Atelier.</span>
        </h1>

        {/* All 5 Brand Crests in a Single Balanced Row on Desktop, Clean Wrap on Mobile */}
        <div className="nikz-brands-pop mt-6 flex flex-wrap items-center justify-center gap-2 sm:flex-nowrap sm:gap-2.5">
          {BRANDS.map(({ brand, leadModelId, accent }, idx) => (
            <button
              key={brand}
              type="button"
              onMouseEnter={() => soundEngine.playHoverTick(idx)}
              onClick={(e) => {
                e.stopPropagation();
                soundEngine.playBrandSelect(idx);
                triggerChromaticFlare(false, 0.9);
                onSelectBrandPhone?.(leadModelId);
              }}
              className={`studio-pill inline-flex h-[38px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-[#E6C67D]/25 px-3.5 text-xs text-zinc-100 transition hover:scale-105 hover:border-[#E6C67D]/70 hover:bg-[#E6C67D]/10 hover:text-white ${accent}`}
              title={`Inspect ${brand} in 360° Studio`}
            >
              <BrandLogo
                brand={brand}
                className="h-3.5 text-white"
                showText
              />
            </button>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#scroll-stage"
            onMouseEnter={() => soundEngine.playHoverTick(1)}
            onClick={() => soundEngine.playPortalWhoosh()}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FFF7DF] via-[#E6C67D] to-[#D4AF37] px-6 py-2.5 font-modern text-xs font-bold tracking-wide text-zinc-950 transition hover:scale-105"
          >
            <Sparkles className="h-3.5 w-3.5 text-zinc-900" />
            Explore Collection
            <ArrowDown className="h-3.5 w-3.5" />
          </a>
          <a
            href="#studio-360"
            onMouseEnter={() => soundEngine.playHoverTick(2)}
            onClick={() => soundEngine.playPortalWhoosh()}
            className="studio-pill inline-flex items-center gap-2 rounded-full border-[#E6C67D]/30 px-6 py-2.5 font-modern text-xs font-medium text-[#F5F1E8] transition hover:scale-105 hover:border-[#E6C67D]/70"
          >
            <Rotate3d className="h-3.5 w-3.5 text-[#E6C67D]" />
            Private Viewing
          </a>
        </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div className="spatial-grab-bar" />
        </div>
      </div>
    </section>
  );
};

/**
 * TRENDING SCROLL ANIMATION:
 * Scroll-Drawn SVG Bezier Curve connecting 2024 -> 2025 -> 2026 India Flagship Milestones.
 */
export const IndiaPathDrawTimeline: React.FC = () => {
  const milestones = [
    {
      year: '2024',
      title: 'Vivo 20% Vol • Apple 23% Val',
      detail: 'Titanium architecture & 5x telephoto optics anchor the tier.',
      color: 'text-[#F5E1A4] border-[#E6C67D]/45',
    },
    {
      year: '2025',
      title: 'Apple 28% • 7,300mAh Era',
      detail: 'Silicon-carbon reserves & expanded flagship portfolio.',
      color: 'text-[#E6C67D] border-[#E6C67D]/55',
    },
    {
      year: '2026',
      title: '2nm Silicon & Quad-Tele',
      detail: 'A20 Pro, Snapdragon 8 Elite Gen 5 & Dimensity 9500.',
      color: 'text-[#FFF7DF] border-[#FFF7DF]/45',
    },
  ];

  return (
    <div className="svg-timeline-section relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-16 lg:px-10">
      <div className="mb-4 flex items-center justify-between text-xs font-mono tracking-widest text-zinc-400">
        <span>THREE-YEAR TRAJECTORY</span>
        <span className="text-[#E6C67D]">2024 – 2026</span>
      </div>

      <div className="relative hidden md:block">
        <svg viewBox="0 0 1200 90" fill="none" className="h-20 w-full overflow-visible">
          <defs>
            <linearGradient id="timelineBeamGrad" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#B8862D" />
              <stop offset="50%" stopColor="#FFF7DF" />
              <stop offset="100%" stopColor="#E6C67D" />
            </linearGradient>
          </defs>
          <path
            d="M 40 50 C 260 10, 420 85, 600 45 C 780 5, 960 80, 1160 40"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="2.5"
          />
          <path
            className="svg-timeline-path"
            d="M 40 50 C 260 10, 420 85, 600 45 C 780 5, 960 80, 1160 40"
            stroke="url(#timelineBeamGrad)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray="1300"
            strokeDashoffset="1300"
          />
          {[
            { cx: 40, cy: 50, year: '2024' },
            { cx: 600, cy: 45, year: '2025' },
            { cx: 1160, cy: 40, year: '2026' },
          ].map((pt) => (
            <g key={pt.year}>
              <circle cx={pt.cx} cy={pt.cy} r="11" fill="rgba(230,198,125,0.16)" stroke="rgba(230,198,125,0.5)" strokeWidth="1.2" />
              <circle cx={pt.cx} cy={pt.cy} r="4.5" fill="#FFF7DF" />
              <text x={pt.cx} y={pt.cy - 18} textAnchor="middle" fill="#E6C67D" fontSize="11" fontFamily="monospace" fontWeight="700">
                {pt.year}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {milestones.map((m) => (
          <div key={m.year} className="timeline-node liquid-glass-pane rounded-3xl p-6">
            <span className={`inline-block rounded-full border px-3.5 py-1 font-mono text-xs font-bold ${m.color}`}>
              {m.year}
            </span>
            <h3 className="mt-3 font-display text-2xl font-bold text-white">{m.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">{m.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
