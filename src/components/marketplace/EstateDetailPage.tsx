import React, { useEffect, useMemo, useState } from 'react';
import { usePlatform } from '../../context/PlatformContext';
import { EstateDocument, Plot } from '../../types';
import { getDocumentsForScope } from '../../utils/estateDocuments';
import { getPlotPrototype, VELVET_VILLA_ASSETS, LOVE_GATE_ASSETS } from '../../utils/plotPrototypes';
import { PropertyDocumentsModal } from './PropertyDocumentsModal';
import { PlotDetailPage } from './PlotDetailPage';
import { VelvetVilla3DLayout } from './VelvetVilla3DLayout';
import { LoveGate3DLayout } from './LoveGate3DLayout';
import { AdminMediaShowcase } from './AdminMediaShowcase';
import {
  MapPin,
  CheckCircle2,
  Calendar,
  ArrowLeft,
  ArrowRight,
  Building2,
  ShieldCheck,
  FileText,
  Send,
  Compass,
  Filter,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  User,
  Calculator,
  HardHat,
  Landmark,
  BadgeCheck,
  Clock,
  X,
  LogIn,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Images,
  Sparkles,
  PlayCircle,
  Video,
  ExternalLink,
  Award,
  Globe,
  Briefcase,
} from 'lucide-react';

interface EstateDetailPageProps {
  estateId: string;
  onBack: () => void;
  onSelectPlotForEnquiry: (plot: Plot) => void;
  onEstateSignIn?: (estateId: string) => void;
}

