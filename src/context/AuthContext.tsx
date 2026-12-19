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
  ) => Promise<{ ok: boolean; message?: string; error?: string }>;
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

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [roles, setRoles] = useState<WorkspaceRoleKey[]>([]);
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [memberships, setMemberships] = useState<DeveloperMembershipInfo[]>([]);
  const [pendingApplications, setPendingApplications] = useState<PendingApplicationSummary[]>([]);
  const [adminBootstrap, setAdminBootstrap] = useState<AdminBootstrapStatus>({
    needsClaim: false,
    envOverrideActive: false,
  });

  const applySessionPayload = useCallback((data: any) => {
    setAuthenticated(!!data?.authenticated && !!data?.user);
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
          applySessionPayload(data);
          return;
        }
        if (data?.adminBootstrap) {
          setAdminBootstrap(data.adminBootstrap);
        }
      }
      setAuthenticated(false);
      setUser(null);
      setRoles([]);
      setWorkspaces([]);
      setMemberships([]);
    } catch {
      setAuthenticated(false);
      setUser(null);
      setRoles([]);
      setWorkspaces([]);
      setMemberships([]);
    } finally {
      setLoading(false);
    }
  }, [applySessionPayload]);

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

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
      });
    } catch {
      // Clear local state regardless
    }
    setAuthenticated(false);
    setUser(null);
    setRoles([]);
    setWorkspaces([]);
    setMemberships([]);
    setPendingApplications([]);
  };

  const selectWorkspace = async (workspace: WorkspaceRoleKey) => {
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
      return { ok: true, message: data.message };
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
        user,
        roles,
        workspaces,
        memberships,
        pendingApplications,
        adminBootstrap,
        refreshSession,
        login,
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
