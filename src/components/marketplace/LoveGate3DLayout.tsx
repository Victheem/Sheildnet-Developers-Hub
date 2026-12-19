import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Estate, Plot } from '../../types';
import { getPlotPrototype, LOVE_GATE_ASSETS } from '../../utils/plotPrototypes';
import {
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Box,
  Map as MapIcon,
  ArrowRight,
  Compass,
  Eye,
  Sparkles,
  Trees,
  Building2,
} from 'lucide-react';

interface LoveGate3DLayoutProps {
  estate: Estate;
  estatePlots: Plot[];
  onInspectPlot: (plot: Plot) => void;
  onOpenOriginalMap: () => void;
}

type ZoneFilter = 'ALL' | '500' | '450P' | '450B' | '250' | '180' | 'GREEN';

interface LoveGateParcel {
  id: string;
  label: string;
  kind: '500' | '450P' | '450B' | '250' | '180' | 'GREEN';
  x: number;
  y: number;
  w: number;
  h: number;
  extrudePx: number;
  sqm: number;
  priceNgn?: number;
  matchKeyword?: string;
  subtitle: string;
  prototypeImage?: string;
}

// Faithful 3D isometric translation of the official Proposed Site Layout (GGLG_layout2_494cbc6b.png)
// for Love Gate Estate, Dei-Dei, Abuja (Gallant Grace Properties Limited, RC: 7651567).
// Zero contact details included.
const LOVE_GATE_PARCELS: LoveGateParcel[] = [
  // === TOP PERIMETER ROW (Warm Grid — 180 SQM 2-Bed Terrace Duplex + Attached BQ) ===
  { id: 'lg-n1', label: 'LG-180N', kind: '180', x: 4, y: 4, w: 30, h: 11, extrudePx: 15, sqm: 180, priceNgn: 2500000, matchKeyword: '180', subtitle: '180 sqm · 2-Bed Terrace Duplex + Attached BQ · North Row West', prototypeImage: LOVE_GATE_ASSETS.proto180 },
  { id: 'lg-n2', label: 'LG-180C', kind: '180', x: 35, y: 4, w: 30, h: 11, extrudePx: 15, sqm: 180, priceNgn: 2500000, matchKeyword: '180', subtitle: '180 sqm · 2-Bed Terrace Duplex + Attached BQ · North Row Center', prototypeImage: LOVE_GATE_ASSETS.proto180 },
  { id: 'lg-n3', label: 'LG-180E', kind: '180', x: 66, y: 4, w: 29, h: 11, extrudePx: 15, sqm: 180, priceNgn: 2500000, matchKeyword: '180', subtitle: '180 sqm · 2-Bed Terrace Duplex + Attached BQ · North Row East', prototypeImage: LOVE_GATE_ASSETS.proto180 },

  // === UPPER GREEN CORNER BUFFERS ===
  { id: 'lg-g1', label: 'PARK', kind: 'GREEN', x: 4, y: 17, w: 5, h: 6, extrudePx: 10, sqm: 220, subtitle: 'North-West Landscaped Green Buffer' },
  { id: 'lg-g2', label: 'PARK', kind: 'GREEN', x: 87, y: 17, w: 6, h: 6, extrudePx: 10, sqm: 240, subtitle: 'North-East Landscaped Green Buffer' },

  // === LEFT OUTER ROYAL BLUE COLUMN (500 SQM — 4-Bed Fully Detached Duplex + Detached BQ) ===
  { id: 'lg-w1', label: 'LG-500W1', kind: '500', x: 4, y: 24, w: 12, h: 20, extrudePx: 36, sqm: 500, priceNgn: 5000000, subtitle: '500 sqm · 4-Bed Fully Detached Duplex + Detached BQ · West Avenue North', prototypeImage: LOVE_GATE_ASSETS.proto500 },
  { id: 'lg-w2', label: 'LG-500W2', kind: '500', x: 4, y: 45, w: 12, h: 22, extrudePx: 36, sqm: 500, priceNgn: 5000000, subtitle: '500 sqm · 4-Bed Fully Detached Duplex + Detached BQ · West Avenue Mid', prototypeImage: LOVE_GATE_ASSETS.proto500 },
  { id: 'lg-w3', label: 'LG-500W3', kind: '500', x: 4, y: 68, w: 12, h: 21, extrudePx: 36, sqm: 500, priceNgn: 5000000, subtitle: '500 sqm · 4-Bed Fully Detached Duplex + Detached BQ · West Avenue South', prototypeImage: LOVE_GATE_ASSETS.proto500 },

  // === INNER-LEFT HATCHED COLUMN (450 SQM — 3-Bed Fully Detached Penthouse + BQ) ===
  { id: 'lg-p1', label: 'LG-450P1', kind: '450P', x: 21, y: 24, w: 11, h: 28, extrudePx: 29, sqm: 450, priceNgn: 4500000, matchKeyword: 'penthouse', subtitle: '450 sqm · 3-Bed Fully Detached Penthouse + BQ · North Wing', prototypeImage: LOVE_GATE_ASSETS.proto450Penthouse },
  { id: 'lg-p2', label: 'LG-450P2', kind: '450P', x: 21, y: 53, w: 11, h: 27, extrudePx: 29, sqm: 450, priceNgn: 4500000, matchKeyword: 'penthouse', subtitle: '450 sqm · 3-Bed Fully Detached Penthouse + BQ · South Wing', prototypeImage: LOVE_GATE_ASSETS.proto450Penthouse },

  // === CENTER-LEFT & CENTER CYAN COLUMNS (450 SQM — 3-Bed Fully Detached Bungalow + BQ) ===
  { id: 'lg-b1', label: 'LG-450B1', kind: '450B', x: 33, y: 24, w: 10, h: 22, extrudePx: 25, sqm: 450, priceNgn: 4500000, matchKeyword: 'bungalow', subtitle: '450 sqm · 3-Bed Fully Detached Bungalow + BQ · Crescent A', prototypeImage: LOVE_GATE_ASSETS.proto450Bungalow },
  { id: 'lg-gm', label: 'GREEN', kind: 'GREEN', x: 33, y: 47, w: 10, h: 3, extrudePx: 9, sqm: 160, subtitle: 'Central Pedestrian Green Walkway' },
  { id: 'lg-b2', label: 'LG-450B2', kind: '450B', x: 33, y: 51, w: 10, h: 27, extrudePx: 25, sqm: 450, priceNgn: 4500000, matchKeyword: 'bungalow', subtitle: '450 sqm · 3-Bed Fully Detached Bungalow + BQ · Crescent B', prototypeImage: LOVE_GATE_ASSETS.proto450Bungalow },
  { id: 'lg-b3', label: 'LG-450B3', kind: '450B', x: 46, y: 24, w: 9.5, h: 26, extrudePx: 25, sqm: 450, priceNgn: 4500000, matchKeyword: 'bungalow', subtitle: '450 sqm · 3-Bed Fully Detached Bungalow + BQ · Central Hub', prototypeImage: LOVE_GATE_ASSETS.proto450Bungalow },
  { id: 'lg-b4', label: 'LG-450B4', kind: '450B', x: 46, y: 63, w: 9.5, h: 11, extrudePx: 25, sqm: 450, priceNgn: 4500000, matchKeyword: 'bungalow', subtitle: '450 sqm · 3-Bed Fully Detached Bungalow + BQ · South Hub', prototypeImage: LOVE_GATE_ASSETS.proto450Bungalow },

  // === CENTER-RIGHT PATTERNED BLOCKS (250 SQM — 4-Bed Terrace Duplex) ===
  { id: 'lg-t1', label: 'LG-250A', kind: '250', x: 56.5, y: 24, w: 9, h: 26, extrudePx: 20, sqm: 250, priceNgn: 3000000, subtitle: '250 sqm · 4-Bed Terrace Duplex · Central Spine', prototypeImage: LOVE_GATE_ASSETS.proto250 },
  { id: 'lg-t2', label: 'LG-250B', kind: '250', x: 68.5, y: 40, w: 14, h: 10, extrudePx: 20, sqm: 250, priceNgn: 3000000, subtitle: '250 sqm · 4-Bed Terrace Duplex · East Court', prototypeImage: LOVE_GATE_ASSETS.proto250 },
  { id: 'lg-t3', label: 'LG-250C', kind: '250', x: 46, y: 54, w: 34, h: 8, extrudePx: 20, sqm: 250, priceNgn: 3000000, subtitle: '250 sqm · 4-Bed Terrace Duplex · Mid Boulevard Row', prototypeImage: LOVE_GATE_ASSETS.proto250 },

  // === UPPER-MID-RIGHT & LOWER-MID WARM GRID (180 SQM — 2-Bed Terrace Duplex + Attached BQ) ===
  { id: 'lg-e1', label: 'LG-180M1', kind: '180', x: 68.5, y: 24, w: 16, h: 13, extrudePx: 15, sqm: 180, priceNgn: 2500000, subtitle: '180 sqm · 2-Bed Terrace Duplex + Attached BQ · East Quarter', prototypeImage: LOVE_GATE_ASSETS.proto180 },
  { id: 'lg-e2', label: 'LG-180M2', kind: '180', x: 56.5, y: 63, w: 23.5, h: 9, extrudePx: 15, sqm: 180, priceNgn: 2500000, subtitle: '180 sqm · 2-Bed Terrace Duplex + Attached BQ · South-East Terrace', prototypeImage: LOVE_GATE_ASSETS.proto180 },

  // === RIGHT OUTER & BOTTOM PERIMETER ROYAL BLUE (500 SQM — 4-Bed Fully Detached Duplex + Detached BQ) ===
  { id: 'lg-r1', label: 'LG-500E1', kind: '500', x: 84, y: 29, w: 11, h: 31, extrudePx: 36, sqm: 500, priceNgn: 5000000, subtitle: '500 sqm · 4-Bed Fully Detached Duplex + Detached BQ · East Avenue', prototypeImage: LOVE_GATE_ASSETS.proto500 },
  { id: 'lg-s1', label: 'LG-500S1', kind: '500', x: 19, y: 82, w: 22, h: 10, extrudePx: 36, sqm: 500, priceNgn: 5000000, subtitle: '500 sqm · 4-Bed Fully Detached Duplex + Detached BQ · Gate West Wing', prototypeImage: LOVE_GATE_ASSETS.proto500 },
  { id: 'lg-s2', label: 'LG-500S2', kind: '500', x: 48, y: 76, w: 45, h: 11, extrudePx: 36, sqm: 500, priceNgn: 5000000, subtitle: '500 sqm · 4-Bed Fully Detached Duplex + Detached BQ · Gate East Wing', prototypeImage: LOVE_GATE_ASSETS.proto500 },

  // === SOUTH GREEN POCKETS ===
  { id: 'lg-g3', label: 'PARK', kind: 'GREEN', x: 13, y: 89, w: 5, h: 4, extrudePx: 10, sqm: 180, subtitle: 'South-West Entry Park' },
  { id: 'lg-g4', label: 'PARK', kind: 'GREEN', x: 88, y: 63, w: 5, h: 5, extrudePx: 10, sqm: 180, subtitle: 'East Boulevard Garden Pocket' },
];

