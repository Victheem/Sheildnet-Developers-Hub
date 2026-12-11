import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Estate, Plot } from '../../types';
import { getPlotPrototype, VELVET_VILLA_ASSETS } from '../../utils/plotPrototypes';
import {
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Box,
  Map as MapIcon,
  ArrowRight,
  Compass,
  Layers,
  Eye,
  Building2,
  Maximize2,
  Sparkles,
} from 'lucide-react';

interface VelvetVilla3DLayoutProps {
  estate: Estate;
  estatePlots: Plot[];
  onInspectPlot: (plot: Plot) => void;
  onOpenOriginalMap: () => void;
}

type ZoneFilter = 'ALL' | '500' | '350' | '250' | 'FACILITY';

interface ParcelBlock {
  id: string;
  label: string;
  kind: '500' | '350' | '250' | 'REC' | 'PLAZA' | 'SCHOOL' | 'CLINIC' | 'GREEN';
  x: number; // % from left (0-100)
  y: number; // % from top (0-100)
  w: number; // % width
  h: number; // % height
  extrudePx: number; // 3D height proportional to land size / landmark prominence
  sqm: number;
  priceNgn?: number;
  plotRefHint?: string;
  subtitle: string;
}

// Faithful 3D spatial translation of the attached colour-coded Velvet Villa cadastral layout:
// - Terracotta Orange (Left/North/South outer rings) -> 500 SQM Fully Detached Duplex Land (₦14M)
// - Golden Yellow (Center-Right & Lower-Center strips) -> 350 SQM Semi-Detached Duplex Land (₦9.8M)
// - Warm Coral / Peach (Far-Right & Mid-East columns) -> 250 SQM Terrace Duplex Land (₦7M)
// - Emerald Green (Central Park & Pockets) -> Recreation Centre / Children's Playground
// - Slate Blue (Central Hub) -> Shopping Plaza
// - Rose Pink (Central Hub) -> Nursery / Primary School
// - Lime / Navy (Lower Center) -> Estate Clinic & Public Institution
const LAYOUT_PARCELS: ParcelBlock[] = [
  // === TOP BAND: 500 SQM Terracotta North Crescent ===
  { id: 'b-n1', label: 'VV-A01', kind: '500', x: 5, y: 4, w: 17, h: 9, extrudePx: 34, sqm: 500, priceNgn: 14000000, plotRefHint: 'VV-A01', subtitle: '500 sqm Fully Detached · North Crescent' },
  { id: 'b-n2', label: 'VV-A02', kind: '500', x: 25, y: 4, w: 18, h: 9, extrudePx: 34, sqm: 500, priceNgn: 14000000, plotRefHint: 'VV-A02', subtitle: '500 sqm Fully Detached · Corner Parcel' },
  { id: 'b-n3', label: 'VV-A03', kind: '500', x: 47, y: 5, w: 20, h: 8, extrudePx: 34, sqm: 500, priceNgn: 14000000, plotRefHint: 'VV-A03', subtitle: '500 sqm Fully Detached · Boulevard Front' },
  { id: 'b-n4', label: 'VV-A04', kind: '500', x: 70, y: 5, w: 22, h: 8, extrudePx: 34, sqm: 500, priceNgn: 14000000, plotRefHint: 'VV-A04', subtitle: '500 sqm Fully Detached · East Gate Wing' },

  // === UPPER-LEFT TERRACOTTA WING (500 SQM) ===
  { id: 'b-ul1', label: 'FD-05', kind: '500', x: 5, y: 16, w: 13, h: 19, extrudePx: 34, sqm: 500, priceNgn: 14000000, plotRefHint: 'VV-A01', subtitle: '500 sqm Fully Detached · West Avenue' },
  { id: 'b-ul2', label: 'FD-06', kind: '500', x: 21, y: 16, w: 11, h: 14, extrudePx: 34, sqm: 500, priceNgn: 14000000, plotRefHint: 'VV-A02', subtitle: '500 sqm Fully Detached · Park Close' },
  { id: 'b-ul3', label: 'PUB / GREEN', kind: 'GREEN', x: 35, y: 16, w: 9, h: 12, extrudePx: 14, sqm: 1200, subtitle: 'Public Institution & North Pocket Park' },
  { id: 'b-ul4', label: 'FD-07', kind: '500', x: 21, y: 33, w: 23, h: 8, extrudePx: 34, sqm: 500, priceNgn: 14000000, plotRefHint: 'VV-A05', subtitle: '500 sqm Fully Detached · Curved Crescent' },

  // === UPPER-CENTER-RIGHT GOLDEN YELLOW STRIPS (350 SQM) ===
  { id: 'b-y1', label: 'VV-B01', kind: '350', x: 50, y: 16, w: 12, h: 16, extrudePx: 25, sqm: 350, priceNgn: 9800000, plotRefHint: 'VV-B01', subtitle: '350 sqm Semi-Detached · Golden Row A' },
  { id: 'b-y2', label: 'VV-B02', kind: '350', x: 50, y: 34, w: 12, h: 14, extrudePx: 25, sqm: 350, priceNgn: 9800000, plotRefHint: 'VV-B02', subtitle: '350 sqm Semi-Detached · Plaza Facing' },
  { id: 'b-y3', label: 'VV-B03', kind: '350', x: 65, y: 16, w: 12, h: 16, extrudePx: 25, sqm: 350, priceNgn: 9800000, plotRefHint: 'VV-B03', subtitle: '350 sqm Semi-Detached · Golden Row B' },
  { id: 'b-y4', label: 'VV-B04', kind: '350', x: 65, y: 34, w: 12, h: 14, extrudePx: 25, sqm: 350, priceNgn: 9800000, plotRefHint: 'VV-B04', subtitle: '350 sqm Semi-Detached · Central Access' },

  // === FAR-RIGHT CORAL / LIGHT ORANGE COLUMN (250 SQM) ===
  { id: 'b-c1', label: 'VV-C01', kind: '250', x: 81, y: 16, w: 13, h: 15, extrudePx: 17, sqm: 250, priceNgn: 7000000, plotRefHint: 'VV-C01', subtitle: '250 sqm Terrace Duplex · East Strip 1' },
  { id: 'b-c2', label: 'VV-C02', kind: '250', x: 81, y: 33, w: 13, h: 15, extrudePx: 17, sqm: 250, priceNgn: 7000000, plotRefHint: 'VV-C02', subtitle: '250 sqm Terrace Duplex · East Strip 2' },

  // === CENTRAL CIVIC CORE (EXACT MATCH TO ATTACHED COLOURED LAYOUT) ===
  { id: 'b-rec', label: 'RECREATION & PLAYGROUND', kind: 'REC', x: 24, y: 44, w: 22, h: 11, extrudePx: 12, sqm: 4200, subtitle: 'Recreation Centre, Sports & Children’s Playground' },
  { id: 'b-sch', label: 'NURSERY / PRIMARY SCHOOL', kind: 'SCHOOL', x: 8, y: 44, w: 14, h: 15, extrudePx: 28, sqm: 3600, subtitle: 'Approved Estate Nursery & Primary School Zone' },
  { id: 'b-plz', label: 'SHOPPING PLAZA', kind: 'PLAZA', x: 24, y: 56, w: 22, h: 11, extrudePx: 38, sqm: 4800, subtitle: 'Central Estate Shopping Plaza & Retail Mall' },

  // === MID-EAST CORAL BLOCKS (250 SQM) ===
  { id: 'b-c3', label: 'VV-C03', kind: '250', x: 50, y: 52, w: 19, h: 9, extrudePx: 17, sqm: 250, priceNgn: 7000000, plotRefHint: 'VV-C03', subtitle: '250 sqm Terrace Duplex · Plaza Walk' },
  { id: 'b-c4', label: 'VV-C04', kind: '250', x: 71, y: 52, w: 23, h: 9, extrudePx: 17, sqm: 250, priceNgn: 7000000, plotRefHint: 'VV-C04', subtitle: '250 sqm Terrace Duplex · Roundabout View' },

  // === LOWER-CENTER GOLDEN YELLOW BANDS (350 SQM) ===
  { id: 'b-y5', label: 'SD-05', kind: '350', x: 32, y: 65, w: 28, h: 8, extrudePx: 25, sqm: 350, priceNgn: 9800000, plotRefHint: 'VV-B01', subtitle: '350 sqm Semi-Detached · Boulevard South' },
  { id: 'b-y6', label: 'SD-06', kind: '350', x: 63, y: 65, w: 14, h: 18, extrudePx: 25, sqm: 350, priceNgn: 9800000, plotRefHint: 'VV-B02', subtitle: '350 sqm Semi-Detached · Clinic Avenue' },
  { id: 'b-y7', label: 'SD-07', kind: '350', x: 32, y: 76, w: 13, h: 11, extrudePx: 25, sqm: 350, priceNgn: 9800000, plotRefHint: 'VV-B03', subtitle: '350 sqm Semi-Detached · Inner Court' },

  // === ESTATE CLINIC & GREEN AREA (EXACT MATCH TO LOWER CENTER OF LAYOUT) ===
  { id: 'b-cln', label: 'ESTATE CLINIC', kind: 'CLINIC', x: 47, y: 76, w: 13, h: 11, extrudePx: 26, sqm: 2100, subtitle: 'Medical Clinic & Emergency Health Centre' },

  // === LOWER-LEFT TERRACOTTA WING (500 SQM) ===
  { id: 'b-ll1', label: 'FD-08', kind: '500', x: 5, y: 63, w: 11, h: 24, extrudePx: 34, sqm: 500, priceNgn: 14000000, plotRefHint: 'VV-A03', subtitle: '500 sqm Fully Detached · South-West Wing' },
  { id: 'b-ll2', label: 'FD-09', kind: '500', x: 18, y: 63, w: 11, h: 24, extrudePx: 34, sqm: 500, priceNgn: 14000000, plotRefHint: 'VV-A04', subtitle: '500 sqm Fully Detached · School Close' },

  // === LOWER-RIGHT CORAL COLUMN (250 SQM) ===
  { id: 'b-c5', label: 'TD-05', kind: '250', x: 80, y: 65, w: 14, h: 22, extrudePx: 17, sqm: 250, priceNgn: 7000000, plotRefHint: 'VV-C01', subtitle: '250 sqm Terrace Duplex · East Boulevard' },

  // === SOUTHERN PERIMETER STRIP (250 / 500 SQM MIX) ===
  { id: 'b-s1', label: 'FD-10', kind: '500', x: 5, y: 90, w: 28, h: 7, extrudePx: 34, sqm: 500, priceNgn: 14000000, plotRefHint: 'VV-A05', subtitle: '500 sqm Fully Detached · South Perimeter' },
  { id: 'b-s2', label: 'TD-06', kind: '250', x: 36, y: 90, w: 30, h: 7, extrudePx: 17, sqm: 250, priceNgn: 7000000, plotRefHint: 'VV-C02', subtitle: '250 sqm Terrace Duplex · South Gate Row' },
  { id: 'b-s3', label: 'TD-07', kind: '250', x: 69, y: 90, w: 25, h: 7, extrudePx: 17, sqm: 250, priceNgn: 7000000, plotRefHint: 'VV-C03', subtitle: '250 sqm Terrace Duplex · Exit Gate Wing' },
];

