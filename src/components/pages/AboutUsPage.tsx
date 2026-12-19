import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { usePlatform } from '../../context/PlatformContext';
import heroAbujaEstateImg from '../../assets/images/hero_abuja_estate_1794323126147.jpg';
import {
  ShieldCheck,
  Lock,
  Cpu,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  TrendingUp,
  Handshake,
  Target,
  Eye,
  HeartHandshake,
  CheckCircle2,
  Building2,
  MapPin,
  FileCheck2,
  Layers,
  Award,
  Users,
  Briefcase,
  Globe2,
} from 'lucide-react';

interface AboutUsPageProps {
  onOpenDeveloperModal: () => void;
  onNavigate?: (path: string) => void;
}

const ABOUT_SLIDES = [
  {
    id: 'about-slide-platform',
    eyebrow: 'Powered by ShieldNetCore Tech',
    title: 'Own With Ease. Invest With Certainty.',
    subtitle:
      'ShieldNet Hub is a fast-growing technology and real estate investment ecosystem built to ensure every buyer, investor, and property owner acquires verified land and homes with total security and peace of mind.',
    image: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_12.45.35_AM_41118b65.jpeg',
    objectPosition: 'center 25%',
  },
  {
    id: 'about-slide-consultant',
    eyebrow: 'Property Investment Consulting',
    title: 'Strategic Advisory Backed by Verified Proof',
    subtitle:
      'More than a marketplace, we serve as your trusted property investment consultant—guiding title due diligence, growth-corridor selection, plot matching, and structured ownership plans.',
    image: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_12.50.45_AM_74201324.jpeg',
    objectPosition: 'center 22%',
  },
  {
    id: 'about-slide-security',
    eyebrow: 'Verified & Trusted Infrastructure',
    title: 'Where Smart Technology Meets Real Estate Trust',
    subtitle:
      'From interactive 3D site layouts and direct developer partnerships to accountable payment verification and digital Property Passports, every transaction is transparent from day one.',
    image: '/assets/aistudio/diedie5_91b89769.jpeg',
    objectPosition: 'center 35%',
  },
];

const PURPOSE_PILLARS = [
  {
    icon: Target,
    accent: 'text-sky-600 bg-sky-50 border-sky-200/70',
    label: 'Our Goal',
    title: 'Effortless, Stress-Free Ownership',
    body: 'To simplify land and home acquisition so every aspiring homeowner—first-time buyer, family, or diaspora investor—can move from discovery to verified allocation with complete ease and clarity.',
  },
  {
    icon: Eye,
    accent: 'text-emerald-600 bg-emerald-50 border-emerald-200/70',
    label: 'Our Aim',
    title: 'Zero Guesswork, Zero Double Allocation',
    body: 'To raise the standard of Nigerian real estate by replacing informal promises with documented titles, interactive cadastral layouts, transparent pricing, and accountable digital records.',
  },
  {
    icon: HeartHandshake,
    accent: 'text-indigo-600 bg-indigo-50 border-indigo-200/70',
    label: 'Our Purpose',
    title: 'Lasting Security for Every Property Owner',
    body: 'To protect hard-earned capital and empower every client to own real assets with confidence, dignity, and long-term security—backed by a modern tech and property partner that stands behind every deal.',
  },
];

const WHY_SHIELDNET_ITEMS = [
  {
    icon: FileCheck2,
    title: 'Verified Title Documentation',
    body: 'We prioritize estates with recognized statutory titles—such as Certificate of Occupancy (C of O) and FCDA Right of Occupancy (R of O)—so your ownership rests on solid legal ground.',
  },
  {
    icon: Layers,
    title: 'Interactive 3D Site Layouts',
    body: 'Inspect actual plot orientations, road networks, green corridors, and house prototypes in 3D before committing—eliminating blind purchases and location surprises.',
  },
  {
    icon: Lock,
    title: 'Accountable Payment Verification',
    body: 'Every reservation and installment is tracked against approved price schedules with human-verified payment sign-off and traceable digital receipts.',
  },
  {
    icon: Compass,
    title: 'Flexible & Extended Payment Plans',
    body: 'Access structured outright and installment options—including extended 18 to 24-month payment spreads on select flagship estates—designed around real cash flow.',
  },
  {
    icon: Building2,
    title: 'Direct Developer Partnerships',
    body: 'We collaborate directly with vetted estate developers so buyers receive accurate availability, approved pricing, and official estate allocations without middleman markups.',
  },
  {
    icon: Cpu,
    title: 'Powered by ShieldNetCore Tech',
    body: 'Built on fast, secure multi-tenant real estate technology, ShieldNet Hub combines property intelligence, streamlined CRM workflows, and transparent post-sale ownership tracking.',
  },
];

