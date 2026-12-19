import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowUp,
  Bookmark,
  Cpu,
  Rotate3d,
  Search,
  Sparkles,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HeroScroll3DStage } from './components/HeroScroll3DStage';
import { NikzLogo } from './components/NikzLogo';
import {
  IndiaPathDrawTimeline,
  NikzKineticSplitShutter,
} from './components/TrendingScrollShowcases';
import { soundEngine } from './utils/soundEngine';
import { fetchRemoteShortlist, syncRemoteShortlist } from './utils/apiClient';

const Studio360Viewer = lazy(() =>
  import('./components/Studio360Viewer').then((m) => ({ default: m.Studio360Viewer }))
);
const AtelierWorkbench = lazy(() =>
  import('./components/AtelierWorkbench').then((m) => ({ default: m.AtelierWorkbench }))
);
const SalesAnalyticsSection = lazy(() =>
  import('./components/SalesAnalyticsSection').then((m) => ({ default: m.SalesAnalyticsSection }))
);
const CustomerRecommenderSection = lazy(() =>
  import('./components/CustomerRecommenderSection').then((m) => ({ default: m.CustomerRecommenderSection }))
);
const CommandPaletteModal = lazy(() =>
  import('./components/CommandAndVault').then((m) => ({ default: m.CommandPaletteModal }))
);
const FlagshipVaultDrawer = lazy(() =>
  import('./components/CommandAndVault').then((m) => ({ default: m.FlagshipVaultDrawer }))
);
const PrismCursorOverlay = lazy(() =>
  import('./components/CommandAndVault').then((m) => ({ default: m.PrismCursorOverlay }))
);

function SectionMountNotifier({ onMount }: { onMount: () => void }) {
  useEffect(() => {
    onMount();
  }, [onMount]);
  return null;
}

const SectionFallback = () => (
  <div className="mx-auto my-10 max-w-7xl px-4 sm:px-6 lg:px-10">
    <div className="h-64 animate-pulse rounded-3xl border border-[#E6C67D]/15 bg-[#08070B]/60" />
  </div>
);

gsap.registerPlugin(ScrollTrigger);

const DOCK_SECTIONS = [
  { id: 'nikz-aperture', num: '01', label: 'MAISON' },
  { id: 'scroll-stage', num: '02', label: 'COLLECTION' },
  { id: 'studio-360', num: '03', label: '360° STUDIO' },
  { id: 'atelier-lab', num: '04', label: 'CONCIERGE' },
  { id: 'sales-analytics', num: '05', label: 'MARKET DATA' },
  { id: 'recommender', num: '06', label: 'ARCHIVE' },
];

const VAULT_STORAGE_KEY = 'nikz-flagship-vault-v1';