const PARCEL_PALETTE: Record<
  ParcelBlock['kind'],
  { top: string; front: string; side: string; border: string; text: string; badge: string }
> = {
  '500': {
    top: '#d95b30',
    front: '#a73c18',
    side: '#862e11',
    border: '#f0825b',
    text: '#ffffff',
    badge: '500 SQM · ₦14M',
  },
  '350': {
    top: '#d4a624',
    front: '#a47d11',
    side: '#82620a',
    border: '#f0cc5e',
    text: '#1f1600',
    badge: '350 SQM · ₦9.8M',
  },
  '250': {
    top: '#e38352',
    front: '#b55d30',
    side: '#914620',
    border: '#f5aa82',
    text: '#ffffff',
    badge: '250 SQM · ₦7M',
  },
  REC: {
    top: '#2ea84f',
    front: '#1e7b37',
    side: '#155e28',
    border: '#6be088',
    text: '#ffffff',
    badge: 'Recreation Park',
  },
  PLAZA: {
    top: '#5d7fb5',
    front: '#3e5c8c',
    side: '#2e466e',
    border: '#9bb8e8',
    text: '#ffffff',
    badge: 'Shopping Plaza',
  },
  SCHOOL: {
    top: '#d67e88',
    front: '#a6545e',
    side: '#823d46',
    border: '#f0b1b8',
    text: '#ffffff',
    badge: 'Nursery / Primary',
  },
  CLINIC: {
    top: '#9bc938',
    front: '#729921',
    side: '#567515',
    border: '#c7eb78',
    text: '#152202',
    badge: 'Estate Clinic',
  },
  GREEN: {
    top: '#259446',
    front: '#196e32',
    side: '#115224',
    border: '#5dd480',
    text: '#ffffff',
    badge: 'Green Area',
  },
};

