import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Estate, Plot } from '../../types';
import { usePlatform } from '../../context/PlatformContext';
import { getPlotPrototype, VELVET_VILLA_ASSETS } from '../../utils/plotPrototypes';
import { PropertyDocumentsModal } from './PropertyDocumentsModal';
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Bath,
  Car,
  Maximize2,
  Building2,
  MapPin,
  ShieldCheck,
  FileText,
  Calendar,
  Send,
  CheckCircle2,
  Calculator,
  TrendingUp,
  Printer,
  Share2,
  Layers,
  Sparkles,
  Compass,
  X,
  PlayCircle,
  Image as ImageIcon,
  Video,
} from 'lucide-react';

interface PlotDetailPageProps {
  estate: Estate;
  plot: Plot;
  onBackToEstate: () => void;
  onSelectPlot: (plot: Plot) => void;
}

export const PlotDetailPage: React.FC<PlotDetailPageProps> = ({
  estate,
  plot,
  onBackToEstate,
  onSelectPlot,
}) => {
  const { plots, submitMarketplaceEnquiry, scheduleViewingAppointment, showToast } = usePlatform();
  const prototype = useMemo(() => getPlotPrototype(plot), [plot]);

  const isVelvetVilla =
    estate.id === 'estate-velvet-villa' || estate.name.toLowerCase().includes('velvet villa');

  const [imgError, setImgError] = useState(false);
  const [mediaMode, setMediaMode] = useState<'RENDER' | 'VIDEO'>('RENDER');
  const [paymentMonths, setPaymentMonths] = useState<0 | 6 | 12 | 18 | 24>(18);
  const [docsOpen, setDocsOpen] = useState(false);
  const [actionModal, setActionModal] = useState<'RESERVE' | 'VIEWING' | null>(null);

  // Form states
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [preferredDate, setPreferredDate] = useState('2026-12-18');
  const [notes, setNotes] = useState('');

  // Reset image error when switching plots
  React.useEffect(() => {
    setImgError(false);
  }, [prototype.image]);

  React.useEffect(() => {
    if (!isVelvetVilla) setMediaMode('RENDER');
  }, [isVelvetVilla]);

  // Sibling plots in the SAME estate that share the EXACT SAME prototype
  const samePrototypePlots = useMemo(() => {
    return plots.filter(
      (p) =>
        p.estateId === estate.id &&
        p.id !== plot.id &&
        getPlotPrototype(p).id === prototype.id
    );
  }, [plots, estate.id, plot.id, prototype.id]);

  // Payment breakdown math
  const outrightDiscount = paymentMonths === 0 ? Math.round(plot.priceApproved * 0.05) : 0;
  const netPayable = plot.priceApproved - outrightDiscount;
  const deposit30 = paymentMonths === 0 ? netPayable : Math.round(netPayable * 0.3);
  const monthlyPayment =
    paymentMonths === 0 ? 0 : Math.round((netPayable - deposit30) / paymentMonths);

  // 3-Year Capital Appreciation Projection (Land Value)
  const annualRate = prototype.projectedAnnualAppreciationPct / 100;
  const projections = useMemo(() => {
    const y0 = plot.priceApproved;
    const y1 = Math.round(y0 * (1 + annualRate));
    const y2 = Math.round(y0 * Math.pow(1 + annualRate, 2));
    const y3 = Math.round(y0 * Math.pow(1 + annualRate, 3));
    return [
      { label: 'Today (2026)', value: y0, pct: 52 },
      { label: 'Year 1 (2027)', value: y1, pct: 66 },
      { label: 'Year 2 (2028)', value: y2, pct: 82 },
      { label: 'Year 3 (2029)', value: y3, pct: 100 },
    ];
  }, [plot.priceApproved, annualRate]);

  const threeYearGain = projections[3].value - projections[0].value;
  const completedVillaEstValue = Math.round(
    (plot.priceApproved + prototype.estimatedBuildCostNgn) * 1.28
  );

  const handleReserveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMarketplaceEnquiry({
      estateId: estate.id,
      fullName: buyerName,
      email: buyerEmail,
      phone: buyerPhone,
      budgetBand: `₦${netPayable.toLocaleString()} (${paymentMonths === 0 ? 'Outright' : `${paymentMonths}-Month Plan`})`,
      plotRefInterest: plot.plotRef,
      notes:
        notes ||
        `Plot reservation request for ${plot.plotRef} (${plot.sizeSqm} sqm · ${prototype.name}) at ${estate.name}.`,
    });
    setActionModal(null);
    setBuyerName('');
    setBuyerPhone('');
    setBuyerEmail('');
    setNotes('');
  };

  const handleViewingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    scheduleViewingAppointment({
      estateId: estate.id,
      leadName: buyerName,
      leadEmail: buyerEmail,
      leadPhone: buyerPhone,
      date: preferredDate,
      time: '11:00 AM',
      notes:
        notes ||
        `Site inspection request for Plot ${plot.plotRef} (${prototype.name}) at ${estate.name}.`,
    });
    setActionModal(null);
    setBuyerName('');
    setBuyerPhone('');
    setBuyerEmail('');
    setNotes('');
  };

  const handleShareDossier = () => {
    const shareText = `${estate.name} — Plot ${plot.plotRef} (${plot.sizeSqm} sqm, ${prototype.name}) · Approved Price: ₦${plot.priceApproved.toLocaleString()}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareText).catch(() => {});
    }
    showToast('success', 'Plot Dossier Copied', `Copied summary for Plot ${plot.plotRef} to clipboard.`);
  };

  const statusTone =
    plot.status === 'AVAILABLE'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : plot.status === 'RESERVED'
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-slate-100 text-slate-600 border-slate-200';

  return (
    <motion.div
      key={plot.id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-screen bg-slate-50 text-slate-900 pb-20"
    >
      {/* Top Contextual Breadcrumb & Presentation Action Bar */}
      <div className="bg-[#0b1526] text-white border-b border-slate-800 px-4 sm:px-8 lg:px-12 xl:px-16 py-4">
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <button
              type="button"
              onClick={onBackToEstate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-sky-600 text-white font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to {estate.name}</span>
            </button>
            <span className="text-slate-600">/</span>
            <span className="text-slate-300">{estate.district}, {estate.locationCity}</span>
            <span className="text-slate-600">/</span>
            <span className="font-mono font-bold text-sky-400">Plot {plot.plotRef}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShareDossier}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5 text-sky-400" />
              <span>Copy Dossier</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-sky-400" />
              <span>Print Fact Sheet</span>
            </button>
          </div>
        </div>
      </div>

      <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 pt-7 space-y-8">
        {/* 1. HERO SPLIT: ARCHITECTURAL PROTOTYPE SHOWCASE + LIVE PLOT ALLOCATION CARD */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
          {/* Left 7 Cols: Architectural Building Prototype Render & Video Walkthrough */}
          <div className="xl:col-span-7 bg-[#0b1526] rounded-2xl border border-slate-800 overflow-hidden flex flex-col justify-between shadow-sm">
            {isVelvetVilla && (
              <div className="px-4 py-2.5 bg-[#081121] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-sky-300 uppercase tracking-wider">
                  <Video className="w-3.5 h-3.5 text-sky-400" />
                  <span>Velvet Villa Prototype Media</span>
                </div>
                <div className="inline-flex items-center bg-slate-900 border border-slate-700/80 rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => setMediaMode('RENDER')}
                    className={`px-3 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      mediaMode === 'RENDER'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Architectural Render</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaMode('VIDEO')}
                    className={`px-3 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      mediaMode === 'VIDEO'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <PlayCircle className="w-3.5 h-3.5" />
                    <span>3D Video Walkthrough</span>
                  </button>
                </div>
              </div>
            )}

            {isVelvetVilla && mediaMode === 'VIDEO' ? (
              <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full bg-slate-950 flex items-center justify-center">
                <video
                  src={VELVET_VILLA_ASSETS.prototypeWalkthroughVideo}
                  poster={prototype.image}
                  controls
                  autoPlay
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-contain bg-slate-950"
                >
                  Your browser does not support embedded video playback.
                </video>
              </div>
            ) : (
              <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden bg-slate-900">
                {!imgError ? (
                  <img
                    src={prototype.image}
                    alt={`${prototype.name} architectural prototype for Plot ${plot.plotRef}`}
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-[#0d1f3a] to-sky-950 p-8 text-center">
                    <Building2 className="w-12 h-12 text-sky-400 mb-3" />
                    <div className="text-base font-bold text-white">{prototype.name}</div>
                    <div className="text-xs text-slate-300 mt-1">{prototype.buildingType}</div>
                  </div>
                )}

                {/* Subtle Bottom Gradient Scrim */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#070f1d] via-[#070f1d]/25 to-transparent pointer-events-none" />

                {/* Top Overlay Strip */}
                <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="bg-[#0b1526]/85 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-lg text-[11px] font-bold text-sky-300 inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                    <span>Approved Estate Building Prototype · {prototype.code}</span>
                  </div>
                  <div className="bg-[#0b1526]/85 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-lg text-[11px] font-mono text-white">
                    {prototype.sizeBandLabel}
                  </div>
                </div>

                {/* Bottom Caption + Quick Video Trigger */}
                <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-white">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-widest text-sky-300 mb-1">
                      Architectural Prototype Visualization · {estate.name}
                    </div>
                    <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold font-display tracking-tight leading-tight">
                      {prototype.name}
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-2xl">
                      {prototype.tagline}
                    </p>
                  </div>

                  {isVelvetVilla && (
                    <button
                      type="button"
                      onClick={() => setMediaMode('VIDEO')}
                      className="shrink-0 self-start sm:self-end px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-lg border border-sky-400/40 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <PlayCircle className="w-4 h-4" />
                      <span>Play Prototype Walkthrough</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Prototype Key Architectural Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800 bg-[#0d182b] text-white">
              <div className="p-4">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  <BedDouble className="w-3.5 h-3.5 text-sky-400" />
                  <span>{prototype.bedrooms > 0 ? 'Bedrooms' : 'Use Class'}</span>
                </div>
                <div className="text-base font-extrabold tabular-nums mt-1">
                  {prototype.bedrooms > 0 ? `${prototype.bedrooms} En-Suite` : 'Retail + Office'}
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  <Bath className="w-3.5 h-3.5 text-sky-400" />
                  <span>Bathrooms / WCs</span>
                </div>
                <div className="text-base font-extrabold tabular-nums mt-1">
                  {prototype.bathrooms} Units
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  <Car className="w-3.5 h-3.5 text-sky-400" />
                  <span>Parking Bays</span>
                </div>
                <div className="text-base font-extrabold tabular-nums mt-1">
                  {prototype.parkingBays} Vehicles
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  <Maximize2 className="w-3.5 h-3.5 text-sky-400" />
                  <span>Built-Up Area</span>
                </div>
                <div className="text-base font-extrabold tabular-nums mt-1">
                  {prototype.builtUpAreaSqm} sqm
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Live Plot Allocation & Instant Action Panel */}
          <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between">
            <div>
              {/* Plot Ref & Status Header */}
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-widest text-sky-600">
                    Cadastral Parcel Dossier
                  </div>
                  <div className="flex items-center gap-2.5 mt-1">
                    <h2 className="text-2xl sm:text-3xl font-black font-mono text-slate-900">
                      Plot {plot.plotRef}
                    </h2>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded border uppercase ${statusTone}`}
                    >
                      {plot.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>
                      {estate.name} · {estate.district}, {estate.locationCity}
                    </span>
                  </div>
                </div>
              </div>

              {/* Approved Pricing Panel */}
              <div className="my-5 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <span>Developer Approved Plot Price</span>
                  <span className="text-emerald-700">Fixed Schedule · Zero Hidden Fees</span>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 tabular-nums mt-1">
                  ₦{plot.priceApproved.toLocaleString()}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs mt-1.5">
                  <span className="font-semibold text-sky-700 tabular-nums">
                    30% Initial Deposit: ₦{Math.round(plot.priceApproved * 0.3).toLocaleString()}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-600 tabular-nums">
                    ₦{Math.round(plot.priceApproved / plot.sizeSqm).toLocaleString()} / sqm
                  </span>
                </div>
              </div>

              {/* Core Cadastral Spec Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs mb-5">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Land Area</div>
                  <div className="font-bold text-slate-900 text-sm tabular-nums mt-0.5">
                    {plot.sizeSqm} sqm
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Dimensions</div>
                  <div className="font-bold font-mono text-slate-900 text-sm mt-0.5">
                    {plot.dimensions}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Parcel Class</div>
                  <div className="font-bold text-slate-900 mt-0.5">{plot.category}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Building Approval</div>
                  <div className="font-bold font-mono text-emerald-700 mt-0.5 truncate" title={prototype.fcdaPlanApprovalRef}>
                    {prototype.fcdaPlanApprovalRef}
                  </div>
                </div>
              </div>

              {/* Uniform Estate Prototype Assurance Note */}
              <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200/80 text-xs text-sky-950 mb-5 flex items-start gap-2.5">
                <Compass className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-sky-900">Unified Estate Prototype Standard</strong>
                  <span className="text-sky-800/90 leading-relaxed">
                    Every {plot.sizeSqm} sqm {plot.category.includes('Commercial') ? 'commercial' : 'residential'} plot in {estate.name} adopts this identical <strong>{prototype.shortLabel}</strong> ({prototype.code}) to preserve estate architectural harmony and premium resale value.
                  </span>
                </div>
              </div>
            </div>

            {/* Primary CTAs */}
            <div className="space-y-2.5 pt-4 border-t border-slate-100">
              {plot.status === 'AVAILABLE' ? (
                <button
                  type="button"
                  onClick={() => setActionModal('RESERVE')}
                  className="w-full py-3.5 px-4 bg-[#0b1526] hover:bg-sky-600 text-white text-xs font-bold rounded-xl shadow transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Reserve Plot {plot.plotRef} Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <div className="w-full py-3 px-4 bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold rounded-xl text-center">
                  Plot {plot.plotRef} is currently {plot.status}. Select another available {prototype.shortLabel} plot below.
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setActionModal('VIEWING')}
                  className="py-2.5 px-3 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Book Site Inspection</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDocsOpen(true)}
                  className="py-2.5 px-3 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-sky-600" />
                  <span>Verify Title & TDP</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. ARCHITECTURAL PROTOTYPE FLOOR SCHEDULE & COMPLIANCE SPECS */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Floor-by-Floor Room Breakdown */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 mb-5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-sky-600">
                  Approved Floor Plan Blueprint
                </div>
                <h3 className="text-lg font-bold text-slate-900 font-display">
                  {prototype.name} — Spatial & Room Schedule
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500">
                {prototype.floors} · Max Coverage {prototype.maxGroundCoveragePct}%
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
              {prototype.floorSchedule.map((floor) => (
                <div
                  key={floor.level}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200/80"
                >
                  <div className="text-xs font-extrabold text-slate-900 mb-2.5 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-sky-600" />
                    <span>{floor.level}</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {floor.rooms.map((room) => (
                      <li key={room} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{room}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-100">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Key Architectural & Engineering Highlights
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
                {prototype.architecturalHighlights.map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-100"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: 3-Year Investment ROI & Capital Appreciation Simulator */}
          <div className="lg:col-span-5 bg-[#0b1526] text-white rounded-2xl border border-slate-800 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10 mb-5">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                    Real Estate Intelligence Forecast
                  </div>
                  <h3 className="text-lg font-bold font-display flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                    <span>3-Year Land & Built-Prototype ROI</span>
                  </h3>
                </div>
                <span className="text-xs font-bold text-emerald-400 font-mono">
                  +{prototype.projectedAnnualAppreciationPct}% / yr
                </span>
              </div>

              {/* Visual Bar Appreciation Chart */}
              <div className="space-y-3.5 mb-6">
                {projections.map((item, idx) => (
                  <div key={item.label}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-300 font-medium">{item.label}</span>
                      <span className="font-bold font-mono tabular-nums text-white">
                        ₦{item.value.toLocaleString()}
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${item.pct}%` }}
                        transition={{ duration: 0.6, delay: idx * 0.1 }}
                        className={`h-full rounded-full ${
                          idx === 3
                            ? 'bg-gradient-to-r from-sky-500 to-emerald-400'
                            : 'bg-sky-500/80'
                        }`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Investor Summary Numbers */}
              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-400 font-semibold">
                    Projected 3-Yr Land Gain
                  </div>
                  <div className="text-lg font-extrabold text-emerald-400 tabular-nums mt-0.5">
                    +₦{threeYearGain.toLocaleString()}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-400 font-semibold">
                    Est. Annual Rental Yield
                  </div>
                  <div className="text-lg font-extrabold text-sky-400 tabular-nums mt-0.5">
                    ₦{(prototype.estimatedAnnualRentNgn / 1000000).toFixed(1)}M / yr
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Est. Turnkey Construction Cost:</span>
                  <strong className="tabular-nums text-white">
                    ₦{prototype.estimatedBuildCostNgn.toLocaleString()}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Completed Prototype Market Value:</span>
                  <strong className="tabular-nums text-emerald-400">
                    ~₦{completedVillaEstValue.toLocaleString()}
                  </strong>
                </div>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-white/10 text-[11px] text-slate-400">
              Projections benchmarked against {estate.district} corridor appreciation and verified {estate.locationCity} gated-estate rental comparables.
            </div>
          </div>
        </section>

        {/* 3. INTERACTIVE PLOT PAYMENT CALCULATOR */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-5">
            <div className="flex items-center gap-2">
              <Calculator className="w-5 h-5 text-sky-600" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-sky-600">
                  Flexible Developer Schedule
                </div>
                <h3 className="text-base font-bold text-slate-900 font-display">
                  Payment Plan Breakdown for Plot {plot.plotRef} ({plot.sizeSqm} sqm)
                </h3>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { m: 0 as const, label: 'Outright (5% Off)' },
                { m: 6 as const, label: '6 Months' },
                { m: 12 as const, label: '12 Months' },
                { m: 18 as const, label: '18 Months' },
                { m: 24 as const, label: '24 Months' },
              ].map((opt) => (
                <button
                  key={opt.m}
                  type="button"
                  onClick={() => setPaymentMonths(opt.m)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    paymentMonths === opt.m
                      ? 'bg-[#0b1526] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {paymentMonths === 0 ? 'Net Outright Payment' : '30% Allocation Deposit'}
              </div>
              <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
                ₦{deposit30.toLocaleString()}
              </div>
              <div className="text-xs text-emerald-700 font-semibold mt-1">
                {paymentMonths === 0
                  ? `Instant ₦${outrightDiscount.toLocaleString()} Cash Discount`
                  : 'Secures Allocation Letter Immediately'}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {paymentMonths === 0 ? 'Balance After Payment' : `Monthly Installment (${paymentMonths} Mos)`}
              </div>
              <div className="text-2xl font-extrabold text-sky-700 tabular-nums mt-1">
                ₦{monthlyPayment.toLocaleString()}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {paymentMonths === 0 ? 'Fast-Track Deed of Assignment' : 'Zero Compound Interest'}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Total Net Payable
              </div>
              <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
                ₦{netPayable.toLocaleString()}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Verified by Finance Officer Desk
              </div>
            </div>
          </div>
        </section>

        {/* 4. OTHER PLOTS IN THIS ESTATE WITH THE EXACT SAME PROTOTYPE */}
        {samePrototypePlots.length > 0 && (
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 mb-5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-sky-600">
                  Same Architectural Prototype · {prototype.code}
                </div>
                <h3 className="text-base font-bold text-slate-900 font-display">
                  Other {estate.name} Plots Using This Exact {prototype.shortLabel}
                </h3>
              </div>
              <span className="text-xs text-slate-500">
                Click any plot to compare pricing & availability
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {samePrototypePlots.map((sib) => {
                const sibBadge =
                  sib.status === 'AVAILABLE'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : sib.status === 'RESERVED'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200';
                return (
                  <button
                    key={sib.id}
                    type="button"
                    onClick={() => {
                      onSelectPlot(sib);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-left p-4 rounded-xl border border-slate-200 hover:border-sky-400 hover:shadow-sm bg-slate-50/70 hover:bg-white transition-all cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-mono text-xs font-extrabold text-slate-900">
                          Plot {sib.plotRef}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${sibBadge}`}
                        >
                          {sib.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600">
                        {sib.sizeSqm} sqm · {sib.dimensions}
                      </div>
                      <div className="text-base font-extrabold text-slate-900 tabular-nums mt-1">
                        ₦{sib.priceApproved.toLocaleString()}
                      </div>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-200/70 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 truncate">{sib.category}</span>
                      <span className="text-sky-600 font-bold whitespace-nowrap">Inspect →</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Reserve / Inspection Modal */}
      <AnimatePresence>
        {actionModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative text-xs"
            >
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="absolute right-4 top-4 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="mb-4">
                <div className="text-[10px] font-bold uppercase tracking-widest text-sky-600">
                  Plot {plot.plotRef} · {prototype.shortLabel}
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {actionModal === 'RESERVE'
                    ? `Reserve Plot ${plot.plotRef}`
                    : `Book Site Inspection for ${plot.plotRef}`}
                </h3>
                <p className="text-slate-500 mt-0.5">
                  {estate.name} · Approved Price ₦{plot.priceApproved.toLocaleString()}
                </p>
              </div>

              <form
                onSubmit={actionModal === 'RESERVE' ? handleReserveSubmit : handleViewingSubmit}
                className="space-y-3"
              >
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="e.g. Engr. Musa Abdullahi"
                    className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phone *</label>
                    <input
                      type="tel"
                      required
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      placeholder="+234 800 000 0000"
                      className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Email *</label>
                    <input
                      type="email"
                      required
                      value={buyerEmail}
                      onChange={(e) => setBuyerEmail(e.target.value)}
                      placeholder="buyer@example.com"
                      className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                </div>

                {actionModal === 'VIEWING' && (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Preferred Inspection Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Notes (Optional)</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Preferred payment plan or questions about the prototype..."
                    className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setActionModal(null)}
                    className="px-4 py-2 text-slate-600 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg cursor-pointer"
                  >
                    {actionModal === 'RESERVE' ? 'Submit Reservation' : 'Confirm Inspection'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Statutory Document Vault */}
      <PropertyDocumentsModal
        isOpen={docsOpen}
        onClose={() => setDocsOpen(false)}
        estate={estate}
        selectedPlot={plot}
      />
    </motion.div>
  );
};
