import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingUp, Award } from 'lucide-react';
import {
  BRAND_SUMMARIES,
  BrandName,
  FLAGSHIP_PHONES,
  INDIA_MARKET_SHARE,
  VERIFIED_SHARE_TIMELINE,
  formatINR,
} from '../data/flagships';
import { BrandLogo } from './BrandLogo';

interface SalesAnalyticsSectionProps {
  onInspectPhone3D: (phoneId: string) => void;
}

const BRAND_COLORS: Record<BrandName, string> = {
  Apple: '#E4E4E7',
  Samsung: '#3B82F6',
  OnePlus: '#EF4444',
  Vivo: '#6366F1',
  Motorola: '#38BDF8',
};

export const SalesAnalyticsSection: React.FC<SalesAnalyticsSectionProps> = ({
  onInspectPhone3D,
}) => {
  const [shareMetric, setShareMetric] = useState<'value' | 'volume'>('value');
  const [selectedYear, setSelectedYear] = useState<'All' | 2024 | 2025 | 2026>('All');
  const [selectedBrand, setSelectedBrand] = useState<'All' | BrandName>('All');
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const valueTimelineData = useMemo(
    () => VERIFIED_SHARE_TIMELINE.filter((row) => row.AppleValue !== null),
    []
  );

  const modelSalesChartData = useMemo(() => {
    return FLAGSHIP_PHONES.filter((p) =>
      selectedBrand === 'All' ? true : p.brand === selectedBrand
    )
      .map((p) => ({
        id: p.id,
        name: p.modelName.replace('Motorola ', 'Moto '),
        brand: p.brand,
        y2024: p.annualSalesEstimateK[2024],
        y2025: p.annualSalesEstimateK[2025],
        y2026: p.annualSalesEstimateK[2026],
        total:
          p.annualSalesEstimateK[2024] +
          p.annualSalesEstimateK[2025] +
          p.annualSalesEstimateK[2026],
        geekbench: p.geekbench6Multi,
        price: p.skus[0].launchPriceInr,
      }))
      .sort((a, b) => {
        if (selectedYear === 2024) return b.y2024 - a.y2024;
        if (selectedYear === 2025) return b.y2025 - a.y2025;
        if (selectedYear === 2026) return b.y2026 - a.y2026;
        return b.total - a.total;
      })
      .slice(0, 14);
  }, [selectedBrand, selectedYear]);

  const filteredHighlights = useMemo(() => {
    return INDIA_MARKET_SHARE.filter((item) => {
      const yearOk = selectedYear === 'All' || item.year === selectedYear;
      const brandOk = selectedBrand === 'All' || item.brand === selectedBrand;
      return yearOk && brandOk;
    });
  }, [selectedBrand, selectedYear]);

  const benchmarkChartData = useMemo(() => {
    return FLAGSHIP_PHONES.filter((p) =>
      selectedBrand === 'All' ? true : p.brand === selectedBrand
    )
      .slice()
      .sort((a, b) => b.geekbench6Multi - a.geekbench6Multi)
      .slice(0, 12)
      .map((p) => ({
        id: p.id,
        name: p.modelName.replace('Motorola ', 'Moto '),
        brand: p.brand,
        geekbench6: p.geekbench6Multi,
        battery: p.batteryMah,
        valueScore: p.skus[0].valueScore,
      }));
  }, [selectedBrand]);

  return (
    <section id="sales-analytics" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10">
      {/* Header + Filter Controls */}
      <div className="scroll-reveal mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="cyber-badge inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-mono">
            <TrendingUp className="h-3.5 w-3.5" />
            INDIA ANALYTICS • 2024 – 2026
          </div>
          <h2 className="scroll-clip-title mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            <span className="titanium-text">Sales &amp; Market Share</span>
          </h2>
          <p className="mt-2 max-w-xl text-sm text-zinc-400">
            Verified Counterpoint &amp; IDC India intelligence. Select any edition to inspect in 3D.
          </p>
        </div>

        {/* Year & Brand Global Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="studio-pill flex rounded-xl p-1">
            {(['All', 2024, 2025, 2026] as const).map((yr) => (
              <button
                key={String(yr)}
                onClick={() => setSelectedYear(yr)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  selectedYear === yr
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {yr === 'All' ? '2024–26' : yr}
              </button>
            ))}
          </div>
          <select
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value as 'All' | BrandName)}
            className="studio-pill rounded-xl bg-zinc-950 px-3.5 py-2 text-xs font-medium text-white outline-none focus:border-[#E6C67D]"
          >
            <option value="All">All 5 Brands</option>
            <option value="Apple">Apple</option>
            <option value="Samsung">Samsung</option>
            <option value="OnePlus">OnePlus</option>
            <option value="Vivo">Vivo</option>
            <option value="Motorola">Motorola</option>
          </select>
        </div>
      </div>

      {/* Top Brand KPI Summary Strip (3D Perspective Fan Animation) */}
      <div className="perspective-stage mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {BRAND_SUMMARIES.map((b) => (
          <div key={b.brand} className="studio-panel brand-fan-card rounded-2xl p-4 last:col-span-2 sm:last:col-span-1">
            <div className="flex items-center justify-between">
              <div className="text-white">
                <BrandLogo
                  brand={b.brand as BrandName}
                  className="h-4 text-white"
                  showText
                />
              </div>
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: BRAND_COLORS[b.brand as BrandName] }}
              />
            </div>
            <div className="mt-1 text-[11px] text-zinc-400">
              {b.skus} SKUs • {b.os}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3 text-xs">
              <div>
                <div className="text-[11px] text-zinc-400">AVG PRICE</div>
                <div className="font-mono text-sm font-semibold text-white">
                  {formatINR(Math.round(b.avgPriceInr))}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-zinc-400">AVG SCORE</div>
                <div className="font-mono text-sm font-semibold text-[#F5E1A4]">
                  {Math.round(b.avgGeekbench6).toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Chart 1: Counterpoint/IDC Verified India Brand Share (2024 - 2026) */}
        <div className="studio-panel chart-slide-left min-w-0 overflow-hidden rounded-[30px] p-5 sm:p-6 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                India Brand Market Share (%)
              </h3>
              <p className="text-xs text-zinc-400">
                {shareMetric === 'value'
                  ? 'Counterpoint/IDC verified annual Value share (2024–2025)'
                  : 'Counterpoint/IDC reported Volume share (2024–2026 YTD)'}
              </p>
            </div>
            <div className="studio-pill flex rounded-lg p-0.5 text-[11px]">
              <button
                onClick={() => setShareMetric('value')}
                className={`rounded-md px-3 py-1 font-medium transition ${
                  shareMetric === 'value'
                    ? 'bg-[#E6C67D] text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Value %
              </button>
              <button
                onClick={() => setShareMetric('volume')}
                className={`rounded-md px-3 py-1 font-medium transition ${
                  shareMetric === 'volume'
                    ? 'bg-[#E6C67D] text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Volume %
              </button>
            </div>
          </div>

          <div className="mt-5 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {shareMetric === 'value' ? (
                <AreaChart data={valueTimelineData} margin={{ top: 10, right: 20, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gApple" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#E4E4E7" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#E4E4E7" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gSamsung" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gVivo" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366F1" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="year" stroke="#a1a1aa" fontSize={11} padding={{ left: 20, right: 20 }} />
                  <YAxis stroke="#a1a1aa" fontSize={11} unit="%" domain={[0, 32]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0c0e14',
                      border: '1px solid rgba(255,255,255,0.16)',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#f4f4f5',
                    }}
                    itemStyle={{ color: '#f4f4f5' }}
                    labelStyle={{ color: '#E6C67D', fontWeight: 600 }}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                  <Area type="monotone" dataKey="AppleValue" name="Apple Value %" stroke="#E4E4E7" strokeWidth={2.5} fill="url(#gApple)" />
                  <Area type="monotone" dataKey="SamsungValue" name="Samsung Value %" stroke="#3B82F6" strokeWidth={2.5} fill="url(#gSamsung)" />
                  <Area type="monotone" dataKey="VivoValue" name="Vivo Value %" stroke="#6366F1" strokeWidth={2.5} fill="url(#gVivo)" />
                  <Area type="monotone" dataKey="OnePlusValue" name="OnePlus Value %" stroke="#EF4444" strokeWidth={2} fillOpacity={0} />
                </AreaChart>
              ) : (
                <BarChart data={VERIFIED_SHARE_TIMELINE} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="year" stroke="#a1a1aa" fontSize={11} />
                  <YAxis stroke="#a1a1aa" fontSize={11} unit="%" domain={[0, 30]} />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                    contentStyle={{
                      backgroundColor: '#0c0e14',
                      border: '1px solid rgba(255,255,255,0.16)',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#f4f4f5',
                    }}
                    itemStyle={{ color: '#f4f4f5' }}
                    labelStyle={{ color: '#E6C67D', fontWeight: 600 }}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                  <Bar dataKey="VivoVolume" name="Vivo Vol %" fill="#6366F1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="SamsungVolume" name="Samsung Vol %" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="AppleVolume" name="Apple Vol %" fill="#E4E4E7" radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Yearly Sales Momentum */}
        <div className="studio-panel chart-slide-right min-w-0 overflow-hidden rounded-[30px] p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xl font-bold text-white">
                Annual Flagship Sales (2024 – 2026)
              </h3>
              <p className="text-xs text-zinc-400">
                Click any bar to inspect the device in 360° 3D
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-[10px] font-mono text-[#E6C67D]">
              <BarChart3 className="h-3 w-3" /> UNITS (000s)
            </span>
          </div>

          <div className="mt-5 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={isMobile ? modelSalesChartData.slice(0, 6) : modelSalesChartData}
                margin={{ top: 10, right: isMobile ? 8 : 16, left: isMobile ? 16 : 26, bottom: 52 }}
                onClick={(state) => {
                  const payload = state?.activePayload?.[0]?.payload;
                  if (payload?.id) onInspectPhone3D(payload.id);
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  dataKey="name"
                  stroke="#a1a1aa"
                  fontSize={isMobile ? 9 : 10}
                  angle={-30}
                  textAnchor="end"
                  interval={0}
                  height={72}
                  tickFormatter={(v: string) =>
                    isMobile ? v.replace('Apple ', '').replace('Samsung ', '').replace('Galaxy ', '') : v
                  }
                />
                <YAxis stroke="#a1a1aa" fontSize={10} unit="k" width={isMobile ? 48 : 52} />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    backgroundColor: '#0c0e14',
                    border: '1px solid rgba(255,255,255,0.16)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f4f4f5',
                  }}
                  itemStyle={{ color: '#f4f4f5' }}
                  labelStyle={{ color: '#E6C67D', fontWeight: 600 }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                {(selectedYear === 'All' || selectedYear === 2024) && (
                  <Bar dataKey="y2024" name="2024 Sales (k)" fill="#64748b" radius={[4, 4, 0, 0]} className="cursor-pointer" />
                )}
                {(selectedYear === 'All' || selectedYear === 2025) && (
                  <Bar dataKey="y2025" name="2025 Sales (k)" fill="#E6C67D" radius={[4, 4, 0, 0]} className="cursor-pointer" />
                )}
                {(selectedYear === 'All' || selectedYear === 2026) && (
                  <Bar dataKey="y2026" name="2026 Sales (k)" fill="#D4AF37" radius={[4, 4, 0, 0]} className="cursor-pointer" />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Geekbench 6 Performance Chart + Verified Counterpoint/IDC Timeline */}
      <div className="perspective-stage mt-6 grid gap-6 lg:grid-cols-12">
        <div className="studio-panel chart-bottom-left min-w-0 overflow-hidden rounded-[30px] p-5 sm:p-6 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Multi-Core Processing Index
              </h3>
              <p className="text-xs text-zinc-400">
                Verified flagship silicon architecture comparison
              </p>
            </div>
            <Award className="h-5 w-5 text-amber-400" />
          </div>

          <div className="mt-4 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={benchmarkChartData}
                layout="vertical"
                margin={{ top: 4, right: isMobile ? 12 : 18, left: 2, bottom: 4 }}
                onClick={(state) => {
                  const payload = state?.activePayload?.[0]?.payload;
                  if (payload?.id) onInspectPhone3D(payload.id);
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis
                  type="number"
                  stroke="#a1a1aa"
                  fontSize={10}
                  domain={[0, 14000]}
                  tickFormatter={(v: number) => (v === 0 ? '0' : `${Math.round(v / 1000)}k`)}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#e4e4e7"
                  fontSize={isMobile ? 9 : 10.5}
                  width={isMobile ? 102 : 146}
                  interval={0}
                  tickFormatter={(v: string) =>
                    isMobile ? v.replace('Samsung ', '').replace('Galaxy ', '') : v
                  }
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    backgroundColor: '#0c0e14',
                    border: '1px solid rgba(255,255,255,0.16)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f4f4f5',
                  }}
                  itemStyle={{ color: '#f4f4f5' }}
                  labelStyle={{ color: '#E6C67D', fontWeight: 600 }}
                />
                <Bar dataKey="geekbench6" name="Geekbench 6 Multi" radius={[0, 6, 6, 0]} className="cursor-pointer">
                  {benchmarkChartData.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={BRAND_COLORS[entry.brand as BrandName]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="studio-panel chart-bottom-right min-w-0 overflow-hidden rounded-[30px] p-5 sm:p-6 lg:col-span-6">
          <h3 className="font-display text-xl font-bold text-white">
            Key Market Developments
          </h3>
          <p className="text-xs text-zinc-400">
            Key share highlights across 2024 – 2026
          </p>

          <div className="mt-4 space-y-3">
            {filteredHighlights.slice(0, 4).map((rec) => (
              <div
                key={rec.recordId}
                className="highlight-row-stagger flex items-center justify-between gap-4 rounded-2xl border border-[#E6C67D]/15 bg-white/[0.03] px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: BRAND_COLORS[rec.brand] }}
                    />
                    <BrandLogo brand={rec.brand} className="h-3 text-white" showText />
                    <span className="font-mono text-xs text-[#F5E1A4]">
                      {rec.year}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-zinc-300">{rec.highlight}</p>
                </div>
                <div className="shrink-0 text-right font-mono text-xs font-semibold">
                  {rec.indiaValueSharePct !== null && (
                    <div className="text-[#E6C67D]">{rec.indiaValueSharePct}% Val</div>
                  )}
                  {rec.indiaVolumeSharePct !== null && (
                    <div className="text-zinc-200">{rec.indiaVolumeSharePct}% Vol</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