const LOVE_GATE_PALETTE: Record<
  LoveGateParcel['kind'],
  { top: string; front: string; side: string; border: string; text: string; badge: string }
> = {
  '500': {
    top: '#3b4fd9',
    front: '#2536a8',
    side: '#1d2b88',
    border: '#7b8cff',
    text: '#ffffff',
    badge: '500 SQM · ₦5M',
  },
  '450P': {
    top: '#64748b',
    front: '#475569',
    side: '#334155',
    border: '#94a3b8',
    text: '#ffffff',
    badge: '450 SQM Penthouse · ₦4.5M',
  },
  '450B': {
    top: '#38bdf8',
    front: '#0284c7',
    side: '#0369a1',
    border: '#bae6fd',
    text: '#082f49',
    badge: '450 SQM Bungalow · ₦4.5M',
  },
  '250': {
    top: '#475569',
    front: '#1e293b',
    side: '#0f172a',
    border: '#cbd5e1',
    text: '#ffffff',
    badge: '250 SQM · ₦3M',
  },
  '180': {
    top: '#e8a87c',
    front: '#c98153',
    side: '#a36137',
    border: '#f9d3b8',
    text: '#3b1906',
    badge: '180 SQM · ₦2.5M',
  },
  GREEN: {
    top: '#22c55e',
    front: '#15803d',
    side: '#166534',
    border: '#86efac',
    text: '#ffffff',
    badge: 'Green Park',
  },
};

