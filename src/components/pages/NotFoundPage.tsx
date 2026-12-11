import React from 'react';
import { Compass, ArrowLeft, Building2 } from 'lucide-react';

interface NotFoundPageProps {
  path?: string;
  onNavigate: (path: string) => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ path, onNavigate }) => {
  return (
    <div className="min-h-[calc(100vh-72px)] bg-slate-50 flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center mx-auto mb-5">
          <Compass className="w-8 h-8" />
        </div>

        <div className="text-xs font-bold uppercase tracking-wider text-sky-600 mb-1">
          Page Not Found · 404
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 mb-2">
          We couldn&apos;t find that page
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
          The route <span className="font-mono text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">{path || '/'}</span> does not exist on ShieldNet Hub. Return to the marketplace or explore our verified estates.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => onNavigate('/')}
            className="px-4 py-2.5 bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
          <button
            onClick={() => onNavigate('/estates')}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Building2 className="w-4 h-4" />
            <span>Explore Estates</span>
          </button>
        </div>
      </div>
    </div>
  );
};
