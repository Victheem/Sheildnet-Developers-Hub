import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { usePlatform } from '../../context/PlatformContext';
import {
  Shield,
  Lock,
  Cpu,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

interface AboutUsPageProps {
  onOpenDeveloperModal: () => void;
}

const ABOUT_SLIDES = [
  {
    id: 'about-slide-platform',
    badge: 'ShieldNetCore Technologies · Real Estate Intelligence',
    title: 'About ShieldNet Hub',
    subtitle:
      'Where technology meets trusted real estate — connecting verified estate developers, buyers, and transparent property governance on one unified platform.',
    image: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_12.45.35_AM_41118b65.jpeg',
    objectPosition: 'center 25%',
  },
  {
    id: 'about-slide-trust',
    badge: 'Verified Land Documentation · Transparent Contracts',
    title: 'Built on Proof, Clarity & Ownership Security',
    subtitle:
      'From cadastral site layouts and statutory title checks to verified payment receipts and digital Property Passports, every transaction is backed by accountable records.',
    image: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_12.50.45_AM_74201324.jpeg',
    objectPosition: 'center 22%',
  },
];

export const AboutUsPage: React.FC<AboutUsPageProps> = () => {
  const { setSelectedMarketplaceEstateId, setActivePage } = usePlatform();
  const SLIDE_DURATION_MS = 4800;
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % ABOUT_SLIDES.length);
    }, SLIDE_DURATION_MS);
    return () => clearInterval(timer);
  }, [paused]);

  const currentSlide = ABOUT_SLIDES[activeSlide];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-screen bg-slate-50 text-slate-900 pb-24"
    >
      {/* Full-Bleed Animated Background Slideshow Header */}
      <section
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="relative bg-slate-950 text-white py-24 sm:py-32 px-4 sm:px-8 border-b border-slate-800 overflow-hidden"
      >
        {/* Animated Background Images */}
        <div className="absolute inset-0 z-0">
          <AnimatePresence mode="sync">
            <motion.img
              key={currentSlide.id}
              src={currentSlide.image}
              alt={currentSlide.title}
              style={{ objectPosition: currentSlide.objectPosition }}
              initial={{ opacity: 0, scale: 1.07 }}
              animate={{ opacity: 0.52, scale: 1.0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-slate-950/45" />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/40 to-slate-950/60" />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto text-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300 mb-3 bg-slate-900/75 backdrop-blur-md px-4 py-1.5 rounded-full border border-sky-400/30">
                <Shield className="w-3.5 h-3.5 text-sky-400" />
                <span>{currentSlide.badge}</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight font-display mb-4 drop-shadow-sm">
                {currentSlide.title}
              </h1>
              <p className="text-sm sm:text-lg text-slate-200 leading-relaxed font-sans max-w-3xl mx-auto">
                {currentSlide.subtitle}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Slideshow Controls & Animated Progress Pills */}
          <div className="mt-8 flex items-center justify-center gap-3">
            <button
              type="button"
              aria-label="Previous about slide"
              onClick={() =>
                setActiveSlide((prev) => (prev - 1 + ABOUT_SLIDES.length) % ABOUT_SLIDES.length)
              }
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              {ABOUT_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`About slide ${idx + 1}`}
                  onClick={() => setActiveSlide(idx)}
                  className={`relative h-2.5 rounded-full overflow-hidden transition-all duration-300 cursor-pointer ${
                    idx === activeSlide ? 'w-14 bg-white/30' : 'w-3 bg-white/40 hover:bg-white/70'
                  }`}
                >
                  {idx === activeSlide && (
                    <motion.div
                      key={`${s.id}-${paused ? 'paused' : 'playing'}`}
                      initial={{ width: '0%' }}
                      animate={{ width: paused ? '50%' : '100%' }}
                      transition={{
                        duration: paused ? 0.2 : SLIDE_DURATION_MS / 1000,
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
              aria-label="Next about slide"
              onClick={() => setActiveSlide((prev) => (prev + 1) % ABOUT_SLIDES.length)}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 text-[11px] text-sky-200/90 font-semibold inline-flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-sky-400" />
            <span>
              Slide {activeSlide + 1} of {ABOUT_SLIDES.length} ·{' '}
              {paused ? 'Paused on Hover' : 'Auto-Sliding'}
            </span>
          </div>
        </div>
      </section>

      <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 pt-12 space-y-12">
        {/* Core Vision */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4 }}
          className="bg-white p-8 sm:p-10 rounded-2xl border border-slate-200 shadow-sm space-y-4"
        >
          <h2 className="text-2xl font-bold text-slate-900 font-display">
            The Digital Operating Ecosystem for Property Commerce
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            ShieldNet Hub is not another generic property listing site or simple broker directory. It is an intelligent, multi-tenant property commerce and estate operations ecosystem connecting property developers, estate owners, agents, buyers, investors, and estate management teams through one digital platform.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            It brings the entire property business lifecycle together: property discovery, estate advertising, cadastral plot inventory, customer acquisition, field sales management, viewing appointments, reservations, independent payment reconciliation, post-sale buyer relationship management (Buyer Property Passports), and physical infrastructure milestone tracking.
          </p>
        </motion.div>

        {/* Intellectual Property & Multi-Tenant Architecture */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: 0.05 }}
            whileHover={{ y: -4 }}
            className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold mb-4">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 font-display mb-2">
              Platform Ownership & Tenant Isolation
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              ShieldNet Technologies retains exclusive ownership and control of the reusable platform software, source code, multi-tenant architecture, and AI orchestration. Each participating developer operates within a strictly isolated private business workspace with zero data leakage.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: 0.12 }}
            whileHover={{ y: -4 }}
            className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold mb-4">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 font-display mb-2">
              Governed Real Estate AI Fleet
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Our 10 specialized AI agents operate within strictly audited semantic guardrails. In accordance with platform governance, AI agents cannot independently approve reservations, alter prices, or confirm that payments have been received without authorized human verification.
            </p>
          </motion.div>
        </div>

        {/* First Pilot Estate */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="bg-gradient-to-br from-slate-900 to-slate-950 text-white p-8 sm:p-10 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6"
        >
          <div>
            <span className="text-[10px] font-bold text-sky-400 uppercase tracking-widest block mb-1">
              Active Demonstration Pilot
            </span>
            <h3 className="text-xl font-bold font-display">Velvet Villa, Apo Gude, Abuja FCT</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-lg leading-relaxed">
              Velvet Villa serves as the live pilot demonstrating how participating developers showcase inventory, capture enquiries, coordinate field agents, approve reservations, and verify collections on ShieldNet Hub.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setSelectedMarketplaceEstateId('estate-velvet-villa')}
              className="px-5 py-3 bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold rounded-xl shadow transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5"
            >
              <span>Explore Velvet Villa Pilot</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setActivePage('estates')}
              className="px-5 py-3 bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold rounded-xl shadow transition-colors whitespace-nowrap cursor-pointer"
            >
              Explore All Verified Estates
            </button>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};
