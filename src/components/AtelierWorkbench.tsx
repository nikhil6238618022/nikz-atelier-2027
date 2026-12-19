import React, { useEffect, useMemo, useState } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import {
  Award,
  BatteryCharging,
  Bookmark,
  CalendarPlus,
  Camera,
  CheckCircle2,
  Columns2,
  Download,
  IndianRupee,
  Play,
  Rocket,
  Rotate3d,
  RotateCcw,
  Search,
  Swords,
  Trophy,
  Volume2,
} from 'lucide-react';
import { BrandName, FLAGSHIP_PHONES, FlagshipPhone, formatINR } from '../data/flagships';
import { soundEngine } from '../utils/soundEngine';
import {
  fetchConciergeState,
  issuePrivateInvitation,
  submitHouseVote,
} from '../utils/apiClient';

const TARGET_MS = new Date('2027-01-01T00:00:00+05:30').getTime();

type WorkbenchTab = 'launch' | 'battle' | 'camera_emi' | 'finder';

interface AtelierWorkbenchProps {
  onInspectPhone3D: (phoneId: string, openDual?: boolean) => void;
  onLaunchCustomDual: (idA: string, idB: string) => void;
  savedIds: string[];
  onToggleVault: (phoneId: string) => void;
  onAudioEnabled?: () => void;
}

const TABS: { id: WorkbenchTab; label: string; icon: React.ReactNode }[] = [
  { id: 'launch', label: '2027 Allocation', icon: <Rocket className="h-4 w-4 text-[#E6C67D]" /> },
  { id: 'battle', label: 'Side-by-Side Comparison', icon: <Swords className="h-4 w-4 text-[#E6C67D]" /> },
  { id: 'camera_emi', label: 'Optics & Acquisition', icon: <Camera className="h-4 w-4 text-[#E6C67D]" /> },
  { id: 'finder', label: 'Bespoke Advisory', icon: <Search className="h-4 w-4 text-[#E6C67D]" /> },
];

function getBasePrice(p: FlagshipPhone): number {
  return Math.min(...p.skus.map((s) => s.launchPriceInr));
}

/**
 * Unified, High-Readability Atelier Workbench:
 * Replaces 3 dense sprawling tool grids with one clean, well-spaced luxury stage.
 */
