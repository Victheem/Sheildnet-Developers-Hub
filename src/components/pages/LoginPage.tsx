import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { useAuth, DEMO_ACCESS_PIN, WorkspaceRoleKey } from '../../context/AuthContext';
import { usePlatform } from '../../context/PlatformContext';
import { PLATFORM_LOGO_SRC } from '../common/Navbar';
import {
  ShieldCheck,
  Lock,
  Mail,
  ArrowRight,
  ArrowLeft,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  UserPlus,
  Building2,
  Users,
  User,
  ArrowDown,
  Home,
  Briefcase,
  UserCog,
} from 'lucide-react';

interface LoginPageProps {
  nextPath?: string | null;
  estateIdParam?: string | null;
  onNavigate: (path: string) => void;
  onReturnToEstate?: (estateId: string) => void;
}

const WORKSPACE_GATEWAY_CARDS = [
  {
    key: 'DEVELOPER',
    route: '/developer',
    title: 'Developer workspace',
    subtitle: 'Estate, inventory, CRM, sales and reports',
    icon: Building2,
  },
  {
    key: 'ESTATE_MANAGER',
    route: '/estate',
    title: 'Estate workspace',
    subtitle: 'Control estates, plots, tenants, dues and gate access',
    icon: Home,
  },
  {
    key: 'AGENT',
    route: '/agent',
    title: 'Agent workspace',
    subtitle: 'Leads, clients, follow-ups and commissions',
    icon: Users,
  },
  {
    key: 'CLIENT',
    route: '/account',
    title: 'Client portal',
    subtitle: 'Property Passport, payments and documents',
    icon: User,
  },
  {
    key: 'PLATFORM_ADMIN',
    route: '/platform-admin',
    title: 'ShieldNet administration',
    subtitle: 'Platform control, add & assign developers, estates, agents and clients',
    icon: ShieldCheck,
  },
] as const;

const DEMO_ACCOUNTS = [
  {
    label: 'ShieldNet Platform Admin (Super Admin)',
    email: 'admin@shieldnethub.com.ng',
    pass: 'ShieldAdmin!2026',
    roleHint: 'Full control: add & assign Developers, Estates, Estate Managers, Agents & Clients (/platform-admin)',
  },
  {
    label: 'Velvet Villa Estate Manager (Estate & Tenants Control)',
    email: 'velvetvilla@shieldnethub.com.ng',
    pass: 'EstateDemo!2026',
    roleHint: 'Controls Velvet Villa Estate, Apo Gude & its tenants/residents (/estate)',
  },
  {
    label: 'Love Gate Estate Manager (Estate & Tenants Control)',
    email: 'lovegate@shieldnethub.com.ng',
    pass: 'EstateDemo!2026',
    roleHint: 'Controls Love Gate Estate, Airport Road & its tenants/residents (/estate)',
  },
  {
    label: 'Velvet Villa Developer (Atasun Group)',
    email: 'info@grandviewestates.ng',
    pass: 'DevDemo!2026',
    roleHint: 'Velvet Villa / Atasun Group Developer HQ, inventory, CRM & post-payment buyer provisioning (/developer)',
  },
  {
    label: 'Love Gate Developer (Love Gate Properties)',
    email: 'director@lovegateestate.ng',
    pass: 'DevDemo!2026',
    roleHint: 'Love Gate Developer HQ, inventory & sales (/developer)',
  },
  {
    label: 'Approved Property Agent',
    email: 'chidi.okafor@shieldnet.ng',
    pass: 'AgentDemo!2026',
    roleHint: 'Redirects directly to Agent workspace (/agent)',
  },
  {
    label: 'Client / Buyer Account (Velvet Villa Plot VV-A03)',
    email: 'emeka.nwosu@gmail.com',
    pass: 'ClientDemo!2026',
    roleHint: 'Redirects directly to Client portal (/account)',
  },
  {
    label: 'Multi-Role Partner (Dev + Estate + Agent + Client)',
    email: 'partner.multi@shieldnethub.com.ng',
    pass: 'MultiDemo!2026',
    roleHint: 'Opens Workspace Selector (/select-workspace)',
  },
];

