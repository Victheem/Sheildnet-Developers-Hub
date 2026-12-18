import React, { useState, useEffect, useCallback } from 'react';
import { useAuth, WorkspaceRoleKey } from '../../context/AuthContext';
import { usePlatform } from '../../context/PlatformContext';
import { useTheme } from '../../context/ThemeContext';
import { PLATFORM_LOGO_SRC } from '../common/Navbar';
import { LeadNotificationsDrawer } from './LeadNotificationsPanel';
import {
  Shield,
  Building2,
  Briefcase,
  Users,
  DollarSign,
  UserCheck,
  Wrench,
  Cpu,
  ArrowLeft,
  LogOut,
  Bell,
  HelpCircle,
  Settings,
  CheckCircle2,
  X,
  LayoutGrid,
  Sparkles,
  Eye,
  Sun,
  Moon,
  Home,
  Layers,
  Receipt,
  BarChart3,
  UserCog,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  Maximize2,
  Minimize2,
  Upload,
} from 'lucide-react';

import { SuperAdminDashboard } from './SuperAdminDashboard';
import { DeveloperAdminDashboard } from './DeveloperAdminDashboard';
import {
  DeveloperStaffModule,
  DeveloperExpensesModule,
  DeveloperAnalyticsModule,
} from './DeveloperModules';
import { SalesManagerDashboard } from './SalesManagerDashboard';
import { PropertyAgentDashboard } from './PropertyAgentDashboard';
import { FinanceOfficerDashboard } from './FinanceOfficerDashboard';
import { BuyerPortal } from './BuyerPortal';
import { EstateManagerDashboard } from './EstateManagerDashboard';
import { AIAgentFleetHub } from './AIAgentFleetHub';
import { PlatformAdminLivePanel } from './PlatformAdminLivePanel';
import { AdminMediaPublisher } from './AdminMediaPublisher';

interface WorkspaceLayoutProps {
  workspaceKind: WorkspaceRoleKey;
  onNavigate: (path: string) => void;
}

type DeveloperSubDesk =
  | 'HQ'
  | 'CLIENTS'
  | 'INVENTORY'
  | 'STAFF'
  | 'EXPENSES'
  | 'ANALYTICS'
  | 'SALES'
  | 'FINANCE'
  | 'OPERATIONS'
  | 'AI_FLEET';