export const AtelierWorkbench: React.FC<AtelierWorkbenchProps> = ({
  onInspectPhone3D,
  onLaunchCustomDual,
  savedIds,
  onToggleVault,
  onAudioEnabled,
}) => {
  const [tab, setTab] = useState<WorkbenchTab>('launch');
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Launch & Private Invitation state
  const [vipName, setVipName] = useState('Distinguished Guest');
  const [vipBrand, setVipBrand] = useState<BrandName>('Samsung');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [votes, setVotes] = useState<Record<BrandName, number>>(() => {
    try {
      const raw = window.localStorage.getItem('nikz-2027-poll-v1');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore storage errors
    }
    return { Apple: 242, Samsung: 256, OnePlus: 218, Vivo: 229, Motorola: 198 };
  });
  const [votedBrand, setVotedBrand] = useState<BrandName | null>(null);
  const [apiConnected, setApiConnected] = useState(false);
  const [issuedCount, setIssuedCount] = useState(0);
  const [issuedPass, setIssuedPass] = useState<{ code: string; guestName: string; preferredHouse: BrandName } | null>(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Battle & Charge Race state
  const [fighterAId, setFighterAId] = useState('galaxy-s26-ultra');
  const [fighterBId, setFighterBId] = useState('iphone-18-pro-max');
  const [raceRunning, setRaceRunning] = useState(false);
  const [raceMinute, setRaceMinute] = useState(0);

  // Camera Zoom & EMI state
  const [camPhoneId, setCamPhoneId] = useState('vivo-x300-pro');
  const [zoomFactor, setZoomFactor] = useState<1 | 3 | 5 | 10 | 100>(5);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [emiPhoneId, setEmiPhoneId] = useState('galaxy-s26-ultra');
  const [tradeIn, setTradeIn] = useState(25000);
  const [emiMonths, setEmiMonths] = useState<6 | 12 | 18 | 24>(12);

  // Smart Finder state
  const [finderQuery, setFinderQuery] = useState('camera 200mp under 140000');

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    fetchConciergeState().then((res) => {
      if (!active || !res) return;
      setApiConnected(true);
      setVotes(res.votes);
      setIssuedCount(res.invitationsCount);
    });
    return () => {
      active = false;
    };
  }, []);

  const diff = Math.max(0, TARGET_MS - nowMs);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);

  const fighterA = FLAGSHIP_PHONES.find((p) => p.id === fighterAId) ?? FLAGSHIP_PHONES[0];
  const fighterB = FLAGSHIP_PHONES.find((p) => p.id === fighterBId) ?? FLAGSHIP_PHONES[1];

  const battleData = useMemo(() => {
    const rows = [
      { stat: 'Speed', A: Math.round((fighterA.geekbench6Multi / 13000) * 100), B: Math.round((fighterB.geekbench6Multi / 13000) * 100), rawA: fighterA.geekbench6Multi.toLocaleString('en-IN'), rawB: fighterB.geekbench6Multi.toLocaleString('en-IN') },
      { stat: 'Battery', A: Math.round((fighterA.batteryMah / 7500) * 100), B: Math.round((fighterB.batteryMah / 7500) * 100), rawA: `${fighterA.batteryMah} mAh`, rawB: `${fighterB.batteryMah} mAh` },
      { stat: 'Charge', A: Math.round((fighterA.wiredChargingW / 130) * 100), B: Math.round((fighterB.wiredChargingW / 130) * 100), rawA: `${fighterA.wiredChargingW}W`, rawB: `${fighterB.wiredChargingW}W` },
      { stat: 'Camera', A: Math.round(fighterA.cameraScore), B: Math.round(fighterB.cameraScore), rawA: `${fighterA.mainCameraMp}MP`, rawB: `${fighterB.mainCameraMp}MP` },
      { stat: 'Display', A: Math.round((fighterA.refreshRateHz / 165) * 100), B: Math.round((fighterB.refreshRateHz / 165) * 100), rawA: `${fighterA.refreshRateHz}Hz`, rawB: `${fighterB.refreshRateHz}Hz` },
    ];
    let wA = 0;
    let wB = 0;
    rows.forEach((r) => {
      if (r.A > r.B) wA += 1;
      else if (r.B > r.A) wB += 1;
    });
    const winner = wA === wB ? 'Draw' : wA > wB ? fighterA.modelName : fighterB.modelName;
    return { rows, wA, wB, winner };
  }, [fighterA, fighterB]);

  const racers = useMemo(() => {
    return [fighterA, fighterB].map((p) => {
      const fullMinutes = Math.max(20, Math.round(((p.batteryMah * 3.88 * 0.014) / Math.max(25, p.wiredChargingW * 0.72)) * 18));
      const pct = Math.min(100, Math.round((raceMinute / fullMinutes) * 100));
      return { phone: p, fullMinutes, pct };
    });
  }, [fighterA, fighterB, raceMinute]);

  const maxRaceMins = Math.max(...racers.map((r) => r.fullMinutes));
  useEffect(() => {
    if (!raceRunning) return;
    const t = window.setInterval(() => {
      setRaceMinute((prev) => {
        if (prev + 1 >= maxRaceMins) {
          setRaceRunning(false);
          soundEngine.playVictoryChime();
          return maxRaceMins;
        }
        return prev + 1;
      });
    }, 95);
    return () => window.clearInterval(t);
  }, [raceRunning, maxRaceMins]);

  const camPhone = FLAGSHIP_PHONES.find((p) => p.id === camPhoneId) ?? FLAGSHIP_PHONES[0];
  const emiPhone = FLAGSHIP_PHONES.find((p) => p.id === emiPhoneId) ?? FLAGSHIP_PHONES[0];
  const emiNet = Math.max(10000, getBasePrice(emiPhone) - tradeIn);
  const emiMonthly = Math.round(emiNet / emiMonths);

  const finderMatches = useMemo(() => {
    const q = finderQuery.toLowerCase();
    let maxInr = Infinity;
    const lakhMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:l|lakh|lac)/);
    const numMatch = q.match(/under\s*₹?\s*(\d{5,6})/);
    if (lakhMatch) maxInr = Number(lakhMatch[1]) * 100000;
    else if (numMatch) maxInr = Number(numMatch[1]);

    const wantsCam = /cam|200mp|zoom|photo/.test(q);
    const wantsBat = /bat|7000|charg|mah/.test(q);
    const wantsFold = /fold|flip|razr|duo/.test(q);

    return FLAGSHIP_PHONES.filter((p) => {
      if (getBasePrice(p) > maxInr) return false;
      if (wantsFold && p.foldableType === 'slab') return false;
      return true;
    })
      .sort((a, b) => (wantsCam ? b.cameraScore - a.cameraScore : wantsBat ? b.batteryMah - a.batteryMah : b.perfScore - a.perfScore))
      .slice(0, 4);
  }, [finderQuery]);

  const totalVotes = Object.values(votes).reduce((a, b) => a + b, 0);

  const handleVote = async (brand: BrandName, idx: number) => {
    soundEngine.playBrandSelect(idx);
    const optimistic = { ...votes, [brand]: (votes[brand] ?? 0) + 1 };
    setVotes(optimistic);
    setVotedBrand(brand);
    try {
      window.localStorage.setItem('nikz-2027-poll-v1', JSON.stringify(optimistic));
    } catch {
      // ignore
    }
    const remote = await submitHouseVote(brand);
    if (remote) {
      setApiConnected(true);
      setVotes(remote.votes);
    }
  };

  const handleMintPass = async () => {
    soundEngine.playMidnightDrop();
    onAudioEnabled?.();
    const cleanName = vipName.replace(/[<>&"'`]/g, '').trim() || 'Distinguished Guest';
    const remote = await issuePrivateInvitation(cleanName, vipBrand);
    const code = remote?.code || `NIKZ-2027-${vipBrand.slice(0, 3).toUpperCase()}-001`;
    if (remote) {
      setApiConnected(true);
      setIssuedCount(remote.invitationsCount);
    }
    setIssuedPass({ code, guestName: cleanName, preferredHouse: vipBrand });
    setStatusMsg(remote ? `Registered on Concierge Registry: ${code}` : `Invitation issued: ${code}`);
  };

  const escapeXml = (val: string) =>
    val.replace(/[<>&"']/g, (ch) =>
      ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '&' ? '&amp;' : ch === '"' ? '&quot;' : '&apos;'
    );

  const handleDownloadPassSvg = () => {
    if (!issuedPass) return;
    const safeName = escapeXml(issuedPass.guestName.toUpperCase());
    const safeCode = escapeXml(issuedPass.code);
    const safeHouse = escapeXml(issuedPass.preferredHouse.toUpperCase());
    const safeFilename = issuedPass.code.replace(/[^A-Z0-9-]/gi, '') || 'NIKZ-2027-PASS';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="440" viewBox="0 0 840 440"><rect width="840" height="440" rx="24" fill="#060508" stroke="#E6C67D" stroke-width="2"/><text x="52" y="80" fill="#E6C67D" font-family="monospace" font-size="18">NIKZ ATELIER • JAN 01 2027 PRIVATE INVITATION</text><text x="52" y="150" fill="#FFF" font-family="sans-serif" font-weight="700" font-size="44">${safeName}</text><text x="52" y="210" fill="#F5E1A4" font-family="monospace" font-size="22">${safeCode} • ${safeHouse} EDITION</text></svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeFilename}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadIcs = () => {
    soundEngine.playBrandSelect(2);
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'DTSTART:20261231T183000Z',
      'DTEND:20270101T000000Z',
      'SUMMARY:NIKZ Atelier — 2027 Launch',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'NIKZ-2027-Launch.ics';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Calendar invite saved!');
  };

  const handleExportCsv = () => {
    soundEngine.playVictoryChime();
    const header = 'brand,modelName,year,chipset,geekbench6,batteryMah,chargingW,cameraMp,priceInr';
    const lines = FLAGSHIP_PHONES.map(
      (p) => `${p.brand},"${p.modelName}",${p.launchYear},"${p.chipset}",${p.geekbench6Multi},${p.batteryMah},${p.wiredChargingW},${p.mainCameraMp},${getBasePrice(p)}`
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nikz-23-flagships.csv';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Exported 23 flagships to CSV.');
  };

  return (
    <section id="atelier-lab" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="cyber-badge inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-mono">
            <span>PRIVATE CLIENT ADVISORY</span>
            {apiConnected && (
              <span className="inline-flex items-center gap-1.5 border-l border-[#E6C67D]/30 pl-2 text-[10px] text-[#FFF7DF]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                LIVE{issuedCount > 0 ? ` • ${issuedCount} RESERVED` : ''}
              </span>
            )}
          </div>
          <h2 className="scroll-clip-title mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            <span className="titanium-text">Private Concierge</span>
          </h2>
          <p className="mt-2 max-w-xl text-sm sm:text-base text-[#D6D0C4]">
            Allocation, specification comparison, optical magnification &amp; tailored advisory.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playMidnightDrop();
            onAudioEnabled?.();
          }}
          className="inline-flex items-center gap-2 rounded-full border border-[#E6C67D]/45 bg-[#E6C67D]/12 px-5 py-2.5 text-xs font-semibold text-[#F5E1A4] transition hover:bg-[#E6C67D]/25"
        >
          <Volume2 className="h-4 w-4" />
          Preview Atelier Chime
        </button>
      </div>

      {/* Spatial Segmented Navigation Bar */}
      <div className="lux-workbench-tabs studio-pill mb-8 grid gap-2 rounded-3xl p-2 sm:grid-cols-2 lg:grid-cols-4 lg:rounded-full">
        {TABS.map((item, idx) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundEngine.playBrandSelect(idx);
                setTab(item.id);
              }}
              className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition lg:rounded-full ${
                active
                  ? 'border border-white/30 bg-white/15 shadow-[0_8px_24px_-6px_rgba(230,198,125,0.4),inset_0_1px_0_rgba(255,255,255,0.35)]'
                  : 'border border-transparent bg-transparent hover:bg-white/[0.06]'
              }`}
            >
              {item.icon}
              <span className="font-display text-base font-bold text-white sm:text-lg">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Spatial Glass Workbench Window */}
      <div className="lux-workbench-stage liquid-glass-pane rounded-[32px] p-5 sm:p-8">
        {/* TAB 1: LAUNCH 2027, VIP PASS & FAN POLL */}
        {tab === 'launch' && (
          <div className="lux-countdown-stage grid gap-6 lg:grid-cols-12">
            <div className="spatial-subcard rounded-[26px] p-6 lg:col-span-5">
              <div className="text-sm font-semibold text-[#E6C67D]">Global Allocation • January 1, 2027</div>
              <div className="mt-4 grid grid-cols-4 gap-3 text-center">
                {[
                  { val: days, label: 'Days' },
                  { val: hours, label: 'Hours' },
                  { val: mins, label: 'Mins' },
                  { val: secs, label: 'Secs' },
                ].map((u) => (
                  <div key={u.label} className="rounded-2xl border border-[#E6C67D]/20 bg-[#08070B] py-4">
                    <div className="font-display text-3xl font-bold text-white">
                      {String(u.val).padStart(2, '0')}
                    </div>
                    <div className="mt-1 text-xs text-[#E6C67D]/80">{u.label}</div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={handleDownloadIcs}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full border border-[#E6C67D]/40 bg-[#E6C67D]/10 py-2.5 text-sm font-medium text-[#F5E1A4] hover:bg-[#E6C67D]/20"
              >
                <CalendarPlus className="h-4 w-4" />
                Reserve Calendar Date
              </button>
            </div>

            <div className="spatial-subcard rounded-[26px] p-6 lg:col-span-4">
              <div className="text-sm font-semibold text-[#F5E1A4]">Request Private Invitation</div>
              <input
                value={vipName}
                onChange={(e) => setVipName(e.target.value)}
                placeholder="Full Name"
                className="mt-4 w-full rounded-xl border border-white/15 bg-[#08070B] px-4 py-2.5 text-sm text-white focus:border-[#E6C67D] focus:outline-none"
              />
              <select
                value={vipBrand}
                onChange={(e) => setVipBrand(e.target.value as BrandName)}
                className="mt-3 w-full rounded-xl border border-white/15 bg-[#08070B] px-4 py-2.5 text-sm text-white focus:outline-none"
              >
                {(['Apple', 'Samsung', 'OnePlus', 'Vivo', 'Motorola'] as BrandName[]).map((b) => (
                  <option key={b} value={b}>{b} House</option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleMintPass}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FFF7DF] via-[#E6C67D] to-[#D4AF37] py-2.5 text-sm font-bold text-zinc-950 hover:brightness-110"
              >
                <Award className="h-4 w-4" />
                Issue Invitation Dossier
              </button>
              {issuedPass && (
                <div className="mt-4 rounded-xl border border-[#E6C67D]/45 bg-[#0A080D] p-3.5">
                  <div className="flex items-center justify-between text-[10px] font-mono text-[#E6C67D]">
                    <span>PASS READY</span>
                    <span>{issuedPass.preferredHouse.toUpperCase()} HOUSE</span>
                  </div>
                  <div className="mt-1 font-display text-lg font-bold text-white">
                    {issuedPass.guestName}
                  </div>
                  <div className="font-mono text-xs text-[#F5E1A4]">{issuedPass.code}</div>
                  <button
                    type="button"
                    onClick={handleDownloadPassSvg}
                    className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E6C67D]/40 bg-[#E6C67D]/10 py-1.5 text-xs font-semibold text-[#F5E1A4] transition hover:bg-[#E6C67D]/20"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Pass (.SVG)
                  </button>
                </div>
              )}
              {statusMsg && (
                <div className="mt-3 inline-flex items-center gap-1.5 text-xs text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  {statusMsg}
                </div>
              )}
            </div>

            <div className="spatial-subcard rounded-[26px] p-6 lg:col-span-3">
              <div className="text-sm font-semibold text-[#E6C67D]">Collector Preference ({totalVotes})</div>
              <div className="mt-4 space-y-3">
                {(['Apple', 'Samsung', 'OnePlus', 'Vivo', 'Motorola'] as BrandName[]).map((b, idx) => {
                  const pct = Math.round(((votes[b] ?? 0) / Math.max(1, totalVotes)) * 100);
                  return (
                    <button key={b} type="button" onClick={() => handleVote(b, idx)} className="w-full text-left">
                      <div className="flex justify-between text-sm">
                        <span className={votedBrand === b ? 'font-bold text-[#F5E1A4]' : 'text-zinc-200'}>
                          {b} {votedBrand === b ? '✓' : ''}
                        </span>
                        <span className="text-zinc-400">{pct}%</span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div className="h-full rounded-full bg-gradient-to-r from-[#E6C67D] to-[#FFF7DF] transition-all duration-300" style={{ width: `${pct}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: 1V1 BATTLE ARENA + FAST CHARGE RACE */}
        {tab === 'battle' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={fighterAId}
                  onChange={(e) => {
                    soundEngine.playBrandSelect(0);
                    setFighterAId(e.target.value);
                  }}
                  className="rounded-xl border border-white/15 bg-[#08070B] px-3.5 py-2.5 text-sm text-white"
                >
                  {FLAGSHIP_PHONES.map((p) => (
                    <option key={p.id} value={p.id}>{p.brand} {p.modelName}</option>
                  ))}
                </select>
                <select
                  value={fighterBId}
                  onChange={(e) => {
                    soundEngine.playBrandSelect(3);
                    setFighterBId(e.target.value);
                  }}
                  className="rounded-xl border border-white/15 bg-[#08070B] px-3.5 py-2.5 text-sm text-white"
                >
                  {FLAGSHIP_PHONES.map((p) => (
                    <option key={p.id} value={p.id}>{p.brand} {p.modelName}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                {battleData.rows.map((m) => (
                  <div key={m.stat} className="rounded-xl border border-white/10 bg-black/35 p-3">
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span className={m.A >= m.B ? 'font-bold text-[#F5E1A4]' : 'text-zinc-400'}>{m.rawA}</span>
                      <span className="text-zinc-300">{m.stat}</span>
                      <span className={m.B > m.A ? 'font-bold text-emerald-300' : 'text-zinc-400'}>{m.rawB}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="flex h-2 justify-end overflow-hidden rounded-l-full bg-white/10">
                        <div className="h-full bg-[#E6C67D]" style={{ width: `${m.A}%` }} />
                      </div>
                      <div className="flex h-2 overflow-hidden rounded-r-full bg-white/10">
                        <div className="h-full bg-emerald-400" style={{ width: `${m.B}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Charging Efficiency Profile inline */}
              <div className="spatial-subcard rounded-[24px] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-white sm:text-sm">
                    <BatteryCharging className="h-4 w-4 shrink-0 text-emerald-400" />
                    0→100% Charging ({raceMinute}m)
                  </span>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (raceMinute >= maxRaceMins) setRaceMinute(0);
                        setRaceRunning((r) => !r);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-3 py-1 text-xs font-bold text-zinc-950"
                    >
                      <Play className="h-3 w-3" />
                      {raceRunning ? 'Pause' : 'Simulate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRaceRunning(false);
                        setRaceMinute(0);
                      }}
                      className="rounded-full border border-white/15 px-2.5 py-1 text-xs text-zinc-300"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 space-y-2">
                  {racers.map((r) => (
                    <div key={r.phone.id} className="text-xs">
                      <div className="flex justify-between text-zinc-300">
                        <span>{r.phone.modelName} ({r.phone.wiredChargingW}W)</span>
                        <span>{r.pct}% ({r.fullMinutes}m full)</span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div className="h-full rounded-full bg-emerald-400 transition-all duration-100" style={{ width: `${r.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="spatial-subcard flex flex-col justify-between rounded-[26px] p-4 sm:p-6 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 rounded-xl border border-[#E6C67D]/40 bg-[#E6C67D]/10 px-3 py-1.5 text-xs font-semibold text-[#F5E1A4] sm:rounded-full sm:px-4 sm:py-1 sm:text-sm">
                  <Trophy className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  <span>
                    <span className="sm:hidden">Winner: </span>
                    <span className="hidden sm:inline">Recommended Selection: </span>
                    {battleData.winner}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onToggleVault(fighterA.id)}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 px-3 py-1 text-xs text-zinc-200 hover:border-[#E6C67D]"
                >
                  <Bookmark className="h-3.5 w-3.5 text-[#E6C67D]" />
                  {savedIds.includes(fighterA.id) ? 'Saved' : 'Save'}
                </button>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={battleData.rows} outerRadius={isMobile ? '62%' : '76%'}>
                    <PolarGrid stroke="rgba(255,255,255,0.12)" />
                    <PolarAngleAxis dataKey="stat" tick={{ fill: '#e2e8f0', fontSize: isMobile ? 10 : 12 }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar name={fighterA.modelName} dataKey="A" stroke="#E6C67D" fill="#E6C67D" fillOpacity={0.35} />
                    <Radar name={fighterB.modelName} dataKey="B" stroke="#34D399" fill="#34D399" fillOpacity={0.28} />
                    <Tooltip contentStyle={{ backgroundColor: '#090d16', borderColor: 'rgba(255,255,255,0.15)', borderRadius: 12, fontSize: 13 }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              <button
                type="button"
                onClick={() => onLaunchCustomDual(fighterA.id, fighterB.id)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FFF7DF] via-[#E6C67D] to-[#D4AF37] py-3 text-sm font-bold text-zinc-950 hover:brightness-110"
              >
                <Columns2 className="h-4 w-4" />
                Compare Both in 360° 3D
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: CAMERA ZOOM & INDIA EMI CALCULATOR */}
        {tab === 'camera_emi' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="spatial-subcard space-y-4 rounded-[26px] p-4 sm:p-6 lg:col-span-6">
              <div className="flex flex-col items-stretch justify-between gap-2.5 sm:flex-row sm:items-center">
                <span className="text-base font-semibold text-white">Optical Magnification Study</span>
                <select
                  value={camPhoneId}
                  onChange={(e) => setCamPhoneId(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#08070B] px-3 py-1.5 text-sm text-white sm:w-auto"
                >
                  {FLAGSHIP_PHONES.map((p) => (
                    <option key={p.id} value={p.id}>{p.modelName}</option>
                  ))}
                </select>
              </div>
              <div className="relative flex h-56 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-[#040406]">
                <div
                  className="flex h-28 w-48 items-center justify-center rounded-2xl border border-[#E6C67D]/50 bg-[#E6C67D]/10 text-center transition-transform duration-500"
                  style={{ transform: `scale(${zoomFactor === 1 ? 1 : zoomFactor === 3 ? 1.55 : zoomFactor === 5 ? 2.1 : zoomFactor === 10 ? 2.9 : 4.5})` }}
                >
                  <div>
                    <div className="text-xs font-mono text-[#E6C67D]">{camPhone.mainCameraMp}MP</div>
                    <div className="font-display text-lg font-bold text-white">{zoomFactor}× Optical</div>
                  </div>
                </div>
                {shutterFlash && <div className="pointer-events-none absolute inset-0 bg-white/75" />}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  {([1, 3, 5, 10, 100] as const).map((z) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => {
                        soundEngine.playHoverTick(1);
                        setZoomFactor(z);
                      }}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                        zoomFactor === z ? 'bg-[#E6C67D] text-zinc-950' : 'border border-white/15 text-zinc-300'
                      }`}
                    >
                      {z}×
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playShutterSnap();
                    setShutterFlash(true);
                    window.setTimeout(() => setShutterFlash(false), 180);
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-zinc-950"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Shutter Preview
                </button>
              </div>
            </div>

            <div className="spatial-subcard flex flex-col justify-between rounded-[26px] p-6 lg:col-span-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-base font-semibold text-white">
                    <IndianRupee className="h-4 w-4 text-emerald-400" />
                    Trade-In &amp; Acquisition Plan
                  </span>
                  <select
                    value={emiPhoneId}
                    onChange={(e) => setEmiPhoneId(e.target.value)}
                    className="rounded-xl border border-white/15 bg-[#08070B] px-3 py-1.5 text-sm text-white"
                  >
                    {FLAGSHIP_PHONES.map((p) => (
                      <option key={p.id} value={p.id}>{p.modelName}</option>
                    ))}
                  </select>
                </div>

                <div className="mt-5">
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-zinc-300">Current Device Trade-In Allowance</span>
                    <span className="font-semibold text-emerald-300">{formatINR(tradeIn)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={75000}
                    step={2500}
                    value={tradeIn}
                    onChange={(e) => setTradeIn(Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </div>

                <div className="mt-4 flex gap-2">
                  {([6, 12, 18, 24] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setEmiMonths(m)}
                      className={`flex-1 rounded-full py-1.5 text-xs font-semibold ${
                        emiMonths === m ? 'bg-emerald-400 text-zinc-950' : 'border border-white/15 text-zinc-300'
                      }`}
                    >
                      {m} Mo
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between rounded-2xl border border-white/10 bg-[#08070B] p-4">
                <div>
                  <div className="text-xs text-zinc-400">Net Payable</div>
                  <div className="font-display text-3xl font-bold text-white">{formatINR(emiNet)}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-zinc-400">Monthly EMI ({emiMonths}M)</div>
                  <div className="font-display text-2xl font-bold text-[#E6C67D]">{formatINR(emiMonthly)}/mo</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SMART FINDER & EXPORT */}
        {tab === 'finder' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="text-sm font-semibold text-[#F5E1A4]">Specify Requirements</div>
              <input
                value={finderQuery}
                onChange={(e) => setFinderQuery(e.target.value)}
                placeholder='Example: "200MP optics under 140000", "7000mAh endurance", "foldable"...'
                className="w-full rounded-2xl border border-[#E6C67D]/35 bg-[#08070B] px-4 py-3 text-sm text-white focus:outline-none"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                {finderMatches.map((p) => (
                  <div key={p.id} className="spatial-subcard flex items-center justify-between rounded-[22px] p-4">
                    <div>
                      <div className="font-display text-base font-bold text-white">
                        {p.modelName.toLowerCase().includes(p.brand.toLowerCase()) ? p.modelName : `${p.brand} ${p.modelName}`}
                      </div>
                      <div className="mt-0.5 text-sm text-zinc-400">
                        {formatINR(getBasePrice(p))} • {p.batteryMah}mAh
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectPhone3D(p.id, false)}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#E6C67D]/20 px-3 py-2 text-xs font-semibold text-[#F5E1A4] hover:bg-[#E6C67D]/30"
                    >
                      <Rotate3d className="h-3.5 w-3.5" />
                      360°
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="spatial-subcard flex flex-col justify-between rounded-[26px] p-6 lg:col-span-4">
              <div>
                <div className="text-sm font-semibold text-white">Executive Briefing Dossier</div>
                <p className="mt-2 text-sm text-zinc-400">
                  Export complete technical specifications and India launch valuations in CSV format.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-bold text-zinc-950 hover:bg-[#FFF7DF]"
              >
                <Download className="h-4 w-4" />
                Download Dossier (CSV)
              </button>
              {statusMsg && (
                <div className="mt-3 text-xs text-emerald-300">{statusMsg}</div>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="mt-4 flex justify-center">
        <div className="spatial-grab-bar" />
      </div>
    </section>
  );
};
