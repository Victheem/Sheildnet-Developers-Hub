import React, { useState } from 'react';
import { motion } from 'motion/react';
import { usePlatform } from '../../context/PlatformContext';
import {
  Building2,
  ShieldCheck,
  MapPin,
  ArrowRight,
  Layers,
  CheckCircle2,
  Search,
  Briefcase,
} from 'lucide-react';

interface PublicDevelopersPageProps {
  onSelectEstate: (estateId: string) => void;
  onNavigateRoute: (route: string) => void;
}

export const PublicDevelopersPage: React.FC<PublicDevelopersPageProps> = ({
  onSelectEstate,
  onNavigateRoute,
}) => {
  const { developers, estates } = usePlatform();
  const [searchQuery, setSearchQuery] = useState('');

  // Public directory shows ONLY verified active partner developers — never pending onboarding submissions or private documents
  const activeDevelopers = developers
    .filter((d) => d.status === 'ACTIVE')
    .filter((d) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        d.name.toLowerCase().includes(q) ||
        d.address.toLowerCase().includes(q) ||
        d.contactPerson.toLowerCase().includes(q)
      );
    });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header Banner */}
      <section className="relative bg-slate-950 text-white py-16 sm:py-20 px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 overflow-hidden w-full">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(2,132,199,0.22),transparent_55%)]" />
        <div className="relative z-10 w-full">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400 mb-3">
            <ShieldCheck className="w-4 h-4" />
            <span>Verified Partner Directory</span>
            <span aria-hidden="true">·</span>
            <span>ShieldNet Hub Registry</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight max-w-3xl mb-4">
            Approved Property Developers
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-2xl leading-relaxed mb-8">
            Every developer listed on ShieldNet Hub undergoes corporate verification, title review, and ongoing infrastructure auditing before publishing estates to the public marketplace.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 max-w-2xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search verified developers by name or city..."
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
            <button
              onClick={() => onNavigateRoute('/register?tab=developer')}
              className="px-5 py-3 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Briefcase className="w-4 h-4" />
              <span>Apply as Partner Developer</span>
            </button>
          </div>
        </div>
      </section>

      {/* Verified Developers Directory Grid */}
      <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 py-14">
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Credentialed Development Companies ({activeDevelopers.length})
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Inspect company profiles, approved estates, and active plot allocations.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {activeDevelopers.map((dev, index) => {
            const devEstates = estates.filter((e) => e.developerId === dev.id);
            const totalAvailable = devEstates.reduce((sum, e) => sum + e.availablePlots, 0);

            return (
              <motion.div
                key={dev.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: index * 0.06 }}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-900 text-sky-400 flex items-center justify-center shrink-0">
                        <Building2 className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900 leading-snug">{dev.name}</h3>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          <span>{dev.address}</span>
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-md shrink-0">
                      <CheckCircle2 className="w-3 h-3" />
                      Verified
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 my-4">
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                        Estates
                      </div>
                      <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                        {devEstates.length || dev.estatesCount}
                      </div>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                        Managed Plots
                      </div>
                      <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                        {dev.totalPlotsManaged}
                      </div>
                    </div>
                    <div className="bg-sky-50 rounded-xl p-3 border border-sky-100">
                      <div className="text-[10px] uppercase tracking-wider text-sky-700 font-semibold">
                        Available Now
                      </div>
                      <div className="text-lg font-bold text-sky-900 tabular-nums mt-0.5">
                        {totalAvailable}
                      </div>
                    </div>
                  </div>

                  {/* Estates by this developer */}
                  {devEstates.length > 0 && (
                    <div className="space-y-2 mt-4">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Active Estates on Marketplace
                      </div>
                      {devEstates.map((estate) => (
                        <button
                          key={estate.id}
                          onClick={() => onSelectEstate(estate.id)}
                          className="w-full p-3 rounded-xl border border-slate-200 hover:border-sky-400 hover:bg-sky-50/40 transition-all flex items-center justify-between text-left cursor-pointer group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={estate.heroImage}
                              alt={estate.name}
                              className="w-12 h-10 rounded-lg object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 truncate group-hover:text-sky-700">
                                {estate.name}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {estate.district}, {estate.locationCity} · From ₦{estate.startingPrice.toLocaleString()}
                              </div>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Lead Director: <strong className="text-slate-800">{dev.contactPerson}</strong></span>
                  <span className="inline-flex items-center gap-1 text-sky-700 font-semibold">
                    <Layers className="w-3.5 h-3.5" />
                    <span>{dev.subscriptionPlan} Partner</span>
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Controlled Onboarding Callout */}
        <div className="mt-12 bg-slate-900 text-white rounded-2xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="text-xs font-bold uppercase tracking-wider text-sky-400 mb-1.5">
              Controlled Partner Onboarding
            </div>
            <h3 className="text-xl font-bold mb-2">
              Are you a Real Estate Developer or Licensed Property Agent?
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Submit your company or agency credentials for ShieldNetCore compliance review. Once approved by Platform Administration, your authorised workspace is automatically provisioned under your unified account.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => onNavigateRoute('/register?tab=developer')}
              className="px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              Developer Application
            </button>
            <button
              onClick={() => onNavigateRoute('/register?tab=agent')}
              className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              Agent Application
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
