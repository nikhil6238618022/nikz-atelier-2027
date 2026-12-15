import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Columns2,
  Command,
  CornerDownLeft,
  Rotate3d,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { FLAGSHIP_PHONES, formatINR } from '../data/flagships';
import { BrandLogo } from './BrandLogo';
import { soundEngine } from '../utils/soundEngine';

/**
 * FEATURE #1: Global Ctrl+K Command Palette
 * Instant fuzzy search across all 23 phones, 43 SKUs, chipsets & studio sections.
 */
interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  onSelectPhone3D: (phoneId: string, openDual?: boolean) => void;
  onJumpSection: (sectionId: string) => void;
  onToggleVault: (phoneId: string) => void;
  savedIds: string[];
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  onSelectPhone3D,
  onJumpSection,
  onToggleVault,
  savedIds,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FLAGSHIP_PHONES.slice(0, 8);
    return FLAGSHIP_PHONES.filter(
      (p) =>
        p.modelName.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.chipset.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.skus.some((s) => s.variant.toLowerCase().includes(q) || s.skuId.toLowerCase().includes(q))
    ).slice(0, 10);
  }, [query]);

  if (!open) return null;

  const quickActions = [
    { label: 'Enter 360° Studio', id: 'studio-360' },
    { label: 'Open Private Concierge', id: 'atelier-lab' },
    { label: 'View Market Intelligence', id: 'sales-analytics' },
    { label: 'Browse Complete Archive', id: 'recommender' },
  ];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/75 px-4 pt-20 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="liquid-glass-pane w-full max-w-2xl overflow-hidden rounded-3xl border border-[#E6C67D]/35 bg-[#060508]/95 shadow-[0_32px_90px_-16px_rgba(230,198,125,0.28)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <Search className="h-4 w-4 text-[#E6C67D]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any of 23 editions, processors, or memory configurations..."
            className="w-full bg-transparent font-modern text-sm text-white placeholder-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/15 px-2 py-1 font-mono text-[10px] text-zinc-400 hover:text-white"
          >
            ESC
          </button>
        </div>

        <div className="dark-scrollbar max-h-[62vh] overflow-y-auto p-3">
          {!query.trim() && (
            <div className="mb-3 px-2">
              <div className="mb-1.5 font-mono text-[10px] tracking-widest text-zinc-500">
                DIRECT DESTINATIONS
              </div>
              <div className="flex flex-wrap gap-2">
                {quickActions.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playPortalWhoosh();
                      onJumpSection(act.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs text-zinc-200 transition hover:border-[#E6C67D]/55 hover:text-white"
                  >
                    <CornerDownLeft className="h-3 w-3 text-[#E6C67D]" />
                    {act.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="px-2 pb-1 font-mono text-[10px] tracking-widest text-zinc-500">
            FLAGSHIP DEVICES ({results.length})
          </div>
          <div className="space-y-1.5">
            {results.map((phone) => {
              const saved = savedIds.includes(phone.id);
              const basePrice = Math.min(...phone.skus.map((s) => s.launchPriceInr));
              return (
                <div
                  key={phone.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/5 bg-white/[0.03] px-4 py-2.5 transition hover:border-sky-400/40 hover:bg-white/[0.07]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playBrandSelect(phone.launchYear % 5);
                      onSelectPhone3D(phone.id, false);
                      onClose();
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <BrandLogo brand={phone.brand} className="h-3.5 shrink-0 text-white" showText={false} />
                    <div className="min-w-0">
                      <div className="truncate font-display text-sm font-semibold text-white">
                        {phone.modelName}
                      </div>
                      <div className="truncate text-[11px] text-zinc-400">
                        {phone.chipset} • {phone.batteryMah}mAh • {formatINR(basePrice)}
                      </div>
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playHoverTick(2);
                        onToggleVault(phone.id);
                      }}
                      title={saved ? 'Remove from Vault' : 'Save to Flagship Vault'}
                      className={`rounded-xl border p-1.5 transition ${
                        saved
                          ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                          : 'border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playPortalWhoosh();
                        onSelectPhone3D(phone.id, false);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#E6C67D]/20 px-2.5 py-1.5 font-mono text-[10px] text-[#F5E1A4] hover:bg-[#E6C67D]/30"
                    >
                      <Rotate3d className="h-3 w-3" />
                      3D
                    </button>
                  </div>
                </div>
              );
            })}
            {results.length === 0 && (
              <div className="py-8 text-center text-xs text-zinc-500">
                No flagships matched &ldquo;{query}&rdquo;.
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 px-5 py-2.5 font-mono text-[10px] text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <Command className="h-3 w-3 text-[#E6C67D]" />
            ATELIER INDEX
          </span>
          <span>5 HOUSES • 23 EDITIONS • 43 CONFIGURATIONS</span>
        </div>
      </div>
    </div>
  );
};

/**
 * FEATURE #2: Saved Flagship Vault Drawer (Persistent LocalStorage Wishlist + Instant Dual Launch)
 */
interface VaultDrawerProps {
  open: boolean;
  onClose: () => void;
  savedIds: string[];
  onToggleVault: (phoneId: string) => void;
  onClearVault: () => void;
  onSelectPhone3D: (phoneId: string, openDual?: boolean) => void;
  onLaunchCustomDual: (idA: string, idB: string) => void;
}

export const FlagshipVaultDrawer: React.FC<VaultDrawerProps> = ({
  open,
  onClose,
  savedIds,
  onToggleVault,
  onClearVault,
  onSelectPhone3D,
  onLaunchCustomDual,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const savedPhones = FLAGSHIP_PHONES.filter((p) => savedIds.includes(p.id));

  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Private Shortlist"
        className="liquid-glass-pane flex h-full w-full max-w-md flex-col justify-between border-l border-white/15 bg-[#060911]/95 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-widest text-[#E6C67D]">
              <Bookmark className="h-3.5 w-3.5" />
              PRIVATE SHORTLIST
            </div>
            <h3 className="mt-1 font-display text-xl font-bold text-white">
              Selected Editions ({savedPhones.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/15 p-2 text-zinc-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="dark-scrollbar my-4 flex-1 space-y-3 overflow-y-auto pr-1">
          {savedPhones.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center text-xs text-zinc-400">
              Your shortlist is currently empty. Bookmark any edition to arrange a private comparison.
            </div>
          ) : (
            savedPhones.map((p) => {
              const price = Math.min(...p.skus.map((s) => s.launchPriceInr));
              return (
                <div
                  key={p.id}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition hover:border-[#E6C67D]/45"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-mono text-[#E6C67D]">
                        {p.brand.toUpperCase()} • {p.launchYear}
                      </div>
                      <div className="font-display text-base font-bold text-white">{p.modelName}</div>
                      <div className="mt-0.5 text-xs text-zinc-400">
                        {formatINR(price)} • {p.geekbench6Multi.toLocaleString('en-IN')} GB6 • {p.batteryMah}mAh
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleVault(p.id)}
                      className="rounded-lg p-1.5 text-zinc-500 hover:bg-red-500/15 hover:text-red-300"
                      title="Remove"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPhone3D(p.id, false);
                        onClose();
                      }}
                      className="flex-1 rounded-xl bg-white/10 py-1.5 font-mono text-[10px] text-white hover:bg-[#E6C67D]/25"
                    >
                      Inspect 360°
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="space-y-2 border-t border-white/10 pt-4">
          {savedPhones.length >= 2 && (
            <button
              type="button"
              onClick={() => {
                onLaunchCustomDual(savedPhones[0].id, savedPhones[1].id);
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FFF7DF] via-[#E6C67D] to-[#D4AF37] py-2.5 font-modern text-xs font-bold text-zinc-950 transition hover:brightness-110"
            >
              <Columns2 className="h-4 w-4" />
              Compare Selected Pair in 360°
            </button>
          )}
          {savedPhones.length > 0 && (
            <button
              type="button"
              onClick={onClearVault}
              className="flex w-full items-center justify-center gap-1.5 rounded-full border border-white/15 py-2 font-mono text-[10px] text-zinc-400 hover:border-red-400/40 hover:text-red-300"
            >
              <Sparkles className="h-3 w-3" />
              CLEAR SELECTION
            </button>
          )}
        </div>
      </aside>
    </div>
  );
};

/**
 * FEATURE #3: GPU-Accelerated Champagne Glow Cursor Beam (Zero React Re-Renders)
 */
export const PrismCursorOverlay: React.FC<{ active: boolean }> = ({ active }) => {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;
    let rafId = 0;
    let targetX = -400;
    let targetY = -400;

    const flush = () => {
      rafId = 0;
      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${targetX - 180}px, ${targetY - 130}px, 0)`;
      }
    };

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!rafId) rafId = window.requestAnimationFrame(flush);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[5] overflow-hidden">
      <div
        ref={glowRef}
        className="h-[260px] w-[360px] rounded-full will-change-transform"
        style={{
          transform: 'translate3d(-500px, -500px, 0)',
          background:
            'radial-gradient(closest-side, rgba(230,198,125,0.11), rgba(248,245,238,0.03) 50%, transparent 100%)',
        }}
      />
    </div>
  );
};
