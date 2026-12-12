import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type WorkspaceRoleKey = 'CLIENT' | 'AGENT' | 'DEVELOPER' | 'ESTATE_MANAGER' | 'PLATFORM_ADMIN';

export interface AuthUser {
  id: string;
  uid: string;
  email: string;
  phone: string | null;
  fullName: string;
  emailVerified: boolean;
  isPlatformAdmin: boolean;
  isActive: boolean;
  lastSelectedWorkspace: string | null;
  residentialAddress?: string | null;
  nextOfKinName?: string | null;
  nextOfKinPhone?: string | null;
}

export interface WorkspaceOption {
  key: WorkspaceRoleKey;
  route: '/account' | '/agent' | '/developer' | '/estate' | '/platform-admin';
  label: string;
  subtitle: string;
  developerIds?: string[];
}

export interface DeveloperMembershipInfo {
  developerId: string;
  developerName: string;
  developerSlug: string;
  developerStatus: string;
  membershipRole: string;
}

export interface PendingApplicationSummary {
  id: string;
  applicationType: string;
  companyOrAgencyName: string;
  status: string;
  createdAt: string;
}

export interface AdminBootstrapStatus {
  needsClaim: boolean;
  envOverrideActive: boolean;
}

interface AuthContextType {
  loading: boolean;
  authenticated: boolean;
  isDemoPinSession: boolean;
  user: AuthUser | null;
  roles: WorkspaceRoleKey[];
  workspaces: WorkspaceOption[];
  memberships: DeveloperMembershipInfo[];
  pendingApplications: PendingApplicationSummary[];
  adminBootstrap: AdminBootstrapStatus;
  refreshSession: () => Promise<void>;
  login: (
    identifier: string,
    password: string,
    next?: string | null
  ) => Promise<{ ok: boolean; redirectTo?: string; error?: string }>;
  loginWithDemoPin: (
    pin: string,
    workspaceRole: WorkspaceRoleKey,
    estateId?: string | null
  ) => Promise<{ ok: boolean; redirectTo?: string; error?: string }>;
  registerClient: (data: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    consentAccepted: boolean;
  }) => Promise<{ ok: boolean; redirectTo?: string; error?: string }>;
  logout: () => Promise<void>;
  selectWorkspace: (
    workspace: WorkspaceRoleKey
  ) => Promise<{ ok: boolean; route?: string; error?: string }>;
  recoverPassword: (
    identifier: string
  ) => Promise<{ ok: boolean; message?: string; demoResetCode?: string; error?: string }>;
  resetPassword: (
    resetCode: string,
    newPassword: string
  ) => Promise<{ ok: boolean; message?: string; error?: string }>;
  verifyEmail: () => Promise<{ ok: boolean; error?: string }>;
  applyOnboarding: (data: {
    applicationType: 'DEVELOPER' | 'AGENT';
    companyOrAgencyName: string;
    contactPerson: string;
    email: string;
    phone: string;
    licenseOrRcNumber?: string;
    estateOrExperienceDetails: string;
    documentSummary?: string;
    targetDeveloperId?: string;
  }) => Promise<{ ok: boolean; message?: string; error?: string }>;
  bootstrapAdmin: (data: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
  }) => Promise<{ ok: boolean; redirectTo?: string; error?: string }>;
  updateClientProfile: (data: {
    fullName?: string;
    phone?: string;
    residentialAddress?: string;
    nextOfKinName?: string;
    nextOfKinPhone?: string;
  }) => Promise<{ ok: boolean; message?: string; error?: string }>;
  changeClientPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; message?: string; error?: string }>;
  hasWorkspace: (role: WorkspaceRoleKey) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const JSON_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'X-Requested-With': 'ShieldNetHub',
};

const DEMO_PIN_STORAGE_KEY = 'shieldnet_demo_pin_session';
export const DEMO_ACCESS_PIN = (import.meta.env.VITE_DEMO_PIN as string | undefined)?.trim() || '2026';

const ALL_DEMO_WORKSPACES: Record<WorkspaceRoleKey, WorkspaceOption> = {
  DEVELOPER: {
    key: 'DEVELOPER',
    route: '/developer',
    label: 'Developer Workspace',
    subtitle: 'Atasun Group · Velvet Villa HQ, Inventory, Clients & Analytics',
    developerIds: ['dev-grandview'],
  },
  ESTATE_MANAGER: {
    key: 'ESTATE_MANAGER',
    route: '/estate',
    label: 'Estate Control Workspace',
    subtitle: 'Velvet Villa Apo Gude · Tenants, Dues & Gate Access',
    developerIds: ['dev-grandview'],
  },
  AGENT: {
    key: 'AGENT',
    route: '/agent',
    label: 'Agent Workspace',
    subtitle: 'Assigned Buyer Leads, Site Viewings & Commissions',
    developerIds: ['dev-grandview'],
  },
  CLIENT: {
    key: 'CLIENT',
    route: '/account',
    label: 'Client Portal',
    subtitle: 'Property Passport, Payments & Documents',
  },
  PLATFORM_ADMIN: {
    key: 'PLATFORM_ADMIN',
    route: '/platform-admin',
    label: 'ShieldNet Administration',
    subtitle: 'Platform Oversight, Developers, Estates & Governance',
  },
};

