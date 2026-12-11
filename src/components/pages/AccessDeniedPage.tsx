import React from 'react';
import { ShieldAlert, ArrowLeft, LayoutGrid, LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface AccessDeniedPageProps {
  attemptedPath?: string;
  onNavigate: (path: string) => void;
}

export const AccessDeniedPage: React.FC<AccessDeniedPageProps> = ({
  attemptedPath,
  onNavigate,
}) => {
  const { authenticated, workspaces, user } = useAuth();

  return (
    <div className="min-h-[calc(100vh-72px)] bg-slate-50 flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-5">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="text-xs font-bold uppercase tracking-wider text-rose-600 mb-1">
          Authorisation Required · 403
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 mb-2">
          Workspace Access Denied
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
          {authenticated
            ? `Your account (${user?.email}) does not currently hold verified backend permission to access ${attemptedPath || 'this restricted workspace'}.`
            : 'You do not have permission to access this protected environment. Please sign in with an authorised ShieldNet Hub account.'}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => onNavigate('/')}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>

          {authenticated && workspaces.length > 0 ? (
            <button
              onClick={() =>
                onNavigate(workspaces.length > 1 ? '/select-workspace' : workspaces[0].route)
              }
              className="px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Go to My Authorised Workspace</span>
            </button>
          ) : (
            <button
              onClick={() => onNavigate('/login')}
              className="px-5 py-2.5 bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