const CONSULTING_SERVICES = [
  {
    number: '01',
    title: 'Corridor & Growth Research',
    body: 'We help investors evaluate high-potential Abuja districts—including Apo Gude and Dei-Dei—weighing road connectivity, urban expansion, infrastructure rollout, and neighborhood demand.',
  },
  {
    number: '02',
    title: 'Due Diligence & Title Verification',
    body: 'Before recommending a plot or estate, we review developer credentials, CAC registration, approved survey layouts, and statutory title documentation to minimize acquisition risk.',
  },
  {
    number: '03',
    title: 'Budget & Prototype Advisory',
    body: 'Whether you are buying a 180 sqm terrace plot, a 350 sqm semi-detached parcel, or a 500 sqm detached duplex plot, we align size, prototype, and payment spread with your goals.',
  },
  {
    number: '04',
    title: 'Portfolio & Long-Term Wealth Planning',
    body: 'From first-time land banking to multi-plot family holdings and commercial investments, we guide smart entry timing, holding horizons, and development readiness.',
  },
];

const TRUST_AUDIENCES = [
  {
    icon: ShieldCheck,
    audience: 'For Buyers & Families',
    heading: 'Buy With Peace of Mind',
    points: [
      'Direct access to verified, gated Abuja estates with approved layouts',
      'Clear plot specs, prototype visuals, and transparent payment schedules',
      'Zero hidden surprises between site inspection and allocation',
    ],
  },
  {
    icon: TrendingUp,
    audience: 'For Investors & Diaspora Clients',
    heading: 'Invest With Structured Insight',
    points: [
      'Strategic property investment consulting tailored to your budget and timeline',
      'Remote-friendly 3D layouts, video walkthroughs, and digital tracking',
      'Diversified exposure across verified residential and land-banking corridors',
    ],
  },
  {
    icon: Handshake,
    audience: 'For Estate Developers',
    heading: 'Partner & Scale Faster',
    points: [
      'Dedicated, strictly isolated workspace to manage inventory and pricing',
      'Verified marketplace reach, featured promotions, and SEO visibility',
      'Structured buyer enquiries, field agent tracking, and payment oversight',
    ],
  },
  {
    icon: Users,
    audience: 'For Agents & Real Estate Partners',
    heading: 'Close Deals With Credibility',
    points: [
      'Sell verified inventory backed by real documents and visual prototypes',
      'Faster client trust with instant sharing to WhatsApp, Facebook, IG & TikTok',
      'Professional digital tools built by a trusted tech and property company',
    ],
  },
];