export const WorkspaceLayout: React.FC<WorkspaceLayoutProps> = ({
  workspaceKind,
  onNavigate,
}) => {
  const {
    user,
    isDemoPinSession,
    workspaces,
    memberships,
    pendingApplications,
    logout,
    selectWorkspace,
    verifyEmail,
  } = useAuth();
  const {
    activeDeveloperId,
    setActiveDeveloperId,
    setActiveEstateId,
    estates,
    developers,
    setCurrentRole,
    showToast,
  } = usePlatform();
  const { isDark, toggleTheme } = useTheme();

  const [developerSubDesk, setDeveloperSubDesk] = useState<DeveloperSubDesk>('HQ');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);
  const [adminView, setAdminView] = useState<'CONSOLE' | 'MEDIA_PUBLISHER' | 'AI_FLEET'>('CONSOLE');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [leadNotifCounts, setLeadNotifCounts] = useState({
    unread: 0,
    visitorFollowUp: 0,
    aiAutoFollowUp: 0,
  });
  const [backendStatusError, setBackendStatusError] = useState<string | null>(null);

  const canViewLeadNotifications =
    workspaceKind === 'DEVELOPER' || workspaceKind === 'AGENT' || workspaceKind === 'PLATFORM_ADMIN';

  const handleCountsChange = useCallback(
    (counts: { unread: number; visitorFollowUp: number; aiAutoFollowUp: number }) => {
      setLeadNotifCounts(counts);
    },
    []
  );

  // Filter developer memberships strictly to what backend authorised for this user
  const developerMemberships = memberships.filter((m) =>
    ['DEVELOPER_ADMIN', 'SALES_MANAGER', 'FINANCE_OFFICER', 'ESTATE_MANAGER'].includes(m.membershipRole)
  );
  const agentMemberships = memberships.filter((m) => m.membershipRole === 'PROPERTY_AGENT');

  // Lock activeDeveloperId strictly to user's authorised membership when entering /developer or /agent
  useEffect(() => {
    if (workspaceKind === 'DEVELOPER' && developerMemberships.length > 0) {
      const isAllowed = developerMemberships.some((m) => m.developerId === activeDeveloperId);
      const targetDevId = isAllowed ? activeDeveloperId : developerMemberships[0].developerId;
      if (targetDevId !== activeDeveloperId) {
        setActiveDeveloperId(targetDevId);
      }
      const matchedEstate = estates.find((e) => e.developerId === targetDevId);
      if (matchedEstate) setActiveEstateId(matchedEstate.id);
      setCurrentRole('DEVELOPER_ADMIN');
    } else if (workspaceKind === 'ESTATE_MANAGER') {
      const estMemberships = memberships.filter((m) =>
        ['ESTATE_MANAGER', 'DEVELOPER_ADMIN'].includes(m.membershipRole)
      );
      if (estMemberships.length > 0) {
        const isAllowed = estMemberships.some((m) => m.developerId === activeDeveloperId);
        const targetDevId = isAllowed ? activeDeveloperId : estMemberships[0].developerId;
        if (targetDevId !== activeDeveloperId) {
          setActiveDeveloperId(targetDevId);
        }
        const matchedEstate = estates.find((e) => e.developerId === targetDevId);
        if (matchedEstate) setActiveEstateId(matchedEstate.id);
      }
      setCurrentRole('ESTATE_MANAGER');
    } else if (workspaceKind === 'AGENT') {
      if (agentMemberships.length > 0) {
        const isAllowed = agentMemberships.some((m) => m.developerId === activeDeveloperId);
        const targetDevId = isAllowed ? activeDeveloperId : agentMemberships[0].developerId;
        if (targetDevId !== activeDeveloperId) {
          setActiveDeveloperId(targetDevId);
        }
      }
      setCurrentRole('PROPERTY_AGENT');
    } else if (workspaceKind === 'CLIENT') {
      setCurrentRole('BUYER');
    } else if (workspaceKind === 'PLATFORM_ADMIN') {
      setCurrentRole('SUPER_ADMIN');
    }
  }, [workspaceKind, memberships, activeDeveloperId]);

  // Backend endpoint verification on workspace mount / tenant switch (Phase 6)
  useEffect(() => {
    if (isDemoPinSession) {
      setBackendStatusError(null);
      return;
    }
    let cancelled = false;
    const verifyBackendAccess = async () => {
      setBackendStatusError(null);
      try {
        let url = '/api/workspaces/account';
        if (workspaceKind === 'DEVELOPER') {
          const targetDev = developerMemberships.some((m) => m.developerId === activeDeveloperId)
            ? activeDeveloperId
            : developerMemberships[0]?.developerId || activeDeveloperId;
          url = `/api/workspaces/developer/${encodeURIComponent(targetDev)}`;
        } else if (workspaceKind === 'ESTATE_MANAGER') {
          url = '/api/workspaces/estate';
        } else if (workspaceKind === 'AGENT') {
          const targetDev = agentMemberships.some((m) => m.developerId === activeDeveloperId)
            ? activeDeveloperId
            : agentMemberships[0]?.developerId;
          url = targetDev
            ? `/api/workspaces/agent?developerId=${encodeURIComponent(targetDev)}`
            : '/api/workspaces/agent';
        } else if (workspaceKind === 'PLATFORM_ADMIN') {
          url = '/api/workspaces/platform-admin';
        }

        const res = await fetch(url, {
          credentials: 'include',
          headers: { 'X-Requested-With': 'ShieldNetHub' },
        });
        if (!res.ok && !cancelled) {
          const data = await res.json().catch(() => ({}));
          setBackendStatusError(
            data.message || 'Backend authorisation check rejected access to this workspace.'
          );
        }
      } catch {
        // Ignore transient network hiccup if session already verified
      }
    };
    verifyBackendAccess();
    return () => {
      cancelled = true;
    };
  }, [workspaceKind, activeDeveloperId, isDemoPinSession]);

  const handleWorkspaceSwitch = async (targetKey: WorkspaceRoleKey, route: string) => {
    await selectWorkspace(targetKey);
    onNavigate(route);
  };

  const handleSignOut = async () => {
    await logout();
    showToast('info', 'Signed Out', 'Your ShieldNet Hub session has been closed securely.');
    onNavigate('/');
  };

  const activeDevObj = developers.find((d) => d.id === activeDeveloperId);

  const headerMeta: Record<WorkspaceRoleKey, { title: string; subtitle: string; icon: any }> = {
    DEVELOPER: {
      title: 'Developer Workspace',
      subtitle: activeDevObj?.name || 'Authorised Developer Organisation',
      icon: Building2,
    },
    ESTATE_MANAGER: {
      title: 'Estate Control Workspace',
      subtitle: activeDevObj?.name
        ? `${activeDevObj.name} · Estates, Tenants & Gate Access`
        : 'Estates, Tenants, Gate Access & Infrastructure',
      icon: Home,
    },
    AGENT: {
      title: 'Agent Workspace',
      subtitle:
        agentMemberships.find((m) => m.developerId === activeDeveloperId)?.developerName ||
        'Field Sales, Leads & Commissions',
      icon: Users,
    },
    CLIENT: {
      title: 'Client Account Portal',
      subtitle: `${user?.fullName || 'Verified Buyer'} · Property Passport & Payments`,
      icon: UserCheck,
    },
    PLATFORM_ADMIN: {
      title: 'ShieldNet Platform Administration',
      subtitle: 'ShieldNetCore Governance, Registered Developers & Audit Logs',
      icon: Shield,
    },
  };

  const meta = headerMeta[workspaceKind];
  const HeaderIcon = meta.icon;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Authenticated Workspace Header Bar */}
      <div className="bg-slate-900 text-white border-b border-slate-800 px-4 sm:px-8 lg:px-12 py-3 w-full">
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          {/* Left: Official Logo + Back to Marketplace + Current Workspace Identity */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => onNavigate('/')}
              className="logo-shine-pulse logo-surface flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-sky-200/80 shadow-xs hover:opacity-95 transition-opacity cursor-pointer shrink-0"
              title="Return to ShieldNet Hub Marketplace"
            >
              <img
                src={PLATFORM_LOGO_SRC}
                alt="ShieldNet Hub"
                className="h-10 w-auto object-contain"
              />
            </button>
            <button
              onClick={() => onNavigate('/')}
              className="text-xs font-semibold text-slate-400 hover:text-white flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Marketplace</span>
            </button>
            <span className="text-slate-700 hidden sm:inline">/</span>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-sky-500/20 border border-sky-400/30 text-sky-400 shrink-0 hidden sm:flex">
                <HeaderIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-white leading-tight truncate">
                  {meta.title}
                </div>
                <div className="text-[11px] text-slate-400 truncate">{meta.subtitle}</div>
              </div>
            </div>
          </div>

          {/* Right: Authorised Switchers + Lead Notifications Bell + Profile Actions + Logout */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Multi-Developer Selector for Agents with >1 approved developer */}
            {workspaceKind === 'AGENT' && agentMemberships.length > 1 && (
              <div className="flex items-center gap-1.5 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700 text-xs">
                <span className="text-slate-400 text-[11px]">Partner:</span>
                <select
                  value={activeDeveloperId}
                  onChange={(e) => setActiveDeveloperId(e.target.value)}
                  className="bg-transparent text-sky-300 font-bold focus:outline-none cursor-pointer"
                >
                  {agentMemberships.map((m) => (
                    <option key={m.developerId} value={m.developerId} className="text-slate-900">
                      {m.developerName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Multi-Developer Selector for Developer users with >1 authorised developer */}
            {workspaceKind === 'DEVELOPER' && developerMemberships.length > 1 && (
              <div className="flex items-center gap-1.5 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700 text-xs">
                <span className="text-slate-400 text-[11px]">Organisation:</span>
                <select
                  value={activeDeveloperId}
                  onChange={(e) => setActiveDeveloperId(e.target.value)}
                  className="bg-transparent text-sky-300 font-bold focus:outline-none cursor-pointer"
                >
                  {developerMemberships.map((m) => (
                    <option key={m.developerId} value={m.developerId} className="text-slate-900">
                      {m.developerName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Workspace Switcher — ONLY rendered when user holds multiple authorised workspaces */}
            {workspaces.length > 1 && (
              <div className="flex items-center gap-1 bg-slate-800 p-0.5 rounded-lg border border-slate-700 text-xs">
                {workspaces.map((ws) => (
                  <button
                    key={ws.key}
                    onClick={() => handleWorkspaceSwitch(ws.key, ws.route)}
                    className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                      ws.key === workspaceKind
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {ws.key === 'CLIENT'
                      ? 'Account'
                      : ws.key === 'PLATFORM_ADMIN'
                      ? 'Admin'
                      : ws.key === 'DEVELOPER'
                      ? 'Developer'
                      : ws.key === 'ESTATE_MANAGER'
                      ? 'Estate'
                      : 'Agent'}
                  </button>
                ))}
                <button
                  onClick={() => onNavigate('/select-workspace')}
                  title="Workspace Selector"
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Visitor & AI Lead Follow-Up Notifications Bell (for Developer / Agent / Platform Admin) */}
            {canViewLeadNotifications ? (
              <button
                onClick={() => setNotificationsOpen(true)}
                title="Visitor Follow-Up & AI Auto Follow-Up Notifications"
                className="relative px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-sky-600 text-slate-200 hover:text-white border border-slate-700 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                <span className="hidden sm:inline">Lead Alerts</span>
                {leadNotifCounts.unread > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold flex items-center justify-center animate-pulse">
                    {leadNotifCounts.unread}
                  </span>
                )}
              </button>
            ) : (
              <button
                onClick={() => setSettingsOpen(true)}
                title="Account Notifications & Settings"
                className="relative p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {(!user?.emailVerified || pendingApplications.some((a) => a.status === 'PENDING_REVIEW')) && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 absolute top-1.5 right-1.5" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setSettingsOpen(true)}
              title="Account Settings"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              onClick={() => onNavigate('/contact')}
              title="Help & Support"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <button
              onClick={handleSignOut}
              className="px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600 text-rose-200 hover:text-white border border-rose-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Visitor & AI Lead Follow-Up Banner Strip (Developer, Agent, ShieldNet Admin) */}
      {canViewLeadNotifications && !presentationMode && (
        <div className="bg-sky-50 border-b border-sky-200 px-4 sm:px-8 lg:px-12 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-3 text-slate-800">
            <span className="inline-flex items-center gap-1.5 font-bold text-amber-800 bg-amber-100/80 border border-amber-200 px-2.5 py-0.5 rounded-md">
              <Eye className="w-3.5 h-3.5" />
              <span>{leadNotifCounts.visitorFollowUp} Site Visitors Need Follow-Up</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-bold text-sky-800 bg-white border border-sky-200 px-2.5 py-0.5 rounded-md">
              <Sparkles className="w-3.5 h-3.5 text-sky-600" />
              <span>{leadNotifCounts.aiAutoFollowUp} AI Auto Follow-Ups Sent for Lead Generation</span>
            </span>
          </div>
          <button
            onClick={() => setNotificationsOpen(true)}
            className="text-sky-700 hover:text-sky-900 font-bold underline underline-offset-2 cursor-pointer"
          >
            Open Follow-Up Notification Center →
          </button>
        </div>
      )}

      {workspaceKind === 'PLATFORM_ADMIN' && (
        <div className="bg-white border-b border-slate-200 px-4 sm:px-8 lg:px-12 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setAdminView('CONSOLE')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                adminView === 'CONSOLE'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>All Registered Developers & Governance</span>
            </button>
            <button
              onClick={() => setAdminView('MEDIA_PUBLISHER')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                adminView === 'MEDIA_PUBLISHER'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Property &amp; Media</span>
            </button>
            <button
              onClick={() => setAdminView('AI_FLEET')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                adminView === 'AI_FLEET'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>AI Governance & Fleet</span>
            </button>
          </div>
          <span className="text-[11px] font-semibold text-slate-600">
            Signed in as {user?.email}
          </span>
        </div>
      )}

      {/* Main Workspace Content (With Full Left Sidebar for Developer Workspace) */}
      {workspaceKind === 'DEVELOPER' ? (
        <div className="flex-1 flex w-full relative">
          {/* Mobile Sidebar Overlay */}
          {mobileSidebarOpen && (
            <div
              className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
              onClick={() => setMobileSidebarOpen(false)}
            />
          )}

          {/* Persistent Left Sidebar (Desktop) & Slide-Over Drawer (Mobile) */}
          <aside
            className={`${
              mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
            } ${
              sidebarCollapsed ? 'lg:w-[74px]' : 'lg:w-64'
            } fixed lg:sticky top-0 lg:top-0 left-0 z-40 h-screen lg:h-[calc(100vh-64px)] w-64 bg-[#0b1526] text-slate-200 border-r border-slate-800 flex flex-col justify-between transition-all duration-200 shrink-0`}
          >
            <div className="flex flex-col flex-1 overflow-y-auto py-4 px-3 space-y-5">
              {/* Organisation Header & Collapse Button */}
              <div className="flex items-center justify-between gap-2 px-1.5 pb-3 border-b border-slate-800">
                {!sidebarCollapsed && (
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                      Developer Console
                    </div>
                    <div className="text-xs font-bold text-white truncate mt-0.5">
                      {activeDevObj?.name || 'Developer Organisation'}
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed((c) => !c)}
                  className="hidden lg:flex p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer shrink-0"
                  title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                >
                  {sidebarCollapsed ? (
                    <PanelLeftOpen className="w-4 h-4" />
                  ) : (
                    <PanelLeftClose className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="lg:hidden p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Group 1: Core Management */}
              <div className="space-y-1">
                {!sidebarCollapsed && (
                  <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Core Business
                  </div>
                )}
                {[
                  { id: 'HQ', label: 'Overview (HQ)', icon: Building2 },
                  { id: 'CLIENTS', label: 'Clients', icon: Users },
                  { id: 'INVENTORY', label: 'Plot Inventory', icon: Layers },
                  { id: 'STAFF', label: 'Staff & Team', icon: UserCog },
                  { id: 'EXPENSES', label: 'Expenses & Budgets', icon: Receipt },
                  { id: 'ANALYTICS', label: 'Analytics & Reports', icon: BarChart3 },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = developerSubDesk === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setDeveloperSubDesk(item.id as DeveloperSubDesk);
                        setMobileSidebarOpen(false);
                      }}
                      title={item.label}
                      className={`w-full flex items-center ${
                        sidebarCollapsed ? 'justify-center px-2' : 'gap-2.5 px-3'
                      } py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-600 text-white shadow-sm'
                          : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>

              {/* Group 2: Operations & AI */}
              <div className="space-y-1 pt-2 border-t border-slate-800">
                {!sidebarCollapsed && (
                  <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Operations & AI
                  </div>
                )}
                {[
                  { id: 'SALES', label: 'Sales & Reservations', icon: Briefcase },
                  { id: 'FINANCE', label: 'Finance Verification', icon: DollarSign },
                  { id: 'OPERATIONS', label: 'Estate Operations', icon: Wrench },
                  { id: 'AI_FLEET', label: 'AI Agent Fleet', icon: Cpu },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = developerSubDesk === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setDeveloperSubDesk(item.id as DeveloperSubDesk);
                        setMobileSidebarOpen(false);
                      }}
                      title={item.label}
                      className={`w-full flex items-center ${
                        sidebarCollapsed ? 'justify-center px-2' : 'gap-2.5 px-3'
                      } py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-600 text-white shadow-sm'
                          : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Sidebar Presentation Mode & Tenant Badge */}
            <div className="p-3 border-t border-slate-800 space-y-2">
              <button
                type="button"
                onClick={() => setPresentationMode((p) => !p)}
                title="Toggle Presentation Focus Mode"
                className={`w-full flex items-center ${
                  sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-3'
                } py-2 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                  presentationMode
                    ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2">
                  {presentationMode ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                  {!sidebarCollapsed && (
                    <span>{presentationMode ? 'Exit Present Mode' : 'Presentation Mode'}</span>
                  )}
                </span>
              </button>

              {!sidebarCollapsed && (
                <div className="px-2.5 py-2 rounded-lg bg-slate-900/90 border border-slate-800 text-[10px] text-slate-400">
                  <div className="font-bold text-emerald-400">Isolated Tenant Active</div>
                  <div className="truncate mt-0.5 text-slate-300">
                    {activeDevObj?.name || activeDeveloperId}
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* Main Developer Viewport */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Mobile Sidebar Trigger Strip */}
            <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                <Menu className="w-4 h-4" />
                <span>Developer Menu</span>
              </button>
              <span className="text-xs font-bold text-slate-700 truncate">
                {activeDevObj?.name || 'Developer Workspace'}
              </span>
            </div>

            <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6">
              {backendStatusError ? (
                <div className="max-w-xl mx-auto p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-center space-y-3">
                  <h3 className="text-base font-bold">Backend Authorisation Notice</h3>
                  <p className="text-xs">{backendStatusError}</p>
                  <button
                    onClick={() => onNavigate('/access-denied')}
                    className="px-4 py-2 bg-rose-600 text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    View Access Policy
                  </button>
                </div>
              ) : (
                <>
                  {developerSubDesk === 'HQ' && (
                    <DeveloperAdminDashboard
                      section="OVERVIEW"
                      onJumpSection={(sec) => setDeveloperSubDesk(sec as DeveloperSubDesk)}
                    />
                  )}
                  {developerSubDesk === 'CLIENTS' && (
                    <DeveloperAdminDashboard section="CLIENTS" />
                  )}
                  {developerSubDesk === 'INVENTORY' && (
                    <DeveloperAdminDashboard section="INVENTORY" />
                  )}
                  {developerSubDesk === 'STAFF' && <DeveloperStaffModule />}
                  {developerSubDesk === 'EXPENSES' && <DeveloperExpensesModule />}
                  {developerSubDesk === 'ANALYTICS' && <DeveloperAnalyticsModule />}
                  {developerSubDesk === 'SALES' && <SalesManagerDashboard />}
                  {developerSubDesk === 'FINANCE' && <FinanceOfficerDashboard />}
                  {developerSubDesk === 'OPERATIONS' && <EstateManagerDashboard />}
                  {developerSubDesk === 'AI_FLEET' && <AIAgentFleetHub />}
                </>
              )}
            </main>
          </div>
        </div>
      ) : (
        <main className="flex-1 w-full px-4 sm:px-8 lg:px-12 py-6 sm:py-8">
          {backendStatusError ? (
            <div className="max-w-xl mx-auto p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-center space-y-3">
              <h3 className="text-base font-bold">Backend Authorisation Notice</h3>
              <p className="text-xs">{backendStatusError}</p>
              <button
                onClick={() => onNavigate('/access-denied')}
                className="px-4 py-2 bg-rose-600 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                View Access Policy
              </button>
            </div>
          ) : (
            <>
              {workspaceKind === 'ESTATE_MANAGER' && <EstateManagerDashboard />}

              {workspaceKind === 'AGENT' && <PropertyAgentDashboard />}

              {workspaceKind === 'CLIENT' && <BuyerPortal />}

              {workspaceKind === 'PLATFORM_ADMIN' && (
                <>
                  {adminView === 'CONSOLE' ? (
                    <>
                      <PlatformAdminLivePanel />
                      <SuperAdminDashboard />
                    </>
                  ) : adminView === 'MEDIA_PUBLISHER' ? (
                    <AdminMediaPublisher />
                  ) : (
                    <AIAgentFleetHub />
                  )}
                </>
              )}
            </>
          )}
        </main>
      )}

      {/* Live Visitor & AI Lead Follow-Up Notification Drawer */}
      {canViewLeadNotifications && (
        <LeadNotificationsDrawer
          isOpen={notificationsOpen}
          onClose={() => setNotificationsOpen(false)}
          onCountsChange={handleCountsChange}
        />
      )}

      {/* Account Settings & Verification Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-900">Account Settings & Profile</h3>
              <button
                onClick={() => setSettingsOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900 text-sm">{user?.fullName}</div>
                <div className="text-slate-600">{user?.email}</div>
                {user?.phone && <div className="text-slate-500">{user.phone}</div>}
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900">Email Verification</div>
                  <div className="text-slate-500">
                    {user?.emailVerified
                      ? 'Your account email is verified.'
                      : 'Verify your account email for official receipts.'}
                  </div>
                </div>
                {user?.emailVerified ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-md font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verified
                  </span>
                ) : (
                  <button
                    onClick={async () => {
                      const res = await verifyEmail();
                      if (res.ok) {
                        showToast('success', 'Email Verified', 'Your account email is now verified.');
                      }
                    }}
                    className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg cursor-pointer"
                  >
                    Verify Now
                  </button>
                )}
              </div>

              {pendingApplications.length > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                  <div className="font-bold text-amber-900">Onboarding Applications</div>
                  {pendingApplications.map((app) => (
                    <div key={app.id} className="flex items-center justify-between text-amber-800">
                      <span>
                        {app.applicationType}: {app.companyOrAgencyName}
                      </span>
                      <span className="font-bold uppercase text-[10px]">{app.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
              <button
                onClick={() => {
                  setSettingsOpen(false);
                  onNavigate('/contact');
                }}
                className="text-sky-600 hover:text-sky-700 font-bold cursor-pointer"
              >
                Need Help? Contact Support
              </button>
              <button
                onClick={() => setSettingsOpen(false)}
                className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
