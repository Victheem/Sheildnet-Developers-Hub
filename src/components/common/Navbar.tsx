import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { usePlatform } from '../../context/PlatformContext';
import { useTheme } from '../../context/ThemeContext';
import {
  Shield,
  ChevronDown,
  LogOut,
  LogIn,
  LayoutGrid,
  Menu,
  X,
  UserCheck,
  Building2,
  Users,
  Sun,
  Moon,
} from 'lucide-react';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export const PLATFORM_LOGO_SRC = '/assets/aistudio/shieldnet_hub_logo.png';
export const PLATFORM_LOGO_DARK_SRC = '/assets/aistudio/shieldnet_hub_logo_dark.png';

export const PlatformLogo: React.FC<{
  alt?: string;
  className?: string;
  forceDarkSurface?: boolean;
}> = ({
  alt = 'ShieldNet Hub — Powered by ShieldNetCore Technologies',
  className = 'h-12 sm:h-14 w-auto object-contain',
  forceDarkSurface = false,
}) => {
  const { isDark } = useTheme();
  const src = forceDarkSurface || isDark ? PLATFORM_LOGO_DARK_SRC : PLATFORM_LOGO_SRC;
  return <img src={src} alt={alt} className={className} />;
};

export const Navbar: React.FC<NavbarProps> = ({ currentPath, onNavigate }) => {
  const { authenticated, user, workspaces, logout } = useAuth();
  const { setSelectedMarketplaceEstateId } = usePlatform();
  const { isDark, toggleTheme } = useTheme();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const navItems = [
    { label: 'Home', path: '/' },
    { label: 'Property Market', path: '/market' },
    { label: 'Properties', path: '/properties' },
    { label: 'Estates', path: '/estates' },
    { label: 'About Us', path: '/about' },
    { label: 'Contact', path: '/contact' },
  ];

  const handleLinkClick = (path: string) => {
    setSelectedMarketplaceEstateId(null);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    onNavigate(path);
  };

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    setMobileMenuOpen(false);
    await logout();
    onNavigate('/');
  };

  const getPrimaryWorkspaceRoute = () => {
    if (workspaces.length > 1) return '/select-workspace';
    return workspaces[0]?.route || '/account';
  };

  const isPathActive = (path: string) => {
    if (path === '/') return currentPath === '/';
    return currentPath === path;
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 lg:px-12 py-2 w-full shadow-xs">
      <div className="w-full flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Official ShieldNet Hub Platform Logo (Transparent, Background-Free) */}
        <button
          onClick={() => handleLinkClick('/')}
          className="logo-shine-pulse flex items-center py-0.5 transition-transform whitespace-nowrap shrink-0 text-left cursor-pointer bg-transparent border-0"
          aria-label="ShieldNet Hub Home"
        >
          <PlatformLogo className="h-12 sm:h-14 w-auto object-contain" />
        </button>

        {/* Zone 2: Properly Spread Public Navigation */}
        <nav className="hidden lg:flex flex-1 max-w-3xl mx-auto items-center justify-evenly px-4 text-sm font-semibold text-slate-600">
          {navItems.map((item) => (
            <button
              key={item.path}
              onClick={() => handleLinkClick(item.path)}
              className={`px-3 py-1.5 rounded-lg hover:text-sky-600 hover:bg-sky-50/70 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isPathActive(item.path)
                  ? 'text-sky-600 font-bold border-b-2 border-sky-600 rounded-b-none'
                  : ''
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Dark Mode Toggle + Single Discreet Sign In Entry Point */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-100 hover:bg-sky-50 hover:border-sky-300 text-slate-700 hover:text-sky-600 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-bold"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
            <span className="hidden xl:inline">{isDark ? 'Light' : 'Dark'}</span>
          </button>
          {!authenticated ? (
            <button
              type="button"
              onClick={() => handleLinkClick('/login')}
              className="flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          ) : (
            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer shadow-sm"
              >
                <div className="w-6 h-6 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 flex items-center justify-center font-bold">
                  {(user?.fullName || 'U').charAt(0).toUpperCase()}
                </div>
                <span className="hidden sm:inline max-w-[130px] truncate">{user?.fullName}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-2xl py-2 z-50 text-xs">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <div className="font-bold text-slate-900 truncate">{user?.fullName}</div>
                    <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
                  </div>

                  {/* Only show user's backend-authorised workspaces */}
                  <div className="py-1.5">
                    <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      My Authorised Workspaces
                    </div>
                    {workspaces.map((ws) => {
                      const Icon =
                        ws.key === 'DEVELOPER'
                          ? Building2
                          : ws.key === 'AGENT'
                          ? Users
                          : ws.key === 'PLATFORM_ADMIN'
                          ? Shield
                          : UserCheck;
                      return (
                        <button
                          key={ws.key}
                          onClick={() => handleLinkClick(ws.route)}
                          className="w-full px-4 py-2 text-left hover:bg-sky-50 text-slate-800 hover:text-sky-700 font-semibold flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <Icon className="w-4 h-4 text-sky-600 shrink-0" />
                          <span>{ws.label}</span>
                        </button>
                      );
                    })}
                    {workspaces.length > 1 && (
                      <button
                        onClick={() => handleLinkClick('/select-workspace')}
                        className="w-full px-4 py-2 text-left hover:bg-slate-50 text-slate-600 font-semibold flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <LayoutGrid className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>Switch Workspace View</span>
                      </button>
                    )}
                  </div>

                  <div className="pt-1.5 border-t border-slate-100">
                    <button
                      onClick={handleLogout}
                      className="w-full px-4 py-2 text-left text-rose-600 hover:bg-rose-50 font-bold flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden mt-3 pt-3 border-t border-slate-200 space-y-1 pb-2">
          {navItems.map((item) => (
            <button
              key={item.path}
              onClick={() => handleLinkClick(item.path)}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                isPathActive(item.path)
                  ? 'bg-sky-50 text-sky-700'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          {authenticated ? (
            <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
              <button
                onClick={() => handleLinkClick(getPrimaryWorkspaceRoute())}
                className="flex-1 py-2.5 px-3 bg-sky-600 text-white text-xs font-bold rounded-xl text-center cursor-pointer"
              >
                Open My Workspace
              </button>
              <button
                onClick={handleLogout}
                className="py-2.5 px-3 bg-rose-50 text-rose-700 text-xs font-bold rounded-xl cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
              <button
                onClick={() => handleLinkClick('/login')}
                className="flex-1 py-2.5 px-3 bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold rounded-xl text-center cursor-pointer flex items-center justify-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
              <button
                onClick={() => handleLinkClick('/login?next=/platform-admin')}
                className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer flex items-center gap-1.5"
              >
                <Shield className="w-3.5 h-3.5 text-sky-600" />
                <span>Admin</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
