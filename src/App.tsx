import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth, WorkspaceRoleKey } from './context/AuthContext';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar, PLATFORM_LOGO_SRC } from './components/common/Navbar';
import { ToastContainer } from './components/common/ToastContainer';
import { MarketplaceHome } from './components/marketplace/MarketplaceHome';
import { EstateDetailPage } from './components/marketplace/EstateDetailPage';
import { DeveloperOnboardingModal } from './components/marketplace/DeveloperOnboardingModal';
import { WorkspaceLayout } from './components/workspace/WorkspaceLayout';
import { Plot } from './types';

import { motion, AnimatePresence } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { ExploreEstatesPage } from './components/pages/ExploreEstatesPage';
import { PlotInventoryPage } from './components/pages/PlotInventoryPage';
import { HowItWorksPage } from './components/pages/HowItWorksPage';
import { AboutUsPage } from './components/pages/AboutUsPage';
import { ContactPage } from './components/pages/ContactPage';
import { LoginPage } from './components/pages/LoginPage';
import { RegisterPage } from './components/pages/RegisterPage';
import { WorkspaceSelectorPage } from './components/pages/WorkspaceSelectorPage';
import { AccessDeniedPage } from './components/pages/AccessDeniedPage';
import { NotFoundPage } from './components/pages/NotFoundPage';
import { VerifiedMarketplacePage } from './components/pages/VerifiedMarketplacePage';

function getOrCreateVisitorSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem('shieldnet_visitor_sid');
    if (existing) return existing;
    const generated = `vis-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    window.sessionStorage.setItem('shieldnet_visitor_sid', generated);
    return generated;
  } catch {
    return `vis-${Date.now().toString(36)}`;
  }
}

interface ParsedLocation {
  pathname: string;
  search: string;
}

function readBrowserLocation(): ParsedLocation {
  if (typeof window === 'undefined') {
    return { pathname: '/', search: '' };
  }
  const rawPathname = window.location.pathname || '/';
  const normalized = rawPathname.length > 1 ? rawPathname.replace(/\/+$/, '') : '/';
  return {
    pathname: normalized.toLowerCase(),
    search: window.location.search || '',
  };
}

const PROTECTED_WORKSPACE_MAP: Record<string, WorkspaceRoleKey> = {
  '/developer': 'DEVELOPER',
  '/estate': 'ESTATE_MANAGER',
  '/agent': 'AGENT',
  '/account': 'CLIENT',
  '/platform-admin': 'PLATFORM_ADMIN',
};

const MainAppContent: React.FC = () => {
  const {
    loading: authLoading,
    authenticated,
    workspaces,
    hasWorkspace,
  } = useAuth();

  const {
    estates,
    selectedMarketplaceEstateId,
    setSelectedMarketplaceEstateId,
  } = usePlatform();

  const [location, setLocation] = useState<ParsedLocation>(readBrowserLocation);
  const [developerModalOpen, setDeveloperModalOpen] = useState(false);
  const [initialSplashVisible, setInitialSplashVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setInitialSplashVisible(false), 650);
    return () => window.clearTimeout(timer);
  }, []);

  const navigate = useCallback(
    (target: string, options?: { replace?: boolean }) => {
      setSelectedMarketplaceEstateId(null);
      const [rawPath, rawSearch] = target.split('?');
      const cleanPath =
        rawPath && rawPath.length > 1 ? rawPath.replace(/\/+$/, '').toLowerCase() : rawPath || '/';
      const cleanSearch = rawSearch ? `?${rawSearch}` : '';
      const fullUrl = `${cleanPath}${cleanSearch}`;

      try {
        if (options?.replace) {
          window.history.replaceState(null, '', fullUrl);
        } else {
          window.history.pushState(null, '', fullUrl);
        }
      } catch {
        // Ignore history restrictions in sandboxed environments
      }
      setLocation({ pathname: cleanPath, search: cleanSearch });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [setSelectedMarketplaceEstateId]
  );

  // Sync browser back/forward buttons
  useEffect(() => {
    const onPopState = () => {
      setSelectedMarketplaceEstateId(null);
      setLocation(readBrowserLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [setSelectedMarketplaceEstateId]);

  const { pathname, search } = location;
  const searchParams = new URLSearchParams(search);
  const nextParam = searchParams.get('next');
  const registerTabParam = searchParams.get('tab');
  const estateParam = searchParams.get('estate');

  // Record public website visitor browsing events for follow-up notifications (deduplicated per session/key)
  useEffect(() => {
    if (authenticated) return;
    if (pathname.startsWith('/developer') || pathname.startsWith('/estate') || pathname.startsWith('/platform-admin') || pathname.startsWith('/agent') || pathname.startsWith('/account') || pathname === '/login') {
      return;
    }

    const estate = selectedMarketplaceEstateId
      ? estates.find((e) => e.id === selectedMarketplaceEstateId)
      : null;
    const trackingKey = estate ? `estate:${estate.id}` : `page:${pathname}`;

    try {
      const storageKey = `shieldnet_tracked_${trackingKey}`;
      if (window.sessionStorage.getItem(storageKey)) return;
      window.sessionStorage.setItem(storageKey, '1');
    } catch {
      // Ignore storage restriction
    }

    fetch('/api/public/visitor-event', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'ShieldNetHub',
      },
      body: JSON.stringify({
        visitorSessionId: getOrCreateVisitorSessionId(),
        visitorName: estate ? `Estate Prospect (${estate.locationCity})` : 'Website Visitor',
        pageVisited: estate ? `/estates/${estate.slug}` : pathname,
        estateId: estate?.id || null,
        estateName: estate?.name || null,
        developerId: estate?.developerId || null,
        eventType: estate ? 'ESTATE_VIEW' : 'SITE_VISIT',
      }),
    }).catch(() => {});
  }, [pathname, selectedMarketplaceEstateId, authenticated, estates]);

  // Legacy route redirects (preserve bookmark compatibility safely via unified /login)
  useEffect(() => {
    if (
      pathname === '/developer-login' ||
      pathname === '/developers-portal' ||
      pathname === '/developer-portal' ||
      pathname === '/portal' ||
      pathname === '/workspace' ||
      pathname === '/workspaces' ||
      pathname === '/admin'
    ) {
      navigate('/login', { replace: true });
    }
  }, [pathname, navigate]);

  // Protected route unauthenticated redirect → /login?next=<requestedPath>
  const isProtectedWorkspaceRoute = pathname in PROTECTED_WORKSPACE_MAP;
  const isSelectorRoute = pathname === '/select-workspace';
  const isDevelopersDirectoryRoute = pathname === '/developers' || pathname === '/for-developers';

  useEffect(() => {
    if (authLoading) return;

    // Only ShieldNet Admin can see all registered developers; Developers go to their own isolated dashboard
    if (isDevelopersDirectoryRoute) {
      if (!authenticated) {
        navigate('/login?next=/platform-admin', { replace: true });
        return;
      }
      if (hasWorkspace('PLATFORM_ADMIN')) {
        navigate('/platform-admin', { replace: true });
        return;
      }
      if (hasWorkspace('DEVELOPER')) {
        navigate('/developer', { replace: true });
        return;
      }
      return;
    }

    if ((isProtectedWorkspaceRoute || isSelectorRoute) && !authenticated) {
      navigate(`/login?next=${encodeURIComponent(pathname)}`, { replace: true });
      return;
    }

    // If user visits /login while already authenticated (and not switching via an Estate portal sign-in), route them cleanly
    if (pathname === '/login' && authenticated && !estateParam) {
      if (nextParam && nextParam in PROTECTED_WORKSPACE_MAP) {
        const reqRole = PROTECTED_WORKSPACE_MAP[nextParam];
        if (hasWorkspace(reqRole)) {
          navigate(nextParam, { replace: true });
          return;
        }
      }
      if (workspaces.length === 1) {
        navigate(workspaces[0].route, { replace: true });
      } else if (workspaces.length > 1) {
        navigate('/select-workspace', { replace: true });
      }
      return;
    }

    // If user visits /select-workspace with only 1 workspace, direct them straight into it
    if (isSelectorRoute && authenticated && workspaces.length === 1) {
      navigate(workspaces[0].route, { replace: true });
    }
  }, [
    authLoading,
    authenticated,
    pathname,
    isProtectedWorkspaceRoute,
    isSelectorRoute,
    isDevelopersDirectoryRoute,
    workspaces,
    nextParam,
    estateParam,
    hasWorkspace,
    navigate,
  ]);

  const handleSelectPlotForEnquiry = (plot: Plot) => {
    setSelectedMarketplaceEstateId(plot.estateId);
  };

  const renderPage = () => {
    // 1. Estate Detail Overlay (when clicking any estate card on public pages)
    if (selectedMarketplaceEstateId && !isProtectedWorkspaceRoute) {
      return (
        <EstateDetailPage
          estateId={selectedMarketplaceEstateId}
          onBack={() => setSelectedMarketplaceEstateId(null)}
          onSelectPlotForEnquiry={handleSelectPlotForEnquiry}
          onEstateSignIn={(estateId) => navigate(`/login?estate=${encodeURIComponent(estateId)}`)}
        />
      );
    }

    // 2. Protected Workspaces & Multi-Role Selector
    if (isProtectedWorkspaceRoute || isSelectorRoute) {
      if (authLoading) {
        return (
          <div className="min-h-[calc(100vh-72px)] flex flex-col items-center justify-center bg-slate-50 gap-4 text-slate-600 p-6">
            <div className="logo-shine-pulse logo-surface bg-white px-5 py-3 rounded-2xl border border-sky-300/70 shadow-xl">
              <img
                src={PLATFORM_LOGO_SRC}
                alt="ShieldNet Hub"
                className="h-20 sm:h-24 w-auto object-contain rounded-lg"
              />
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <Loader2 className="w-4 h-4 animate-spin text-sky-500" />
              <span>Verifying ShieldNet Hub session &amp; workspace permissions...</span>
            </div>
          </div>
        );
      }

      if (!authenticated) {
        return <LoginPage nextPath={pathname} onNavigate={navigate} />;
      }

      if (isSelectorRoute) {
        if (workspaces.length === 0) {
          return <AccessDeniedPage attemptedPath={pathname} onNavigate={navigate} />;
        }
        return <WorkspaceSelectorPage onNavigate={navigate} />;
      }

      const requiredRole = PROTECTED_WORKSPACE_MAP[pathname];
      if (!hasWorkspace(requiredRole)) {
        return <AccessDeniedPage attemptedPath={pathname} onNavigate={navigate} />;
      }

      return <WorkspaceLayout workspaceKind={requiredRole} onNavigate={navigate} />;
    }

    // 3. Public Website & Unified Authentication Pages
    switch (pathname) {
      case '/':
        return (
          <MarketplaceHome
            onOpenDeveloperModal={() => setDeveloperModalOpen(true)}
            onSelectEstate={(estateId) => setSelectedMarketplaceEstateId(estateId)}
            onSelectPlotForEnquiry={handleSelectPlotForEnquiry}
            onNavigate={navigate}
          />
        );
      case '/estates':
        return (
          <ExploreEstatesPage
            onSelectEstate={(estateId) => setSelectedMarketplaceEstateId(estateId)}
            onOpenDeveloperModal={() => setDeveloperModalOpen(true)}
          />
        );
      case '/market':
      case '/marketplace':
        return (
          <VerifiedMarketplacePage
            onSelectEstate={(estateId) => setSelectedMarketplaceEstateId(estateId)}
            onNavigate={navigate}
          />
        );
      case '/properties':
        return (
          <PlotInventoryPage
            onSelectPlotForEnquiry={handleSelectPlotForEnquiry}
            onSelectEstate={(estateId) => setSelectedMarketplaceEstateId(estateId)}
          />
        );
      case '/developers':
      case '/for-developers':
        if (!authenticated) {
          return <LoginPage nextPath="/platform-admin" onNavigate={navigate} />;
        }
        return <AccessDeniedPage attemptedPath={pathname} onNavigate={navigate} />;
      case '/how-it-works':
        return <HowItWorksPage />;
      case '/about':
        return <AboutUsPage onOpenDeveloperModal={() => navigate('/register?tab=developer')} />;
      case '/contact':
        return <ContactPage />;
      case '/login':
        return (
          <LoginPage
            nextPath={nextParam}
            estateIdParam={estateParam}
            onNavigate={navigate}
            onReturnToEstate={(estId) => {
              navigate('/');
              setTimeout(() => setSelectedMarketplaceEstateId(estId), 0);
            }}
          />
        );
      case '/register':
        return (
          <RegisterPage
            initialTab={registerTabParam === 'agent' ? 'agent' : 'developer'}
            onNavigate={navigate}
          />
        );
      case '/access-denied':
        return <AccessDeniedPage onNavigate={navigate} />;
      default:
        return <NotFoundPage path={pathname} onNavigate={navigate} />;
    }
  };

  const pageKey = selectedMarketplaceEstateId
    ? `estate-detail-${selectedMarketplaceEstateId}`
    : `route-${pathname}`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans selection:bg-sky-500 selection:text-white">
      {/* Branded Initial App Loading Splash using Official ShieldNet Hub Logo */}
      <AnimatePresence>
        {(initialSplashVisible || authLoading) && (
          <motion.div
            key="shieldnet-logo-loader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[100] bg-[#020617] flex flex-col items-center justify-center gap-4 p-6"
          >
            <div className="logo-shine-pulse logo-surface bg-white px-6 py-3.5 rounded-2xl border border-sky-400/50 shadow-2xl">
              <img
                src={PLATFORM_LOGO_SRC}
                alt="ShieldNet Hub Loading"
                className="h-20 sm:h-24 w-auto object-contain rounded-lg"
              />
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-sky-300">
              <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
              <span>Loading ShieldNet Hub...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Unified Public Navigation Bar (hidden inside dedicated workspace routes where WorkspaceLayout renders the authenticated shell) */}
      {!isProtectedWorkspaceRoute && (
        <Navbar currentPath={pathname} onNavigate={navigate} />
      )}

      {/* Main Content with Smooth Page Transitions */}
      <main className="flex-1 w-full overflow-x-clip">
        <AnimatePresence mode="wait">
          <motion.div
            key={pageKey}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full min-h-[calc(100vh-65px)] flex flex-col"
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Preserved Developer Onboarding Modal (when triggered internally) */}
      <DeveloperOnboardingModal
        isOpen={developerModalOpen}
        onClose={() => setDeveloperModalOpen(false)}
      />

      {/* Reactive Feedback Toasts */}
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PlatformProvider>
          <MainAppContent />
        </PlatformProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
