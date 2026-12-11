import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useAuth, WorkspaceRoleKey } from '../../context/AuthContext';
import { PLATFORM_LOGO_SRC } from '../common/Navbar';
import {
  Building2,
  Users,
  User,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  LogOut,
  Home,
} from 'lucide-react';

interface WorkspaceSelectorPageProps {
  onNavigate: (path: string) => void;
}

export const WorkspaceSelectorPage: React.FC<WorkspaceSelectorPageProps> = ({ onNavigate }) => {
  const { user, workspaces, selectWorkspace, logout } = useAuth();
  const [selecting, setSelecting] = useState<string | null>(null);

  const metaMap: Record<WorkspaceRoleKey, { icon: any; title: string; fallbackDesc: string }> = {
    DEVELOPER: {
      icon: Building2,
      title: 'Developer workspace',
      fallbackDesc: 'Estate, inventory, CRM, sales and reports',
    },
    ESTATE_MANAGER: {
      icon: Home,
      title: 'Estate workspace',
      fallbackDesc: 'Control estates, plots, tenants, dues and gate access',
    },
    AGENT: {
      icon: Users,
      title: 'Agent workspace',
      fallbackDesc: 'Leads, clients, follow-ups and commissions',
    },
    CLIENT: {
      icon: User,
      title: 'Client portal',
      fallbackDesc: 'Property Passport, payments and documents',
    },
    PLATFORM_ADMIN: {
      icon: ShieldCheck,
      title: 'ShieldNet administration',
      fallbackDesc: 'Platform control, tenants and oversight',
    },
  };

  const handleChoose = async (key: WorkspaceRoleKey, fallbackRoute: string) => {
    setSelecting(key);
    const res = await selectWorkspace(key);
    setSelecting(null);
    if (res.ok && res.route) {
      onNavigate(res.route);
    } else {
      onNavigate(fallbackRoute);
    }
  };

  return (
    <div className="min-h-[calc(100vh-72px)] bg-slate-100 flex items-center justify-center px-4 py-14">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-2xl bg-white rounded-3xl shadow-xl border border-slate-200 p-6 sm:p-10"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center rounded-xl px-3 py-1.5 logo-surface logo-shine-pulse mx-auto mb-4">
            <img
              src={PLATFORM_LOGO_SRC}
              alt="ShieldNet Hub Logo"
              className="h-14 w-auto object-contain"
            />
          </div>
          <div className="text-xs font-bold uppercase tracking-wider text-sky-700 mb-1">
            Role and Permission Identification
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Welcome back, {user?.fullName?.split(' ')[0] || 'User'}.
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
            Where would you like to continue? Select any of your approved ShieldNet Hub workspaces below.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {workspaces.map((ws, idx) => {
            const meta = metaMap[ws.key];
            const Icon = meta.icon;
            const isLastSelected = user?.lastSelectedWorkspace === ws.key;
            return (
              <motion.button
                key={ws.key}
                type="button"
                disabled={!!selecting}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.06 }}
                whileHover={{ y: -3 }}
                onClick={() => handleChoose(ws.key, ws.route)}
                className={`text-center rounded-2xl p-6 border-2 transition-all cursor-pointer flex flex-col items-center justify-between ${
                  isLastSelected
                    ? 'bg-sky-100/90 border-sky-500 ring-4 ring-sky-400/20 shadow-md'
                    : 'bg-sky-50/80 hover:bg-sky-100/90 border-sky-200/80 hover:border-sky-400 shadow-xs'
                }`}
              >
                <div className="flex flex-col items-center">
                  <div className="w-11 h-11 rounded-xl bg-white border border-sky-200 text-sky-700 flex items-center justify-center mb-3 shadow-xs">
                    <Icon className="w-5 h-5" />
                  </div>
                  {isLastSelected && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-700 bg-white border border-sky-200 px-2 py-0.5 rounded-full mb-2">
                      <CheckCircle2 className="w-3 h-3" />
                      Last Used
                    </span>
                  )}
                  <h2 className="text-base font-extrabold text-slate-900">{meta.title}</h2>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {ws.subtitle || meta.fallbackDesc}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-sky-200/70 w-full flex items-center justify-center gap-1.5 text-xs font-bold text-sky-700">
                  <span>{selecting === ws.key ? 'Opening workspace...' : 'Open Workspace'}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </motion.button>
            );
          })}
        </div>

        <div className="mt-8 pt-5 border-t border-slate-100 flex items-center justify-center gap-6 text-xs text-slate-500">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="hover:text-slate-900 font-semibold transition-colors cursor-pointer"
          >
            Return to Public Website
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={async () => {
              await logout();
              onNavigate('/');
            }}
            className="hover:text-rose-600 font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
