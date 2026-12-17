import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Columns2, Rotate3d, Sparkles } from 'lucide-react';
import { FLAGSHIP_PHONES } from '../data/flagships';
import { createKeynoteStudioEnv, disposeKeynoteStudioEnv } from '../three/StudioEnvironment';
import { buildFlagshipPhoneModel, BuiltPhoneRig } from '../three/PhoneModelBuilder';
import { soundEngine } from '../utils/soundEngine';

gsap.registerPlugin(ScrollTrigger);

interface HeroScroll3DStageProps {
  onSelectPhoneForStudio: (phoneId: string, openDual?: boolean) => void;
}

const CHAPTERS = [
  {
    id: 'ch1',
    badge: '01 • FIVE HOUSES',
    title: 'Five Houses. One Standard.',
    subtitle: 'Apple, Samsung, OnePlus, Vivo & Motorola presented in 4K.',
    metricLabel: 'COLLECTION',
    metricValue: '23 Flagships',
    beamGrad: 'linear-gradient(120deg, rgba(230,198,125,0.14), rgba(212,175,55,0.05), transparent)',
  },
  {
    id: 'ch2',
    badge: '02 • SAPPHIRE OPTICS',
    title: '200MP Precision Optics',
    subtitle: 'ZEISS periscopes, Hasselblad dials & Quad-Tele glass.',
    metricLabel: 'OPTICS',
    metricValue: '48MP – 200MP',
    beamGrad: 'linear-gradient(120deg, rgba(245,225,164,0.16), rgba(230,198,125,0.06), transparent)',
  },
  {
    id: 'ch3',
    badge: '03 • SILICON & RESERVE',
    title: '7,300mAh Endurance',
    subtitle: 'Next-generation 2nm silicon & 165Hz OLED craftsmanship.',
    metricLabel: 'ENGINEERING',
    metricValue: '165Hz • 125W',
    beamGrad: 'linear-gradient(120deg, rgba(212,175,55,0.16), rgba(255,247,223,0.06), transparent)',
  },
  {
    id: 'ch4',
    badge: '04 • ARCHITECTURE',
    title: 'Crafted Inside Out',
    subtitle: 'Titanium hinges & internal architecture in 3D.',
    metricLabel: 'LAUNCH',
    metricValue: 'JAN 01, 2027',
    beamGrad: 'linear-gradient(120deg, rgba(230,198,125,0.18), rgba(255,255,255,0.05), transparent)',
  },
];

// Equal 5-Brand Showcase Parade (one flagship hero per brand!)
const HERO_BRANDS = [
  { id: 'galaxy-s26-ultra', brand: 'Samsung', label: 'Samsung Galaxy S26 Ultra' },
  { id: 'vivo-x300-pro', brand: 'Vivo', label: 'Vivo X300 Pro' },
  { id: 'oneplus-15', brand: 'OnePlus', label: 'OnePlus 15' },
  { id: 'motorola-razr-60-ultra', brand: 'Motorola', label: 'Motorola Razr 60 Ultra' },
  { id: 'iphone-18-pro-max', brand: 'Apple', label: 'Apple iPhone 18 Pro Max' },
] as const;