export const VelvetVilla3DLayout: React.FC<VelvetVilla3DLayoutProps> = ({
  estate,
  estatePlots,
  onInspectPlot,
  onOpenOriginalMap,
}) => {
  const [viewMode, setViewMode] = useState<'3D' | '2D'>('3D');
  const [tiltDeg, setTiltDeg] = useState(52);
  const [rotateDeg, setRotateDeg] = useState(-28);
  const [zoom, setZoom] = useState(1);
  const [zoneFilter, setZoneFilter] = useState<ZoneFilter>('ALL');
  const [selectedBlock, setSelectedBlock] = useState<ParcelBlock>(LAYOUT_PARCELS[0]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Map a selected 3D residential parcel to a real Estate Plot of matching size so user can open full PlotDetailPage
  const matchedPlot = useMemo<Plot | null>(() => {
    if (!['500', '350', '250'].includes(selectedBlock.kind)) return null;
    const targetSqm = Number(selectedBlock.kind);
    if (selectedBlock.plotRefHint) {
      const exact = estatePlots.find((p) => p.plotRef === selectedBlock.plotRefHint);
      if (exact) return exact;
    }
    return (
      estatePlots.find((p) => p.sizeSqm === targetSqm && p.status === 'AVAILABLE') ||
      estatePlots.find((p) => p.sizeSqm === targetSqm) ||
      estatePlots[0] ||
      null
    );
  }, [selectedBlock, estatePlots]);

  const matchedPrototype = useMemo(
    () => (matchedPlot ? getPlotPrototype(matchedPlot) : null),
    [matchedPlot]
  );

  const isBlockHighlighted = (block: ParcelBlock) => {
    if (zoneFilter === 'ALL') return true;
    if (zoneFilter === 'FACILITY') {
      return ['REC', 'PLAZA', 'SCHOOL', 'CLINIC', 'GREEN'].includes(block.kind);
    }
    return block.kind === zoneFilter;
  };

  const resetCamera = () => {
    setViewMode('3D');
    setTiltDeg(52);
    setRotateDeg(-28);
    setZoom(1);
    setZoneFilter('ALL');
  };

  return (
    <section
      id="velvet-3d-land-layout"
      className="bg-[#081224] text-white rounded-2xl border border-slate-800 shadow-lg overflow-hidden scroll-mt-28"
    >
      {/* Top 3D Control Header */}
      <div className="p-5 sm:p-6 border-b border-white/10 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-sky-400">
            <Box className="w-3.5 h-3.5" />
            <span>Interactive 3D Cadastral Land-Size Model</span>
            <span>·</span>
            <span>Converted From Official Velvet Villa Coloured Layout</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold font-display tracking-tight mt-1">
            Velvet Villa 3D Land-Size Masterplan Explorer
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Every coloured parcel from the Velvet Villa subdivision map is extruded in 3D proportionally to its land size (500 sqm · 350 sqm · 250 sqm) and civic facilities. Rotate, tilt, filter by size, and click any 3D block to inspect its prototype and reserve.
          </p>
        </div>

        {/* Camera Controls Toolbar */}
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
              <span>3D Land Size</span>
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
            <span>Original Survey Map</span>
          </button>
        </div>
      </div>

      {/* Land-Size Filter & Colour Legend Bar */}
      <div className="px-5 sm:px-6 py-3 bg-[#0c1a32] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'ALL' as const, label: 'All Zones', swatch: 'bg-sky-500' },
            { id: '500' as const, label: '500 sqm Fully Detached (₦14M)', swatch: 'bg-[#d95b30]' },
            { id: '350' as const, label: '350 sqm Semi-Detached (₦9.8M)', swatch: 'bg-[#d4a624]' },
            { id: '250' as const, label: '250 sqm Terrace Duplex (₦7M)', swatch: 'bg-[#e38352]' },
            { id: 'FACILITY' as const, label: 'Plaza, School, Park & Clinic', swatch: 'bg-[#2ea84f]' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setZoneFilter(item.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-2 border transition-colors cursor-pointer ${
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

      {/* Main Split: 3D Interactive Stage (Left 8 cols) + Live Selected Land Inspector (Right 4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12">
        {/* Left: 3D Extruded Land Stage */}
        <div className="xl:col-span-8 relative min-h-[470px] sm:min-h-[540px] bg-gradient-to-b from-[#071021] via-[#0c1d38] to-[#081224] overflow-hidden flex items-center justify-center p-4 sm:p-8 select-none">
          {/* Subtle Engineering Grid Background */}
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(56,189,248,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.18) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />

          {/* Compass & Scale Tag */}
          <div className="absolute top-4 left-4 z-10 bg-slate-950/80 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-lg text-[11px] text-slate-200 flex items-center gap-2">
            <Compass className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-mono">30 HECTARES · APO GUDE, ABUJA</span>
          </div>

          <div className="absolute bottom-4 left-4 z-10 bg-slate-950/80 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-lg text-[10px] text-slate-300">
            Height Scale: Tallest = 500 sqm · Medium = 350 sqm · Compact = 250 sqm · Click any block to inspect
          </div>

          {/* 3D Isometric Estate Base Slab */}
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
                background: '#cbd5e1', // Light grey estate road network exactly like the attached coloured layout
                boxShadow:
                  viewMode === '3D'
                    ? '0 45px 80px rgba(0,0,0,0.72), 0 14px 0 #64748b, 0 16px 0 #475569'
                    : '0 20px 50px rgba(0,0,0,0.45)',
                border: '3px solid #94a3b8',
              }}
            >
              {/* Road Centerlines & Roundabout Indicator */}
              <div
                className="absolute rounded-full border-2 border-slate-500 bg-emerald-500/80 pointer-events-none"
                style={{
                  left: '77.5%',
                  top: '61.5%',
                  width: '18px',
                  height: '18px',
                  transform: 'translate(-50%, -50%) translateZ(2px)',
                }}
                title="Estate Central Roundabout"
              />

              {/* Extruded 3D Land Parcels */}
              {LAYOUT_PARCELS.map((block) => {
                const pal = PARCEL_PALETTE[block.kind];
                const isSelected = selectedBlock.id === block.id;
                const isHovered = hoveredId === block.id;
                const highlighted = isBlockHighlighted(block);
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
                    {/* Top Face of 3D Land Block */}
                    <div
                      className="w-full h-full rounded-[4px] flex flex-col items-center justify-center p-1 text-center relative overflow-hidden"
                      style={{
                        backgroundColor: pal.top,
                        border: isSelected
                          ? '2px solid #38bdf8'
                          : `1px solid ${pal.border}`,
                        boxShadow: isSelected
                          ? '0 0 0 2px rgba(56,189,248,0.55), inset 0 1px 0 rgba(255,255,255,0.35)'
                          : 'inset 0 1px 0 rgba(255,255,255,0.28)',
                        color: pal.text,
                      }}
                    >
                      {/* Subtle Plot Subdivision Grid Lines inside Residential Blocks */}
                      {['500', '350', '250'].includes(block.kind) && (
                        <div
                          className="absolute inset-0 opacity-25 pointer-events-none"
                          style={{
                            backgroundImage:
                              'linear-gradient(to right, rgba(0,0,0,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.45) 1px, transparent 1px)',
                            backgroundSize: '33% 50%',
                          }}
                        />
                      )}
                      <span className="relative z-10 font-mono font-extrabold text-[8px] sm:text-[9px] leading-tight tracking-tight drop-shadow-xs">
                        {block.label}
                      </span>
                      {['500', '350', '250'].includes(block.kind) && (
                        <span className="relative z-10 text-[7px] sm:text-[8px] font-bold opacity-95 leading-none mt-0.5">
                          {block.sqm}m²
                        </span>
                      )}
                    </div>

                    {/* Front Extruded 3D Wall */}
                    {viewMode === '3D' && (
                      <div
                        className="pointer-events-none"
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          bottom: 0,
                          height: `${heightPx}px`,
                          backgroundColor: pal.front,
                          transformOrigin: 'bottom center',
                          transform: 'rotateX(-90deg)',
                          borderBottom: '1px solid rgba(0,0,0,0.35)',
                        }}
                      />
                    )}

                    {/* Right Extruded 3D Wall */}
                    {viewMode === '3D' && (
                      <div
                        className="pointer-events-none"
                        style={{
                          position: 'absolute',
                          top: 0,
                          bottom: 0,
                          right: 0,
                          width: `${heightPx}px`,
                          backgroundColor: pal.side,
                          transformOrigin: 'center right',
                          transform: 'rotateY(90deg)',
                          borderRight: '1px solid rgba(0,0,0,0.35)',
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Live Selected 3D Parcel & Prototype Inspector */}
        <div className="xl:col-span-4 bg-[#0d182b] border-t xl:border-t-0 xl:border-l border-white/10 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10 mb-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                  Selected 3D Land Zone
                </div>
                <h3 className="text-lg font-extrabold text-white font-display mt-0.5">
                  {selectedBlock.label}
                </h3>
              </div>
              <span
                className="text-[10px] font-extrabold px-2.5 py-1 rounded uppercase border border-white/15"
                style={{
                  backgroundColor: PARCEL_PALETTE[selectedBlock.kind].top,
                  color: PARCEL_PALETTE[selectedBlock.kind].text,
                }}
              >
                {PARCEL_PALETTE[selectedBlock.kind].badge}
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              {selectedBlock.subtitle}
            </p>

            {/* Land Size Visual Proportion Stats */}
            <div className="grid grid-cols-2 gap-3 mb-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-[10px] uppercase text-slate-400 font-semibold">Land Area</div>
                <div className="text-lg font-extrabold text-white tabular-nums mt-0.5">
                  {selectedBlock.sqm.toLocaleString()} sqm
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-[10px] uppercase text-slate-400 font-semibold">
                  {selectedBlock.priceNgn ? 'Approved Price' : 'Zone Classification'}
                </div>
                <div className="text-lg font-extrabold text-sky-400 tabular-nums mt-0.5">
                  {selectedBlock.priceNgn
                    ? `₦${(selectedBlock.priceNgn / 1000000).toFixed(1)}M`
                    : 'Civic Amenity'}
                </div>
              </div>
            </div>

            {/* Extracted Velvet Villa Flyer Prototype Preview (when residential block selected) */}
            {matchedPlot && matchedPrototype ? (
              <motion.div
                key={matchedPrototype.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-sky-500/30 bg-slate-900/90 overflow-hidden mb-4"
              >
                <div className="relative aspect-[16/9] bg-slate-950">
                  <img
                    src={matchedPrototype.image}
                    alt={matchedPrototype.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
                  <div className="absolute top-2.5 left-2.5 bg-slate-950/80 border border-white/15 px-2 py-0.5 rounded text-[10px] font-bold text-sky-300 inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>Velvet Villa Flyer Prototype</span>
                  </div>
                  <div className="absolute bottom-2.5 left-3 right-3 text-white">
                    <div className="text-xs font-extrabold">{matchedPrototype.shortLabel}</div>
                    <div className="text-[10px] text-slate-300">
                      {matchedPrototype.bedrooms} Beds · {matchedPrototype.bathrooms} Baths · {matchedPrototype.builtUpAreaSqm} sqm Built-Up
                    </div>
                  </div>
                </div>
                <div className="p-3 text-[11px] text-slate-300 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Matched Live Plot:</span>
                    <strong className="font-mono text-white">Plot {matchedPlot.plotRef}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Dimensions:</span>
                    <strong className="font-mono text-white">{matchedPlot.dimensions}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">30% Initial Deposit:</span>
                    <strong className="text-emerald-400 tabular-nums">
                      ₦{Math.round(matchedPlot.priceApproved * 0.3).toLocaleString()}
                    </strong>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-slate-900/90 p-4 mb-4 text-xs text-slate-300 space-y-2">
                <div className="flex items-center gap-2 font-bold text-white">
                  <Building2 className="w-4 h-4 text-emerald-400" />
                  <span>Master-Planned Estate Community Facility</span>
                </div>
                <p className="leading-relaxed text-slate-400">
                  Dedicated non-residential civic infrastructure zone inside {estate.name}, designed to elevate livability, family convenience, and long-term property appreciation for all plot owners.
                </p>
              </div>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="space-y-2 pt-3 border-t border-white/10">
            {matchedPlot ? (
              <button
                type="button"
                onClick={() => onInspectPlot(matchedPlot)}
                className="w-full py-3 px-4 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl shadow transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>Inspect Full Plot & Prototype Details</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSelectedBlock(LAYOUT_PARCELS[0])}
                className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                Jump to 500 sqm Residential Plot
              </button>
            )}

            <button
              type="button"
              onClick={onOpenOriginalMap}
              className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 text-[11px] font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 text-sky-400" />
              <span>View Full-Screen Original Coloured Layout</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