export const EstateDetailPage: React.FC<EstateDetailPageProps> = ({
  estateId,
  onBack,
  onSelectPlotForEnquiry,
  onEstateSignIn,
}) => {
  const {
    estates,
    plots,
    developers,
    submitMarketplaceEnquiry,
    scheduleViewingAppointment,
  } = usePlatform();

  const estate = estates.find((e) => e.id === estateId) || estates[0];
  const developer = developers.find((d) => d.id === estate.developerId);
  const estatePlots = useMemo(
    () => plots.filter((p) => p.estateId === estate.id),
    [plots, estate.id]
  );
  const estateDocs = useMemo(() => getDocumentsForScope(estate, null), [estate]);

  // Live plot counts
  const availablePlotsList = useMemo(
    () => estatePlots.filter((p) => p.status === 'AVAILABLE'),
    [estatePlots]
  );
  const reservedPlotsList = useMemo(
    () => estatePlots.filter((p) => p.status === 'RESERVED'),
    [estatePlots]
  );
  const soldPlotsList = useMemo(
    () => estatePlots.filter((p) => p.status === 'SOLD'),
    [estatePlots]
  );
  const takenPlotsCount = reservedPlotsList.length + soldPlotsList.length;

  // Infrastructure overall progress
  const avgInfraProgress = useMemo(() => {
    if (!estate.infrastructure.length) return 0;
    const sum = estate.infrastructure.reduce((acc, item) => acc + item.progressPercent, 0);
    return Math.round(sum / estate.infrastructure.length);
  }, [estate.infrastructure]);

  // Unique plot size tiers and prices derived dynamically from this estate's actual plots
  const priceSchedule = useMemo(() => {
    const map = new Map<number, { sizeSqm: number; price: number; dimensions: string; count: number; available: number }>();
    estatePlots.forEach((p) => {
      const existing = map.get(p.sizeSqm);
      if (!existing) {
        map.set(p.sizeSqm, {
          sizeSqm: p.sizeSqm,
          price: p.priceApproved,
          dimensions: p.dimensions,
          count: 1,
          available: p.status === 'AVAILABLE' ? 1 : 0,
        });
      } else {
        existing.count += 1;
        if (p.status === 'AVAILABLE') existing.available += 1;
        if (p.priceApproved < existing.price) existing.price = p.priceApproved;
      }
    });
    return Array.from(map.values()).sort((a, b) => a.sizeSqm - b.sizeSqm);
  }, [estatePlots]);

  const maxEstatePrice = useMemo(() => {
    if (!estatePlots.length) return Math.max(estate.startingPrice * 2, 20000000);
    return Math.max(...estatePlots.map((p) => p.priceApproved));
  }, [estatePlots, estate.startingPrice]);

  // Hero carousel state (4 rich slides mirroring the reference layout)
  const [activeSlide, setActiveSlide] = useState(0);
  const [heroHovered, setHeroHovered] = useState(false);

  // Selected plot on cadastral board, full-page plot detail view & quick specs drawer
  const [selectedPlot, setSelectedPlot] = useState<Plot | null>(estatePlots[0] || null);
  const [specsPlot, setSpecsPlot] = useState<Plot | null>(null);
  const [activePlotDetail, setActivePlotDetail] = useState<Plot | null>(null);

  // Velvet Villa official clickable gallery lightbox state
  const isVelvetVilla =
    estate.id === 'estate-velvet-villa' ||
    estate.name.toLowerCase().includes('velvet villa');
  const isLoveGate =
    estate.id === 'estate-love-gate' ||
    estate.name.toLowerCase().includes('love gate');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState<number>(1);
  const [loveGateLayoutOpen, setLoveGateLayoutOpen] = useState<boolean>(false);

  const velvetGalleryItems = useMemo(
    () => [
      {
        id: 'aerial',
        title: 'Velvet Villa 30-Hectare 3D Aerial View Masterplan',
        badge: '3D Aerial Overview',
        subtitle:
          'Shopping Plaza, Creche, Football Pitch, Basketball & Tennis Courts, Palm Garden, STP & Dual Gates',
        src: VELVET_VILLA_ASSETS.aerial3DMasterplan,
        actionLabel: 'Explore Aerial Masterplan Fullscreen',
      },
      {
        id: 'layout',
        title: 'Official Colour-Coded Cadastral Subdivision Layout',
        badge: 'Survey Layout Map',
        subtitle:
          'Orange (500 sqm), Yellow (350 sqm), Coral (250 sqm), Green Recreation Park, School, Plaza & Clinic',
        src: VELVET_VILLA_ASSETS.colouredLayout,
        actionLabel: 'Compare With Interactive 3D Land Layout',
      },
    ],
    []
  );

  useEffect(() => {
    setActivePlotDetail(null);
    setLightboxIndex(null);
    setLightboxZoom(1);
    setLoveGateLayoutOpen(false);
  }, [estateId]);

  const openFullPlotDetails = (plot: Plot) => {
    setSelectedPlot(plot);
    setActivePlotDetail(plot);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPlotBySize = (targetSqm: number) => {
    const match =
      estatePlots.find((p) => p.sizeSqm === targetSqm && p.status === 'AVAILABLE') ||
      estatePlots.find((p) => p.sizeSqm === targetSqm) ||
      estatePlots[0];
    if (match) {
      openFullPlotDetails(match);
    }
  };

  // Discovery filters state (matching screenshot)
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [sizeFilter, setSizeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [maxPriceCap, setMaxPriceCap] = useState<number>(maxEstatePrice);

  // Interactive payment calculator state
  const [calcSizeIdx, setCalcSizeIdx] = useState<number>(0);
  const [calcPlanMonths, setCalcPlanMonths] = useState<0 | 6 | 12 | 18 | 24>(18);

  // Modals state
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [viewingModalOpen, setViewingModalOpen] = useState(false);
  const [docsModalOpen, setDocsModalOpen] = useState(false);
  const [docsScopedPlot, setDocsScopedPlot] = useState<Plot | null>(null);
  const [docsInitialId, setDocsInitialId] = useState<string | null>(null);

  // Form states
  const [enquiryName, setEnquiryName] = useState('');
  const [enquiryEmail, setEnquiryEmail] = useState('');
  const [enquiryPhone, setEnquiryPhone] = useState('');
  const [enquiryBudget, setEnquiryBudget] = useState('');
  const [enquiryNotes, setEnquiryNotes] = useState('');

  const [viewingDate, setViewingDate] = useState('2026-11-24');
  const [viewingTime, setViewingTime] = useState('11:00 AM');
  const [viewingNotes, setViewingNotes] = useState('');

  // Reset state whenever estateId changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setActiveSlide(0);
    setSelectedPlot(estatePlots[0] || null);
    setSpecsPlot(null);
    setCategoryFilter('ALL');
    setSizeFilter('ALL');
    setStatusFilter('ALL');
    setMaxPriceCap(maxEstatePrice);
    setCalcSizeIdx(0);
    setEnquiryBudget(`₦${(estate.startingPrice / 1000000).toFixed(1)}M+ (${estate.name})`);
    setViewingNotes(`Interested in inspecting ${estate.name} layout, beacons, and road infrastructure.`);
  }, [estate.id, maxEstatePrice]);

  // Subtle auto-advance for hero slides unless hovered
  useEffect(() => {
    if (heroHovered) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % 4);
    }, 7000);
    return () => clearInterval(timer);
  }, [heroHovered]);

  // Filtered plots for 3-column grid
  const filteredPlots = useMemo(() => {
    return estatePlots.filter((p) => {
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (sizeFilter !== 'ALL' && p.sizeSqm !== parseInt(sizeFilter, 10)) return false;
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (p.priceApproved > maxPriceCap) return false;
      return true;
    });
  }, [estatePlots, categoryFilter, sizeFilter, statusFilter, maxPriceCap]);

  // Split plots for Cadastral Board (top row & bottom row around Central Boulevard)
  const splitIndex = Math.ceil(estatePlots.length / 2);
  const topSectorPlots = estatePlots.slice(0, splitIndex);
  const bottomSectorPlots = estatePlots.slice(splitIndex);

  // Payment calculator math
  const activeTier = priceSchedule[calcSizeIdx] || {
    sizeSqm: 250,
    price: estate.startingPrice,
    dimensions: '15m x 20m',
    count: estate.totalPlots,
    available: estate.availablePlots,
  };
  const outrightDiscount = calcPlanMonths === 0 ? Math.round(activeTier.price * 0.05) : 0;
  const netPayable = activeTier.price - outrightDiscount;
  const initialDeposit = calcPlanMonths === 0 ? netPayable : Math.round(netPayable * 0.3);
  const balanceAfterDeposit = Math.max(0, netPayable - initialDeposit);
  const monthlyInstallment =
    calcPlanMonths > 0 ? Math.round(balanceAfterDeposit / calcPlanMonths) : 0;

  const openDocumentVault = (plot: Plot | null = null, docId: string | null = null) => {
    setDocsScopedPlot(plot);
    setDocsInitialId(docId);
    setDocsModalOpen(true);
  };

  const openPlotReservationEnquiry = (plot: Plot) => {
    setSelectedPlot(plot);
    onSelectPlotForEnquiry(plot);
    setEnquiryBudget(`₦${plot.priceApproved.toLocaleString()} (Plot ${plot.plotRef})`);
    setEnquiryNotes(`Requesting reservation and payment schedule for Plot ${plot.plotRef} (${plot.sizeSqm} sqm) at ${estate.name}.`);
    setEnquiryModalOpen(true);
  };

  const handleResetFilters = () => {
    setCategoryFilter('ALL');
    setSizeFilter('ALL');
    setStatusFilter('ALL');
    setMaxPriceCap(maxEstatePrice);
  };

  const handleEnquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMarketplaceEnquiry({
      estateId: estate.id,
      fullName: enquiryName,
      email: enquiryEmail,
      phone: enquiryPhone,
      budgetBand: enquiryBudget || `₦${estate.startingPrice.toLocaleString()}+`,
      plotRefInterest: selectedPlot?.plotRef,
      notes: enquiryNotes,
    });
    setEnquiryModalOpen(false);
  };

  const handleViewingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    scheduleViewingAppointment({
      estateId: estate.id,
      leadName: enquiryName || 'Prospective Buyer',
      leadEmail: enquiryEmail || 'buyer@example.com',
      leadPhone: enquiryPhone || '+234 800 000 0000',
      date: viewingDate,
      time: viewingTime,
      notes: viewingNotes,
    });
    setViewingModalOpen(false);
  };

  // Hero slides configuration (all real estate/developer/document/infrastructure data)
  const heroSlides = [
    {
      id: 'overview',
      tabLabel: '1  Estate Overview',
      eyebrowLeft: `${estate.district.toUpperCase()}, ${estate.locationCity.toUpperCase()}`,
      eyebrowMid: `${estate.totalPlots.toLocaleString()} Total Plots · ${estate.availablePlots.toLocaleString()} Available`,
      eyebrowRight: `${estate.status} · Verified Cadastral Survey`,
      title: estate.name,
      subtitle: estate.tagline,
      description: estate.description,
      cards: [
        {
          label: 'ESTATE PLOT INVENTORY',
          value: `${estate.totalPlots.toLocaleString()} Total Plots`,
          sub: `${estate.availablePlots.toLocaleString()} Available · ${(estate.reservedPlots + estate.soldPlots).toLocaleString()} Taken (${estatePlots.length} Featured on Map)`,
        },
        {
          label: 'APPROVED STARTING PRICE',
          value: `₦${estate.startingPrice.toLocaleString()}`,
          sub: `30% Initial Deposit: ₦${Math.round(estate.startingPrice * 0.3).toLocaleString()} · Flexible Spread`,
        },
        {
          label: 'LAND CUSTODIAN & TITLE',
          value: estate.developerName,
          sub: `${estateDocs.length} Statutory & Technical Documents Verified`,
        },
      ],
    },
    {
      id: 'developer',
      tabLabel: '2  Developer Profile',
      eyebrowLeft: 'COMPANY IN CHARGE OF ESTATE LAND',
      eyebrowMid: developer?.status === 'ACTIVE' ? 'Verified Partner Developer' : 'Registered Partner',
      eyebrowRight: isLoveGate ? 'RC: 7651567' : `Onboarded ${developer?.registrationDate || '2026'}`,
      title: estate.developerName,
      subtitle: isLoveGate
        ? '...Hub of Trust and Comfort'
        : `Direct Land Custodian & Development Sponsor for ${estate.name}`,
      description: isLoveGate
        ? `${estate.developerName} (RC: 7651567) is the developer of Love Gate Estate, located Behind Tipper Garage, After Grace City Estate, Dantata Bridge Dei-Dei, Abuja. Backed by FCDA R of O with a Flexible Payment Plan.`
        : `${estate.developerName} holds the statutory development mandate for ${estate.name}, headquartered at ${developer?.address || `${estate.locationCity}, Nigeria`}. Led by ${developer?.contactPerson || 'Executive Management'}, every plot allocation, deed of assignment, and civil engineering milestone is audited directly under their corporate title.`,
      cards: isLoveGate
        ? [
            {
              label: 'REGISTRATION',
              value: 'RC: 7651567',
              sub: 'Gallant Grace Properties Limited',
            },
            {
              label: 'TITLE DOCUMENT',
              value: 'FCDA R of O',
              sub: 'Right of Occupancy',
            },
            {
              label: 'PAYMENT TERMS',
              value: 'Flexible Payment Plan',
              sub: 'Multiple Plot Size Prototypes',
            },
          ]
        : [
            {
              label: 'MANAGING LEAD',
              value: developer?.contactPerson || 'Authorized Directorate',
              sub: developer?.businessEmail || 'Verified Corporate Desk',
            },
            {
              label: 'PORTFOLIO TRACK RECORD',
              value: `${(developer?.totalPlotsManaged || estate.totalPlots).toLocaleString()} Managed Plots`,
              sub: `${developer?.estatesCount || 1} Active Masterplanned Estate(s)`,
            },
            {
              label: 'DIRECT OFFICE LINE',
              value: developer?.phone || '+234 800 000 0000',
              sub: `${developer?.subscriptionPlan || 'Enterprise'} Verification Tier`,
            },
          ],
    },
    {
      id: 'documents',
      tabLabel: '3  Title & Documents',
      eyebrowLeft: 'CRYPTOGRAPHIC TITLE INTEGRITY',
      eyebrowMid: `${estateDocs.filter((d) => d.verifiedStatus === 'VERIFIED').length} Verified Land & Plan Files`,
      eyebrowRight: 'Instant Registry Checksum Verification',
      title: 'Verified Land Papers, TDP & Plans',
      subtitle: 'Inspect Statutory R of O / C of O, Approved Layout, Title Deed Plans & Building Approvals',
      description: `Every prospective buyer can inspect and verify ${estate.name}'s registered land papers, GIS-charted Title Deed Plan (TDP), urban planning layout, and ARCON/COREN stamped prototype building plans directly before making any financial commitment.`,
      cards: [
        {
          label: 'LAND PAPERS & TITLE',
          value: estateDocs.find((d) => d.category === 'LAND_PAPERS')?.categoryLabel || 'Statutory R of O',
          sub: estateDocs.find((d) => d.category === 'LAND_PAPERS')?.registryRef || 'AGIS Indexed',
        },
        {
          label: 'MASTERPLAN & TDP',
          value: 'Charted Cadastral Survey',
          sub: estateDocs.find((d) => d.category === 'TDP')?.registryRef || 'Zero Overlap Verified',
        },
        {
          label: 'BUILDING PLANS',
          value: 'Prototype Approvals Ready',
          sub: estateDocs.find((d) => d.category === 'BUILDING_PLAN')?.registryRef || 'ARCON Stamped',
        },
      ],
    },
    {
      id: 'infrastructure',
      tabLabel: '4  Infrastructure & Progress',
      eyebrowLeft: 'ON-SITE CIVIL ENGINEERING AUDIT',
      eyebrowMid: `${avgInfraProgress}% Overall Completion`,
      eyebrowRight: `${estate.infrastructure.length} Tracked Workstreams`,
      title: 'Live Infrastructure & Site Progress',
      subtitle: 'Transparent Field-Verified Roads, Perimeter Security, Drainage, Power & Water Works',
      description: `Track real-time civil construction progress across ${estate.name}. Independent site audits confirm perimeter security, graded & paved access boulevards, concrete stormwater channels, solar lighting, and potable water reticulation.`,
      cards: [
        {
          label: 'OVERALL CIVIL PROGRESS',
          value: `${avgInfraProgress}% Completed`,
          sub: `${estate.infrastructure.filter((i) => i.status === 'VERIFIED_COMPLETED').length} Milestone(s) Fully Signed Off`,
        },
        {
          label: 'ACTIVE WORKSTREAMS',
          value: `${estate.infrastructure.filter((i) => i.status === 'IN_PROGRESS').length} Works In Progress`,
          sub: estate.infrastructure[1]?.name || 'Roads & Stormwater Drainage',
        },
        {
          label: 'PAYMENT FLEXIBILITY',
          value: `${estate.approvedPaymentOptions.length} Approved Plans`,
          sub: 'Outright Discount · 6, 12, 18 & 24-Month Spreads',
        },
      ],
    },
  ];

  const currentSlide = heroSlides[activeSlide];

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (activePlotDetail) {
    return (
      <PlotDetailPage
        estate={estate}
        plot={activePlotDetail}
        onBackToEstate={() => {
          setActivePlotDetail(null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectPlot={(nextPlot) => {
          setSelectedPlot(nextPlot);
          setActivePlotDetail(nextPlot);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/80 text-slate-900 pb-24">
      {/* Slim Top Breadcrumb & Section Anchor Bar — sits flush beneath the main Navbar with zero gap or overlap */}
      <div className="relative z-20 bg-white border-b border-slate-200 py-2.5 px-4 sm:px-6 lg:px-10 shadow-xs">
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-sky-600 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Estates</span>
            </button>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-bold text-slate-900 truncate max-w-[200px] sm:max-w-none">
              {estate.name}
            </span>
            <span className="hidden md:inline text-xs text-slate-400">
              · {estate.district}, {estate.locationCity}
            </span>
          </div>

          {/* Quick In-Page Jump Links + Estate Sign In */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {[
              ...(isVelvetVilla
                ? [
                    { id: 'velvet-official-gallery', label: 'Masterplan & Layout' },
                    { id: 'velvet-prototype-walkthrough', label: 'Prototype Walkthrough' },
                    { id: 'velvet-3d-land-layout', label: '3D Land Size' },
                    { id: 'atasun-group-profile', label: 'Atasun Group' },
                  ]
                : isLoveGate
                ? [
                    { id: 'lovegate-official-prototype', label: 'Building Prototypes' },
                    { id: 'lovegate-3d-land-layout', label: '3D Site Layout' },
                    { id: 'lovegate-site-layout', label: 'Survey Map' },
                  ]
                : []),
              { id: 'cadastral-board', label: 'Cadastral Map' },
              { id: 'plot-directory', label: `Plots (${estatePlots.length})` },
              { id: 'developer-company', label: 'Developer Info' },
              { id: 'estate-documents', label: 'Documents' },
              { id: 'payment-plans', label: 'Payment Plans' },
              { id: 'infrastructure-progress', label: 'Infrastructure' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-sky-700 hover:bg-sky-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {item.label}
              </button>
            ))}

            {onEstateSignIn && (
              <button
                type="button"
                onClick={() => onEstateSignIn(estate.id)}
                className="ml-1 px-3 py-1.5 bg-[#0b1526] hover:bg-sky-600 text-white text-[11px] font-bold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <LogIn className="w-3.5 h-3.5 text-sky-400" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Full-Width Container */}
      <div className="w-full px-3 sm:px-6 lg:px-8 pt-4 sm:pt-5 space-y-6">
        {/* 1. HERO SHOWCASE CAROUSEL BANNER (Matching Attached Screenshot) */}
        <section
          onMouseEnter={() => setHeroHovered(true)}
          onMouseLeave={() => setHeroHovered(false)}
          className="relative rounded-2xl overflow-hidden bg-[#081121] text-white border border-slate-800 shadow-xl"
        >
          {/* Background Architectural Image with Atmospheric Left-to-Right Scrim */}
          <div className="absolute inset-0 z-0">
            <img
              src={
                isVelvetVilla && activeSlide % 2 === 0
                  ? VELVET_VILLA_ASSETS.aerial3DMasterplan
                  : activeSlide % 2 === 0
                  ? estate.heroImage
                  : estate.galleryImages[1] || estate.heroImage
              }
              alt={estate.name}
              className="w-full h-full object-cover object-center opacity-50 transition-opacity duration-500"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#070f1e] via-[#070f1e]/90 to-[#070f1e]/35" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070f1e] via-transparent to-[#070f1e]/30" />
          </div>

          {/* Left / Right Carousel Arrows */}
          <button
            type="button"
            onClick={() => setActiveSlide((prev) => (prev + 3) % 4)}
            aria-label="Previous overview slide"
            className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-slate-900/70 hover:bg-slate-800 border border-white/15 items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveSlide((prev) => (prev + 1) % 4)}
            aria-label="Next overview slide"
            className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-slate-900/70 hover:bg-slate-800 border border-white/15 items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Hero Foreground Content */}
          <div className="relative z-10 px-6 sm:px-14 pt-9 pb-7 lg:pt-11 lg:pb-8">
            {/* Concise Top Metadata Strip — clearly spaced and visible across all viewports */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold mb-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-sky-500/25 text-sky-200 border border-sky-400/40 tracking-wider uppercase shadow-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span>{currentSlide.eyebrowLeft}</span>
              </span>
              <span className="inline-flex items-center px-3 py-1.5 rounded-md bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 shadow-xs">
                {currentSlide.eyebrowMid}
              </span>
              <span className="inline-flex items-center px-3 py-1.5 rounded-md bg-slate-900/80 text-white border border-white/25 shadow-xs">
                {currentSlide.eyebrowRight}
              </span>
            </div>

            {/* Title & Subtitle */}
            <div className="max-w-3xl">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight font-display text-white leading-tight mb-2">
                {currentSlide.title}
              </h1>
              <div className="flex items-center gap-1.5 text-sm font-semibold text-sky-300 mb-3">
                <MapPin className="w-4 h-4 shrink-0" />
                <span>{currentSlide.subtitle}</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl mb-6">
                {currentSlide.description}
              </p>
            </div>

            {/* 3 Translucent Dark Glass Highlight Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 max-w-4xl mb-6">
              {currentSlide.cards.map((card, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-slate-900/75 backdrop-blur-md border border-white/15 px-4 py-3.5"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-1">
                    {card.label}
                  </div>
                  <div className="text-sm sm:text-base font-bold text-white tabular-nums truncate">
                    {card.value}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                    {card.sub}
                  </div>
                </div>
              ))}
            </div>

            {/* Primary CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3 mb-7">
              <button
                type="button"
                onClick={() => openDocumentVault(null, null)}
                className="px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-lg shadow-sm transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>View & Verify Documents ({estateDocs.length})</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('payment-plans')}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white border border-white/20 text-xs font-semibold rounded-lg backdrop-blur-sm transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Calculator className="w-4 h-4 text-sky-300" />
                <span>Review Payment Plans</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingModalOpen(true)}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white border border-white/20 text-xs font-semibold rounded-lg backdrop-blur-sm transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Calendar className="w-4 h-4 text-emerald-300" />
                <span>Book Site Inspection</span>
              </button>
              <button
                type="button"
                onClick={() => setEnquiryModalOpen(true)}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow-sm transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Enquire Now</span>
              </button>
              {onEstateSignIn && (
                <button
                  type="button"
                  onClick={() => onEstateSignIn(estate.id)}
                  className="px-4 py-2.5 bg-white hover:bg-sky-50 text-[#0b1526] text-xs font-extrabold rounded-lg shadow-sm transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-sky-600" />
                  <span>Sign In (Client · Staff · Admin · Agent)</span>
                </button>
              )}
              <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] text-slate-400 ml-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Title & payment audit verified by ShieldNet Hub</span>
              </span>
            </div>

            {/* Bottom Slide Selector Strip */}
            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {heroSlides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    className={`px-3 py-1.5 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      activeSlide === idx
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'bg-slate-900/70 text-slate-300 hover:text-white border border-white/10'
                    }`}
                  >
                    {slide.tabLabel}
                  </button>
                ))}
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                Slide <strong className="text-white">{activeSlide + 1}</strong> of {heroSlides.length}
              </div>
            </div>
          </div>
        </section>

        {/* 1B-LG. LOVE GATE ESTATE APPROVED BUILDING PROTOTYPES BY PLOT SIZE (NO CONTACT DETAILS) */}
        {isLoveGate && (
          <section
            id="lovegate-official-prototype"
            className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-6 scroll-mt-28"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-sky-600">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Gallant Grace Properties Limited · RC: 7651567</span>
                  <span>·</span>
                  <span>FCDA R of O</span>
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 font-display mt-0.5">
                  Love Gate Estate — Approved Building Prototypes by Plot Size
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Site Location: Behind Tipper Garage, After Grace City Estate, Dantata Bridge Dei-Dei, Abuja · Flexible Payment Plan
                </p>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection('plot-directory')}
                className="px-3.5 py-2 bg-[#0b1526] hover:bg-sky-600 text-white text-xs font-bold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto cursor-pointer"
              >
                <span>Browse Available Plots →</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  size: 180,
                  label: '180 SQM',
                  type: '2 Bedroom Terrace Duplex + Attached BQ',
                  price: '₦2.5M',
                  code: 'LG-PROTO-180',
                  image: LOVE_GATE_ASSETS.proto180,
                },
                {
                  size: 250,
                  label: '250 SQM',
                  type: '4 Bedroom Terrace Duplex',
                  price: '₦3M',
                  code: 'LG-PROTO-250',
                  image: LOVE_GATE_ASSETS.proto250,
                },
                {
                  size: 450,
                  label: '450 SQM',
                  type: '3 Bedroom Fully Detached Penthouse + BQ',
                  price: '₦4.5M',
                  code: 'LG-PROTO-450P',
                  image: LOVE_GATE_ASSETS.proto450Penthouse,
                  match: 'penthouse',
                },
                {
                  size: 450,
                  label: '450 SQM',
                  type: '3 Bedroom Fully Detached Bungalow + BQ',
                  price: '₦4.5M',
                  code: 'LG-PROTO-450B',
                  image: LOVE_GATE_ASSETS.proto450Bungalow,
                  match: 'bungalow',
                },
                {
                  size: 500,
                  label: '500 SQM',
                  type: '4 Bedroom Fully Detached Duplex + Detached BQ',
                  price: '₦5M',
                  code: 'LG-PROTO-500',
                  image: LOVE_GATE_ASSETS.proto500,
                },
              ].map((proto) => (
                <button
                  key={`${proto.size}-${proto.code}`}
                  type="button"
                  onClick={() => {
                    const matched =
                      estatePlots.find(
                        (p) =>
                          p.sizeSqm === proto.size &&
                          (!proto.match || p.category.toLowerCase().includes(proto.match))
                      ) || estatePlots.find((p) => p.sizeSqm === proto.size);
                    if (matched) openFullPlotDetails(matched);
                  }}
                  className="group text-left rounded-2xl border border-slate-200 hover:border-sky-400 overflow-hidden bg-slate-50 hover:bg-white shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                    <img
                      src={proto.image}
                      alt={`${proto.label} ${proto.type}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
                    <div className="absolute top-2.5 left-2.5 bg-[#0b1526]/90 text-white font-mono text-[11px] font-extrabold px-2.5 py-0.5 rounded border border-white/15">
                      {proto.label}
                    </div>
                    <div className="absolute top-2.5 right-2.5 bg-sky-600 text-white font-mono text-[11px] font-extrabold px-2.5 py-0.5 rounded">
                      {proto.price}
                    </div>
                    <div className="absolute bottom-2.5 left-3 right-3 text-white">
                      <div className="text-xs font-extrabold leading-snug">{proto.type}</div>
                    </div>
                  </div>
                  <div className="p-3.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-mono text-[10px] text-slate-500">{proto.code}</div>
                      <div className="font-semibold text-emerald-700">FCDA R of O</div>
                    </div>
                    <span className="font-bold text-sky-700 inline-flex items-center gap-1">
                      Inspect Plot <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* Interactive 3D Site Layout Explorer for Love Gate Estate */}
            <LoveGate3DLayout
              estate={estate}
              estatePlots={estatePlots}
              onInspectPlot={openFullPlotDetails}
              onOpenOriginalMap={() => {
                setLoveGateLayoutOpen(true);
                setLightboxZoom(1);
              }}
            />

            {/* Official Proposed Site Layout for Gallant Grace Love Gate Estate */}
            <div
              id="lovegate-site-layout"
              className="pt-5 border-t border-slate-100 scroll-mt-28 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-sky-600">
                    <Images className="w-3.5 h-3.5" />
                    <span>Official Subdivision Map</span>
                    <span>·</span>
                    <span>Click to Expand &amp; Zoom</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 font-display mt-0.5">
                    Proposed Site Layout — Love Gate Estate, Dei-Dei, Abuja
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLoveGateLayoutOpen(true);
                    setLightboxZoom(1);
                  }}
                  className="px-3.5 py-2 bg-[#0b1526] hover:bg-sky-600 text-white text-xs font-bold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Inspect Site Layout Fullscreen</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setLoveGateLayoutOpen(true);
                  setLightboxZoom(1);
                }}
                className="group w-full rounded-2xl border border-slate-200 hover:border-sky-400 bg-white overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer block p-2 sm:p-4"
              >
                <img
                  src={LOVE_GATE_ASSETS.siteLayout}
                  alt="Proposed Site Layout for Gallant Grace Love Gate Estate Dei-Dei Abuja"
                  className="w-full max-h-[580px] object-contain mx-auto rounded-lg transition-transform duration-300 group-hover:scale-[1.01]"
                />
              </button>
            </div>
          </section>
        )}

        {/* 1B. VELVET VILLA OFFICIAL MASTERPLAN GALLERY + APPROVED PROTOTYPES */}
        {isVelvetVilla && (
          <section
            id="velvet-official-gallery"
            className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-6 scroll-mt-28"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-sky-600">
                  <Images className="w-3.5 h-3.5" />
                  <span>Official Velvet Villa Estate Visuals</span>
                  <span>·</span>
                  <span>Click Any Visual To Inspect Full-Screen</span>
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 font-display mt-0.5">
                  Velvet Villa Apo Gude — 3D Aerial Masterplan & Coloured Layout
                </h2>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection('velvet-3d-land-layout')}
                className="px-3.5 py-2 bg-[#0b1526] hover:bg-sky-600 text-white text-xs font-bold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto cursor-pointer"
              >
                <span>Open 3D Land-Size Model →</span>
              </button>
            </div>

            {/* 2 Clickable Official Masterplan & Layout Images */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {velvetGalleryItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setLightboxIndex(idx);
                    setLightboxZoom(1);
                  }}
                  className="group text-left rounded-2xl border border-slate-200 hover:border-sky-400 overflow-hidden bg-slate-50 hover:bg-white shadow-xs hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
                    <img
                      src={item.src}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/10 to-transparent" />
                    <div className="absolute top-3 left-3 bg-[#0b1526]/85 backdrop-blur-sm border border-white/15 px-2.5 py-1 rounded text-[10px] font-bold text-sky-300 uppercase tracking-wider">
                      {item.badge}
                    </div>
                    <div className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-[#0b1526]/85 text-white flex items-center justify-center border border-white/15 group-hover:bg-sky-600 transition-colors">
                      <Maximize2 className="w-4 h-4" />
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <div className="text-xs sm:text-sm font-extrabold leading-snug">
                        {item.title}
                      </div>
                    </div>
                  </div>
                  <div className="p-4 flex flex-col justify-between flex-1">
                    <p className="text-xs text-slate-600 leading-relaxed mb-3">
                      {item.subtitle}
                    </p>
                    <div className="flex items-center justify-between pt-2.5 border-t border-slate-200/70 text-[11px] font-bold text-sky-700">
                      <span>Click to Expand & Zoom</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Approved Building Prototypes by Plot Size */}
            <div className="pt-5 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-sky-600 inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Official Velvet Villa Prototypes</span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 font-display mt-0.5">
                    Approved Building Prototypes by Plot Size (Click Any Prototype to Inspect Plots)
                  </h3>
                </div>
                <span className="text-xs text-slate-500">
                  Office: 5, Ikeja Close, Off Oyo Street, Area 2, Garki Abuja
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    sqm: 250,
                    title: 'Terrace Duplex Building Land',
                    price: '₦7,000,000',
                    deposit: '₦2,100,000 (30%)',
                    image: VELVET_VILLA_ASSETS.flyerTerrace250,
                    code: 'VV-PROTO-T250',
                  },
                  {
                    sqm: 350,
                    title: 'Semi-Detached Duplex Building Land',
                    price: '₦9,800,000',
                    deposit: '₦2,940,000 (30%)',
                    image: VELVET_VILLA_ASSETS.flyerSemiDet350,
                    code: 'VV-PROTO-SD350',
                  },
                  {
                    sqm: 500,
                    title: 'Fully Detached Duplex Building Land',
                    price: '₦14,000,000',
                    deposit: '₦4,200,000 (30%)',
                    image: VELVET_VILLA_ASSETS.flyerDetached500,
                    code: 'VV-PROTO-FD500',
                  },
                ].map((proto) => (
                  <button
                    key={proto.sqm}
                    type="button"
                    onClick={() => openPlotBySize(proto.sqm)}
                    className="group text-left rounded-2xl border border-slate-200 hover:border-sky-400 overflow-hidden bg-slate-50 hover:bg-white shadow-xs hover:shadow-md transition-all cursor-pointer"
                  >
                    <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                      <img
                        src={proto.image}
                        alt={proto.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
                      <div className="absolute top-2.5 left-2.5 bg-[#0b1526]/90 text-white font-mono text-[11px] font-extrabold px-2.5 py-0.5 rounded border border-white/15">
                        {proto.sqm} SQM
                      </div>
                      <div className="absolute top-2.5 right-2.5 bg-sky-600 text-white font-mono text-[11px] font-extrabold px-2.5 py-0.5 rounded">
                        {proto.price}
                      </div>
                      <div className="absolute bottom-2.5 left-3 right-3 text-white">
                        <div className="text-xs font-extrabold">{proto.title}</div>
                      </div>
                    </div>
                    <div className="p-3.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-mono text-[10px] text-slate-500">{proto.code}</div>
                        <div className="font-semibold text-slate-700">
                          Deposit: {proto.deposit}
                        </div>
                      </div>
                      <span className="text-sky-600 font-bold inline-flex items-center gap-1 whitespace-nowrap">
                        <span>View Plots</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Dedicated Velvet Villa 3D Prototype Video Walkthrough */}
            <div
              id="velvet-prototype-walkthrough"
              className="pt-6 border-t border-slate-100 scroll-mt-28"
            >
              <div className="rounded-2xl overflow-hidden bg-[#0b1526] border border-slate-800 shadow-md grid grid-cols-1 lg:grid-cols-12">
                {/* Left 7 Cols: Embedded Native HTML5 Walkthrough Cinema Player */}
                <div className="lg:col-span-7 bg-slate-950 flex items-center justify-center border-b lg:border-b-0 lg:border-r border-slate-800">
                  <video
                    src={VELVET_VILLA_ASSETS.prototypeWalkthroughVideo}
                    poster={VELVET_VILLA_ASSETS.flyerSemiDet350}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full h-full max-h-[460px] object-contain bg-slate-950"
                  >
                    Your browser does not support embedded video playback.
                  </video>
                </div>

                {/* Right 5 Cols: Walkthrough Context & Quick Prototype Actions */}
                <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between text-white">
                  <div className="space-y-4">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-sky-500/20 text-sky-300 border border-sky-400/30 text-[10px] font-bold uppercase tracking-widest">
                      <Video className="w-3.5 h-3.5" />
                      <span>Official Prototype Walkthrough Video</span>
                    </div>

                    <div>
                      <h3 className="text-lg sm:text-xl font-extrabold font-display tracking-tight leading-snug">
                        Velvet Villa Estate — 3D Architectural Prototype Walkthrough
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mt-2">
                        Preview the approved contemporary duplex elevations, gated compound frontage, upper-floor balconies, parking bays, and full aerial layout of Velvet Villa Estate, Apo Gude.
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 pt-1">
                      {[
                        { sqm: 250, label: 'Terrace', price: '₦7M' },
                        { sqm: 350, label: 'Semi-Det.', price: '₦9.8M' },
                        { sqm: 500, label: 'Detached', price: '₦14M' },
                      ].map((tier) => (
                        <button
                          key={tier.sqm}
                          type="button"
                          onClick={() => openPlotBySize(tier.sqm)}
                          className="text-left p-2.5 rounded-xl bg-slate-900/90 hover:bg-sky-600/25 border border-slate-700/80 hover:border-sky-400/60 transition-colors cursor-pointer"
                        >
                          <div className="font-mono text-[11px] font-extrabold text-sky-300">
                            {tier.sqm} SQM
                          </div>
                          <div className="text-[11px] font-bold text-white mt-0.5 truncate">
                            {tier.label}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                            {tier.price}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-5 mt-5 border-t border-slate-800 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => openPlotBySize(350)}
                      className="flex-1 px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <PlayCircle className="w-4 h-4" />
                      <span>Inspect Prototype Plots</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('viewing-booking')}
                      className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Calendar className="w-3.5 h-3.5 text-sky-400" />
                      <span>Book Site Inspection</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 1C. INTERACTIVE 3D LAND-SIZE MASTERPLAN (CONVERTED FROM COLOURED LAYOUT) */}
        {isVelvetVilla && (
          <VelvetVilla3DLayout
            estate={estate}
            estatePlots={estatePlots}
            onInspectPlot={openFullPlotDetails}
            onOpenOriginalMap={() => {
              setLightboxIndex(2);
              setLightboxZoom(1);
            }}
          />
        )}

        {/* 1D. ADMIN UPLOADED ESTATE SHOWCASES & WALKTHROUGH MEDIA */}
        <AdminMediaShowcase
          location="ESTATE_DETAIL"
          linkedEstateId={estate.id}
          sectionEyebrow="Verified Media & Offers"
          sectionTitle={`${estate.name} — Added Media & Available Units`}
          sectionSubtitle="Newly uploaded images, walkthrough videos, pricing, and offers for this estate."
        />

        {/* 2. INTERACTIVE CADASTRAL LAYOUT BOARD (Exact Match to Attached Screenshot) */}
        <section
          id="cadastral-board"
          className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden scroll-mt-28"
        >
          {/* Board Header */}
          <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-sky-600" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900 font-display">
                  {estate.name} — Interactive Cadastral Layout
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Select any plot coordinate to inspect plot orientation, boundary dimensions, title status, and live reservation availability.
              </p>
            </div>

            {/* Live Status Counts Legend */}
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                <span>Available ({availablePlotsList.length})</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
                <span>Reserved ({reservedPlotsList.length})</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-500" />
                <span>Sold ({soldPlotsList.length})</span>
              </span>
            </div>
          </div>

          {/* Dark Navy Interactive Parcel Matrix */}
          <div className="p-4 sm:p-5 bg-[#0b1526]">
            {/* Top Row (Sector A) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
              {topSectorPlots.map((plot) => {
                const isSelected = selectedPlot?.id === plot.id;
                const statusStyle =
                  plot.status === 'AVAILABLE'
                    ? 'border-emerald-500/45 bg-[#0e1f33] hover:border-emerald-400'
                    : plot.status === 'RESERVED'
                    ? 'border-amber-500/50 bg-amber-950/25 hover:border-amber-400'
                    : 'border-slate-700/80 bg-slate-900/70 hover:border-slate-500';
                const tagStyle =
                  plot.status === 'AVAILABLE'
                    ? 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30'
                    : plot.status === 'RESERVED'
                    ? 'text-amber-300 bg-amber-500/15 border-amber-500/30'
                    : 'text-slate-400 bg-slate-800 border-slate-700';

                return (
                  <button
                    key={plot.id}
                    type="button"
                    onClick={() => setSelectedPlot(plot)}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between min-h-[112px] ${statusStyle} ${
                      isSelected ? 'ring-2 ring-sky-400 shadow-lg shadow-sky-950/60' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-xs font-bold text-white tracking-wide">
                          {plot.plotRef}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider ${tagStyle}`}
                        >
                          {plot.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300">{plot.sizeSqm} sqm</div>
                      <div className="text-sm font-bold text-white tabular-nums mt-0.5">
                        ₦{(plot.priceApproved / 1000000).toFixed(1)}M
                      </div>
                    </div>

                    <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[10px]">
                      <span className="text-slate-400 truncate max-w-[115px]">
                        {plot.category.replace('Residential ', '')}
                      </span>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          openFullPlotDetails(plot);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            e.stopPropagation();
                            openFullPlotDetails(plot);
                          }
                        }}
                        className="text-sky-400 hover:text-sky-300 font-semibold whitespace-nowrap underline-offset-2 hover:underline"
                      >
                        Details →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Central Dual Boulevard Separator */}
            <div className="my-4 relative flex items-center justify-center">
              <div className="w-full border-t border-dashed border-sky-500/40" />
              <span className="absolute bg-[#0b1526] px-4 py-0.5 text-[10px] font-mono font-semibold tracking-widest text-sky-400 uppercase">
                15.0M CENTRAL DUAL BOULEVARD (ASPHALTED)
              </span>
            </div>

            {/* Bottom Row (Sector B / C) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
              {bottomSectorPlots.map((plot) => {
                const isSelected = selectedPlot?.id === plot.id;
                const statusStyle =
                  plot.status === 'AVAILABLE'
                    ? 'border-emerald-500/45 bg-[#0e1f33] hover:border-emerald-400'
                    : plot.status === 'RESERVED'
                    ? 'border-amber-500/50 bg-amber-950/25 hover:border-amber-400'
                    : 'border-slate-700/80 bg-slate-900/70 hover:border-slate-500';
                const tagStyle =
                  plot.status === 'AVAILABLE'
                    ? 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30'
                    : plot.status === 'RESERVED'
                    ? 'text-amber-300 bg-amber-500/15 border-amber-500/30'
                    : 'text-slate-400 bg-slate-800 border-slate-700';

                return (
                  <button
                    key={plot.id}
                    type="button"
                    onClick={() => setSelectedPlot(plot)}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between min-h-[112px] ${statusStyle} ${
                      isSelected ? 'ring-2 ring-sky-400 shadow-lg shadow-sky-950/60' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-xs font-bold text-white tracking-wide">
                          {plot.plotRef}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider ${tagStyle}`}
                        >
                          {plot.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300">{plot.sizeSqm} sqm</div>
                      <div className="text-sm font-bold text-white tabular-nums mt-0.5">
                        ₦{(plot.priceApproved / 1000000).toFixed(1)}M
                      </div>
                    </div>

                    <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[10px]">
                      <span className="text-slate-400 truncate max-w-[115px]">
                        {plot.category.replace('Residential ', '')}
                      </span>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          openFullPlotDetails(plot);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            e.stopPropagation();
                            openFullPlotDetails(plot);
                          }
                        }}
                        className="text-sky-400 hover:text-sky-300 font-semibold whitespace-nowrap underline-offset-2 hover:underline"
                      >
                        Details →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Plot Live Inspection Bar inside Board */}
            {selectedPlot && (
              <div className="mt-4 pt-4 border-t border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-300">
                  <span className="font-mono font-bold text-sky-400 text-sm">
                    Selected: Plot {selectedPlot.plotRef}
                  </span>
                  <span>
                    Size: <strong className="text-white">{selectedPlot.sizeSqm} sqm</strong> ({selectedPlot.dimensions})
                  </span>
                  <span>
                    Category: <strong className="text-white">{selectedPlot.category}</strong>
                  </span>
                  <span>
                    Approved Price:{' '}
                    <strong className="text-emerald-300 tabular-nums">
                      ₦{selectedPlot.priceApproved.toLocaleString()}
                    </strong>
                  </span>
                  <span>
                    30% Deposit:{' '}
                    <strong className="text-white tabular-nums">
                      ₦{Math.round(selectedPlot.priceApproved * 0.3).toLocaleString()}
                    </strong>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openFullPlotDetails(selectedPlot)}
                    className="px-3.5 py-2 bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/40 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Full Plot & Prototype Details →
                  </button>
                  <button
                    type="button"
                    onClick={() => openDocumentVault(selectedPlot, null)}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/30 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>View Plot Documents</span>
                  </button>
                  {selectedPlot.status === 'AVAILABLE' ? (
                    <button
                      type="button"
                      onClick={() => openPlotReservationEnquiry(selectedPlot)}
                      className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-lg shadow transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <span>Reserve Plot {selectedPlot.plotRef}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-semibold text-amber-300">
                      {selectedPlot.status === 'RESERVED' ? 'Currently Reserved' : 'Sold to Owner'}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. PROPERTY DISCOVERY SEARCH FILTERS BAR (Matching Screenshot) */}
        <section
          id="plot-directory"
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 scroll-mt-28"
        >
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Filter className="w-3.5 h-3.5 text-sky-600" />
              <span>Property Discovery Search Filters</span>
              <span className="font-normal text-slate-500">
                ({filteredPlots.length} of {estatePlots.length} plots match)
              </span>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            {/* Category Filter */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Plot Category
              </label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs font-medium rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Categories</option>
                <option value="Residential Regular">Residential Regular</option>
                <option value="Residential Corner Piece">Residential Corner Piece</option>
                <option value="Commercial Boulevard">Commercial Boulevard</option>
              </select>
            </div>

            {/* Plot Size Filter */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Plot Size
              </label>
              <select
                value={sizeFilter}
                onChange={(e) => setSizeFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs font-medium rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Plot Sizes</option>
                {priceSchedule.map((tier) => (
                  <option key={tier.sizeSqm} value={String(tier.sizeSqm)}>
                    {tier.sizeSqm} sqm (₦{(tier.price / 1000000).toFixed(1)}M)
                  </option>
                ))}
              </select>
            </div>

            {/* Availability Status Filter */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Availability
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs font-medium rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Availability Statuses</option>
                <option value="AVAILABLE">Available Only ({availablePlotsList.length})</option>
                <option value="RESERVED">Reserved ({reservedPlotsList.length})</option>
                <option value="SOLD">Sold ({soldPlotsList.length})</option>
              </select>
            </div>

            {/* Max Price Cap Slider */}
            <div>
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider mb-1.5">
                <span className="text-slate-500">Max Price Cap</span>
                <span className="text-sky-600 font-mono tabular-nums">
                  ₦{(maxPriceCap / 1000000).toFixed(1)}M
                </span>
              </div>
              <div className="py-2">
                <input
                  type="range"
                  min={estate.startingPrice}
                  max={maxEstatePrice}
                  step={500000}
                  value={maxPriceCap}
                  onChange={(e) => setMaxPriceCap(Number(e.target.value))}
                  className="w-full accent-sky-600 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 4. 3-COLUMN PLOT ALLOCATION CARDS GRID (Exact Match to Attached Screenshot) */}
        <section>
          {filteredPlots.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <p className="text-sm font-semibold text-slate-700 mb-2">
                No plots match your current filter criteria.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredPlots.map((plot) => {
                const deposit30 = Math.round(plot.priceApproved * 0.3);
                const prototype = getPlotPrototype(plot);
                const statusBadge =
                  plot.status === 'AVAILABLE'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : plot.status === 'RESERVED'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200';
                const statusText =
                  plot.status === 'AVAILABLE'
                    ? 'Available'
                    : plot.status === 'RESERVED'
                    ? 'Reserved'
                    : 'Sold';

                return (
                  <div
                    key={plot.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md hover:border-sky-300 transition-all flex flex-col justify-between group"
                  >
                    <div>
                      {/* Architectural Prototype Thumbnail Preview */}
                      <button
                        type="button"
                        onClick={() => openFullPlotDetails(plot)}
                        className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900 block cursor-pointer text-left"
                        title={`Inspect full details & ${prototype.name}`}
                      >
                        <img
                          src={prototype.image}
                          alt={`${prototype.name} prototype for ${plot.plotRef}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1526]/90 via-transparent to-[#0b1526]/30" />
                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold text-white bg-[#0b1526]/85 backdrop-blur-sm border border-white/15 px-2.5 py-0.5 rounded">
                            {plot.plotRef}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded border uppercase ${statusBadge}`}
                          >
                            {statusText}
                          </span>
                        </div>
                        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-white">
                          <span className="text-[11px] font-bold truncate">
                            {prototype.shortLabel}
                          </span>
                          <span className="text-[10px] font-semibold text-sky-300 whitespace-nowrap">
                            View Prototype →
                          </span>
                        </div>
                      </button>

                      <div className="p-5 pb-0">
                        {/* Plot Heading */}
                        <h3 className="text-base font-bold text-slate-900 font-display">
                          {plot.sizeSqm} sqm{' '}
                          {plot.category.includes('Commercial')
                            ? 'Commercial Plot'
                            : 'Residential Plot'}
                        </h3>
                        <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5 mb-4">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">
                            {estate.name} · {plot.dimensions}
                          </span>
                        </div>

                        {/* Approved Price Box */}
                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5 mb-4">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Approved Price
                          </div>
                          <div className="text-2xl font-extrabold text-slate-900 font-display tabular-nums mt-0.5">
                            ₦{plot.priceApproved.toLocaleString()}
                          </div>
                          <div className="text-xs font-semibold text-sky-600 tabular-nums mt-0.5">
                            30% Initial Deposit: ₦{deposit30.toLocaleString()}
                          </div>
                        </div>

                        {/* 3 Concise Verified Highlights */}
                        <div className="space-y-1.5 text-xs text-slate-600 mb-5">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="truncate">
                              Prototype: {prototype.code} ({prototype.builtUpAreaSqm} sqm Built-Up)
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>
                              Demarcated {plot.dimensions} · {plot.category}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>
                              Payment Plans: {plot.paymentOptions.join(' · ')}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Action Row */}
                    <div className="px-5 pb-5 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => openFullPlotDetails(plot)}
                        className="py-2 px-3 rounded-lg bg-white hover:bg-sky-50 text-slate-800 hover:text-sky-700 border border-slate-200 hover:border-sky-300 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Compass className="w-3.5 h-3.5 text-sky-600" />
                        <span>Full Details</span>
                      </button>

                      {plot.status === 'AVAILABLE' ? (
                        <button
                          type="button"
                          onClick={() => openPlotReservationEnquiry(plot)}
                          className="py-2 px-3 rounded-lg bg-[#0d1729] hover:bg-sky-600 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <span>Reserve Plot</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : plot.status === 'RESERVED' ? (
                        <button
                          type="button"
                          onClick={() => openFullPlotDetails(plot)}
                          className="py-2 px-3 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold text-center whitespace-nowrap cursor-pointer"
                        >
                          Reserved · Specs
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openFullPlotDetails(plot)}
                          className="py-2 px-3 rounded-lg bg-slate-100 text-slate-500 border border-slate-200 text-xs font-semibold text-center whitespace-nowrap cursor-pointer"
                        >
                          Sold · Specs
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 4B. POWERED BY ATASUN GROUP — DEVELOPER LEADERSHIP, SPECIALTIES & ABUJA CORRIDORS */}
        {isVelvetVilla && (
          <section
            id="atasun-group-profile"
            className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden scroll-mt-28"
          >
            {/* Dark Navy Executive Header Band */}
            <div className="bg-[#0b1526] text-white px-6 py-6 sm:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800">
              <div className="space-y-1.5 max-w-3xl">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-sky-500/20 text-sky-300 border border-sky-400/30 text-[10px] font-bold uppercase tracking-widest">
                  <Award className="w-3.5 h-3.5" />
                  <span>Powered by Atasun Group</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold font-display tracking-tight">
                  Atasun Group — Abuja Real Estate &amp; Housing Developer
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Atasun Group is a real estate and housing developer in Abuja known for its flagship Velvet Villa Estate residential developments across the city and surrounding high-growth corridors.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href="https://www.facebook.com/search/top?q=Velvet%20Villa%20Estate%20By%20Atasun%20Group"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Facebook: Velvet Villa By Atasun Group</span>
                  <ExternalLink className="w-3 h-3 opacity-80" />
                </a>
                <a
                  href="https://www.linkedin.com/search/results/all/?keywords=AMB%20Atawodi%20Sunday"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Briefcase className="w-3.5 h-3.5 text-sky-400" />
                  <span>LinkedIn: AMB Atawodi Sunday</span>
                  <ExternalLink className="w-3 h-3 opacity-80" />
                </a>
              </div>
            </div>

            {/* Structured 3-Column Executive Profile */}
            <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Column 1: Leadership & Background */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-900">
                    <User className="w-4 h-4 text-sky-600" />
                    <span>Leadership &amp; Background</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sky-600">
                      Founder &amp; CEO
                    </div>
                    <div className="text-sm font-extrabold text-slate-900 mt-0.5">
                      AMB Sunday Atawodi
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Executive Chairman &amp; Chief Executive Officer, Atasun Group
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Beyond housing and real estate development in Abuja, Atasun Group is connected to <strong className="text-slate-900">oil consultancy</strong>, <strong className="text-slate-900">mining</strong>, and community-focused philanthropic initiatives through the <strong className="text-slate-900">Atasun Foundation</strong>.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/70">
                  {['Real Estate & Housing', 'Oil Consultancy', 'Mining', 'Atasun Foundation'].map(
                    (sector) => (
                      <span
                        key={sector}
                        className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700"
                      >
                        {sector}
                      </span>
                    )
                  )}
                </div>
              </div>

              {/* Column 2: Specialties & Housing Offerings */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-900">
                    <Building2 className="w-4 h-4 text-sky-600" />
                    <span>Specialties &amp; Housing Offerings</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    <strong className="text-slate-900">Velvet Villa Estate</strong> is developed and marketed as a premier residential enclave offering modern villas, duplexes, and demarcated land plots tailored for both homeowners and long-term real estate investors.
                  </p>
                  <ul className="space-y-2 text-xs text-slate-700">
                    {[
                      'Spacious architectural floor layouts for family living',
                      'Landscaped gardens and green recreational zones',
                      'Smart home integration and modern utility readiness',
                      'Contemporary architectural finishes and gated security',
                    ].map((feature) => (
                      <li key={feature} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-200/70">
                  Available in <strong className="text-slate-800">250 sqm</strong> Terrace,{' '}
                  <strong className="text-slate-800">350 sqm</strong> Semi-Detached &amp;{' '}
                  <strong className="text-slate-800">500 sqm</strong> Fully Detached plots.
                </div>
              </div>

              {/* Column 3: Abuja Corridors & Land-Banking Options */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-900">
                    <MapPin className="w-4 h-4 text-sky-600" />
                    <span>Abuja Corridors &amp; Plot Options</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Across Abuja and its high-appreciation growth axes, Atasun Group offers residential plots, duplex allocations, and structured land-banking &amp; investment options:
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { name: 'Apo Gude', tag: 'Flagship' },
                      { name: 'Kugbo / Asokoro', tag: 'Corridor' },
                      { name: 'Kyami (Airport Rd)', tag: 'Corridor' },
                      { name: 'Kubwa Exp. (Kaba)', tag: 'Corridor' },
                      { name: 'Giri', tag: 'Growth Axis' },
                      { name: 'Karu', tag: 'Residential' },
                      { name: 'Kuje', tag: 'Land Banking' },
                      { name: 'Investment Plots', tag: 'Flexible Plans' },
                    ].map((corridor) => (
                      <div
                        key={corridor.name}
                        className="px-2.5 py-2 rounded-lg bg-white border border-slate-200 flex flex-col"
                      >
                        <span className="text-xs font-bold text-slate-900 leading-tight">
                          {corridor.name}
                        </span>
                        <span className="text-[10px] font-semibold text-sky-600 mt-0.5">
                          {corridor.tag}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/70 text-[11px] text-slate-500">
                  Corporate Office: <strong className="text-slate-800">5, Ikeja Close, Off Oyo Street, Area 2, Garki, Abuja</strong>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 5. COMPANY IN CHARGE (DEVELOPER & LAND CUSTODIAN) + STATUTORY DOCUMENTS */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left: Developer / Company in Charge of the Estate Land */}
          <div
            id="developer-company"
            className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between scroll-mt-28"
          >
            <div>
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-900 text-sky-400 flex items-center justify-center shrink-0">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-sky-600">
                      Company in Charge of Estate Land
                    </div>
                    <h2 className="text-lg font-bold text-slate-900 font-display">
                      {estate.developerName}
                    </h2>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md shrink-0">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  <span>Verified</span>
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed mb-5">
                {estate.developerName} is the authorized real estate development company and land custodian responsible for title perfection, cadastral demarcation, civil infrastructure delivery, and final Deed of Assignment execution for {estate.name}.
              </p>

              {/* Developer Key Profile Grid */}
              {isLoveGate ? (
                <div className="space-y-2.5 text-xs mb-5">
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <BadgeCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                        Corporate Registration &amp; Motto
                      </span>
                      <strong className="text-slate-900">
                        Gallant Grace Properties Limited (RC: 7651567) — ...Hub of Trust and Comfort
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <MapPin className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                        Estate Site Location
                      </span>
                      <strong className="text-slate-900">
                        Behind Tipper Garage, After Grace City Estate, Dantata Bridge Dei-Dei, Abuja
                      </strong>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                          Title Document
                        </span>
                        <strong className="text-slate-900">FCDA R of O</strong>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <Clock className="w-4 h-4 text-sky-600 shrink-0" />
                      <div>
                        <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                          Payment Terms
                        </span>
                        <strong className="text-slate-900">Flexible Payment Plan</strong>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 text-xs mb-5">
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <User className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                        Principal Contact / Managing Director
                      </span>
                      <strong className="text-slate-900">
                        {developer?.contactPerson || 'Authorized Executive Board'}
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <MapPin className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                        Corporate Headquarters Address
                      </span>
                      <strong className="text-slate-900">
                        {developer?.address || `${estate.district}, ${estate.locationCity}`}
                      </strong>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <Phone className="w-4 h-4 text-sky-600 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                          Official Phone
                        </span>
                        <strong className="text-slate-900 font-mono text-[11px] truncate block">
                          {developer?.phone || '+234 800 000 0000'}
                        </strong>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <Mail className="w-4 h-4 text-sky-600 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                          Official Email
                        </span>
                        <strong className="text-slate-900 text-[11px] truncate block">
                          {developer?.businessEmail || 'info@developer.ng'}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Track Record KPIs */}
              <div className="grid grid-cols-3 gap-2.5 mb-5">
                <div className="p-3 rounded-xl bg-slate-900 text-white text-center">
                  <div className="text-base font-extrabold tabular-nums">
                    {developer?.estatesCount || 1}
                  </div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-wider">
                    Estates
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 text-white text-center">
                  <div className="text-base font-extrabold tabular-nums">
                    {(developer?.totalPlotsManaged || estate.totalPlots).toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-wider">
                    Plots Managed
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 text-white text-center">
                  <div className="text-base font-extrabold">
                    {developer?.subscriptionPlan || 'Partner'}
                  </div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-wider">
                    Audit Tier
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEnquiryModalOpen(true)}
                className="py-2.5 px-3 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Message Developer</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingModalOpen(true)}
                className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Book Site Tour</span>
              </button>
            </div>
          </div>

          {/* Right: Types of Documents & Registry Verification */}
          <div
            id="estate-documents"
            className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 scroll-mt-28"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-sky-600">
                  Statutory Title & Technical Dossier
                </div>
                <h2 className="text-lg font-bold text-slate-900 font-display">
                  Available Documents (Land Papers, Layout, TDP & Building Plans)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openDocumentVault(null, null)}
                className="px-3.5 py-2 bg-slate-900 hover:bg-sky-600 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                <span>Open Full Verification Vault</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {estateDocs.map((doc: EstateDocument) => (
                <div
                  key={doc.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-sky-300 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-sky-700 uppercase tracking-wide">
                        <Landmark className="w-3.5 h-3.5 shrink-0" />
                        <span>{doc.categoryLabel}</span>
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded border uppercase ${
                          doc.verifiedStatus === 'VERIFIED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {doc.verifiedStatus === 'VERIFIED' ? 'Verified' : 'In Progress'}
                      </span>
                    </div>

                    <h3 className="text-xs font-bold text-slate-900 leading-snug mb-1.5">
                      {doc.title}
                    </h3>
                    <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed mb-3">
                      {doc.summary}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-slate-200/80 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-slate-500 truncate">
                      {doc.registryRef}
                    </span>
                    <button
                      type="button"
                      onClick={() => openDocumentVault(null, doc.id)}
                      className="text-[11px] font-bold text-sky-600 hover:text-sky-700 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Inspect & Verify →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. APPROVED PAYMENT PLANS & INTERACTIVE INSTALLMENT CALCULATOR */}
        <section
          id="payment-plans"
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 scroll-mt-28"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-6">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-sky-600">
                Developer-Approved Pricing & Spread Options
              </div>
              <h2 className="text-lg font-bold text-slate-900 font-display">
                Official Plot Price Schedule & Payment Plan Calculator
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              All deposits reconciled independently by Finance Officers before receipt issuance.
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Official Size Schedule & Payment Options */}
            <div className="lg:col-span-5 space-y-5">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Official Plot Size Tiers ({estate.name})
                </h3>
                <div className="space-y-2.5">
                  {priceSchedule.map((tier, idx) => (
                    <div
                      key={tier.sizeSqm}
                      onClick={() => setCalcSizeIdx(idx)}
                      className={`p-3.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between ${
                        calcSizeIdx === idx
                          ? 'bg-sky-50/70 border-sky-400'
                          : 'bg-slate-50 border-slate-200/80 hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          {tier.sizeSqm} sqm Plot{' '}
                          <span className="font-mono font-normal text-slate-500">
                            ({tier.dimensions})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {tier.available} Available of {tier.count} Mapped · 30% Deposit: ₦
                          {Math.round(tier.price * 0.3).toLocaleString()}
                        </div>
                      </div>
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                        ₦{tier.price.toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Approved Payment Structures
                </h3>
                <div className="space-y-2">
                  {estate.approvedPaymentOptions.map((opt, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 text-xs text-slate-700 p-2.5 rounded-lg bg-slate-50 border border-slate-100"
                    >
                      <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                      <span>{opt}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Interactive Installment Estimator */}
            <div className="lg:col-span-7 bg-[#0b1526] text-white rounded-2xl p-6 border border-slate-800 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-sky-400" />
                    <h3 className="text-sm font-bold font-display">
                      Interactive Payment Plan Estimator
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-sky-300">
                    {activeTier.sizeSqm} sqm · {activeTier.dimensions}
                  </span>
                </div>

                {/* Plot Tier Selector */}
                <div className="mb-4">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    1. Select Plot Size
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {priceSchedule.map((tier, idx) => (
                      <button
                        key={tier.sizeSqm}
                        type="button"
                        onClick={() => setCalcSizeIdx(idx)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          calcSizeIdx === idx
                            ? 'bg-sky-600 text-white'
                            : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 border border-slate-700'
                        }`}
                      >
                        {tier.sizeSqm} sqm — ₦{(tier.price / 1000000).toFixed(1)}M
                      </button>
                    ))}
                  </div>
                </div>

                {/* Duration Selector */}
                <div className="mb-6">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    2. Select Payment Schedule
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {[
                      { months: 0 as const, label: 'Outright (5% Off)' },
                      { months: 6 as const, label: '6 Months Spread' },
                      { months: 12 as const, label: '12 Months Spread' },
                      { months: 18 as const, label: '18 Months Spread' },
                      { months: 24 as const, label: '24 Months Spread' },
                    ].map((opt) => (
                      <button
                        key={opt.months}
                        type="button"
                        onClick={() => setCalcPlanMonths(opt.months)}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          calcPlanMonths === opt.months
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 border border-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Output Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                  <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      {calcPlanMonths === 0 ? 'Net Outright Total' : '30% Initial Deposit'}
                    </div>
                    <div className="text-xl font-extrabold text-white tabular-nums mt-1">
                      ₦{initialDeposit.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-emerald-400 mt-0.5">
                      {calcPlanMonths === 0
                        ? `Saves ₦${outrightDiscount.toLocaleString()}`
                        : 'Locks Plot Allocation'}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      {calcPlanMonths === 0 ? 'Remaining Balance' : `Monthly (${calcPlanMonths} Mos)`}
                    </div>
                    <div className="text-xl font-extrabold text-sky-400 tabular-nums mt-1">
                      ₦{monthlyInstallment.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {calcPlanMonths === 0 ? 'Instant Final Deed Path' : 'Per Month Milestone'}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Total Approved Value
                    </div>
                    <div className="text-xl font-extrabold text-white tabular-nums mt-1">
                      ₦{netPayable.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Fixed Developer Schedule
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
                <span className="text-[11px] text-slate-400">
                  Request an official pro-forma payment schedule directly from {estate.developerName}.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEnquiryBudget(
                      `₦${netPayable.toLocaleString()} (${activeTier.sizeSqm} sqm · ${
                        calcPlanMonths === 0 ? 'Outright' : `${calcPlanMonths}-Month Plan`
                      })`
                    );
                    setEnquiryNotes(
                      `Requesting pro-forma invoice for ${activeTier.sizeSqm} sqm plot under ${
                        calcPlanMonths === 0
                          ? 'Outright Payment (5% discount)'
                          : `${calcPlanMonths}-Month Installment Plan (30% Deposit: ₦${initialDeposit.toLocaleString()})`
                      }.`
                    );
                    setEnquiryModalOpen(true);
                  }}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Request This Payment Plan →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 7. VERIFIED INFRASTRUCTURE PROGRESS & ESTATE AMENITIES */}
        <section
          id="infrastructure-progress"
          className="grid grid-cols-1 xl:grid-cols-12 gap-6 scroll-mt-28"
        >
          {/* Left: Verified Infrastructure Milestones */}
          <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-5">
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-sky-600">
                  <HardHat className="w-3.5 h-3.5" />
                  <span>Field-Audited Civil Engineering</span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 font-display">
                  Infrastructure & On-Site Construction Progress
                </h2>
              </div>

              <div className="flex items-center gap-3 bg-slate-900 text-white px-4 py-2 rounded-xl shrink-0">
                <span className="text-[11px] text-slate-400 uppercase font-semibold">
                  Overall Progress
                </span>
                <span className="text-base font-extrabold text-emerald-400 tabular-nums">
                  {avgInfraProgress}%
                </span>
              </div>
            </div>

            <div className="space-y-4">
              {estate.infrastructure.map((item) => {
                const statusBadge =
                  item.status === 'VERIFIED_COMPLETED'
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    : item.status === 'IN_PROGRESS'
                    ? 'text-sky-700 bg-sky-50 border-sky-200'
                    : 'text-amber-700 bg-amber-50 border-amber-200';
                const barColor =
                  item.status === 'VERIFIED_COMPLETED' ? 'bg-emerald-500' : 'bg-sky-600';

                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/70"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                      <div>
                        <span className="text-xs font-bold text-slate-900">{item.name}</span>
                        <span className="text-[11px] text-slate-400 ml-2 font-mono">
                          [{item.category}]
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded border uppercase tracking-wider ${statusBadge}`}
                        >
                          {item.status.replace(/_/g, ' ')}
                        </span>
                        <span className="text-xs font-extrabold text-slate-900 tabular-nums w-9 text-right">
                          {item.progressPercent}%
                        </span>
                      </div>
                    </div>

                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden mb-2.5">
                      <div
                        className={`${barColor} h-2 rounded-full transition-all duration-500`}
                        style={{ width: `${item.progressPercent}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>
                        Contractor: <strong className="text-slate-700">{item.responsibleParty}</strong>
                      </span>
                      <span>Target Completion: {item.targetCompletion}</span>
                      {item.verifiedBy && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {item.verifiedBy} {item.verificationDate ? `(${item.verificationDate})` : ''}
                          </span>
                        </span>
                      )}
                    </div>

                    {item.notes && (
                      <p className="text-[11px] text-slate-600 mt-2 pt-2 border-t border-slate-200/60">
                        {item.notes}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Estate Amenities & Community Standards */}
          <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between">
            <div>
              <div className="pb-4 border-b border-slate-100 mb-5">
                <div className="text-[10px] font-bold uppercase tracking-widest text-sky-600">
                  Masterplanned Living Standards
                </div>
                <h2 className="text-lg font-bold text-slate-900 font-display">
                  Approved Estate Amenities
                </h2>
              </div>

              <div className="space-y-2.5 mb-6">
                {estate.amenities.map((amenity, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs font-medium text-slate-800"
                  >
                    <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                <Clock className="w-4 h-4" />
                <span>Ready to Visit {estate.name}?</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Inspect concrete plot beacons, road paving, and physical site boundaries with an accredited field officer.
              </p>
              <button
                type="button"
                onClick={() => setViewingModalOpen(true)}
                className="w-full mt-2 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Schedule Accompanied Viewing
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Plot Full Specifications Modal */}
      {specsPlot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
          onClick={() => setSpecsPlot(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200"
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 mb-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-sky-600">
                  Cadastral Plot Dossier · {estate.name}
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 font-mono mt-0.5">
                  Plot {specsPlot.plotRef}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSpecsPlot(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs mb-5">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] uppercase text-slate-400 block">Status</span>
                <strong className="text-slate-900">{specsPlot.status}</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] uppercase text-slate-400 block">Demarcated Area</span>
                <strong className="text-slate-900">{specsPlot.sizeSqm} sqm ({specsPlot.dimensions})</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] uppercase text-slate-400 block">Approved Price</span>
                <strong className="text-slate-900 tabular-nums">₦{specsPlot.priceApproved.toLocaleString()}</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] uppercase text-slate-400 block">30% Initial Deposit</span>
                <strong className="text-sky-700 tabular-nums">₦{Math.round(specsPlot.priceApproved * 0.3).toLocaleString()}</strong>
              </div>
              <div className="col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] uppercase text-slate-400 block">Classification & Payment Options</span>
                <strong className="text-slate-900">
                  {specsPlot.category} · {specsPlot.paymentOptions.join(' · ')}
                </strong>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const target = specsPlot;
                  setSpecsPlot(null);
                  openDocumentVault(target, null);
                }}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-sky-600" />
                <span>View TDP & Building Plans</span>
              </button>
              {specsPlot.status === 'AVAILABLE' && (
                <button
                  type="button"
                  onClick={() => {
                    const target = specsPlot;
                    setSpecsPlot(null);
                    openPlotReservationEnquiry(target);
                  }}
                  className="px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  Reserve Plot {specsPlot.plotRef}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Enquiry / Reservation Modal */}
      {enquiryModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
          onClick={() => setEnquiryModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200"
          >
            <h3 className="text-xl font-bold text-slate-900 font-display mb-1">
              Submit Enquiry to {estate.developerName}
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              Connect directly with the developer&apos;s authorized sales desk. No account registration required.
            </p>

            <form onSubmit={handleEnquirySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Emeka Nwosu"
                  value={enquiryName}
                  onChange={(e) => setEnquiryName(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="emeka@example.com"
                    value={enquiryEmail}
                    onChange={(e) => setEnquiryEmail(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone / WhatsApp</label>
                  <input
                    type="tel"
                    required
                    placeholder="+234 800 000 0000"
                    value={enquiryPhone}
                    onChange={(e) => setEnquiryPhone(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Plot of Interest</label>
                <input
                  type="text"
                  value={
                    selectedPlot
                      ? `Plot ${selectedPlot.plotRef} (${selectedPlot.sizeSqm} sqm — ₦${selectedPlot.priceApproved.toLocaleString()})`
                      : `General Allocation — ${estate.name}`
                  }
                  readOnly
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Selected Budget / Plan</label>
                <input
                  type="text"
                  value={enquiryBudget}
                  onChange={(e) => setEnquiryBudget(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Special Requirements</label>
                <textarea
                  rows={3}
                  placeholder="Inquire about payment schedules, allocation timelines, or survey plans..."
                  value={enquiryNotes}
                  onChange={(e) => setEnquiryNotes(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEnquiryModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-lg shadow cursor-pointer"
                >
                  Send Enquiry to Developer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Viewing Appointment Modal */}
      {viewingModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
          onClick={() => setViewingModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200"
          >
            <h3 className="text-xl font-bold text-slate-900 font-display mb-1">
              Book Physical Site Inspection
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              Arrange an accompanied viewing with an assigned sales officer at {estate.name}, {estate.district}.
            </p>

            <form onSubmit={handleViewingSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Emeka Nwosu"
                  value={enquiryName}
                  onChange={(e) => setEnquiryName(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    placeholder="+234 800 000 0000"
                    value={enquiryPhone}
                    onChange={(e) => setEnquiryPhone(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    placeholder="email@domain.com"
                    value={enquiryEmail}
                    onChange={(e) => setEnquiryEmail(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Date</label>
                  <input
                    type="date"
                    required
                    value={viewingDate}
                    onChange={(e) => setViewingDate(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Time</label>
                  <select
                    value={viewingTime}
                    onChange={(e) => setViewingTime(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  >
                    <option value="10:00 AM">10:00 AM (Morning Session)</option>
                    <option value="11:30 AM">11:30 AM (Mid-day Session)</option>
                    <option value="02:00 PM">02:00 PM (Afternoon Session)</option>
                    <option value="04:00 PM">04:00 PM (Late Afternoon Session)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Inspection Focus</label>
                <textarea
                  rows={2}
                  value={viewingNotes}
                  onChange={(e) => setViewingNotes(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setViewingModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg shadow cursor-pointer"
                >
                  Confirm Inspection Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Client Document Vault & Registry Verification Modal */}
      <PropertyDocumentsModal
        isOpen={docsModalOpen}
        onClose={() => setDocsModalOpen(false)}
        estate={estate}
        selectedPlot={docsScopedPlot}
        initialDocId={docsInitialId}
      />

      {/* Interactive Fullscreen Image Lightbox for Love Gate Estate Proposed Site Layout */}
      {isLoveGate && loveGateLayoutOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-md flex flex-col"
          onClick={() => setLoveGateLayoutOpen(false)}
        >
          <div
            className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#0b1526] border-b border-white/10 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                Gallant Grace Properties Limited · RC: 7651567 · Dei-Dei, Abuja
              </div>
              <div className="text-sm sm:text-base font-bold truncate">
                Proposed Site Layout — Love Gate Estate
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLightboxZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono text-sky-300 w-12 text-center">
                {Math.round(lightboxZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setLightboxZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxZoom(1)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setLoveGateLayoutOpen(false)}
                className="p-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                title="Close Viewer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            className="flex-1 overflow-auto flex items-center justify-center p-4 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={LOVE_GATE_ASSETS.siteLayout}
              alt="Proposed Site Layout for Gallant Grace Love Gate Estate Dei-Dei Abuja"
              style={{
                transform: `scale(${lightboxZoom})`,
                transformOrigin: 'center center',
              }}
              className="max-h-[82vh] max-w-[94vw] object-contain rounded-xl bg-white shadow-2xl border border-white/15 transition-transform duration-200 p-2"
            />
          </div>
        </div>
      )}

      {/* Interactive Fullscreen Image Lightbox for Clickable Velvet Villa Gallery */}
      {isVelvetVilla && lightboxIndex !== null && velvetGalleryItems[lightboxIndex] && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-md flex flex-col"
          onClick={() => setLightboxIndex(null)}
        >
          {/* Top Lightbox Toolbar */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#0b1526] border-b border-white/10 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                {velvetGalleryItems[lightboxIndex].badge} · Image {lightboxIndex + 1} of{' '}
                {velvetGalleryItems.length}
              </div>
              <div className="text-sm sm:text-base font-bold truncate">
                {velvetGalleryItems[lightboxIndex].title}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLightboxZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono text-sky-300 w-12 text-center">
                {Math.round(lightboxZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setLightboxZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxZoom(1)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="p-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                title="Close Viewer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Center Zoomable Image Canvas */}
          <div
            className="flex-1 overflow-auto flex items-center justify-center p-4 sm:p-8 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setLightboxIndex(
                  (prev) =>
                    ((prev ?? 0) - 1 + velvetGalleryItems.length) % velvetGalleryItems.length
                );
                setLightboxZoom(1);
              }}
              className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-slate-900/90 hover:bg-sky-600 text-white border border-white/15 shadow-lg cursor-pointer"
              title="Previous Image"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <img
              src={velvetGalleryItems[lightboxIndex].src}
              alt={velvetGalleryItems[lightboxIndex].title}
              style={{
                transform: `scale(${lightboxZoom})`,
                transformOrigin: 'center center',
              }}
              className="max-h-[75vh] max-w-[92vw] object-contain rounded-xl shadow-2xl border border-white/15 transition-transform duration-200"
            />

            <button
              type="button"
              onClick={() => {
                setLightboxIndex((prev) => ((prev ?? 0) + 1) % velvetGalleryItems.length);
                setLightboxZoom(1);
              }}
              className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-slate-900/90 hover:bg-sky-600 text-white border border-white/15 shadow-lg cursor-pointer"
              title="Next Image"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Bottom Caption & Thumbnail Switcher */}
          <div
            className="px-4 sm:px-6 py-3 bg-[#0b1526] border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="max-w-2xl">{velvetGalleryItems[lightboxIndex].subtitle}</span>
            <div className="flex items-center gap-2">
              {velvetGalleryItems.map((thumb, idx) => (
                <button
                  key={thumb.id}
                  type="button"
                  onClick={() => {
                    setLightboxIndex(idx);
                    setLightboxZoom(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    idx === lightboxIndex
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {thumb.id === 'aerial' ? '1. 3D Aerial' : '2. Coloured Layout'}
                </button>
              ))}
              {lightboxIndex === 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setLightboxIndex(null);
                    scrollToSection('velvet-3d-land-layout');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                >
                  Open Interactive 3D Land View →
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