export function App() {
  const [selectedPhoneId, setSelectedPhoneId] = useState('galaxy-s26-ultra');
  const [comparePhoneId, setComparePhoneId] = useState('iphone-18-pro-max');
  const [dualMode, setDualMode] = useState(false);
  const [activeSection, setActiveSection] = useState('nikz-aperture');
  const [soundOn, setSoundOn] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [prismGlow, setPrismGlow] = useState(true);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [lazyMountedCount, setLazyMountedCount] = useState(0);
  const handleSectionMounted = useCallback(() => {
    setLazyMountedCount((c) => c + 1);
  }, []);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(VAULT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return ['galaxy-s26-ultra', 'vivo-x300-pro'];
  });
  const progressBarRef = useRef<HTMLDivElement>(null);
  const railFillRef = useRef<HTMLDivElement>(null);
  const pageScrollBadgeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // ignore storage errors
    }
  }, [savedIds]);

  useEffect(() => {
    let active = true;
    fetchRemoteShortlist().then((remoteIds) => {
      if (active && remoteIds && remoteIds.length > 0) {
        setSavedIds(remoteIds);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Global Ctrl+K / Cmd+K Command Palette Shortcut
  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        soundEngine.playHoverTick(3);
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  // Unlock Web Audio SFX on first user interaction anywhere on the page
  useEffect(() => {
    const unlock = () => {
      soundEngine.unlockAndIgniteOnFirstGesture();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Core above-the-fold GSAP ScrollTrigger Choreography
  useEffect(() => {
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${self.progress})`;
          }
          if (railFillRef.current) {
            railFillRef.current.style.transform = `scaleY(${self.progress})`;
          }
          if (pageScrollBadgeRef.current) {
            pageScrollBadgeRef.current.textContent = `${Math.round(self.progress * 100)}%`;
          }
          setShowScrollTop(self.progress > 0.08);
        },
      });

      // A01: Top Gold Header Hairline Expansion
      gsap.fromTo(
        '.lux-top-hairline',
        { scaleX: 0.12, opacity: 0.45 },
        {
          scaleX: 1,
          opacity: 1,
          ease: 'none',
          scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
        }
      );

      // A02: Spatial Header Capsule Subtle Specular Lift on Scroll
      gsap.to('header', {
        borderColor: 'rgba(255, 255, 255, 0.28)',
        backgroundColor: 'rgba(14, 18, 30, 0.72)',
        scrollTrigger: { trigger: document.documentElement, start: '80px top', end: '360px top', scrub: 0.5 },
      });

      // A03–A06: Hero Aperture Subtle Depth Parting + Horizon Lines + Crest Lift + Brand Row Float
      const heroTl = gsap.timeline({
        scrollTrigger: {
          trigger: '.nikz-aperture-pin',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.65,
        },
      });
      heroTl
        .to('.glass-pane-tl', { xPercent: -12, yPercent: -14, opacity: 0.12, ease: 'power1.out' }, 0)
        .to('.glass-pane-tr', { xPercent: 12, yPercent: -14, opacity: 0.12, ease: 'power1.out' }, 0)
        .to('.glass-pane-bl', { xPercent: -12, yPercent: 14, opacity: 0.12, ease: 'power1.out' }, 0)
        .to('.glass-pane-br', { xPercent: 12, yPercent: 14, opacity: 0.12, ease: 'power1.out' }, 0)
        .to('.glass-beam-top', { scaleX: 1.25, opacity: 0.85, ease: 'none' }, 0)
        .to('.glass-beam-bot', { scaleX: 1.25, opacity: 0.85, ease: 'none' }, 0)
        .to('.nikz-core-zoom', { y: -28, scale: 0.97, opacity: 0.72, ease: 'power1.out' }, 0)
        .to('.lux-crest-float', { y: -12, scale: 1.03, ease: 'power1.out' }, 0)
        .to('.nikz-brands-pop > button', { y: -6, stagger: 0.02, ease: 'power1.out' }, 0);

      // A07: 5-Brand 3D Stage Atmospheric Swell
      gsap.fromTo(
        '.lux-stage-vignette',
        { opacity: 0.55 },
        {
          opacity: 1,
          ease: 'none',
          scrollTrigger: { trigger: '#scroll-stage', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
        }
      );

      // A08: KPI Bar Gold Laser Line
      gsap.fromTo(
        '.kpi-laser',
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'power2.out',
          scrollTrigger: { trigger: '.kpi-strip', start: 'top 88%', end: 'top 42%', scrub: 0.55 },
        }
      );

      // A09: KPI 4-Column Staggered Lift
      gsap.fromTo(
        '.kpi-strip .kpi-col',
        { y: 26, opacity: 0.35 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.kpi-strip', start: 'top 86%', once: true },
        }
      );

      // A10: KPI Live Count-Up Ticker (fast crisp settle so figures never stall mid-tween)
      gsap.utils.toArray<HTMLElement>('.kpi-count').forEach((el) => {
        const targetVal = Number(el.dataset.target || '0');
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        const obj = { val: Math.round(targetVal * 0.92) };
        gsap.to(obj, {
          val: targetVal,
          duration: 0.35,
          ease: 'power2.out',
          scrollTrigger: { trigger: '.kpi-strip', start: 'top 96%', once: true },
          onUpdate: () => {
            el.textContent = `${prefix}${Math.round(obj.val).toLocaleString('en-IN')}${suffix}`;
          },
        });
      });

      // A11: #studio-360 Outer Smooth Arrival
      gsap.fromTo(
        '.lux-studio-crown',
        { y: 32, opacity: 0.6 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.lux-studio-crown', start: 'top 88%', once: true },
        }
      );

      // A12: 2024 -> 2026 Timeline Gold SVG Curve Draw
      gsap.to('.svg-timeline-path', {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: { trigger: '.svg-timeline-section', start: 'top 84%', end: 'top 34%', scrub: 0.7 },
      });

      // A13: Timeline Milestone Cards Staggered Silk Lift
      gsap.fromTo(
        '.timeline-node',
        { y: 28, scale: 0.96, opacity: 0.35 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.55,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.svg-timeline-section', start: 'top 84%', once: true },
        }
      );

      gsap.fromTo(
        '.lux-footer-line',
        { scaleX: 0.08, opacity: 0.3 },
        {
          scaleX: 1,
          opacity: 1,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: { trigger: 'footer', start: 'top 95%', once: true },
        }
      );
    });

    return () => ctx.revert();
  }, []);

  // Below-the-fold ScrollTrigger registration once all 4 lazy sections mount
  useEffect(() => {
    if (lazyMountedCount < 4) return;
    const ctx = gsap.context(() => {
      DOCK_SECTIONS.forEach((sec, idx) => {
        const el = document.getElementById(sec.id);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: idx === 0 ? 'top bottom' : 'top 45%',
          end: 'bottom 45%',
          onToggle: (self) => {
            if (self.isActive) {
              setActiveSection(sec.id);
              if (idx > 0) soundEngine.playScrollCheckpoint(idx);
            }
          },
        });
      });

      gsap.fromTo(
        '.lux-workbench-tabs > button',
        { y: 18, scale: 0.97, opacity: 0.85 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.35,
          stagger: 0.04,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.lux-workbench-tabs', start: 'top 90%', once: true },
        }
      );

      gsap.fromTo(
        '.lux-workbench-stage',
        { y: 30, opacity: 0.45 },
        {
          y: 0,
          opacity: 1,
          duration: 0.58,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.lux-workbench-stage', start: 'top 88%', once: true },
        }
      );

      gsap.fromTo(
        '.brand-fan-card',
        { y: 28, scale: 0.96, opacity: 0.35 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.48,
          stagger: 0.06,
          ease: 'power3.out',
          scrollTrigger: { trigger: '#sales-analytics', start: 'top 82%', once: true },
        }
      );

      gsap.fromTo(
        '.chart-slide-left',
        { x: -24, opacity: 0.4 },
        {
          x: 0,
          opacity: 1,
          duration: 0.55,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.chart-slide-left', start: 'top 86%', once: true },
        }
      );
      gsap.fromTo(
        '.chart-slide-right',
        { x: 24, opacity: 0.4 },
        {
          x: 0,
          opacity: 1,
          duration: 0.55,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.chart-slide-right', start: 'top 86%', once: true },
        }
      );

      gsap.fromTo(
        '.chart-bottom-left, .chart-bottom-right',
        { y: 26, opacity: 0.45 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.chart-bottom-left', start: 'top 86%', once: true },
        }
      );
      gsap.fromTo(
        '.highlight-row-stagger',
        { x: 14, opacity: 0.4 },
        {
          x: 0,
          opacity: 1,
          duration: 0.35,
          stagger: 0.05,
          ease: 'power2.out',
          scrollTrigger: { trigger: '.chart-bottom-right', start: 'top 86%', once: true },
        }
      );

      gsap.fromTo(
        '.recommender-laser',
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'power2.out',
          scrollTrigger: { trigger: '.recommender-laser', start: 'top 88%', end: 'top 44%', scrub: 0.5 },
        }
      );
      gsap.fromTo(
        '.cp-fan-card',
        { y: 26, scale: 0.96, opacity: 0.4 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.5,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: { trigger: '#recommender', start: 'top 82%', once: true },
        }
      );
      gsap.fromTo(
        '.duo-spotlight',
        { y: 24, opacity: 0.45 },
        {
          y: 0,
          opacity: 1,
          duration: 0.5,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.duo-spotlight', start: 'top 88%', once: true },
        }
      );

      gsap.fromTo(
        '.sku-matrix-lift',
        { y: 28, opacity: 0.45 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.sku-matrix-lift', start: 'top 88%', once: true },
        }
      );

      gsap.utils.toArray<HTMLElement>('.scroll-clip-title, .scroll-reveal').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 18, opacity: 0.4 },
          {
            y: 0,
            opacity: 1,
            duration: 0.5,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          }
        );
      });

      ScrollTrigger.refresh();
    });

    return () => ctx.revert();
  }, [lazyMountedCount]);

  const handleInspectPhone3D = (phoneId: string, openDual = false) => {
    soundEngine.playPortalWhoosh();
    if (openDual) {
      setSelectedPhoneId('iphone-18-pro-max');
      setComparePhoneId(phoneId === 'iphone-18-pro-max' ? 'iphone-duo' : phoneId);
      setDualMode(true);
    } else {
      setSelectedPhoneId(phoneId);
      setDualMode(false);
    }
    const studioEl = document.getElementById('studio-360') ?? document.querySelector('.lux-studio-crown');
    studioEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleToggleSound = () => {
    const next = !soundOn;
    soundEngine.setEnabled(next);
    setSoundOn(next);
  };

  const handleToggleVault = (phoneId: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(phoneId) ? prev.filter((id) => id !== phoneId) : [...prev, phoneId];
      void syncRemoteShortlist(next);
      return next;
    });
  };

  const handleLaunchCustomDual = (idA: string, idB: string) => {
    soundEngine.playPortalWhoosh();
    setSelectedPhoneId(idA);
    setComparePhoneId(idB === idA ? 'iphone-18-pro-max' : idB);
    setDualMode(true);
    document.getElementById('studio-360')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleJumpSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const phoneParam = params.get('phone');
    const compareParam = params.get('compare');
    if (phoneParam) setSelectedPhoneId(phoneParam);
    if (compareParam) setComparePhoneId(compareParam);
  }, []);

  return (
    <div data-nikz-theme="atelier" className="relative min-h-screen overflow-x-clip bg-transparent text-zinc-100">
      {/* Interactive Feature #3: Prism Cursor Follow Beam */}
      {prismGlow && (
        <Suspense fallback={null}>
          <PrismCursorOverlay active={prismGlow} />
        </Suspense>
      )}

      {/* Interactive Feature #1 & #2: Ctrl+K Command Palette & Flagship Vault */}
      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPaletteModal
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            onSelectPhone3D={handleInspectPhone3D}
            onJumpSection={handleJumpSection}
            onToggleVault={handleToggleVault}
            savedIds={savedIds}
          />
        </Suspense>
      )}
      {vaultOpen && (
        <Suspense fallback={null}>
          <FlagshipVaultDrawer
            open={vaultOpen}
            onClose={() => setVaultOpen(false)}
            savedIds={savedIds}
            onToggleVault={handleToggleVault}
            onClearVault={() => {
              setSavedIds([]);
              void syncRemoteShortlist([]);
            }}
            onSelectPhone3D={handleInspectPhone3D}
            onLaunchCustomDual={handleLaunchCustomDual}
          />
        </Suspense>
      )}
      {/* Floating Spatial Glass Ornament Navbar */}
      <header className="fixed inset-x-3 top-2.5 z-50 mx-auto max-w-7xl overflow-hidden rounded-full border border-white/20 bg-white/[0.065] shadow-[0_20px_50px_-14px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.34)] backdrop-blur-2xl sm:inset-x-6 sm:top-3">
        <div className="lux-top-hairline luxury-hairline w-full origin-center opacity-70" />
        <div className="mx-auto flex items-center justify-between gap-2 px-3 py-2 sm:px-5 sm:py-2">
          <a href="#nikz-aperture" className="shrink-0 transition hover:opacity-90">
            <span className="hidden xl:inline-flex">
              <NikzLogo size="md" showTagline />
            </span>
            <span className="inline-flex xl:hidden">
              <NikzLogo size="sm" showTagline={false} />
            </span>
          </a>

          <nav className="hidden items-center gap-0.5 whitespace-nowrap font-modern text-[13px] font-medium text-zinc-200 lg:flex">
            <a href="#nikz-aperture" className="rounded-full px-2.5 py-1 transition hover:bg-white/10 hover:text-[#FFF7DF]">
              Maison
            </a>
            <a href="#scroll-stage" className="rounded-full px-2.5 py-1 transition hover:bg-white/10 hover:text-white">
              Collection
            </a>
            <a href="#studio-360" className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition hover:bg-white/10 hover:text-[#F5E1A4]">
              <Rotate3d className="h-3.5 w-3.5 shrink-0 text-[#E6C67D]" />
              360° Studio
            </a>
            <a href="#atelier-lab" className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition hover:bg-white/10 hover:text-[#F5E1A4]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#E6C67D]" />
              Concierge
            </a>
            <a href="#sales-analytics" className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition hover:bg-white/10 hover:text-[#F5E1A4]">
              <TrendingUp className="h-3.5 w-3.5 shrink-0 text-[#E6C67D]" />
              Market Data
            </a>
            <a href="#recommender" className="rounded-full px-2.5 py-1 transition hover:bg-white/10 hover:text-white">
              Archive
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap sm:gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playHoverTick(2);
                setPaletteOpen(true);
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#E6C67D]/30 bg-white/5 px-2.5 py-1 font-mono text-[10px] text-zinc-200 transition hover:border-[#E6C67D] hover:text-white"
              title="Quick Index (Ctrl+K)"
            >
              <Search className="h-3 w-3 text-[#E6C67D]" />
              <span className="hidden 2xl:inline">Ctrl+K</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playHoverTick(1);
                setVaultOpen(true);
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#E6C67D]/35 bg-[#E6C67D]/10 px-2.5 py-1 font-mono text-[10px] text-[#F5E1A4] transition hover:bg-[#E6C67D]/20"
              title="Open Private Shortlist"
            >
              <Bookmark className="h-3 w-3" />
              <span>{savedIds.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setPrismGlow((g) => !g)}
              className={`hidden shrink-0 rounded-full border px-2 py-1 font-mono text-[10px] transition 2xl:inline-flex ${
                prismGlow
                  ? 'border-[#E6C67D]/45 bg-[#E6C67D]/15 text-[#F5E1A4]'
                  : 'border-white/10 text-zinc-500'
              }`}
              title="Toggle Ambient Gold Illumination"
            >
              GLOW
            </button>
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={soundOn ? 'Mute Atelier Audio' : 'Enable Atelier Audio'}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 font-mono text-[10px] tracking-wider transition ${
                soundOn
                  ? 'border-[#E6C67D]/45 bg-[#E6C67D]/10 text-[#F5E1A4] shadow-[0_0_16px_-4px_rgba(230,198,125,0.5)] hover:bg-[#E6C67D]/20'
                  : 'border-white/15 bg-white/5 text-zinc-400 hover:border-white/30 hover:text-white'
              }`}
              title={soundOn ? 'Atelier Audio Active (Click to Silence)' : 'Atelier Audio Silent (Click to Enable)'}
            >
              {soundOn ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#E6C67D]" />
                  <span className="hidden xl:inline">AUDIO</span>
                  <span className="flex h-2.5 items-end gap-[2px]">
                    <span className="h-full w-[2px] origin-bottom rounded-full bg-[#FFF7DF] animate-eq-1" />
                    <span className="h-full w-[2px] origin-bottom rounded-full bg-[#E6C67D] animate-eq-2" />
                    <span className="h-full w-[2px] origin-bottom rounded-full bg-[#B8862D] animate-eq-3" />
                  </span>
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  <span className="hidden xl:inline">SILENT</span>
                </>
              )}
            </button>
            <span className="hidden w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-zinc-400 xl:inline">
              <span ref={pageScrollBadgeRef} className="text-[#E6C67D]">0%</span>
            </span>
              <a
              href="#studio-360"
              onClick={() => soundEngine.playPortalWhoosh()}
              className="shrink-0 rounded-full bg-gradient-to-r from-[#FFF7DF] via-[#E6C67D] to-[#D4AF37] px-2.5 py-1.5 font-modern text-[11px] font-bold text-zinc-950 shadow-[0_0_20px_-4px_rgba(230,198,125,0.6)] transition hover:scale-105 sm:px-3 sm:text-xs"
            >
              <span className="sm:hidden">360°</span>
              <span className="hidden sm:inline">Private Viewing</span>
            </a>
          </div>
        </div>
        <div className="h-[2px] w-full bg-white/5">
          <div
            ref={progressBarRef}
            className="h-full origin-left bg-gradient-to-r from-[#B8862D] via-[#FFF7DF] to-[#E6C67D]"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      </header>

      {/* Floating Spatial Depth Rail on Wide Screens Only */}
      <aside className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 items-center gap-2 rounded-full border border-white/15 bg-white/[0.045] p-2.5 backdrop-blur-2xl shadow-[0_20px_48px_-12px_rgba(0,0,0,0.7)] 2xl:flex">
        <div className="flex flex-col gap-2">
          {DOCK_SECTIONS.map((sec) => {
            const isActive = activeSection === sec.id;
            return (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className={`group flex items-center justify-end gap-2 rounded-full px-2.5 py-1 text-[10px] font-mono transition ${
                  isActive
                    ? 'border border-white/30 bg-white/15 text-[#FFF7DF] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]'
                    : 'border border-transparent bg-white/[0.03] text-zinc-400 hover:border-white/15 hover:text-white'
                }`}
              >
                <span>{sec.num}</span>
                <span className="hidden group-hover:inline">{sec.label}</span>
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isActive ? 'bg-[#E6C67D] shadow-[0_0_8px_#E6C67D]' : 'bg-zinc-500'
                  }`}
                />
              </a>
            );
          })}
        </div>
        <div className="h-36 w-[2px] overflow-hidden rounded-full bg-white/15">
          <div
            ref={railFillRef}
            className="h-full w-full origin-top bg-gradient-to-b from-[#FFF7DF] via-[#E6C67D] to-[#93C5FD]"
            style={{ transform: 'scaleY(0)' }}
          />
        </div>
      </aside>

      <main className="relative z-10">
        {/* 1. TOP OF WEBSITE: NIKZ Flagship Lab Aperture Welcome (Equal 5-Brand Entry) */}
        <NikzKineticSplitShutter
          onSelectBrandPhone={(id) => handleInspectPhone3D(id)}
          onAudioEnabled={() => setSoundOn(true)}
        />

        {/* 2. 5-Brand 4K Scroll-Animated Hero Stage */}
        <HeroScroll3DStage onSelectPhoneForStudio={handleInspectPhone3D} />

        {/* 3. Spatial Floating KPI Glass Tiles */}
        <div className="kpi-strip relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
          <div className="kpi-laser mb-6 h-[1.5px] w-full origin-left bg-gradient-to-r from-transparent via-[#E6C67D]/70 to-transparent" />
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            <div className="kpi-col studio-panel rounded-[26px] p-4 sm:p-5">
              <div className="text-[11px] font-mono tracking-wider text-zinc-400">COLLECTION</div>
              <div className="mt-1.5 font-display text-xl font-bold text-white sm:text-2xl">
                <span className="kpi-count" data-target="23">23</span> Editions •{' '}
                <span className="kpi-count" data-target="43">43</span> Configs
              </div>
            </div>
            <div className="kpi-col studio-panel rounded-[26px] p-4 sm:p-5">
              <div className="text-[11px] font-mono tracking-wider text-zinc-400">INDIA VALUATION</div>
              <div className="mt-1.5 font-display text-xl font-bold text-white sm:text-2xl">
                ₹54,999 – <span className="kpi-count" data-target="329900" data-prefix="₹">₹3,29,900</span>
              </div>
            </div>
            <div className="kpi-col studio-panel rounded-[26px] p-4 sm:p-5">
              <div className="text-[11px] font-mono tracking-wider text-zinc-400">BENCHMARK</div>
              <div className="mt-1.5 font-display text-xl font-bold text-[#F5E1A4] sm:text-2xl">
                <span className="kpi-count" data-target="12950">12,950</span> Index • 7,300mAh
              </div>
            </div>
            <div className="kpi-col studio-panel rounded-[26px] p-4 sm:p-5">
              <div className="text-[11px] font-mono tracking-wider text-zinc-400">INDIA LEADERSHIP</div>
              <div className="mt-1.5 font-display text-xl font-bold text-[#E6C67D] sm:text-2xl">
                Vivo <span className="kpi-count" data-target="24" data-suffix="%">24%</span> • Apple{' '}
                <span className="kpi-count" data-target="28" data-suffix="%">28%</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Interactive 360° Studio & Dual-Phone Comparison (360° View Untouched) */}
        <div className="lux-studio-crown">
          <Suspense fallback={<SectionFallback />}>
            <Studio360Viewer
              selectedPhoneId={selectedPhoneId}
              onSelectPhone={(id) => setSelectedPhoneId(id)}
              dualMode={dualMode}
              onToggleDualMode={(dual) => setDualMode(dual)}
              comparePhoneId={comparePhoneId}
              onSelectComparePhone={(id) => setComparePhoneId(id)}
            />
            <SectionMountNotifier onMount={handleSectionMounted} />
          </Suspense>
        </div>

        {/* 5. Scroll-Drawn SVG Timeline (2024 -> 2026) */}
        <IndiaPathDrawTimeline />

        {/* 6. UNIFIED NIKZ ATELIER WORKBENCH (4 Clean Interactive Tabs) */}
        <Suspense fallback={<SectionFallback />}>
          <AtelierWorkbench
            onInspectPhone3D={handleInspectPhone3D}
            onLaunchCustomDual={handleLaunchCustomDual}
            savedIds={savedIds}
            onToggleVault={handleToggleVault}
            onAudioEnabled={() => setSoundOn(true)}
          />
          <SectionMountNotifier onMount={handleSectionMounted} />
        </Suspense>

        {/* 8. Annual Sales & India Market Share Graphs */}
        <Suspense fallback={<SectionFallback />}>
          <SalesAnalyticsSection onInspectPhone3D={handleInspectPhone3D} />
          <SectionMountNotifier onMount={handleSectionMounted} />
        </Suspense>

        {/* 11. Customer Recommender & Complete 43-SKU Table */}
        <Suspense fallback={<SectionFallback />}>
          <CustomerRecommenderSection
            onInspectPhone3D={handleInspectPhone3D}
            savedIds={savedIds}
            onToggleVault={handleToggleVault}
          />
          <SectionMountNotifier onMount={handleSectionMounted} />
        </Suspense>
      </main>

      {/* #47 Floating Smooth Orbital Scroll-to-Top Return Button (compact icon on mobile so controls aren't covered) */}
      <button
        type="button"
        onClick={() => {
          soundEngine.playPortalWhoosh();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        aria-label="Scroll to top"
        aria-hidden={!showScrollTop}
        tabIndex={showScrollTop ? 0 : -1}
        className={`fixed bottom-3 right-3 z-40 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E6C67D]/45 bg-[#060508]/90 font-mono text-[10px] text-[#F5E1A4] shadow-[0_0_24px_-4px_rgba(230,198,125,0.45)] backdrop-blur-xl transition-all duration-300 hover:scale-105 hover:bg-[#E6C67D]/20 sm:bottom-4 sm:right-4 sm:h-auto sm:w-auto sm:gap-1.5 sm:px-3.5 sm:py-2 ${
          showScrollTop ? 'pointer-events-auto translate-y-0 opacity-90 sm:opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
        }`}
        title="Return to NIKZ 2027 Maison Atelier"
      >
        <ArrowUp className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">TOP</span>
      </button>

      {/* Floating Spatial Footer Window */}
      <footer className="relative z-10 mx-auto mb-16 max-w-7xl px-4 sm:mb-10 sm:px-6 lg:px-10">
        <div className="lux-footer-line luxury-hairline mx-auto mb-5 max-w-5xl origin-center" />
        <div className="liquid-glass-pane flex flex-col items-center justify-between gap-4 rounded-[28px] px-6 py-6 text-center text-xs text-zinc-300 sm:flex-row sm:text-left">
          <div className="footer-kinetic-spread flex flex-wrap items-center justify-center gap-3 font-mono">
            <NikzLogo size="sm" />
            <span className="text-zinc-500">•</span>
            <span className="inline-flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-[#E6C67D]" />
              MAISON NIKZ • WORLDWIDE LAUNCH: JAN 01, 2027
            </span>
          </div>
          <div className="text-zinc-400">
            Verified Dataset Coverage: Jan 2024 – Nov 2026 (Counterpoint Research, IDC India, 91Mobiles)
          </div>
        </div>
        <div className="mt-3 flex justify-center">
          <div className="spatial-grab-bar" />
        </div>
      </footer>
    </div>
  );
}

export default App;