export const LoveGate3DLayout: React.FC<LoveGate3DLayoutProps> = ({
  estate,
  estatePlots,
  onInspectPlot,
  onOpenOriginalMap,
}) => {
  const [viewMode, setViewMode] = useState<'3D' | '2D'>('3D');
  const [tiltDeg, setTiltDeg] = useState(50);
  const [rotateDeg, setRotateDeg] = useState(-22);
  const [zoom, setZoom] = useState(1);
  const [zoneFilter, setZoneFilter] = useState<ZoneFilter>('ALL');
  const [selectedBlock, setSelectedBlock] = useState<LoveGateParcel>(LOVE_GATE_PARCELS[18]); // LG-500E1
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const matchedPlot = useMemo(() => {
    if (selectedBlock.kind === 'GREEN') return null;
    if (selectedBlock.matchKeyword) {
      const kw = selectedBlock.matchKeyword.toLowerCase();
      const byKw =
        estatePlots.find(
          (p) =>
            p.sizeSqm === selectedBlock.sqm &&
            p.category.toLowerCase().includes(kw) &&
            p.status === 'AVAILABLE'
        ) ||
        estatePlots.find(
          (p) => p.sizeSqm === selectedBlock.sqm && p.category.toLowerCase().includes(kw)
        );
      if (byKw) return byKw;
    }
    return (
      estatePlots.find((p) => p.sizeSqm === selectedBlock.sqm && p.status === 'AVAILABLE') ||
      estatePlots.find((p) => p.sizeSqm === selectedBlock.sqm) ||
      estatePlots[0] ||
      null
    );
  }, [selectedBlock, estatePlots]);

  const matchedPrototype = useMemo(
    () =>
      matchedPlot
        ? getPlotPrototype({
            sizeSqm: matchedPlot.sizeSqm,
            category: matchedPlot.category,
            estateId: estate.id,
            estateName: estate.name,
          })
        : null,
    [matchedPlot, estate.id, estate.name]
  );

  const isHighlighted = (block: LoveGateParcel) => {
    if (zoneFilter === 'ALL') return true;
    return block.kind === zoneFilter;
  };

  const resetCamera = () => {
    setViewMode('3D');
    setTiltDeg(50);
    setRotateDeg(-22);
    setZoom(1);
    setZoneFilter('ALL');
  };

  return (
    <section
      id="lovegate-3d-land-layout"
      className="bg-[#081224] text-white rounded-2xl border border-slate-800 shadow-lg overflow-hidden scroll-mt-28"
    >
      {/* Header Toolbar */}
      <div className="p-5 sm:p-6 border-b border-white/10 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-sky-400">
            <Box className="w-3.5 h-3.5" />
            <span>Interactive 3D Site Layout Model</span>
            <span>·</span>
            <span>Gallant Grace Properties Limited (RC: 7651567)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold font-display tracking-tight mt-1">
            Love Gate Estate 3D Layout Explorer
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Every allocation block from the official Love Gate Estate site layout is extruded in 3D by plot size (500 sqm · 450 sqm Penthouse · 450 sqm Bungalow · 250 sqm · 180 sqm). Rotate, tilt, filter by prototype, and click any block to view its building design and reserve.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-slate-900 p-1 rounded-xl border border-slate-700 text-xs font-bold">
            <button
              type="button"
              onClick={() => setViewMode('3D')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors ${
                viewMode === '3D' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D Layout</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('2D')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors ${
                viewMode === '2D' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>2D Top-Down</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setRotateDeg((r) => r - 15)}
            disabled={viewMode === '2D'}
            title="Rotate Left"
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setRotateDeg((r) => r + 15)}
            disabled={viewMode === '2D'}
            title="Rotate Right"
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-slate-200 cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.3, +(z + 0.1).toFixed(2)))}
            title="Zoom In"
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.1).toFixed(2)))}
            title="Zoom Out"
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetCamera}
            className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-sky-300 cursor-pointer"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onOpenOriginalMap}
            className="px-3 py-2 rounded-lg bg-sky-600/20 hover:bg-sky-600 border border-sky-400/40 text-xs font-bold text-sky-200 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Original Site Layout</span>
          </button>
        </div>
      </div>

      {/* Filter & Legend Strip */}
      <div className="px-5 sm:px-6 py-3 bg-[#0c1a32] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'ALL' as const, label: 'All Zones', swatch: 'bg-sky-500' },
            { id: '500' as const, label: '500 sqm Duplex (₦5M)', swatch: 'bg-[#3b4fd9]' },
            { id: '450P' as const, label: '450 sqm Penthouse (₦4.5M)', swatch: 'bg-[#64748b]' },
            { id: '450B' as const, label: '450 sqm Bungalow (₦4.5M)', swatch: 'bg-[#38bdf8]' },
            { id: '250' as const, label: '250 sqm Terrace (₦3M)', swatch: 'bg-[#475569]' },
            { id: '180' as const, label: '180 sqm Terrace (₦2.5M)', swatch: 'bg-[#e8a87c]' },
            { id: 'GREEN' as const, label: 'Green Parks', swatch: 'bg-[#22c55e]' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setZoneFilter(item.id)}
              className={`px-2.5 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                zoneFilter === item.id
                  ? 'bg-white text-slate-950 border-white'
                  : 'bg-slate-900/80 text-slate-200 border-slate-700 hover:border-sky-400'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-sm ${item.swatch} shrink-0`} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {viewMode === '3D' && (
          <div className="flex items-center gap-2 text-[11px] text-slate-300">
            <span>3D Tilt:</span>
            <input
              type="range"
              min={24}
              max={64}
              value={tiltDeg}
              onChange={(e) => setTiltDeg(Number(e.target.value))}
              className="w-24 accent-sky-400 cursor-pointer"
            />
            <span className="font-mono text-sky-300 w-8">{tiltDeg}°</span>
          </div>
        )}
      </div>

      {/* Main Split: 3D Stage (8 cols) + Live Selected Plot Prototype Panel (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-8 relative min-h-[470px] sm:min-h-[540px] bg-gradient-to-b from-[#071021] via-[#0c1d38] to-[#081224] overflow-hidden flex items-center justify-center p-4 sm:p-8 select-none">
          {/* Technical Grid Background */}
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(56,189,248,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.18) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />

          <div className="absolute top-4 left-4 z-10 bg-slate-950/80 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-lg text-[11px] text-slate-200 flex items-center gap-2">
            <Compass className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-mono">DEI-DEI, ABUJA · FCDA R OF O</span>
          </div>

          <div className="absolute top-4 right-4 z-10 bg-slate-950/80 backdrop-blur-md border border-white/15 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-sky-300 flex items-center gap-1">
            <span>N ↑</span>
          </div>

          <div className="absolute bottom-4 left-4 z-10 bg-slate-950/80 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-lg text-[10px] text-slate-300">
            Height Scale: Tallest = 500 sqm · Medium = 450 sqm · Compact = 250 / 180 sqm · Click any block
          </div>

          {/* 3D Isometric Estate Base Plate */}
          <div
            className="relative transition-transform duration-500 ease-out"
            style={{
              width: 'min(100%, 620px)',
              aspectRatio: '1.08 / 1',
              perspective: '1400px',
            }}
          >
            <div
              className="relative w-full h-full transition-transform duration-500 ease-out rounded-2xl"
              style={{
                transformStyle: 'preserve-3d',
                transform:
                  viewMode === '3D'
                    ? `scale(${zoom}) rotateX(${tiltDeg}deg) rotateZ(${rotateDeg}deg)`
                    : `scale(${zoom}) rotateX(0deg) rotateZ(0deg)`,
                background: '#e2e8f0',
                boxShadow:
                  viewMode === '3D'
                    ? '0 45px 80px rgba(0,0,0,0.72), 0 14px 0 #64748b, 0 16px 0 #475569'
                    : '0 20px 50px rgba(0,0,0,0.45)',
                border: '3px solid #94a3b8',
              }}
            >
              {/* Main Entrance Gate Indicator (Bottom Center matching GGLG layout) */}
              <div
                className="absolute left-[44%] -bottom-3 w-12 h-6 rounded-t-md bg-slate-900 border-2 border-sky-400 text-sky-300 text-[7px] font-extrabold tracking-widest flex items-center justify-center uppercase pointer-events-none"
                style={{ transform: 'translate(-50%, 0) translateZ(8px)' }}
              >
                GATE ▲
              </div>

              {/* Extruded 3D Parcels */}
              {LOVE_GATE_PARCELS.map((block) => {
                const pal = LOVE_GATE_PALETTE[block.kind];
                const isSelected = selectedBlock.id === block.id;
                const isHovered = hoveredId === block.id;
                const highlighted = isHighlighted(block);
                const heightPx =
                  viewMode === '2D'
                    ? 2
                    : block.extrudePx + (isSelected ? 14 : isHovered ? 8 : 0);

                return (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() => setSelectedBlock(block)}
                    onMouseEnter={() => setHoveredId(block.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    style={{
                      position: 'absolute',
                      left: `${block.x}%`,
                      top: `${block.y}%`,
                      width: `${block.w}%`,
                      height: `${block.h}%`,
                      transformStyle: 'preserve-3d',
                      transform: `translateZ(${heightPx}px)`,
                      opacity: highlighted ? 1 : 0.22,
                      transition: 'transform 220ms ease, opacity 220ms ease',
                      cursor: 'pointer',
                    }}
                    className="group text-left focus:outline-none"
                    title={`${block.label} — ${block.subtitle}`}
                  >
                    {/* Top Face */}
                    <div
                      className="w-full h-full rounded-[4px] flex flex-col items-center justify-center p-1 text-center relative overflow-hidden"
                      style={{
                        backgroundColor: pal.top,
                        border: isSelected ? '2px solid #38bdf8' : `1px solid ${pal.border}`,
                        boxShadow: isSelected
                          ? '0 0 0 2px rgba(56,189,248,0.45), 0 10px 24px rgba(14,165,233,0.45)'
                          : 'inset 0 1px 0 rgba(255,255,255,0.22)',
                      }}
                    >
                      <span
                        className="font-mono font-extrabold text-[8px] sm:text-[9px] leading-tight tracking-tight"
                        style={{ color: pal.text }}
                      >
                        {block.label}
                      </span>
                      {block.kind !== 'GREEN' && (
                        <span
                          className="text-[7px] font-bold opacity-90 hidden sm:block"
                          style={{ color: pal.text }}
                        >
                          {block.sqm} sqm
                        </span>
                      )}
                    </div>

                    {/* 3D Front Extrusion Wall */}
                    {viewMode === '3D' && (
                      <div
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          bottom: 0,
                          height: `${heightPx}px`,
                          backgroundColor: pal.front,
                          transformOrigin: 'bottom center',
                          transform: 'rotateX(-90deg)',
                          pointerEvents: 'none',
                        }}
                      />
                    )}
                    {/* 3D Side Extrusion Wall */}
                    {viewMode === '3D' && (
                      <div
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          top: 0,
                          bottom: 0,
                          right: 0,
                          width: `${heightPx}px`,
                          backgroundColor: pal.side,
                          transformOrigin: 'right center',
                          transform: 'rotateY(90deg)',
                          pointerEvents: 'none',
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Selected Block Details + Crisp Prototype Preview */}
        <div className="xl:col-span-4 bg-[#0b172c] border-t xl:border-t-0 xl:border-l border-white/10 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-sky-400">
                Selected 3D Block
              </span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-white/10 text-white">
                {LOVE_GATE_PALETTE[selectedBlock.kind].badge}
              </span>
            </div>

            <h3 className="text-lg font-extrabold font-display text-white">
              {selectedBlock.label}
            </h3>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">{selectedBlock.subtitle}</p>

            <div className="grid grid-cols-2 gap-2.5 my-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/90 border border-white/10">
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Land Size</div>
                <div className="text-sm font-extrabold font-mono text-white mt-0.5">
                  {selectedBlock.sqm.toLocaleString()} sqm
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/90 border border-white/10">
                <div className="text-[10px] text-slate-400 uppercase font-semibold">
                  {selectedBlock.priceNgn ? 'Official Price' : 'Zone Type'}
                </div>
                <div className="text-sm font-extrabold font-mono text-emerald-400 mt-0.5">
                  {selectedBlock.priceNgn
                    ? `₦${selectedBlock.priceNgn.toLocaleString()}`
                    : 'Civic Buffer'}
                </div>
              </div>
            </div>

            {selectedBlock.kind !== 'GREEN' && (selectedBlock.prototypeImage || matchedPrototype?.image) ? (
              <motion.div
                key={selectedBlock.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-sky-500/30 bg-slate-900/90 overflow-hidden mb-4"
              >
                <div className="relative aspect-[16/9] bg-slate-950">
                  <img
                    src={selectedBlock.prototypeImage || matchedPrototype?.image}
                    alt={selectedBlock.subtitle}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
                  <div className="absolute top-2.5 left-2.5 bg-slate-950/80 border border-white/15 px-2 py-0.5 rounded text-[10px] font-bold text-sky-300 inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>Approved Prototype</span>
                  </div>
                  <div className="absolute bottom-2.5 left-3 right-3 text-white">
                    <div className="text-xs font-extrabold">{matchedPrototype?.shortLabel || selectedBlock.subtitle}</div>
                    <div className="text-[10px] text-slate-300">FCDA R of O · Flexible Payment Plan</div>
                  </div>
                </div>
                {matchedPlot && (
                  <div className="p-3 text-[11px] text-slate-300 space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Matched Plot:</span>
                      <strong className="font-mono text-white">Plot {matchedPlot.plotRef}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Dimensions:</span>
                      <strong className="font-mono text-white">{matchedPlot.dimensions}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Title Document:</span>
                      <strong className="text-emerald-400">FCDA R of O</strong>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-xs text-emerald-100 flex items-start gap-3 mb-4">
                <Trees className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white">Landscaped Green Buffer</div>
                  <p className="text-emerald-200/80 mt-0.5">
                    Dedicated open space preserving ventilation, estate serenity, and pedestrian circulation across Love Gate Estate.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2 pt-3 border-t border-white/10">
            {matchedPlot && selectedBlock.kind !== 'GREEN' ? (
              <button
                type="button"
                onClick={() => onInspectPlot(matchedPlot)}
                className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Building2 className="w-4 h-4" />
                <span>Inspect Plot {matchedPlot.plotRef} &amp; Reserve</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={onOpenOriginalMap}
              className="w-full py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Compare With Official Site Layout</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