export const LoginPage: React.FC<LoginPageProps> = ({
  nextPath,
  estateIdParam,
  onNavigate,
  onReturnToEstate,
}) => {
  const {
    login,
    loginWithDemoPin,
    logout,
    recoverPassword,
    resetPassword,
    bootstrapAdmin,
    adminBootstrap,
    authenticated,
    user,
    workspaces,
    hasWorkspace,
  } = useAuth();
  const { estates } = usePlatform();

  const activeEstate = estateIdParam
    ? estates.find((e) => e.id === estateIdParam) || null
    : null;

  const isLoveGate = activeEstate?.id === 'estate-love-gate';

  // Estate-specific 4-option login gateway cards (Client, Staff, Admin, Agent)
  const estateLoginOptions = [
    {
      key: 'CLIENT' as const,
      route: '/account',
      title: 'Client Login',
      subtitle: 'Buyer Property Passport, verified payments, locked plot allocation & documents',
      icon: User,
      demoEmail: 'emeka.nwosu@gmail.com',
      demoPass: 'ClientDemo!2026',
    },
    {
      key: 'ESTATE_MANAGER' as const,
      route: '/estate',
      title: 'Staff Login',
      subtitle: 'Estate operations staff, site engineers, residents, gate passes & maintenance',
      icon: UserCog,
      demoEmail: isLoveGate
        ? 'lovegate@shieldnethub.com.ng'
        : 'velvetvilla@shieldnethub.com.ng',
      demoPass: 'EstateDemo!2026',
    },
    {
      key: 'DEVELOPER' as const,
      route: '/developer',
      title: 'Admin Login',
      subtitle: 'Estate & Developer Admin HQ — clients, inventory, staff, expenses & analytics',
      icon: ShieldCheck,
      demoEmail: isLoveGate
        ? 'director@lovegateestate.ng'
        : 'info@grandviewestates.ng',
      demoPass: 'DevDemo!2026',
    },
    {
      key: 'AGENT' as const,
      route: '/agent',
      title: 'Agent Login',
      subtitle: 'Authorised sales agents, buyer leads, site inspections & commissions',
      icon: Briefcase,
      demoEmail: 'chidi.okafor@shieldnet.ng',
      demoPass: 'AgentDemo!2026',
    },
  ];

  const resolveInitialRoleFromNext = (next?: string | null): WorkspaceRoleKey => {
    if (next?.startsWith('/platform-admin')) return 'PLATFORM_ADMIN';
    if (next?.startsWith('/estate')) return 'ESTATE_MANAGER';
    if (next?.startsWith('/agent')) return 'AGENT';
    if (next?.startsWith('/account')) return 'CLIENT';
    return 'DEVELOPER';
  };

  const [mode, setMode] = useState<'SIGN_IN' | 'RECOVER' | 'RESET' | 'BOOTSTRAP_ADMIN'>('SIGN_IN');
  const [authMethod, setAuthMethod] = useState<'DEMO_PIN' | 'CREDENTIALS'>('DEMO_PIN');
  const [pinWorkspaceRole, setPinWorkspaceRole] = useState<WorkspaceRoleKey>(() =>
    resolveInitialRoleFromNext(nextPath)
  );
  const [demoPin, setDemoPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const pinInputRef = useRef<HTMLInputElement>(null);

  const [targetDestination, setTargetDestination] = useState<string | null>(nextPath || null);
  const [selectedEstateRoleLabel, setSelectedEstateRoleLabel] = useState<string | null>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const identifierInputRef = useRef<HTMLInputElement>(null);

  // Recovery / Reset states
  const [recoveryIdentifier, setRecoveryIdentifier] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [demoCodeNotice, setDemoCodeNotice] = useState<string | null>(null);

  // One-time Platform Admin first-run setup states
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showDemoHelper, setShowDemoHelper] = useState(true);

  const handleWorkspaceCardClick = (card: (typeof WORKSPACE_GATEWAY_CARDS)[number]) => {
    setErrorMsg(null);
    if (authenticated && hasWorkspace(card.key)) {
      onNavigate(card.route);
      return;
    }
    setPinWorkspaceRole(card.key);
    setTargetDestination(card.route);
    setSelectedEstateRoleLabel(card.title);
    setMode('SIGN_IN');
    setTimeout(() => {
      if (authMethod === 'DEMO_PIN') {
        pinInputRef.current?.focus();
      } else {
        identifierInputRef.current?.focus();
      }
    }, 60);
  };

  const handleEstateRoleClick = (option: (typeof estateLoginOptions)[number]) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setPinWorkspaceRole(option.key);
    setSelectedEstateRoleLabel(option.title);
    setTargetDestination(option.route);
    setIdentifier(option.demoEmail);
    setPassword(option.demoPass);
    setMode('SIGN_IN');
    setTimeout(() => {
      if (authMethod === 'DEMO_PIN') {
        pinInputRef.current?.focus();
      } else {
        identifierInputRef.current?.focus();
      }
    }, 60);
  };

  const handlePinUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    const res = await loginWithDemoPin(demoPin, pinWorkspaceRole, activeEstate?.id || estateIdParam);
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Invalid Demo PIN.');
      return;
    }

    onNavigate(res.redirectTo || '/developer');
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    const res = await login(identifier.trim(), password, targetDestination);
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Unable to sign in. Please verify your credentials.');
      return;
    }

    onNavigate(res.redirectTo || '/');
  };

  const handleRecover = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setDemoCodeNotice(null);
    setSubmitting(true);

    const res = await recoverPassword(recoveryIdentifier.trim());
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Unable to initiate password recovery.');
      return;
    }

    setSuccessMsg(res.message || 'Recovery code generated.');
    if (res.demoResetCode) {
      setDemoCodeNotice(res.demoResetCode);
      setResetCode(res.demoResetCode);
    }
    setMode('RESET');
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    const res = await resetPassword(resetCode.trim(), newPassword);
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Password reset failed.');
      return;
    }

    setSuccessMsg(res.message || 'Password updated successfully. Please sign in.');
    setPassword('');
    setNewPassword('');
    setResetCode('');
    setDemoCodeNotice(null);
    setMode('SIGN_IN');
  };

  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    const res = await bootstrapAdmin({
      fullName: adminName.trim(),
      email: adminEmail.trim(),
      phone: adminPhone.trim(),
      password: adminPassword,
    });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Unable to initialize Platform Administration.');
      return;
    }

    onNavigate(res.redirectTo || '/platform-admin');
  };

  return (
    <div className="min-h-[calc(100vh-72px)] bg-slate-100 py-10 px-4 sm:px-8 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left Column: Unified Secure Authentication Card */}
        <div className="lg:col-span-6 bg-white rounded-3xl shadow-xl border border-slate-200/90 p-6 sm:p-8 text-slate-900">
          {activeEstate && onReturnToEstate && (
            <div className="mb-4 flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <button
                type="button"
                onClick={() => onReturnToEstate(activeEstate.id)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 hover:text-sky-900 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to {activeEstate.name}</span>
              </button>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                Estate Portal Gateway
              </span>
            </div>
          )}

          <div className="flex flex-col items-center text-center mb-6">
            <div className="logo-shine-pulse logo-surface bg-white px-4 py-2 rounded-2xl border border-sky-200/80 mb-3">
              <img
                src={PLATFORM_LOGO_SRC}
                alt="ShieldNet Hub Logo"
                className="h-18 sm:h-20 w-auto object-contain"
              />
            </div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-700 bg-sky-50 border border-sky-200 px-3 py-1 rounded-full mb-2">
              <Lock className="w-3.5 h-3.5" />
              <span>
                {activeEstate
                  ? `${activeEstate.name} · Portal Authentication`
                  : 'One Discreet Entry Point · Secure Authentication'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {mode === 'SIGN_IN' &&
                (activeEstate
                  ? `Sign In to ${activeEstate.name}`
                  : 'Sign In to ShieldNet Hub')}
              {mode === 'RECOVER' && 'Recover Your Account'}
              {mode === 'RESET' && 'Set a New Password'}
              {mode === 'BOOTSTRAP_ADMIN' && 'Initialize ShieldNet Admin'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {activeEstate
                ? `Choose Client Login, Staff Login, Admin Login, or Agent Login on the right, or enter your ${activeEstate.name} credentials below.`
                : 'Email/phone + password verified on the server to identify your approved role and workspace.'}
            </p>
          </div>

          {authenticated && user && activeEstate && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs flex flex-wrap items-center justify-between gap-2">
              <div>
                Signed in as <strong>{user.fullName}</strong> ({user.email})
              </div>
              <div className="flex items-center gap-2">
                {workspaces[0] && (
                  <button
                    type="button"
                    onClick={() => onNavigate(workspaces[0].route)}
                    className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md font-bold cursor-pointer"
                  >
                    Open Workspace
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => logout()}
                  className="px-2.5 py-1 bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 rounded-md font-semibold cursor-pointer"
                >
                  Switch Account
                </button>
              </div>
            </div>
          )}

          {targetDestination && mode === 'SIGN_IN' && (
            <div className="mb-4 p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-sky-600 shrink-0" />
                <span>
                  {selectedEstateRoleLabel ? (
                    <>
                      Selected Role: <strong>{selectedEstateRoleLabel}</strong>{' '}
                      <span className="font-mono text-sky-700">({targetDestination})</span>
                    </>
                  ) : (
                    <>
                      Target workspace:{' '}
                      <strong className="font-mono">{targetDestination}</strong>
                    </>
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTargetDestination(null);
                  setSelectedEstateRoleLabel(null);
                }}
                className="text-[11px] text-sky-700 hover:underline font-semibold cursor-pointer"
              >
                Auto-route
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p>{successMsg}</p>
                {demoCodeNotice && (
                  <div className="mt-2 p-2 rounded-lg bg-white border border-emerald-300 font-mono font-bold text-slate-900 text-xs">
                    Recovery Code: {demoCodeNotice}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MODE 1: UNIFIED SIGN IN (DEMO PIN ACCESS OR EMAIL/PASSWORD) */}
          {mode === 'SIGN_IN' && (
            <div className="space-y-4">
              {/* Auth Method Switcher */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setAuthMethod('DEMO_PIN');
                  }}
                  className={`py-2 px-3 rounded-lg font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    authMethod === 'DEMO_PIN'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5 text-sky-400" />
                  <span>Demo PIN Access</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setAuthMethod('CREDENTIALS');
                  }}
                  className={`py-2 px-3 rounded-lg font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    authMethod === 'CREDENTIALS'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5 text-sky-400" />
                  <span>Email &amp; Password</span>
                </button>
              </div>

              {authMethod === 'DEMO_PIN' ? (
                <form onSubmit={handlePinUnlock} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-2">
                      Select Dashboard Workspace
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {(
                        [
                          { key: 'DEVELOPER', label: 'Developer HQ' },
                          { key: 'ESTATE_MANAGER', label: 'Estate Staff' },
                          { key: 'AGENT', label: 'Sales Agent' },
                          { key: 'CLIENT', label: 'Client Portal' },
                          { key: 'PLATFORM_ADMIN', label: 'ShieldNet Admin' },
                        ] as { key: WorkspaceRoleKey; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => {
                            setPinWorkspaceRole(opt.key);
                            setErrorMsg(null);
                          }}
                          className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                            pinWorkspaceRole === opt.key
                              ? 'bg-sky-50 border-sky-500 text-sky-900 shadow-xs'
                              : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="font-bold text-slate-700">Demo Access PIN</label>
                      <span className="text-[11px] font-mono text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
                        Demo PIN: <strong>{DEMO_ACCESS_PIN}</strong>
                      </span>
                    </div>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        ref={pinInputRef}
                        type={showPin ? 'text' : 'password'}
                        inputMode="numeric"
                        maxLength={8}
                        required
                        value={demoPin}
                        onChange={(e) => setDemoPin(e.target.value)}
                        placeholder="Enter 4-digit PIN (e.g. 2026)"
                        className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-300 text-slate-900 font-mono text-base tracking-[0.25em] focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPin((v) => !v)}
                        aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                        className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 bg-slate-900 hover:bg-sky-600 disabled:bg-slate-400 text-white text-sm font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{submitting ? 'Unlocking Dashboard...' : 'Unlock Dashboard with PIN'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <p className="text-[11px] text-slate-500 text-center">
                    Temporary demo-period PIN access — works without live database authentication.
                  </p>
                </form>
              ) : (
                <form onSubmit={handleSignIn} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">
                      Email Address or Phone Number
                    </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    ref={identifierInputRef}
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="name@example.com or +23480..."
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setSuccessMsg(null);
                      setRecoveryIdentifier(identifier);
                      setMode('RECOVER');
                    }}
                    className="text-sky-600 hover:text-sky-700 font-semibold cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-slate-900 hover:bg-sky-600 disabled:bg-slate-400 text-white text-sm font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{submitting ? 'Verifying Credentials...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span>Developer or Agent partner?</span>
                <button
                  type="button"
                  onClick={() => onNavigate('/register?tab=developer')}
                  className="text-sky-600 hover:text-sky-700 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Apply for Onboarding</span>
                </button>
              </div>
                </form>
              )}
            </div>
          )}

          {/* MODE 2: PASSWORD RECOVERY */}
          {mode === 'RECOVER' && (
            <form onSubmit={handleRecover} className="space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Enter your registered email address or phone number to generate a single-use 15-minute password recovery code.
              </p>
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Email or Phone Number</label>
                <input
                  type="text"
                  required
                  value={recoveryIdentifier}
                  onChange={(e) => setRecoveryIdentifier(e.target.value)}
                  placeholder="you@example.com or +234..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-sky-600 hover:bg-sky-500 disabled:bg-slate-400 text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
              >
                {submitting ? 'Generating Recovery Code...' : 'Send Recovery Code'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setMode('SIGN_IN');
                }}
                className="w-full py-2 text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
              >
                Back to Sign In
              </button>
            </form>
          )}

          {/* MODE 3: COMPLETE PASSWORD RESET */}
          {mode === 'RESET' && (
            <form onSubmit={handleReset} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Recovery Code</label>
                <input
                  type="text"
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="SHN-XXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">New Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Choose a strong password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-slate-900 hover:bg-sky-600 disabled:bg-slate-400 text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
              >
                {submitting ? 'Updating Password...' : 'Reset Password & Sign In'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setMode('SIGN_IN');
                }}
                className="w-full py-2 text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
              >
                Back to Sign In
              </button>
            </form>
          )}

          {/* MODE 4: ONE-TIME FIRST-RUN PLATFORM ADMIN CLAIM */}
          {mode === 'BOOTSTRAP_ADMIN' && adminBootstrap.needsClaim && (
            <form onSubmit={handleBootstrapAdmin} className="space-y-3.5 text-xs">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 leading-relaxed">
                <strong>One-Time Initial Setup:</strong> Claim ShieldNet Platform Administration with your chosen credentials. This locks immediately once completed.
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Administrator Full Name *</label>
                <input
                  type="text"
                  required
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  placeholder="ShieldNetCore Lead Administrator"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Administrator Email *</label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@shieldnethub.com.ng"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={adminPhone}
                  onChange={(e) => setAdminPhone(e.target.value)}
                  placeholder="+2348000000001"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Choose Strong Password (min 8 chars) *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-slate-900 hover:bg-sky-600 text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
              >
                {submitting ? 'Provisioning Admin Account...' : 'Claim ShieldNet Administration'}
              </button>
              <button
                type="button"
                onClick={() => setMode('SIGN_IN')}
                className="w-full py-1.5 text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </form>
          )}

          {mode === 'SIGN_IN' && adminBootstrap.needsClaim && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setSuccessMsg(null);
                  setMode('BOOTSTRAP_ADMIN');
                }}
                className="w-full py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-amber-700" />
                <span>First-Run Setup: Initialize ShieldNet Administrator</span>
              </button>
            </div>
          )}

          {mode === 'SIGN_IN' && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowDemoHelper((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-sky-600" />
                  <span>Demo Site Test Accounts</span>
                </span>
                {showDemoHelper ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showDemoHelper && (
                <div className="mt-3 space-y-2">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => {
                        setIdentifier(acc.email);
                        setPassword(acc.pass);
                        setErrorMsg(null);
                      }}
                      className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-300 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">{acc.label}</span>
                        <span className="text-[10px] font-semibold text-sky-700">Click to fill</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-600 mt-0.5">{acc.email}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{acc.roleHint}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Estate Login Options (Client, Staff, Admin, Agent) OR Global Workspace Gateway */}
        <div className="lg:col-span-6 bg-white rounded-3xl shadow-xl border border-slate-200/90 p-6 sm:p-8 text-slate-900">
          <div className="mb-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
              <ArrowDown className="w-4 h-4 text-sky-600" />
              <span>
                {activeEstate
                  ? `${activeEstate.name} · Estate Portal Login Options`
                  : 'Role and permission identification'}
              </span>
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
              {activeEstate
                ? `${activeEstate.name} Login Options`
                : 'Authorised ShieldNet Hub Environments'}
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {activeEstate
                ? `Select your authorised role for ${activeEstate.name} below to pre-select your destination workspace and sign in securely:`
                : "The server checks your authenticated account's approved role and workspace memberships and routes you directly to your environment. Select a workspace button below to sign in directly to that space:"}
            </p>
          </div>

          {activeEstate ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {estateLoginOptions.map((option, idx) => {
                const Icon = option.icon;
                const isSelected = selectedEstateRoleLabel === option.title;
                return (
                  <motion.button
                    key={option.title}
                    type="button"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.08 * idx }}
                    whileHover={{ y: -3, scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => handleEstateRoleClick(option)}
                    className={`text-left rounded-2xl p-5 border transition-all cursor-pointer flex flex-col items-center text-center ${
                      isSelected
                        ? 'bg-sky-100 border-sky-500 ring-2 ring-sky-400/40 shadow-md'
                        : 'bg-sky-50/80 hover:bg-sky-100/90 border-sky-200/80 hover:border-sky-400 shadow-xs'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-xl bg-white border border-sky-200 text-slate-900 flex items-center justify-center mb-3 shadow-xs">
                      <Icon className="w-5 h-5 text-sky-700" />
                    </div>
                    <div className="text-sm font-extrabold text-slate-900 mb-1">
                      {option.title}
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {option.subtitle}
                    </p>
                    <span className="mt-3 text-[10px] font-bold uppercase tracking-wider text-sky-700 flex items-center gap-1">
                      <span>{isSelected ? 'Credentials Ready' : 'Select Role'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </motion.button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {WORKSPACE_GATEWAY_CARDS.map((card, idx) => {
                const Icon = card.icon;
                const isSelected = targetDestination === card.route;
                return (
                  <motion.button
                    key={card.key}
                    type="button"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.08 * idx }}
                    whileHover={{ y: -3, scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => handleWorkspaceCardClick(card)}
                    className={`text-left rounded-2xl p-5 border transition-all cursor-pointer flex flex-col items-center text-center ${
                      card.key === 'PLATFORM_ADMIN' ? 'sm:col-span-2' : ''
                    } ${
                      isSelected
                        ? 'bg-sky-100 border-sky-500 ring-2 ring-sky-400/40 shadow-md'
                        : 'bg-sky-50/80 hover:bg-sky-100/90 border-sky-200/80 hover:border-sky-400 shadow-xs'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-white border border-sky-200 text-slate-900 flex items-center justify-center mb-3 shadow-xs">
                      <Icon className="w-5 h-5 text-sky-700" />
                    </div>
                    <div className="text-sm font-extrabold text-slate-900 mb-1">
                      {card.title}
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {card.subtitle}
                    </p>
                    <span className="mt-3 text-[10px] font-bold uppercase tracking-wider text-sky-700 flex items-center gap-1">
                      <span>{isSelected ? 'Selected' : 'Enter Space'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </motion.button>
                );
              })}
            </div>
          )}

          <div className="mt-5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
            <strong className="text-slate-900">Privacy & Tenant Isolation:</strong> Only ShieldNet Platform Administrators can view all registered developers. Developers enter their own isolated workspace, and clients created after payment access only their own verified Property Passport.
          </div>
        </div>
      </motion.div>
    </div>
  );
};
