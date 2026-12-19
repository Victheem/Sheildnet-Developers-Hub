import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Compass,
  X,
  ChevronRight,
  ChevronLeft,
  Building2,
  Layers,
  Share2,
  ShieldCheck,
} from 'lucide-react';

interface PlatformGuideTooltipProps {
  onNavigate: (path: string) => void;
}

const GUIDE_STEPS = [
  {
    icon: Building2,
    title: 'Explore Verified Estates & 3D Layouts',
    body: 'Open Velvet Villa (Apo Gude) or Love Gate Estate (Dei-Dei) to inspect plots, house prototypes, titles, and interactive 3D site layouts.',
    ctaLabel: 'View Estates',
    ctaPath: '/estates',
  },
  {
    icon: Layers,
    title: 'Browse the Property Market',
    body: 'Filter verified lands, houses, and walkthrough videos by price, city, and size. Click any property to view full media and book an inspection.',
    ctaLabel: 'Open Market',
    ctaPath: '/market',
  },
  {
    icon: Share2,
    title: 'Share & Save Listings Easily',
    body: 'Use the built-in WhatsApp, Facebook, Instagram, and TikTok buttons inside listings to share verified properties with family or buyers instantly.',
    ctaLabel: 'Learn More',
    ctaPath: '/how-it-works',
  },
  {
    icon: ShieldCheck,
    title: 'Advisory, Partners & Admin Portal',
    body: 'Need investment guidance or want to post/edit listings? Talk to our ShieldNetCore Tech advisory team or sign in to manage your workspace.',
    ctaLabel: 'Contact Us',
    ctaPath: '/contact',
  },
];

/**
 * Interactive floating guide tooltip explaining how to use ShieldNet Hub.
 * Dismissal lives strictly in React state (no localStorage/sessionStorage) so it
 * stays closed while browsing and automatically reappears on every page refresh.
 */
export const PlatformGuideTooltip: React.FC<PlatformGuideTooltipProps> = ({
  onNavigate,
}) => {
  const [dismissed, setDismissed] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);

  if (dismissed) return null;

  const step = GUIDE_STEPS[stepIdx];
  const Icon = step.icon;
  const isLast = stepIdx === GUIDE_STEPS.length - 1;

  return (
    <AnimatePresence>
      <motion.aside
        key="shieldnet-platform-guide"
        role="region"
        aria-label="How to use ShieldNet Hub guide"
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.96 }}
        transition={{ duration: 0.35, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 w-[calc(100vw-2rem)] max-w-sm rounded-2xl bg-slate-950/95 backdrop-blur-md text-white border border-sky-500/35 shadow-2xl shadow-slate-950/60 overflow-hidden"
      >
        {/* Top Accent Strip */}
        <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-cyan-300 to-emerald-400" />

        <div className="p-4 space-y-3">
          {/* Header Row */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
                <Compass className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  Quick Guide · {stepIdx + 1} of {GUIDE_STEPS.length}
                </div>
                <h3 className="text-xs font-extrabold font-display leading-snug">
                  How to Use ShieldNet Hub
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Close guide tooltip"
              title="Close (reappears when you refresh)"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Active Step Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={stepIdx}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 flex items-start gap-2.5"
            >
              <div className="w-8 h-8 rounded-lg bg-slate-800 text-sky-300 flex items-center justify-center shrink-0 mt-0.5">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="text-xs font-bold text-white leading-snug">
                  {step.title}
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {step.body}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Footer Controls */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-1.5">
              {GUIDE_STEPS.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Guide step ${idx + 1}`}
                  onClick={() => setStepIdx(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === stepIdx ? 'w-5 bg-sky-400' : 'w-1.5 bg-slate-700 hover:bg-slate-500'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onNavigate(step.ctaPath)}
                className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-sky-200 transition-colors cursor-pointer"
              >
                {step.ctaLabel}
              </button>

              {stepIdx > 0 && (
                <button
                  type="button"
                  onClick={() => setStepIdx((prev) => prev - 1)}
                  aria-label="Previous tip"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (isLast) {
                    setDismissed(true);
                  } else {
                    setStepIdx((prev) => prev + 1);
                  }
                }}
                className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-[11px] font-bold inline-flex items-center gap-0.5 transition-colors cursor-pointer"
              >
                <span>{isLast ? 'Got It' : 'Next'}</span>
                {!isLast && <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </motion.aside>
    </AnimatePresence>
  );
};