export const AboutUsPage: React.FC<AboutUsPageProps> = ({
  onOpenDeveloperModal,
  onNavigate,
}) => {
  const { setSelectedMarketplaceEstateId, setActivePage } = usePlatform();
  const SLIDE_DURATION_MS = 5200;
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % ABOUT_SLIDES.length);
    }, SLIDE_DURATION_MS);
    return () => clearInterval(timer);
  }, [paused]);

  const go = (
    path: string,
    fallbackPage?: 'home' | 'estates' | 'properties' | 'how-it-works' | 'about' | 'for-developers' | 'developer-login'
  ) => {
    if (onNavigate) {
      onNavigate(path);
    } else if (fallbackPage) {
      setActivePage(fallbackPage);
    }
  };

  const currentSlide = ABOUT_SLIDES[activeSlide];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-screen bg-slate-50 text-slate-900 pb-24"
    >
      {/* Full-Bleed Animated Hero Slideshow */}
      <section
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="relative bg-slate-950 text-white py-24 sm:py-32 px-4 sm:px-8 border-b border-slate-800 overflow-hidden"
      >
        <div className="absolute inset-0 z-0">
          <AnimatePresence mode="sync">
            <motion.img
              key={currentSlide.id}
              src={currentSlide.image}
              alt={currentSlide.title}
              style={{ objectPosition: currentSlide.objectPosition }}
              initial={{ opacity: 0, scale: 1.07 }}
              animate={{ opacity: 0.48, scale: 1.0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-950/45" />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/45 to-slate-950/65" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400 mb-4">
                {currentSlide.eyebrow}
              </div>
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight font-display leading-[1.08] mb-5 drop-shadow-sm">
                {currentSlide.title}
              </h1>
              <p className="text-sm sm:text-lg text-slate-200 leading-relaxed font-sans max-w-3xl mx-auto">
                {currentSlide.subtitle}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => go('/market', 'properties')}
              className="px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs sm:text-sm font-bold shadow-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Browse Verified Properties</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => go('/contact')}
              className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-bold backdrop-blur-sm transition-colors cursor-pointer"
            >
              Speak With an Investment Consultant
            </button>
          </div>

          {/* Slideshow Controls */}
          <div className="mt-10 flex items-center justify-center gap-3">
            <button
              type="button"
              aria-label="Previous slide"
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
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setActiveSlide(idx)}
                  className={`relative h-2 rounded-full overflow-hidden transition-all duration-300 cursor-pointer ${
                    idx === activeSlide ? 'w-12 bg-white/30' : 'w-2.5 bg-white/40 hover:bg-white/70'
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
              aria-label="Next slide"
              onClick={() => setActiveSlide((prev) => (prev + 1) % ABOUT_SLIDES.length)}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Credibility Strip */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.4 }}
        className="bg-slate-900 text-white border-b border-slate-800"
      >
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center lg:text-left">
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold font-display text-sky-400 tabular-nums">
              1,000+
            </div>
            <div className="text-xs text-slate-300 mt-1">
              Demarcated plots at Velvet Villa, Apo Gude
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold font-display text-emerald-400">
              C of O &amp; R of O
            </div>
            <div className="text-xs text-slate-300 mt-1">
              Verified statutory titles on featured estates
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold font-display text-white">
              3D Layouts
            </div>
            <div className="text-xs text-slate-300 mt-1">
              Interactive site plans &amp; clear house prototypes
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold font-display text-amber-400">
              ShieldNetCore
            </div>
            <div className="text-xs text-slate-300 mt-1">
              Fast-growing tech &amp; property powerhouse
            </div>
          </div>
        </div>
      </motion.section>

      <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 pt-14 space-y-16">
        {/* Who We Are — Powered by ShieldNetCore Tech */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          <div className="lg:col-span-7 space-y-4">
            <div className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">
              Who We Are
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 font-display tracking-tight leading-tight">
              A Verified Property Ecosystem Powered by ShieldNetCore Tech
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              <strong>ShieldNet Hub</strong> is the flagship real estate commerce, investment advisory, and estate operations platform powered by <strong>ShieldNetCore Tech</strong>—a fast-growing technology and property company committed to bringing trust, speed, and modern transparency to real estate across Abuja and beyond.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Too many aspiring property owners lose time, money, or sleep navigating unverified sellers, unclear land titles, and confusing paperwork. ShieldNet Hub solves that permanently by uniting verified developers, strategic investment consultants, interactive 3D site layouts, accountable payment tracking, and clean post-sale ownership records in one trusted hub.
            </p>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-7 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-slate-950 text-sky-400 flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-sky-600">
                  Core Identity
                </div>
                <div className="text-base font-extrabold text-slate-900 font-display">
                  ShieldNetCore Tech
                </div>
              </div>
            </div>
            <ul className="space-y-2.5 pt-2 text-xs sm:text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Fast-growing Nigerian technology &amp; property company</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Verified estate partnerships with transparent documentation</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>End-to-end advisory for buyers, investors, and developers</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Strictly isolated digital workspaces protecting every client record</span>
              </li>
            </ul>
          </div>
        </motion.section>

        {/* Real Advisory & Contract Review Visual Showcase */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-lg grid grid-cols-1 lg:grid-cols-12 items-stretch"
        >
          <div className="lg:col-span-6 relative bg-slate-100 overflow-hidden">
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-12-10_at_12.50.45_AM_74201324.jpeg"
              alt="ShieldNetCore Tech team reviewing estate site layouts and property contracts with a client"
              className="w-full h-full max-h-[580px] object-cover object-top"
            />
          </div>

          <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-center space-y-5">
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-sky-600">
              Hands-On Property Advisory
            </div>
            <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 font-display tracking-tight leading-tight">
              Real People. Verified Contracts. Clear Site Layouts.
            </h3>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Every transaction at ShieldNet Hub is backed by face-to-face accountability. From inspecting survey layouts and architectural plans to walking clients through contract terms line by line, our team makes sure you understand and trust every document before you sign.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {[
                'Line-by-line contract & title walkthroughs',
                'Verified survey & site layout verification',
                'Transparent pricing with zero hidden fees',
                'Dedicated post-sale allocation follow-up',
              ].map((point) => (
                <div key={point} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{point}</span>
                </div>
              ))}
            </div>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => go('/contact')}
                className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-sky-600 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>Schedule a Consultation</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => go('/estates', 'estates')}
                className="px-5 py-3 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                Explore Verified Estates
              </button>
            </div>
          </div>
        </motion.section>

        {/* Goal, Aim & Purpose */}
        <section className="space-y-6">
          <div className="max-w-2xl">
            <div className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600 mb-2">
              Goal · Aim · Purpose
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
              Driven by One Promise: Every Owner Owns With Ease &amp; Security
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PURPOSE_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.label}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                  className="bg-white rounded-2xl border border-slate-200 p-7 shadow-sm hover:shadow-md transition-shadow space-y-3"
                >
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center ${pillar.accent}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
                    {pillar.label}
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 font-display">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{pillar.body}</p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Why ShieldNet Hub */}
        <section className="space-y-6">
          <div className="max-w-2xl">
            <div className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600 mb-2">
              Why ShieldNet Hub
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
              Built to Protect Your Money, Your Time, and Your Title
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Unlike ordinary listing boards that simply connect strangers and walk away, ShieldNet Hub oversees verification, clarity, and structured transaction flow from first click to final allocation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_SHIELDNET_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.04 }}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-sky-300 transition-colors space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-900 text-sky-400 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 font-display">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {item.body}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Property Investment Consultant Spotlight */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-3xl bg-slate-950 text-white border border-slate-800 overflow-hidden"
        >
          <div className="p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="text-xs font-bold uppercase tracking-[0.2em] text-sky-400 flex items-center gap-2">
                <Briefcase className="w-4 h-4" />
                <span>Property Investment Consulting</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold font-display tracking-tight leading-tight">
                More Than Listings. Your Strategic Property Investment Consultant.
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Great real estate decisions are built on research, verification, and timing—not hype. Our advisory approach helps individuals, families, companies, and diaspora investors select land and developments with real fundamentals, clear titles, and sustainable appreciation potential.
              </p>
              <p className="text-xs text-slate-400 leading-relaxed border-l-2 border-sky-500 pl-3">
                We uphold honest advisory standards: we never make reckless &ldquo;guaranteed return&rdquo; promises. Instead, we equip you with real location intelligence, verified paperwork, approved estate pricing, and disciplined acquisition planning.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => go('/contact')}
                  className="px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <span>Book an Advisory Consultation</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {CONSULTING_SERVICES.map((svc) => (
                <div
                  key={svc.number}
                  className="rounded-2xl bg-slate-900/90 border border-slate-800 p-6 space-y-2.5"
                >
                  <div className="text-xs font-extrabold font-display text-sky-400 tracking-widest">
                    {svc.number}
                  </div>
                  <h3 className="text-base font-bold text-white font-display">
                    {svc.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    {svc.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Why Trust, Partner, Deal & Buy From Us */}
        <section className="space-y-6">
          <div className="max-w-2xl">
            <div className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600 mb-2">
              Trust &amp; Partnership
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
              Why You Should Trust, Partner, Deal &amp; Buy With ShieldNet Hub
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Every relationship—whether a first plot purchase, a multi-million-naira investment, or an estate developer partnership—is anchored on transparency, accountability, and shared success.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {TRUST_AUDIENCES.map((block, idx) => {
              const Icon = block.icon;
              return (
                <motion.div
                  key={block.audience}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  className="bg-white rounded-2xl border border-slate-200 p-7 shadow-sm space-y-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/70 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                        {block.audience}
                      </div>
                      <h3 className="text-lg font-extrabold text-slate-900 font-display">
                        {block.heading}
                      </h3>
                    </div>
                  </div>
                  <ul className="space-y-2.5 text-sm text-slate-600">
                    {block.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Live Featured Estates */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.45 }}
          className="space-y-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600 mb-2">
                Verified Live Portfolio
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
                Featured Estates on ShieldNet Hub
              </h2>
            </div>
            <button
              type="button"
              onClick={() => go('/estates', 'estates')}
              className="text-xs sm:text-sm font-bold text-sky-600 hover:text-sky-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Compare All Estates</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Velvet Villa */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-white rounded-2xl border border-slate-800 overflow-hidden flex flex-col justify-between group">
              <div className="relative h-56 sm:h-64 overflow-hidden bg-slate-900">
                <img
                  src={heroAbujaEstateImg}
                  alt="Velvet Villa, Apo Gude"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
              </div>
              <div className="p-7 sm:p-8 flex-1 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Apo Gude, Abuja FCT · Atasun Group</span>
                  </div>
                  <h3 className="text-2xl font-extrabold font-display">
                    Velvet Villa, Apo Gude
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    A flagship 1,000-plot gated estate featuring Certificate of Occupancy (C of O), paved infrastructure, interactive 3D master layout, and flexible extended 18–24 month payment spread options.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedMarketplaceEstateId('estate-velvet-villa')}
                    className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Inspect Velvet Villa</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Love Gate Estate (NO contact details anywhere) */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-white rounded-2xl border border-slate-800 overflow-hidden flex flex-col justify-between group">
              <div className="relative h-56 sm:h-64 overflow-hidden bg-slate-900">
                <img
                  src="/assets/aistudio/diedie5_91b89769.jpeg"
                  alt="Love Gate Estate, Dei-Dei, Abuja"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
              </div>
              <div className="p-7 sm:p-8 flex-1 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Dei-Dei, Abuja · Gallant Grace Properties Ltd (RC: 7651567)</span>
                  </div>
                  <h3 className="text-2xl font-extrabold font-display">
                    Love Gate Estate, Dei-Dei
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Strategically positioned behind Tipper Garage, after Grace City Estate, Dantata Bridge, Dei-Dei, Abuja. Backed by FCDA R of O, flexible payment plans, crisp 180–500 sqm prototypes, and an interactive 3D site layout.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedMarketplaceEstateId('estate-love-gate')}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Inspect Love Gate Estate</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Bottom CTA — Powered by ShieldNetCore Tech */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45 }}
          className="rounded-2xl bg-gradient-to-r from-sky-600 to-slate-900 text-white p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-lg"
        >
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-sky-200">
              <Globe2 className="w-4 h-4" />
              <span>Partner With ShieldNet Hub · Powered by ShieldNetCore Tech</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold font-display">
              Ready to Buy, Invest, or List Your Estate?
            </h3>
            <p className="text-sm text-sky-100 leading-relaxed">
              Let our team walk you through verified Abuja opportunities or onboard your development onto the ShieldNet Hub ecosystem today.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => go('/contact')}
              className="px-5 py-3 rounded-xl bg-white hover:bg-slate-100 text-slate-900 text-xs sm:text-sm font-bold shadow cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>Talk to Us</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenDeveloperModal}
              className="px-5 py-3 rounded-xl bg-slate-950/60 hover:bg-slate-950 border border-white/25 text-white text-xs sm:text-sm font-bold cursor-pointer"
            >
              Partner as a Developer
            </button>
          </div>
        </motion.section>
      </div>
    </motion.div>
  );
};