export const HeroScroll3DStage: React.FC<HeroScroll3DStageProps> = ({
  onSelectPhoneForStudio,
}) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const pctTextRef = useRef<HTMLSpanElement>(null);
  const pctBarRef = useRef<HTMLDivElement>(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const [spotlightIdx, setSpotlightIdx] = useState(0);

  useEffect(() => {
    const container = canvasContainerRef.current;
    const triggerEl = sectionRef.current;
    if (!container || !triggerEl) return;

    const scene = new THREE.Scene();
    const isDesktop = () => window.innerWidth >= 1024;
    const camera = new THREE.PerspectiveCamera(
      isDesktop() ? 31 : 38,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 0.14, isDesktop() ? 10.1 : 12.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'default',
    });
    renderer.setPixelRatio(1);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    container.appendChild(renderer.domElement);

    const envTex = createKeynoteStudioEnv(renderer);
    scene.environment = envTex;

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.45);
    keyLight.position.set(4.5, 6.2, 5.5);
    scene.add(keyLight);

    const coolRim = new THREE.DirectionalLight(0xfef3c7, 1.85);
    coolRim.position.set(-6, 2.5, -4);
    scene.add(coolRim);

    const warmRim = new THREE.DirectionalLight(0xfde68a, 1.55);
    warmRim.position.set(6, -2, -3);
    scene.add(warmRim);

    const paradeGroup = new THREE.Group();
    paradeGroup.position.x = isDesktop() ? 1.82 : 0;

    const disposableGeos: THREE.BufferGeometry[] = [];
    const disposableMats: THREE.Material[] = [];
    const disposableTextures: THREE.Texture[] = [];

    // Subtle luxury studio floor glow & whisper-thin Champagne Gold pedestal ring (zero boxy slabs)
    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = 256;
    floorCanvas.height = 256;
    const fCtx = floorCanvas.getContext('2d')!;
    const fGrad = fCtx.createRadialGradient(128, 128, 8, 128, 128, 124);
    fGrad.addColorStop(0, 'rgba(230, 198, 125, 0.22)');
    fGrad.addColorStop(0.45, 'rgba(230, 198, 125, 0.06)');
    fGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    fCtx.fillStyle = fGrad;
    fCtx.fillRect(0, 0, 256, 256);
    const floorTex = new THREE.CanvasTexture(floorCanvas);
    disposableTextures.push(floorTex);

    const floorGeo = new THREE.PlaneGeometry(4.6, 4.6);
    const floorMat = new THREE.MeshBasicMaterial({
      map: floorTex,
      transparent: true,
      depthWrite: false,
    });
    const ringGeo = new THREE.RingGeometry(1.52, 1.545, 72);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe6c67d,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    disposableGeos.push(floorGeo, ringGeo);
    disposableMats.push(floorMat, ringMat);

    const floorHalo = new THREE.Mesh(floorGeo, floorMat);
    floorHalo.rotation.x = -Math.PI / 2;
    floorHalo.position.set(0.1, -1.62, 0.85);
    const floorRing = new THREE.Mesh(ringGeo, ringMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.set(0.1, -1.615, 0.85);
    const outerSpatialGeo = new THREE.RingGeometry(1.78, 1.795, 72);
    const outerSpatialMat = new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    disposableGeos.push(outerSpatialGeo);
    disposableMats.push(outerSpatialMat);
    const outerSpatialRing = new THREE.Mesh(outerSpatialGeo, outerSpatialMat);
    outerSpatialRing.rotation.x = -Math.PI / 2;
    outerSpatialRing.position.set(0.1, -1.625, 0.85);
    paradeGroup.add(floorHalo, floorRing, outerSpatialRing);

    const rigs: { rig: BuiltPhoneRig; baseYaw: number; isFoldable: boolean }[] = [];
    HERO_BRANDS.forEach(({ id }, idx) => {
      const phone = FLAGSHIP_PHONES.find((p) => p.id === id) ?? FLAGSHIP_PHONES[0];
      const rig = buildFlagshipPhoneModel(phone, 0);
      rig.root.scale.setScalar(0.86);
      // Alternate clean front display & sculptural rear-camera 3/4 gallery angles
      const baseYaw = idx % 2 === 1 ? Math.PI - 0.38 : 0.38;
      paradeGroup.add(rig.root);
      rigs.push({ rig, baseYaw, isFoldable: phone.foldableType !== 'slab' });
    });

    scene.add(paradeGroup);

    const scrollState = {
      targetP: 0,
      smoothP: 0,
      targetEnter: 0,
      smoothEnter: 0,
    };
    let lastPct = -1;
    let lastChapter = -1;
    let lastSpot = -1;
    let isVisible = false;
    let rafId = 0;
    let needsRender = true;
    let lastWake = performance.now();

    const animate = () => {
      rafId = 0;
      if (!isVisible) return;

      const now = performance.now();
      const dt = Math.min(Math.max((now - lastWake) / 1000, 0.008), 0.05);
      lastWake = now;

      scrollState.smoothP = THREE.MathUtils.damp(scrollState.smoothP, scrollState.targetP, 9.5, dt);
      scrollState.smoothEnter = THREE.MathUtils.damp(scrollState.smoothEnter, scrollState.targetEnter, 10.0, dt);

      const p = scrollState.smoothP;
      const enter = scrollState.smoothEnter;
      const desktop = isDesktop();

      // Clean depth arrival when entering from top Hero
      const baseX = desktop ? 1.65 : 0;
      const baseY = desktop ? -0.14 : -1.08;
      paradeGroup.position.x = desktop ? THREE.MathUtils.lerp(baseX + 0.9, baseX, enter) : 0;
      paradeGroup.position.y = THREE.MathUtils.lerp(baseY - 0.18, baseY, enter);
      paradeGroup.position.z = THREE.MathUtils.lerp(-1.5, 0, enter);
      floorRing.rotation.z = p * Math.PI * 0.5;

      // NON-COLLIDING CURVED SHOWCASE ARC:
      // Wide separation & responsive sizing so tall foldables clear navbar on PC and mobile phones clear heading!
      const trackCursor = p * (HERO_BRANDS.length - 1);
      const explodeBase = THREE.MathUtils.clamp((p - 0.78) / 0.22, 0, 1);

      let closestDist = Infinity;
      let bestSpot = 0;

      rigs.forEach(({ rig, baseYaw, isFoldable }, idx) => {
        const offset = idx - trackCursor;
        const absOff = Math.abs(offset);

        if (absOff < closestDist) {
          closestDist = absOff;
          bestSpot = idx;
        }

        const visible = absOff < 0.95;
        rig.root.visible = visible;
        if (!visible) return;

        const focus = Math.exp(-absOff * absOff * 2.5);
        const arcAngle = THREE.MathUtils.clamp(offset * 0.98, -Math.PI * 0.48, Math.PI * 0.48);
        const x = Math.sin(arcAngle) * (desktop ? 2.85 : 1.48);
        const z = THREE.MathUtils.lerp(-0.9 - absOff * 1.15, 1.15, focus);
        const y = THREE.MathUtils.lerp(-0.1, isFoldable && desktop ? -0.08 : 0.04, focus);

        rig.root.position.set(x, y, z);

        const baseTargetScale = THREE.MathUtils.lerp(desktop ? 0.66 : 0.36, desktop ? 1.04 : 0.62, focus);
        const foldAdjust = isFoldable ? (desktop ? 0.88 : 0.86) : 1.0;
        rig.root.scale.setScalar(baseTargetScale * foldAdjust);

        // Smooth 3/4 gallery sweep around showcase front/back (never edge-on slicing!)
        rig.root.rotation.y = baseYaw - offset * 0.42 + Math.sin(p * Math.PI * 2 + idx * 0.5) * 0.16;
        rig.root.rotation.x = THREE.MathUtils.lerp(0.05, -0.04, focus);
        rig.root.rotation.z = -offset * 0.025;

        // Gentle architectural cutaway separation only on Chapter 04 foreground hero, foldable cleanly open
        rig.setExplode(explodeBase * 0.38 * focus);
        rig.setFold(THREE.MathUtils.lerp(0.84, 0.96, focus));
      });

      if (bestSpot !== lastSpot) {
        lastSpot = bestSpot;
        setSpotlightIdx(bestSpot);
      }

      const targetFov = desktop ? 31 : 38;
      if (camera.fov !== targetFov) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
      camera.position.z = desktop
        ? THREE.MathUtils.lerp(9.65, 9.05, Math.sin(p * Math.PI) * 0.5 + enter * 0.5)
        : 12.6;
      camera.lookAt(desktop ? 0.2 : 0, desktop ? -0.06 : -0.34, 0);

      renderer.render(scene, camera);

      const stillMoving =
        Math.abs(scrollState.smoothP - scrollState.targetP) > 0.0008 ||
        Math.abs(scrollState.smoothEnter - scrollState.targetEnter) > 0.0008;

      if (stillMoving) {
        needsRender = false;
        rafId = requestAnimationFrame(animate);
      } else {
        scrollState.smoothP = scrollState.targetP;
        scrollState.smoothEnter = scrollState.targetEnter;
        needsRender = false;
      }
    };

    const scheduleRender = () => {
      needsRender = true;
      if (!isVisible || rafId) return;
      lastWake = performance.now();
      rafId = requestAnimationFrame(animate);
    };

    const enterSt = ScrollTrigger.create({
      trigger: triggerEl,
      start: 'top bottom',
      end: 'top top',
      scrub: true,
      onUpdate: (self) => {
        scrollState.targetEnter = self.progress;
        scheduleRender();
      },
    });

    const st = ScrollTrigger.create({
      trigger: triggerEl,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        scrollState.targetP = self.progress;
        const pct = Math.round(self.progress * 100);
        if (pct !== lastPct) {
          lastPct = pct;
          if (pctTextRef.current) pctTextRef.current.textContent = `${pct}%`;
          if (pctBarRef.current) {
            pctBarRef.current.style.transform = `scaleX(${Math.max(0.04, self.progress)})`;
          }
        }
        const idx = Math.min(3, Math.floor(self.progress * 4));
        if (idx !== lastChapter) {
          lastChapter = idx;
          setActiveChapter(idx);
        }
        scheduleRender();
      },
    });

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? false;
        if (isVisible && (needsRender || !rafId)) {
          scheduleRender();
        }
      },
      { threshold: 0.01 }
    );
    io.observe(triggerEl);

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
      scheduleRender();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', handleResize);
      enterSt.kill();
      st.kill();
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      disposableTextures.forEach((tx) => tx.dispose());
      rigs.forEach(({ rig }) => rig.dispose());
      disposeKeynoteStudioEnv(renderer);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const chapter = CHAPTERS[activeChapter];
  const activeHero = HERO_BRANDS[spotlightIdx] ?? HERO_BRANDS[0];

  const scrollToChapter = (chapterIndex: number) => {
    const el = sectionRef.current;
    if (!el) return;
    soundEngine.playBrandSelect(chapterIndex);
    const rect = el.getBoundingClientRect();
    const absTop = rect.top + window.scrollY;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetScroll = absTop + scrollable * ((chapterIndex + 0.12) / 4);
    window.scrollTo({ top: targetScroll, behavior: 'smooth' });
  };

  return (
    <section ref={sectionRef} id="scroll-stage" className="relative h-[205vh]">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Adaptive Luxury Champagne Salon Vignette */}
        <div
          className="lux-stage-vignette pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background: `${chapter.beamGrad}`,
          }}
        />
        <div className="pointer-events-none absolute inset-y-0 left-0 z-[5] w-full bg-gradient-to-b from-[#040406]/90 via-transparent to-[#040406]/75 lg:w-[53%] lg:bg-gradient-to-r lg:from-[#040406] lg:via-[#040406]/88 lg:to-transparent" />

        <div
          ref={canvasContainerRef}
          className="absolute inset-0 h-full w-full"
          aria-label="5-Brand Linear 3D Glass Parade Stage"
        />

        <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-between px-4 pb-6 pt-20 sm:px-6 sm:pb-10 sm:pt-24 md:px-10">
          {/* Left Floating Spatial HUD Window */}
          <div className="max-w-lg rounded-[28px] border border-white/15 bg-white/[0.045] p-4 backdrop-blur-xl shadow-[0_24px_60px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.28)] sm:p-7">
            <div key={chapter.id} className="animate-chapter-in">
              <div className="studio-pill mb-2.5 inline-flex items-center gap-2 rounded-full border-[#E6C67D]/30 bg-white/[0.06] px-3.5 py-1 text-[11px] font-medium tracking-widest text-[#F5E1A4] sm:mb-4 sm:px-4 sm:py-1.5 sm:text-xs">
                <Sparkles className="h-3.5 w-3.5 text-[#E6C67D]" />
                <span>{chapter.badge}</span>
              </div>
              <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
                <span className="titanium-text">{chapter.title}</span>
              </h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-200 sm:mt-4 sm:text-base">
                {chapter.subtitle}
              </p>
            </div>

            {/* Interactive Chapter Progress Pills */}
            <div className="pointer-events-auto mt-3.5 flex flex-wrap items-center gap-2 sm:mt-6">
              {CHAPTERS.map((ch, idx) => {
                const isActive = idx === activeChapter;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => scrollToChapter(idx)}
                    className={`rounded-full px-3.5 py-1 font-mono text-xs tracking-wider transition ${
                      isActive
                        ? 'border border-white/40 bg-white/15 text-[#FFF7DF] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]'
                        : 'border border-white/15 bg-white/[0.04] text-zinc-400 hover:border-white/30 hover:text-zinc-200'
                    }`}
                  >
                    0{idx + 1}
                  </button>
                );
              })}
              <span className="ml-2 font-mono text-xs tracking-wider text-[#F5E1A4]">
                {activeHero.label}
              </span>
            </div>

            {/* Clean Progress Bar & Direct Inspect */}
            <div className="mt-5 hidden max-w-sm sm:block">
              <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                <span>{chapter.metricValue}</span>
                <span ref={pctTextRef} className="text-[#E6C67D]">0%</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  ref={pctBarRef}
                  className="h-full origin-left rounded-full bg-gradient-to-r from-[#B8862D] via-[#FFF7DF] to-[#93C5FD] transition-transform duration-75"
                  style={{ transform: 'scaleX(0.04)' }}
                />
              </div>
            </div>
          </div>

          {/* Bottom Spatial Action Ornament Pill */}
          <div className="pointer-events-auto inline-flex w-fit flex-wrap items-center gap-2.5 rounded-full border border-white/20 bg-white/[0.06] p-1.5 backdrop-blur-2xl shadow-[0_18px_45px_-12px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.3)] sm:gap-3">
            <a
              href="#studio-360"
              onClick={() => soundEngine.playPortalWhoosh()}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FFF7DF] via-[#E6C67D] to-[#D4AF37] px-5 py-2 text-xs font-bold text-zinc-950 transition hover:brightness-110 sm:px-6 sm:py-2.5 sm:text-sm"
            >
              <Rotate3d className="h-4 w-4" />
              Private 360° Studio
            </a>
            <button
              type="button"
              onClick={() => onSelectPhoneForStudio(activeHero.id, true)}
              className="studio-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-white transition hover:border-white/45 hover:bg-white/15 sm:px-5 sm:py-2.5 sm:text-sm"
            >
              <Columns2 className="h-4 w-4 text-[#E6C67D]" />
              Side-by-Side
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
