import React, { useMemo, useState } from 'react';
import { Bookmark, Compass, Rotate3d, Search, Sparkles } from 'lucide-react';
import {
  BrandName,
  CUSTOMER_PROFILES,
  FLAGSHIP_PHONES,
  formatINR,
} from '../data/flagships';
import { BrandLogo } from './BrandLogo';

interface CustomerRecommenderSectionProps {
  onInspectPhone3D: (phoneId: string, openDual?: boolean) => void;
  savedIds?: string[];
  onToggleVault?: (phoneId: string) => void;
}

export const CustomerRecommenderSection: React.FC<CustomerRecommenderSectionProps> = ({
  onInspectPhone3D,
  savedIds = [],
  onToggleVault,
}) => {
  const [query, setQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState<'All' | BrandName>('All');
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc' | 'value' | 'gb6'>('default');
  const [showAllRows, setShowAllRows] = useState(false);

  const allSkus = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = FLAGSHIP_PHONES.flatMap((phone) =>
      phone.skus.map((sku) => ({ phone, sku }))
    ).filter(({ phone, sku }) => {
      if (brandFilter !== 'All' && phone.brand !== brandFilter) return false;
      if (!q) return true;
      return (
        phone.modelName.toLowerCase().includes(q) ||
        phone.brand.toLowerCase().includes(q) ||
        phone.chipset.toLowerCase().includes(q) ||
        sku.variant.toLowerCase().includes(q) ||
        sku.skuId.toLowerCase().includes(q)
      );
    });
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.sku.launchPriceInr - b.sku.launchPriceInr);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.sku.launchPriceInr - a.sku.launchPriceInr);
    if (sortBy === 'value') return [...list].sort((a, b) => b.sku.valueScore - a.sku.valueScore);
    if (sortBy === 'gb6') return [...list].sort((a, b) => b.phone.geekbench6Multi - a.phone.geekbench6Multi);
    return list;
  }, [query, brandFilter, sortBy]);

  return (
    <section id="recommender" className="mx-auto max-w-7xl px-4 pb-24 pt-12 sm:px-6 lg:px-10">
      {/* Customer Fit Recommender */}
      <div className="recommender-laser mb-8 h-[1.5px] w-full origin-left bg-gradient-to-r from-[#B8862D] via-[#FFF7DF] to-[#E6C67D]" />
      <div className="scroll-reveal mb-8">
        <div className="cyber-badge inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-mono">
          <Compass className="h-3.5 w-3.5" />
          BESPOKE RECOMMENDATIONS
        </div>
        <h2 className="scroll-clip-title mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
          <span className="titanium-text">Curated Selections &amp; Archive</span>
        </h2>
      </div>

      <div className="perspective-stage grid gap-4 md:grid-cols-3">
        {CUSTOMER_PROFILES.slice(0, 3).map((cp, idx) => (
          <div
            key={cp.profileId}
            className={`studio-panel cp-fan-card ${
              idx % 2 === 0 ? 'cp-col-even' : 'cp-col-odd'
            } flex flex-col justify-between rounded-3xl p-5 transition hover:border-[#E6C67D]/45`}
          >
            <div>
              <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                <span className="text-[#E6C67D]">{cp.priorityMetric}</span>
                <span className="rounded bg-white/10 px-2 py-0.5 text-zinc-200">
                  {cp.targetBudgetInr}
                </span>
              </div>
              <h3 className="mt-2 font-display text-xl font-bold text-white">
                {cp.requirement}
              </h3>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-semibold text-[#F5E1A4]">
                  <BrandLogo brand={cp.recommendedBrand} className="h-3.5 text-white" />
                  <span>{cp.topModel}</span>
                </div>
                <div className="font-mono text-xs text-zinc-400">
                  {formatINR(cp.launchPriceInr)}
                </div>
              </div>
              <button
                onClick={() => onInspectPhone3D(cp.phoneId)}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#FFF7DF] to-[#E6C67D] px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:brightness-110"
              >
                <Rotate3d className="h-3.5 w-3.5 shrink-0" />
                3D View
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Spotlight Side-by-Side Banner */}
      <div className="duo-spotlight capsule-expand mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E6C67D]/30 bg-gradient-to-r from-[#E6C67D]/10 via-[#15121B] to-[#08070B] p-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#E6C67D]">
            <Sparkles className="h-3.5 w-3.5" /> PRIVATE COMPARISON STUDIO
          </div>
          <h3 className="mt-1 font-display text-2xl font-bold text-white">
            Side-by-Side 360° Evaluation
          </h3>
        </div>
        <button
          onClick={() => onInspectPhone3D('iphone-duo', true)}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FFF7DF] via-[#E6C67D] to-[#D4AF37] px-6 py-2.5 text-sm font-bold text-zinc-950 transition hover:brightness-110"
        >
          <Rotate3d className="h-4 w-4" />
          Begin Evaluation
        </button>
      </div>

      {/* Complete 43-SKU Dataset Explorer Table (Clean 6-Column Layout) */}
      <div className="studio-panel sku-matrix-lift capsule-expand mt-12 rounded-3xl p-6 sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-2xl font-bold text-white">
              Complete Archive ({allSkus.length} Editions)
            </h3>
            <p className="text-xs text-zinc-400">
              Filter by Maison or sort by performance and valuation
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['All', 'Apple', 'Samsung', 'OnePlus', 'Vivo', 'Motorola'] as const).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBrandFilter(b)}
                className={`rounded-full px-3 py-1 font-mono text-[10px] transition ${
                  brandFilter === b
                    ? 'bg-[#E6C67D] font-bold text-zinc-950'
                    : 'border border-white/10 bg-white/5 text-zinc-400 hover:text-white'
                }`}
              >
                {b}
              </button>
            ))}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rounded-xl border border-white/10 bg-black/60 px-2.5 py-1.5 font-mono text-[10px] text-zinc-200 outline-none"
            >
              <option value="default">Sort: Default</option>
              <option value="value">Sort: Best Value</option>
              <option value="gb6">Sort: Geekbench 6</option>
              <option value="price-asc">Price: Low → High</option>
              <option value="price-desc">Price: High → Low</option>
            </select>
            <div className="relative w-full sm:w-52">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search model or chip..."
                className="w-full rounded-xl border border-white/10 bg-black/50 py-1.5 pl-8 pr-3 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#E6C67D]"
              />
            </div>
          </div>
        </div>

        <div className="lux-matrix-beam mb-4 h-[1.5px] w-full origin-left bg-gradient-to-r from-transparent via-[#E6C67D]/70 to-transparent" />
        <div className="dark-scrollbar overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/10 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                <th className="py-3 pr-3 sm:pr-4">Edition &amp; Configuration</th>
                <th className="hidden py-3 pr-4 md:table-cell">Architecture</th>
                <th className="hidden py-3 pr-4 lg:table-cell">Reserve &amp; Charge</th>
                <th className="hidden py-3 pr-4 sm:table-cell">Benchmark / Score</th>
                <th className="py-3 pr-3 sm:pr-4">India Valuation</th>
                <th className="py-3 text-right">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(showAllRows || query.trim() || brandFilter !== 'All' ? allSkus : allSkus.slice(0, 8)).map(({ phone, sku }) => (
                <tr key={sku.skuId} className="sku-row transition hover:bg-white/[0.03]">
                  <td className="py-3.5 pr-3 sm:py-4 sm:pr-4">
                    <div className="flex items-center gap-2 font-semibold text-white">
                      <BrandLogo brand={phone.brand} className="h-3.5 shrink-0 text-zinc-300" showText={false} />
                      <span>{phone.modelName}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-zinc-400">
                      {sku.variant} • {phone.launchYear}
                    </div>
                    <div className="mt-0.5 text-[11px] text-zinc-500 md:hidden">
                      {phone.chipset} • {phone.batteryMah}mAh
                    </div>
                  </td>
                  <td className="hidden py-4 pr-4 text-sm text-zinc-200 md:table-cell">{phone.chipset}</td>
                  <td className="hidden py-4 pr-4 text-sm text-zinc-200 lg:table-cell">
                    {phone.batteryMah}mAh • {phone.wiredChargingW}W
                  </td>
                  <td className="hidden py-4 pr-4 font-mono text-xs sm:table-cell sm:text-sm">
                    <span className="text-[#F5E1A4]">{phone.geekbench6Multi.toLocaleString()}</span>
                    <span className="mx-1.5 text-zinc-600">/</span>
                    <span className="text-emerald-300">{sku.valueScore}</span>
                  </td>
                  <td className="py-3.5 pr-3 font-mono text-xs font-semibold text-white sm:py-4 sm:pr-4 sm:text-sm">
                    {formatINR(sku.launchPriceInr)}
                  </td>
                  <td className="py-3.5 text-right sm:py-4">
                    <div className="inline-flex items-center gap-1.5">
                      {onToggleVault && (
                        <button
                          type="button"
                          onClick={() => onToggleVault(phone.id)}
                          title={savedIds.includes(phone.id) ? 'Saved in Vault' : 'Save to Vault'}
                          className={`rounded-lg border p-1.5 transition ${
                            savedIds.includes(phone.id)
                              ? 'border-[#E6C67D]/60 bg-[#E6C67D]/20 text-[#E6C67D]'
                              : 'border-white/10 text-zinc-400 hover:text-white'
                          }`}
                        >
                          <Bookmark className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => onInspectPhone3D(phone.id)}
                        className="whitespace-nowrap rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-white transition hover:border-[#E6C67D] hover:bg-[#E6C67D]/20 sm:px-3 sm:text-xs"
                      >
                        360° 3D
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!query.trim() && brandFilter === 'All' && allSkus.length > 8 && (
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAllRows((prev) => !prev)}
              className="rounded-full border border-[#E6C67D]/40 bg-[#E6C67D]/10 px-6 py-2.5 text-xs font-semibold text-[#F5E1A4] transition hover:bg-[#E6C67D]/20"
            >
              {showAllRows ? 'View Lead Editions' : `View Full Archive (${allSkus.length} Editions)`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