function buildDemoPinPayload(roleKey: WorkspaceRoleKey, estateId?: string | null) {
  const isLoveGate = estateId === 'estate-love-gate';
  const devId = isLoveGate ? 'dev-lovegate' : 'dev-grandview';
  const devName = isLoveGate ? 'Love Gate Properties & Investment Ltd' : 'Atasun Group';
  const devSlug = isLoveGate ? 'love-gate-properties' : 'atasun-group';

  const baseMembership: DeveloperMembershipInfo = {
    developerId: devId,
    developerName: devName,
    developerSlug: devSlug,
    developerStatus: 'ACTIVE',
    membershipRole:
      roleKey === 'AGENT'
        ? 'PROPERTY_AGENT'
        : roleKey === 'ESTATE_MANAGER'
        ? 'ESTATE_MANAGER'
        : 'DEVELOPER_ADMIN',
  };

  if (roleKey === 'PLATFORM_ADMIN') {
    return {
      authenticated: true,
      isDemoPin: true,
      user: {
        id: 'demo-pin-admin',
        uid: 'demo-pin-admin',
        email: 'admin@shieldnethub.com.ng',
        phone: '+2348090000001',
        fullName: 'ShieldNet Platform Admin (Demo PIN)',
        emailVerified: true,
        isPlatformAdmin: true,
        isActive: true,
        lastSelectedWorkspace: 'PLATFORM_ADMIN',
      },
      roles: ['PLATFORM_ADMIN', 'DEVELOPER', 'ESTATE_MANAGER', 'AGENT', 'CLIENT'] as WorkspaceRoleKey[],
      workspaces: Object.values(ALL_DEMO_WORKSPACES),
      memberships: [baseMembership],
      redirectTo: '/platform-admin',
    };
  }

  if (roleKey === 'DEVELOPER') {
    return {
      authenticated: true,
      isDemoPin: true,
      user: {
        id: 'demo-pin-developer',
        uid: 'demo-pin-developer',
        email: isLoveGate ? 'director@lovegateestate.ng' : 'info@grandviewestates.ng',
        phone: '+2348035550192',
        fullName: isLoveGate
          ? 'Engr. Charles Adeleke (Love Gate HQ)'
          : 'AMB Sunday Atawodi (Atasun Group)',
        emailVerified: true,
        isPlatformAdmin: false,
        isActive: true,
        lastSelectedWorkspace: 'DEVELOPER',
      },
      roles: ['DEVELOPER', 'ESTATE_MANAGER'] as WorkspaceRoleKey[],
      workspaces: [
        { ...ALL_DEMO_WORKSPACES.DEVELOPER, developerIds: [devId] },
        { ...ALL_DEMO_WORKSPACES.ESTATE_MANAGER, developerIds: [devId] },
      ],
      memberships: [baseMembership],
      redirectTo: '/developer',
    };
  }

  if (roleKey === 'ESTATE_MANAGER') {
    return {
      authenticated: true,
      isDemoPin: true,
      user: {
        id: 'demo-pin-estate',
        uid: 'demo-pin-estate',
        email: isLoveGate ? 'lovegate@shieldnethub.com.ng' : 'velvetvilla@shieldnethub.com.ng',
        phone: '+2348035550199',
        fullName: isLoveGate ? 'Love Gate Estate Manager' : 'Velvet Villa Estate Manager',
        emailVerified: true,
        isPlatformAdmin: false,
        isActive: true,
        lastSelectedWorkspace: 'ESTATE_MANAGER',
      },
      roles: ['ESTATE_MANAGER'] as WorkspaceRoleKey[],
      workspaces: [{ ...ALL_DEMO_WORKSPACES.ESTATE_MANAGER, developerIds: [devId] }],
      memberships: [baseMembership],
      redirectTo: '/estate',
    };
  }

  if (roleKey === 'AGENT') {
    return {
      authenticated: true,
      isDemoPin: true,
      user: {
        id: 'demo-pin-agent',
        uid: 'demo-pin-agent',
        email: 'chidi.okafor@shieldnet.ng',
        phone: '+2348051122334',
        fullName: 'Chidi Okafor (Authorised Sales Agent)',
        emailVerified: true,
        isPlatformAdmin: false,
        isActive: true,
        lastSelectedWorkspace: 'AGENT',
      },
      roles: ['AGENT'] as WorkspaceRoleKey[],
      workspaces: [{ ...ALL_DEMO_WORKSPACES.AGENT, developerIds: [devId] }],
      memberships: [baseMembership],
      redirectTo: '/agent',
    };
  }

  return {
    authenticated: true,
    isDemoPin: true,
    user: {
      id: 'demo-pin-client',
      uid: 'demo-pin-client',
      email: 'emeka.nwosu@gmail.com',
      phone: '+2348034455667',
      fullName: 'Dr. Emeka Nwosu (Velvet Villa Buyer)',
      emailVerified: true,
      isPlatformAdmin: false,
      isActive: true,
      lastSelectedWorkspace: 'CLIENT',
      residentialAddress: '14 Maitama Close, Abuja FCT',
      nextOfKinName: 'Mrs. Ngozi Nwosu',
      nextOfKinPhone: '+2348034455668',
    },
    roles: ['CLIENT'] as WorkspaceRoleKey[],
    workspaces: [ALL_DEMO_WORKSPACES.CLIENT],
    memberships: [],
    redirectTo: '/account',
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [isDemoPinSession, setIsDemoPinSession] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [roles, setRoles] = useState<WorkspaceRoleKey[]>([]);
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [memberships, setMemberships] = useState<DeveloperMembershipInfo[]>([]);
  const [pendingApplications, setPendingApplications] = useState<PendingApplicationSummary[]>([]);
  const [adminBootstrap, setAdminBootstrap] = useState<AdminBootstrapStatus>({
    needsClaim: false,
    envOverrideActive: false,
  });

  const applySessionPayload = useCallback((data: any, demoMode = false) => {
    setAuthenticated(!!data?.authenticated && !!data?.user);
    setIsDemoPinSession(demoMode);
    setUser(data?.user || null);
    setRoles(Array.isArray(data?.roles) ? data.roles : []);
    setWorkspaces(Array.isArray(data?.workspaces) ? data.workspaces : []);
    setMemberships(Array.isArray(data?.memberships) ? data.memberships : []);
    if (Array.isArray(data?.pendingApplications)) {
      setPendingApplications(data.pendingApplications);
    }
    if (data?.adminBootstrap) {
      setAdminBootstrap(data.adminBootstrap);
    }
  }, []);

  const restoreDemoPinSession = useCallback((): boolean => {
    try {
      const raw = window.sessionStorage.getItem(DEMO_PIN_STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (parsed?.authenticated && parsed?.user) {
        applySessionPayload(parsed, true);
        return true;
      }
    } catch {
      // Ignore storage errors
    }
    return false;
  }, [applySessionPayload]);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', {
        method: 'GET',
        credentials: 'include',
        headers: { 'X-Requested-With': 'ShieldNetHub' },
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.authenticated && data?.user) {
          applySessionPayload(data, false);
          return;
        }
        if (data?.adminBootstrap) {
          setAdminBootstrap(data.adminBootstrap);
        }
      }
      if (!restoreDemoPinSession()) {
        setAuthenticated(false);
        setIsDemoPinSession(false);
        setUser(null);
        setRoles([]);
        setWorkspaces([]);
        setMemberships([]);
      }
    } catch {
      if (!restoreDemoPinSession()) {
        setAuthenticated(false);
        setIsDemoPinSession(false);
        setUser(null);
        setRoles([]);
        setWorkspaces([]);
        setMemberships([]);
      }
    } finally {
      setLoading(false);
    }
  }, [applySessionPayload, restoreDemoPinSession]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = async (identifier: string, password: string, next?: string | null) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({ identifier, password, next }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.message || 'Sign in failed.' };
      }
      applySessionPayload(data);
      return { ok: true, redirectTo: data.redirectTo };
    } catch {
      return { ok: false, error: 'Network error while connecting to ShieldNet authentication service.' };
    }
  };

  const registerClient = async (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    consentAccepted: boolean;
  }) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.message || 'Registration failed.' };
      }
      applySessionPayload(data);
      return { ok: true, redirectTo: data.redirectTo || '/account' };
    } catch {
      return { ok: false, error: 'Network error while creating your account.' };
    }
  };

  const loginWithDemoPin = async (
    pin: string,
    workspaceRole: WorkspaceRoleKey,
    estateId?: string | null
  ) => {
    const cleanPin = pin.trim();
    if (cleanPin !== DEMO_ACCESS_PIN) {
      return {
        ok: false,
        error: 'Invalid demo PIN. Please enter the 4-digit demo access PIN (2026).',
      };
    }
    const payload = buildDemoPinPayload(workspaceRole, estateId);
    try {
      window.sessionStorage.setItem(DEMO_PIN_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore sessionStorage restrictions
    }
    applySessionPayload(payload, true);
    return { ok: true, redirectTo: payload.redirectTo };
  };

  const logout = async () => {
    try {
      window.sessionStorage.removeItem(DEMO_PIN_STORAGE_KEY);
    } catch {
      // Ignore storage restrictions
    }
    if (!isDemoPinSession) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          credentials: 'include',
          headers: JSON_HEADERS,
        });
      } catch {
        // Clear local state regardless
      }
    }
    setAuthenticated(false);
    setIsDemoPinSession(false);
    setUser(null);
    setRoles([]);
    setWorkspaces([]);
    setMemberships([]);
    setPendingApplications([]);
  };

  const selectWorkspace = async (workspace: WorkspaceRoleKey) => {
    if (isDemoPinSession) {
      const target = workspaces.find((w) => w.key === workspace);
      setUser((prev) => (prev ? { ...prev, lastSelectedWorkspace: workspace } : prev));
      return { ok: true, route: target?.route || ALL_DEMO_WORKSPACES[workspace].route };
    }
    try {
      const res = await fetch('/api/auth/workspace/select', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({ workspace }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.message || 'Workspace access denied.' };
      }
      setUser((prev) => (prev ? { ...prev, lastSelectedWorkspace: workspace } : prev));
      return { ok: true, route: data.route };
    } catch {
      return { ok: false, error: 'Unable to switch workspace right now.' };
    }
  };

  const recoverPassword = async (identifier: string) => {
    try {
      const res = await fetch('/api/auth/recover-password', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({ identifier }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.message || 'Password recovery failed.' };
      }
      return { ok: true, message: data.message, demoResetCode: data.demoResetCode };
    } catch {
      return { ok: false, error: 'Network error while initiating recovery.' };
    }
  };

  const resetPassword = async (resetCode: string, newPassword: string) => {
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({ resetCode, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.message || 'Unable to reset password.' };
      }
      return { ok: true, message: data.message };
    } catch {
      return { ok: false, error: 'Network error while resetting password.' };
    }
  };

  const verifyEmail = async () => {
    try {
      const res = await fetch('/api/auth/verify-email', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.message || 'Email verification failed.' };
      }
      setUser((prev) => (prev ? { ...prev, emailVerified: true } : prev));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error during email verification.' };
    }
  };

  const applyOnboarding = async (payload: {
    applicationType: 'DEVELOPER' | 'AGENT';
    companyOrAgencyName: string;
    contactPerson: string;
    email: string;
    phone: string;
    licenseOrRcNumber?: string;
    estateOrExperienceDetails: string;
    documentSummary?: string;
    targetDeveloperId?: string;
  }) => {
    try {
      const res = await fetch('/api/auth/onboarding/apply', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.message || 'Application submission failed.' };
      }
      await refreshSession();
      return { ok: true, message: data.message };
    } catch {
      return { ok: false, error: 'Network error while submitting application.' };
    }
  };

  const bootstrapAdmin = async (payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
  }) => {
    try {
      const res = await fetch('/api/auth/bootstrap-admin', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.message || 'Unable to initialize Platform Admin.' };
      }
      applySessionPayload(data);
      setAdminBootstrap({ needsClaim: false, envOverrideActive: false });
      return { ok: true, redirectTo: data.redirectTo || '/platform-admin' };
    } catch {
      return { ok: false, error: 'Network error during Platform Admin initialization.' };
    }
  };

  const updateClientProfile = async (payload: {
    fullName?: string;
    phone?: string;
    residentialAddress?: string;
    nextOfKinName?: string;
    nextOfKinPhone?: string;
  }) => {
    try {
      const res = await fetch('/api/workspaces/account/profile', {
        method: 'PATCH',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.message || 'Unable to update profile.' };
      }
      if (data.user) setUser(data.user);
      return { ok: true, message: data.message };
    } catch {
      return { ok: false, error: 'Network error while updating profile.' };
    }
  };

  const changeClientPassword = async (currentPassword: string, newPassword: string) => {
    try {
      const res = await fetch('/api/workspaces/account/change-password', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.message || 'Unable to change password.' };
      }
      return { ok: true, message: data.message };
    } catch {
      return { ok: false, error: 'Network error while changing password.' };
    }
  };

  const hasWorkspace = (role: WorkspaceRoleKey) => workspaces.some((w) => w.key === role);

  return (
    <AuthContext.Provider
      value={{
        loading,
        authenticated,
        isDemoPinSession,
        user,
        roles,
        workspaces,
        memberships,
        pendingApplications,
        adminBootstrap,
        refreshSession,
        login,
        loginWithDemoPin,
        registerClient,
        logout,
        selectWorkspace,
        recoverPassword,
        resetPassword,
        verifyEmail,
        applyOnboarding,
        bootstrapAdmin,
        updateClientProfile,
        changeClientPassword,
        hasWorkspace,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
