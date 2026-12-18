import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { usePlatform } from '../../context/PlatformContext';
import { Estate, Plot } from '../../types';
import {
  Search,
  MapPin,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Layers,
  FileText,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { PropertyDocumentsModal } from './PropertyDocumentsModal';
import { AdminMediaShowcase } from './AdminMediaShowcase';
import { PLATFORM_LOGO_SRC } from '../common/Navbar';

interface MarketplaceHomeProps {
  onOpenDeveloperModal: () => void;
  onSelectEstate: (estateId: string) => void;
  onSelectPlotForEnquiry: (plot: Plot) => void;
  onNavigate?: (path: string) => void;
}

const HERO_SLIDES = [
  {
    id: 'slide-velvet-villa',
    estateId: 'estate-velvet-villa',
    badge: 'Flagship Pilot · Apo Gude, Abuja FCT · 1,000 Plots',
    titlePrefix: 'Find Your Next Property.',
    titleHighlight: 'Own With Confidence.',
    subtitle:
      'Velvet Villa Estate — 1,000-plot masterplanned development with verified cadastral demarcations, FCDA-aligned documentation, paved roads, and flexible payment milestones.',
    priceTag: 'From ₦7,000,000',
    image: '/src/assets/images/hero_abuja_estate_1794323126147.jpg',
  },
  {
    id: 'slide-love-gate',
    estateId: 'estate-love-gate',
    badge: 'Airport Road Growth Corridor · Abuja',
    titlePrefix: 'Smart Land Banking.',
    titleHighlight: 'Verified Title Security.',
    subtitle:
      'Love Gate Estate — masterplanned plots along Airport Road with perimeter fencing, drainage works, and transparent title verification.',
    priceTag: 'From ₦8,500,000',
    image: '/src/assets/images/love_gate_estate_1794401207353.jpg',
  },
  {
    id: 'slide-cedar-crest',
    estateId: 'estate-cedar-crest',
    badge: 'Coastal Urban Living · Lekki, Lagos',
    titlePrefix: 'Prime Urban Estates.',
    titleHighlight: 'Built for Lasting Value.',
    subtitle:
      'Cedar Crest Lekki — gated residential living with solar streetlighting, green boulevards, and independently verified developer records.',
    priceTag: 'From ₦18,000,000',
    image: '/src/assets/images/cedar_crest_lekki_1794323126371.jpg',
  },
  {
    id: 'slide-silver-valley',
    estateId: 'estate-silver-valley',
    badge: 'Executive Enclave · Guzape, Abuja',
    titlePrefix: 'Signature Residences.',
    titleHighlight: 'Direct From Developers.',
    subtitle:
      'Silver Valley Guzape — hilltop executive residential plots backed by ShieldNet Hub digital Property Passports and live infrastructure tracking.',
    priceTag: 'From ₦28,000,000',
    image: '/src/assets/images/silver_valley_guzape_1794323127149.jpg',
  },
];

export const MarketplaceHome: React.FC<MarketplaceHomeProps> = ({
  onSelectEstate,
  onSelectPlotForEnquiry,
  onNavigate,
}) => {
  const { estates, plots, setActivePage, adminMediaListings } = usePlatform();

  const heroSlides = useMemo(() => {
    const adminHeroSlides = adminMediaListings
      .filter((item) => item.isPublished && item.placementLocations.includes('HOME_HERO'))
      .map((item) => ({
        id: `admin-hero-${item.id}`,
        estateId: item.linkedEstateId || 'estate-velvet-villa',
        badge: `${item.availabilityLabel} · ${item.district}, ${item.city}`,
        titlePrefix: item.title,
        titleHighlight: `₦${item.priceNgn.toLocaleString()}`,
        subtitle: item.description,
        priceTag: item.paymentPlanText || `From ₦${item.priceNgn.toLocaleString()}`,
        image: item.images[0]?.src || '/src/assets/images/hero_abuja_estate_1794323126147.jpg',
        video: item.videos[0]?.src,
      }));
    return [
      ...adminHeroSlides,
      ...HERO_SLIDES.map((s) => ({ ...s, video: undefined as string | undefined })),
    ];
  }, [adminMediaListings]);

  // Hero Slideshow State (4.5s smooth auto-advance with live progress indicator)
  const SLIDE_DURATION_MS = 4500;
  const [activeSlide, setActiveSlide] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);

  useEffect(() => {
    if (activeSlide >= heroSlides.length) {
      setActiveSlide(0);
    }
  }, [heroSlides.length, activeSlide]);

  useEffect(() => {
    if (heroPaused || heroSlides.length === 0) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, SLIDE_DURATION_MS);
    return () => clearInterval(timer);
  }, [heroPaused, heroSlides.length]);

  const currentSlide = heroSlides[activeSlide] || heroSlides[0];

  const handleInspectDocuments = (estate: Estate, plot: Plot | null = null) => {
    setDocsTarget({ estate, plot });
    fetch('/api/public/visitor-event', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'ShieldNetHub',
      },
      body: JSON.stringify({
        visitorSessionId: `doc-${Date.now()}`,
        visitorName: plot ? `Document Inspector (Plot ${plot.plotRef})` : `Document Inspector (${estate.locationCity})`,
        pageVisited: `/estates/${estate.slug}/documents`,
        estateId: estate.id,
        estateName: estate.name,
        developerId: estate.developerId,
        eventType: 'DOCUMENT_INSPECTION',
        triggerAiFollowup: true,
      }),
    }).catch(() => {});
  };

  // Search and filter states
  const [searchLocation, setSearchLocation] = useState('All');
  const [searchCategory, setSearchCategory] = useState('All');
  const [searchBudget, setSearchBudget] = useState('All');
  const [searchSize, setSearchSize] = useState('All');
  const [activeEstateFilter, setActiveEstateFilter] = useState('ALL');
  const [docsTarget, setDocsTarget] = useState<{ estate: Estate; plot?: Plot | null } | null>(null);

  const navigateTo = (path: string, fallbackPage?: any) => {
    if (onNavigate) {
      onNavigate(path);
    } else if (fallbackPage) {
      setActivePage(fallbackPage);
    }
  };

  // Filter estates
  const filteredEstates = estates.filter((estate) => {
    if (
      searchLocation !== 'All' &&
      !estate.locationCity.toLowerCase().includes(searchLocation.toLowerCase()) &&
      !estate.locationState.toLowerCase().includes(searchLocation.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  // Filter plots
  const filteredPlots = plots.filter((plot) => {
    if (activeEstateFilter !== 'ALL' && plot.estateId !== activeEstateFilter) return false;
    if (searchCategory !== 'All' && plot.category !== searchCategory) return false;
    if (searchSize !== 'All') {
      const sizeVal = parseInt(searchSize, 10);
      if (plot.sizeSqm !== sizeVal) return false;
    }
    if (searchBudget !== 'All') {
      if (searchBudget === 'under-10m' && plot.priceApproved >= 10000000) return false;
      if (searchBudget === '10m-20m' && (plot.priceApproved < 10000000 || plot.priceApproved > 20000000)) return false;
      if (searchBudget === 'over-20m' && plot.priceApproved <= 20000000) return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* 1. Animated Multi-Slide Hero Showcase */}
      <section
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative bg-slate-950 text-white overflow-hidden pt-5 sm:pt-7 pb-6 lg:pb-8 px-4 sm:px-8"
      >
        {/* Animated Background Slides with Subtle Ken Burns Zoom */}
        <div className="absolute inset-0 z-0">
          <AnimatePresence mode="sync">
            {currentSlide.video && currentSlide.image.includes('hero_abuja_estate') ? (
              <motion.video
                key={currentSlide.id}
                src={currentSlide.video}
                autoPlay
                muted
                loop
                playsInline
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.45 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9 }}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <motion.img
                key={currentSlide.id}
                src={currentSlide.image}
                alt={currentSlide.badge}
                initial={{ opacity: 0, scale: 1.08 }}
                animate={{ opacity: 0.42, scale: 1.0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            )}
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-slate-950/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/65 to-transparent" />
        </div>

        <div className="relative z-10 w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-10">
            <div className="max-w-3xl">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentSlide.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wide text-sky-400 mb-4 uppercase">
                    <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                    <span>{currentSlide.badge}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-sky-200">{currentSlide.priceTag}</span>
                  </div>

                  <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight font-display mb-5">
                    {currentSlide.titlePrefix}{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-sky-200">
                      {currentSlide.titleHighlight}
                    </span>
                  </h1>

                  <p className="text-base sm:text-lg text-slate-300 font-normal leading-relaxed max-w-2xl mb-6">
                    {currentSlide.subtitle}
                  </p>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectEstate(currentSlide.estateId)}
                      className="px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-bold rounded-xl shadow-lg shadow-sky-900/30 transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <span>Inspect Featured Estate</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('/properties', 'properties')}
                      className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs sm:text-sm font-bold rounded-xl backdrop-blur-sm transition-all cursor-pointer"
                    >
                      Browse Verified Plots
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Slide Controls & Animated Auto-Slide Progress Bar */}
            <div className="flex flex-col items-start lg:items-end gap-2 self-start lg:self-end">
              <div className="text-[11px] font-semibold text-sky-300/90 flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
                <span>
                  Slide {activeSlide + 1} of {heroSlides.length} ·{' '}
                  {heroPaused ? 'Paused on Hover' : 'Auto-Sliding'}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Previous slide"
                  onClick={() =>
                    setActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
                  }
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-1.5">
                  {heroSlides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Slide ${idx + 1}`}
                      onClick={() => setActiveSlide(idx)}
                      className={`relative h-2.5 rounded-full overflow-hidden transition-all duration-300 cursor-pointer ${
                        idx === activeSlide ? 'w-12 bg-white/25' : 'w-2.5 bg-white/35 hover:bg-white/60'
                      }`}
                    >
                      {idx === activeSlide && (
                        <motion.div
                          key={`${s.id}-${heroPaused ? 'paused' : 'playing'}`}
                          initial={{ width: '0%' }}
                          animate={{ width: heroPaused ? '50%' : '100%' }}
                          transition={{
                            duration: heroPaused ? 0.2 : SLIDE_DURATION_MS / 1000,
                            ease: 'linear',
                          }}
                          className="h-full bg-sky-400 rounded-full"
                        />
                      )}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  aria-label="Next slide"
                  onClick={() => setActiveSlide((prev) => (prev + 1) % heroSlides.length)}
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          {/* Search Interface Container */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="bg-white/95 backdrop-blur-md rounded-2xl p-4 sm:p-6 shadow-2xl border border-slate-200 text-slate-900 w-full max-w-6xl"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              {/* Location */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
                  Location / City
                </label>
                <div className="relative">
                  <select
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none appearance-none font-medium cursor-pointer"
                  >
                    <option value="All">All Locations (Abuja & Lagos)</option>
                    <option value="Abuja">Abuja FCT (Apo Gude & Guzape)</option>
                    <option value="Lagos">Lagos State (Lekki & Epe)</option>
                  </select>
                  <MapPin className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>

              {/* Property Category */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
                  Category
                </label>
                <select
                  value={searchCategory}
                  onChange={(e) => setSearchCategory(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none font-medium cursor-pointer"
                >
                  <option value="All">All Categories</option>
                  <option value="Residential Regular">Residential Regular</option>
                  <option value="Residential Corner Piece">Residential Corner Piece</option>
                  <option value="Commercial Boulevard">Commercial Boulevard</option>
                </select>
              </div>

              {/* Budget Range */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
                  Budget Range (NGN)
                </label>
                <select
                  value={searchBudget}
                  onChange={(e) => setSearchBudget(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none font-medium cursor-pointer"
                >
                  <option value="All">Any Budget</option>
                  <option value="under-10m">Under ₦10,000,000</option>
                  <option value="10m-20m">₦10,000,000 – ₦20,000,000</option>
                  <option value="over-20m">₦20,000,000+</option>
                </select>
              </div>

              {/* Plot Size */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
                  Plot Size
                </label>
                <select
                  value={searchSize}
                  onChange={(e) => setSearchSize(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none font-medium cursor-pointer"
                >
                  <option value="All">All Sizes</option>
                  <option value="250">250 sqm (Medium Residence)</option>
                  <option value="350">350 sqm (Family Duplex)</option>
                  <option value="500">500 sqm (Luxury Villa)</option>
                </select>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>All listings feature developer-approved prices and verified cadastral surveys.</span>
              </div>
              <button
                onClick={() => {
                  const target = document.getElementById('featured-estates');
                  target?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-6 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Search Properties ({filteredPlots.length} Available)</span>
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 1B. Admin Featured Properties & Walkthrough Showcases */}
      <AdminMediaShowcase
        location="HOME_FEATURED"
        sectionEyebrow="Spotlight Releases & Media"
        sectionTitle="Featured Properties & Walkthrough Tours"
        sectionSubtitle="Newly uploaded properties, verified pricing, photos, and site walkthrough videos."
        onSelectEstate={onSelectEstate}
      />

      {/* 2. Featured Participating Estates Section */}
      <section id="featured-estates" className="pt-6 sm:pt-8 pb-14 sm:pb-20 px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 w-full">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 pb-4 border-b border-slate-200"
        >
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-600 mb-2">
              Verified Partner Developments
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-display">
              Featured Master-Planned Estates
            </h2>
            <p className="text-slate-500 text-sm mt-1 max-w-xl">
              Discover approved residential and investment properties directly from credentialed developers across Abuja and Lagos.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 hidden sm:inline">
              Showing <span className="font-semibold text-slate-900">{filteredEstates.length}</span> active master-planned estates
            </span>
            <button
              onClick={() => navigateTo('/estates', 'estates')}
              className="px-4 py-2 bg-slate-900 hover:bg-sky-600 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>Explore All Estates & Compare</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-8">
          {filteredEstates.map((estate, idx) => {
            const isPilot = estate.id === 'estate-velvet-villa';
            return (
              <motion.div
                key={estate.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ duration: 0.42, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -4 }}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition-shadow duration-300 flex flex-col group"
              >
                {/* Estate Photograph */}
                <div
                  onClick={() => onSelectEstate(estate.id)}
                  className="relative h-56 sm:h-64 overflow-hidden bg-slate-900 cursor-pointer"
                >
                  <img
                    src={estate.heroImage}
                    alt={estate.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                  {/* Top Indicators */}
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                    <span className="text-[11px] font-semibold bg-slate-900/80 backdrop-blur-md text-white px-3 py-1 rounded-md border border-white/20">
                      {isPilot ? 'Flagship Pilot Estate' : 'Verified Partner'}
                    </span>
                    <span className="text-[11px] font-semibold bg-emerald-600/90 text-white px-2.5 py-1 rounded-md backdrop-blur-sm">
                      {estate.status}
                    </span>
                  </div>

                  {/* Bottom Image Overlay Details */}
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <div className="flex items-center gap-1.5 text-xs text-sky-300 font-medium mb-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>
                        {estate.district}, {estate.locationCity}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold tracking-tight font-display">{estate.name}</h3>
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-3">
                      <span className="font-semibold text-slate-700">{estate.developerName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-sky-600">{estate.totalPlots.toLocaleString()} Total Plots</span>
                      <span aria-hidden="true">·</span>
                      <span>{estate.availablePlots.toLocaleString()} Available</span>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-4">
                      {estate.description}
                    </p>

                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 mb-4">
                      <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
                        Approved Starting Price
                      </div>
                      <div className="text-lg font-bold text-slate-900 tabular-nums">
                        ₦{estate.startingPrice.toLocaleString()}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ({estate.plotSizesAvailable[0]})
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        Available Sizes: {estate.plotSizesAvailable.join(' · ')}
                      </div>
                    </div>

                    <div className="space-y-1.5 mb-6">
                      {estate.amenities.slice(0, 3).map((amenity, idxA) => (
                        <div key={idxA} className="flex items-center gap-2 text-xs text-slate-600">
                          <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          <span className="truncate">{amenity}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-4 border-t border-slate-100 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleInspectDocuments(estate, null)}
                      className="py-2.5 px-3.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-sky-600" />
                      <span>View Documents</span>
                    </button>
                    <button
                      onClick={() => onSelectEstate(estate.id)}
                      className="flex-1 py-2.5 px-3 rounded-lg bg-slate-900 hover:bg-sky-600 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap cursor-pointer"
                    >
                      <span>Explore Estate</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 3. Direct Plot Inventory Discovery */}
      <section className="bg-white py-16 px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 border-y border-slate-200 w-full">
        <div className="w-full">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8"
          >
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-600 mb-1">
                Cadastral Inventory
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-display">
                Browse Verified Plot Allocations
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => navigateTo('/properties', 'properties')}
                className="px-4 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Open Full Cadastral Map View</span>
              </button>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  onClick={() => setActiveEstateFilter('ALL')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    activeEstateFilter === 'ALL'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Estates ({plots.length})
                </button>
                <button
                  onClick={() => setActiveEstateFilter('estate-velvet-villa')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    activeEstateFilter === 'estate-velvet-villa'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Velvet Villa Apo Gude
                </button>
              </div>
            </div>
          </motion.div>

          {/* Plots Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredPlots.slice(0, 12).map((plot, idx) => {
              let statusBadge = 'bg-emerald-50 text-emerald-700 border-emerald-200';
              if (plot.status === 'RESERVED') {
                statusBadge = 'bg-amber-50 text-amber-700 border-amber-200';
              } else if (plot.status === 'SOLD') {
                statusBadge = 'bg-slate-100 text-slate-500 border-slate-200';
              }

              return (
                <motion.div
                  key={plot.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.35, delay: (idx % 4) * 0.05 }}
                  whileHover={{ y: -3 }}
                  className="p-5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-sky-300 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <span className="text-xs font-bold text-slate-900 font-mono">
                          {plot.plotRef}
                        </span>
                        <div className="text-[11px] text-slate-500 truncate max-w-[160px]">
                          {plot.estateName}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded border uppercase tracking-wider ${statusBadge}`}
                      >
                        {plot.status}
                      </span>
                    </div>

                    <div className="space-y-1 my-3 text-xs text-slate-600">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Dimension:</span>
                        <span className="font-medium text-slate-700 font-mono">{plot.dimensions}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Total Area:</span>
                        <span className="font-semibold text-slate-800">{plot.sizeSqm} sqm</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Category:</span>
                        <span className="font-medium text-slate-700 truncate max-w-[140px]">
                          {plot.category}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200/80">
                      <div className="text-[10px] uppercase text-slate-400 font-medium">
                        Approved Price
                      </div>
                      <div className="text-base font-bold text-slate-900 tabular-nums">
                        ₦{plot.priceApproved.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const parentEstate = estates.find((e) => e.id === plot.estateId) || estates[0];
                        if (parentEstate) handleInspectDocuments(parentEstate, plot);
                      }}
                      className="py-1.5 px-2.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                      title="View & Verify Plot TDP, Layout, and Building Plans"
                    >
                      <FileText className="w-3 h-3 text-sky-600" />
                      <span>View Docs</span>
                    </button>
                    {plot.status === 'AVAILABLE' ? (
                      <button
                        onClick={() => onSelectPlotForEnquiry(plot)}
                        className="flex-1 py-1.5 px-3 bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1 shadow-sm whitespace-nowrap cursor-pointer"
                      >
                        <span>Enquire / Book</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    ) : (
                      <button
                        onClick={() => onSelectEstate(plot.estateId)}
                        className="flex-1 py-1.5 px-3 bg-slate-200 text-slate-600 hover:text-slate-900 text-xs font-medium rounded-lg transition-colors text-center whitespace-nowrap cursor-pointer"
                      >
                        Estate Status
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. How It Works Section */}
      <section className="bg-slate-100 py-16 px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 border-t border-slate-200 w-full">
        <div className="w-full">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
            className="text-center max-w-2xl mx-auto mb-12"
          >
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-600 mb-2">
              The Connected Model
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-display">
              One Platform. Complete Property Lifecycle.
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-2">
              Seamless connection between the public property discovery marketplace and private enterprise execution.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Discover & Inspect',
                desc: 'Browse verified estate layouts. Inspect approved boundary demarcations and request physical on-site viewings without an account barrier.',
              },
              {
                step: '02',
                title: 'Reserve & Verify',
                desc: 'Submit structured plot reservations. Authorized sales managers review requests, lock inventory, and finance teams verify transfers.',
              },
              {
                step: '03',
                title: 'Own & Oversee',
                desc: 'Access your digital Property Passport, audit real-time estate road and power milestones, and request resident maintenance services.',
              },
            ].map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.1 }}
                whileHover={{ y: -4 }}
                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold text-sm mb-4">
                  {item.step}
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 border-t border-slate-800 text-xs w-full">
        <div className="w-full flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-3">
            <div className="logo-shine-pulse logo-surface bg-white px-3 py-1.5 rounded-xl border border-sky-200/80">
              <img
                src={PLATFORM_LOGO_SRC}
                alt="ShieldNet Hub"
                className="h-10 w-auto object-contain"
              />
            </div>
            <span className="text-slate-600">·</span>
            <span>ShieldNetCore Technologies</span>
            <span className="text-slate-600">·</span>
            <span>www.shieldnethub.com.ng</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 sm:gap-6">
            <button
              onClick={() => navigateTo('/estates', 'estates')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Estates
            </button>
            <button
              onClick={() => navigateTo('/properties', 'properties')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Properties
            </button>
            <button
              onClick={() => navigateTo('/about', 'about')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              About Us
            </button>
            <button
              onClick={() => navigateTo('/contact', 'about')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Contact
            </button>
          </div>
        </div>
      </footer>

      {/* Client Document Vault & Registry Verification Modal */}
      <PropertyDocumentsModal
        isOpen={!!docsTarget}
        onClose={() => setDocsTarget(null)}
        estate={docsTarget?.estate || null}
        selectedPlot={docsTarget?.plot || null}
      />
    </div>
  );
};
