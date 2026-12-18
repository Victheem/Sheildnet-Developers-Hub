import React, { useEffect, useState, useCallback } from 'react';
import { usePlatform } from '../../context/PlatformContext';
import {
  ShieldCheck,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  RefreshCw,
  Building2,
  UserPlus,
  Lock,
  KeyRound,
  Copy,
  Check,
  X,
  Home,
  Layers,
  UserCog,
  Briefcase,
  Plus,
  Upload,
} from 'lucide-react';
import { AdminMediaPublisher } from './AdminMediaPublisher';

interface OnboardingAppRow {
  id: string;
  applicationType: string;
  companyOrAgencyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  licenseOrRcNumber: string | null;
  estateOrExperienceDetails: string;
  documentSummary: string | null;
  targetDeveloperId: string | null;
  status: string;
  reviewedBy: string | null;
  reviewNotes: string | null;
  createdAt: string;
}

interface AdminUserRow {
  id: string;
  email: string;
  phone: string | null;
  fullName: string;
  emailVerified: boolean;
  isPlatformAdmin: boolean;
  isActive: boolean;
  roles: string[];
  memberships?: Array<{ developerId: string; developerName: string; role: string }>;
}

interface AdminDeveloperRow {
  id: string;
  name: string;
  contactPerson: string;
  businessEmail: string;
  phone: string;
  status: string;
  subscriptionPlan: string;
  estatesCount: number;
  totalPlotsManaged: number;
}

interface AdminEstateRow {
  id: string;
  developerId: string;
  developerName: string;
  name: string;
  district: string;
  locationCity: string;
  locationState: string;
  startingPrice: string;
  totalPlots: number;
  availablePlots: number;
  status: string;
}

interface AdminAuditRow {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  targetEntity: string;
  targetRef: string;
  details: string;
}

interface HandoverCredentials {
  title: string;
  name: string;
  email: string;
  temporaryPassword: string | null;
  workspaceRoute: string;
  passportId?: string;
  note: string;
}

type AdminModalKind =
  | null
  | 'ADD_DEVELOPER'
  | 'ADD_ESTATE'
  | 'ADD_ESTATE_MANAGER'
  | 'ADD_AGENT'
  | 'ADD_CLIENT'
  | 'ASSIGN_USER';

export const PlatformAdminLivePanel: React.FC = () => {
  const { developers: ctxDevelopers, estates: ctxEstates, adminMediaListings, showToast } = usePlatform();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [apps, setApps] = useState<OnboardingAppRow[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [liveDevs, setLiveDevs] = useState<AdminDeveloperRow[]>([]);
  const [liveEstates, setLiveEstates] = useState<AdminEstateRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditRow[]>([]);
  const [subTab, setSubTab] = useState<'APPLICATIONS' | 'MEDIA_PUBLISHER' | 'USERS' | 'DIRECTORY' | 'AUDIT'>('APPLICATIONS');
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Unified Admin Provisioning / Assignment Modal State
  const [activeModal, setActiveModal] = useState<AdminModalKind>(null);
  const [submittingModal, setSubmittingModal] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [handover, setHandover] = useState<HandoverCredentials | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Add Developer form
  const [devName, setDevName] = useState('');
  const [devContact, setDevContact] = useState('');
  const [devEmail, setDevEmail] = useState('');
  const [devPhone, setDevPhone] = useState('+234 ');
  const [devAddress, setDevAddress] = useState('Abuja FCT, Nigeria');
  const [devPlan, setDevPlan] = useState('Growth');

  // Add Estate form
  const [estDevId, setEstDevId] = useState('dev-grandview');
  const [estName, setEstName] = useState('');
  const [estState, setEstState] = useState('FCT Abuja');
  const [estCity, setEstCity] = useState('Abuja');
  const [estDistrict, setEstDistrict] = useState('');
  const [estPrice, setEstPrice] = useState(7000000);
  const [estTotalPlots, setEstTotalPlots] = useState(40);
  const [estTagline, setEstTagline] = useState('');

  // Add Estate Manager / Agent form
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPhone, setStaffPhone] = useState('+234 ');
  const [staffDevId, setStaffDevId] = useState('dev-grandview');

  // Add Client / Buyer form
  const [clientDevId, setClientDevId] = useState('dev-grandview');
  const [clientEstateId, setClientEstateId] = useState('estate-velvet-villa');
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('+234 ');
  const [plotRef, setPlotRef] = useState('');
  const [plotSizeSqm, setPlotSizeSqm] = useState(350);
  const [dimensions, setDimensions] = useState('15m x 23.3m');
  const [agreedPrice, setAgreedPrice] = useState(9800000);
  const [amountPaid, setAmountPaid] = useState(9800000);
  const [paymentPlan, setPaymentPlan] = useState('Outright');

  // Assign Existing User form
  const [assignUserId, setAssignUserId] = useState('');
  const [assignRole, setAssignRole] = useState<'DEVELOPER' | 'ESTATE_MANAGER' | 'AGENT' | 'CLIENT' | 'PLATFORM_ADMIN'>('ESTATE_MANAGER');
  const [assignDevId, setAssignDevId] = useState('dev-grandview');

  const developersList =
    liveDevs.length > 0
      ? liveDevs
      : ctxDevelopers.map((d) => ({
          id: d.id,
          name: d.name,
          contactPerson: d.contactPerson,
          businessEmail: d.businessEmail,
          phone: d.phone,
          status: d.status,
          subscriptionPlan: d.subscriptionPlan,
          estatesCount: d.estatesCount,
          totalPlotsManaged: d.totalPlotsManaged,
        }));

  const estatesList =
    liveEstates.length > 0
      ? liveEstates
      : ctxEstates.map((e) => ({
          id: e.id,
          developerId: e.developerId,
          developerName: e.developerName,
          name: e.name,
          district: e.district,
          locationCity: e.locationCity,
          locationState: e.locationState,
          startingPrice: String(e.startingPrice),
          totalPlots: e.totalPlots,
          availablePlots: e.availablePlots,
          status: e.status,
        }));

  const clientDevEstates = estatesList.filter((e) => e.developerId === clientDevId);

  useEffect(() => {
    if (clientDevEstates.length > 0 && !clientDevEstates.some((e) => e.id === clientEstateId)) {
      setClientEstateId(clientDevEstates[0].id);
    }
  }, [clientDevId, liveEstates.length]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/workspaces/platform-admin', {
        credentials: 'include',
        headers: { 'X-Requested-With': 'ShieldNetHub' },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to load Platform Administration records.');
      } else {
        setApps(data.onboardingApplications || []);
        setUsers(data.users || []);
        setLiveDevs(data.developers || []);
        setLiveEstates(data.estates || []);
        setAuditLogs(data.auditLogs || []);
        if (data.users?.length > 0 && !assignUserId) {
          setAssignUserId(data.users[0].id);
        }
      }
    } catch {
      setError('Network error connecting to Platform Administration API.');
    } finally {
      setLoading(false);
    }
  }, [assignUserId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openModal = (kind: AdminModalKind, prefillUserId?: string) => {
    setModalError(null);
    setHandover(null);
    if (prefillUserId) {
      setAssignUserId(prefillUserId);
    } else if (users.length > 0 && !assignUserId) {
      setAssignUserId(users[0].id);
    }
    setActiveModal(kind);
  };

  const closeModal = () => {
    setActiveModal(null);
    setModalError(null);
    setHandover(null);
    setDevName('');
    setDevContact('');
    setDevEmail('');
    setEstName('');
    setEstDistrict('');
    setEstTagline('');
    setStaffName('');
    setStaffEmail('');
    setBuyerName('');
    setBuyerEmail('');
    setPlotRef('');
  };

  const handleCopy = (key: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleDecision = async (appId: string, decision: 'APPROVED' | 'REJECTED') => {
    setProcessingId(appId);
    try {
      const res = await fetch(`/api/workspaces/platform-admin/onboarding/${appId}/decision`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'ShieldNetHub',
        },
        body: JSON.stringify({
          decision,
          reviewNotes:
            decision === 'APPROVED'
              ? 'Credentials verified and workspace role activated by Platform Admin.'
              : 'Application declined after compliance review.',
        }),
      });
      if (res.ok) {
        await fetchData();
      }
    } finally {
      setProcessingId(null);
    }
  };

  // Submit: Add Developer
  const handleAddDeveloper = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setSubmittingModal(true);
    try {
      const res = await fetch('/api/workspaces/platform-admin/developers', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ShieldNetHub' },
        body: JSON.stringify({
          name: devName,
          contactPerson: devContact,
          businessEmail: devEmail,
          phone: devPhone,
          address: devAddress,
          subscriptionPlan: devPlan,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data.message || 'Unable to add developer.');
        return;
      }
      setHandover({
        title: 'Developer Organisation & Login Provisioned',
        name: data.credentials.name,
        email: data.credentials.email,
        temporaryPassword: data.credentials.temporaryPassword,
        workspaceRoute: data.credentials.workspaceRoute,
        note: data.credentials.note,
      });
      showToast('success', 'Developer Added', `${devName} has been created and assigned Developer Workspace access.`);
      await fetchData();
    } catch {
      setModalError('Network error while adding developer.');
    } finally {
      setSubmittingModal(false);
    }
  };

  // Submit: Add Estate
  const handleAddEstate = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setSubmittingModal(true);
    try {
      const res = await fetch('/api/workspaces/platform-admin/estates', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ShieldNetHub' },
        body: JSON.stringify({
          developerId: estDevId,
          name: estName,
          locationState: estState,
          locationCity: estCity,
          district: estDistrict,
          startingPrice: Number(estPrice),
          totalPlots: Number(estTotalPlots),
          tagline: estTagline,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data.message || 'Unable to add estate.');
        return;
      }
      showToast('success', 'Estate Created & Assigned', `${estName} has been assigned to the selected developer.`);
      await fetchData();
      closeModal();
    } catch {
      setModalError('Network error while adding estate.');
    } finally {
      setSubmittingModal(false);
    }
  };

  // Submit: Add Estate Manager or Agent
  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const roleType = activeModal === 'ADD_ESTATE_MANAGER' ? 'ESTATE_MANAGER' : 'AGENT';
    setModalError(null);
    setSubmittingModal(true);
    try {
      const res = await fetch('/api/workspaces/platform-admin/staff', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ShieldNetHub' },
        body: JSON.stringify({
          roleType,
          fullName: staffName,
          email: staffEmail,
          phone: staffPhone,
          developerId: staffDevId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data.message || 'Unable to provision account.');
        return;
      }
      setHandover({
        title: `${data.credentials.roleLabel} Login Provisioned`,
        name: data.credentials.name,
        email: data.credentials.email,
        temporaryPassword: data.credentials.temporaryPassword,
        workspaceRoute: data.credentials.workspaceRoute,
        note: data.credentials.note,
      });
      showToast('success', `${data.credentials.roleLabel} Assigned`, `${staffName} now has live workspace access.`);
      await fetchData();
    } catch {
      setModalError('Network error while provisioning staff account.');
    } finally {
      setSubmittingModal(false);
    }
  };

  // Submit: Create Client / Buyer Account
  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setSubmittingModal(true);
    try {
      const chosenEstate = estatesList.find((est) => est.id === clientEstateId) || clientDevEstates[0] || estatesList[0];
      const res = await fetch(`/api/workspaces/developer/${encodeURIComponent(clientDevId)}/clients`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ShieldNetHub' },
        body: JSON.stringify({
          fullName: buyerName,
          email: buyerEmail,
          phone: buyerPhone,
          estateId: chosenEstate?.id || clientEstateId,
          estateName: chosenEstate?.name || 'Verified ShieldNet Estate',
          plotRef,
          plotSizeSqm: Number(plotSizeSqm),
          dimensions,
          agreedPrice: Number(agreedPrice),
          amountPaid: Number(amountPaid),
          paymentPlan,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data.message || 'Unable to create buyer account.');
        return;
      }
      setHandover({
        title: 'Client / Buyer Account Provisioned',
        name: data.client.fullName,
        email: data.client.email,
        temporaryPassword: data.credentials?.temporaryPassword || null,
        workspaceRoute: '/account',
        passportId: data.allocation?.passportId,
        note: data.credentials?.note || 'Buyer account created and linked to locked plot allocation.',
      });
      showToast('success', 'Client Account Created', `Provisioned buyer portal & Plot ${plotRef.toUpperCase()} for ${buyerName}.`);
      await fetchData();
    } catch {
      setModalError('Network error while creating buyer account.');
    } finally {
      setSubmittingModal(false);
    }
  };

  // Submit: Assign Role & Developer to Existing User
  const handleAssignExistingUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setSubmittingModal(true);
    try {
      const res = await fetch('/api/workspaces/platform-admin/assign', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ShieldNetHub' },
        body: JSON.stringify({
          userId: assignUserId,
          role: assignRole,
          developerId:
            assignRole === 'DEVELOPER' || assignRole === 'ESTATE_MANAGER' || assignRole === 'AGENT'
              ? assignDevId
              : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data.message || 'Unable to assign role.');
        return;
      }
      showToast('success', 'Role & Workspace Assigned', data.message || 'User permissions updated.');
      await fetchData();
      closeModal();
    } catch {
      setModalError('Network error while assigning role.');
    } finally {
      setSubmittingModal(false);
    }
  };

  const pendingCount = apps.filter((a) => a.status === 'PENDING_REVIEW').length;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
      {/* Top Header */}
      <div className="bg-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold">
              ShieldNet Admin Provisioning, Role Assignment & Governance Center (PostgreSQL)
            </h2>
            <p className="text-[11px] text-slate-400">
              Add and assign Developers, Estates, Estate Managers, Agents, and Clients directly from one command bar.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-slate-800 p-0.5 rounded-lg text-xs">
            <button
              onClick={() => setSubTab('APPLICATIONS')}
              className={`px-3 py-1.5 rounded-md font-semibold flex items-center gap-1.5 cursor-pointer ${
                subTab === 'APPLICATIONS' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              <span>Onboarding ({apps.length})</span>
              {pendingCount > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-amber-500 text-white text-[10px] font-bold">
                  {pendingCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setSubTab('MEDIA_PUBLISHER')}
              className={`px-3 py-1.5 rounded-md font-semibold flex items-center gap-1.5 cursor-pointer ${
                subTab === 'MEDIA_PUBLISHER' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Media Publisher ({adminMediaListings.length})</span>
            </button>
            <button
              onClick={() => setSubTab('USERS')}
              className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                subTab === 'USERS' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Users ({users.length})
            </button>
            <button
              onClick={() => setSubTab('DIRECTORY')}
              className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                subTab === 'DIRECTORY' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Devs & Estates ({developersList.length}/{estatesList.length})
            </button>
            <button
              onClick={() => setSubTab('AUDIT')}
              className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                subTab === 'AUDIT' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Audit ({auditLogs.length})
            </button>
          </div>

          <button
            onClick={fetchData}
            title="Refresh live records"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Dedicated Admin Add & Assign Command Bar */}
      <div className="bg-slate-50 border-b border-slate-200 px-6 py-3.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
          Quick Add &amp; Assign Controls (ShieldNet Platform Admin Only)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
          <button
            type="button"
            onClick={() => setSubTab('MEDIA_PUBLISHER')}
            className="px-3 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>+ Upload Media/Price</span>
          </button>

          <button
            type="button"
            onClick={() => openModal('ADD_DEVELOPER')}
            className="px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Building2 className="w-3.5 h-3.5 text-sky-400" />
            <span>+ Add Developer</span>
          </button>

          <button
            type="button"
            onClick={() => openModal('ADD_ESTATE')}
            className="px-3 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>+ Add Estate</span>
          </button>

          <button
            type="button"
            onClick={() => openModal('ADD_ESTATE_MANAGER')}
            className="px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>+ Estate Manager</span>
          </button>

          <button
            type="button"
            onClick={() => openModal('ADD_AGENT')}
            className="px-3 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>+ Add Agent</span>
          </button>

          <button
            type="button"
            onClick={() => openModal('ADD_CLIENT')}
            className="px-3 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+ Create Client</span>
          </button>

          <button
            type="button"
            onClick={() => openModal('ASSIGN_USER')}
            className="px-3 py-2.5 rounded-xl bg-white hover:bg-sky-50 text-slate-900 border border-slate-300 hover:border-sky-400 text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <UserCog className="w-3.5 h-3.5 text-sky-600" />
            <span>Assign Role</span>
          </button>
        </div>
      </div>

      {/* Sub-Tab Views */}
      <div className="p-5">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs mb-4">
            {error}
          </div>
        )}

        {subTab === 'APPLICATIONS' && (
          <div className="space-y-3">
            {apps.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                No pending onboarding applications. You can also directly add Developers, Estates, Estate Managers, Agents, or Clients using the buttons above.
              </div>
            ) : (
              apps.map((app) => (
                <div
                  key={app.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-bold text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-slate-900 text-sky-300">
                        {app.applicationType === 'DEVELOPER' ? (
                          <Building2 className="w-3 h-3" />
                        ) : (
                          <Users className="w-3 h-3" />
                        )}
                        {app.applicationType}
                      </span>
                      <span className="font-bold text-slate-900 text-sm">{app.companyOrAgencyName}</span>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                          app.status === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : app.status === 'REJECTED'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {app.status}
                      </span>
                    </div>
                    <div className="text-slate-600">
                      Applicant: <strong>{app.contactPerson}</strong> · {app.email} · {app.phone}
                      {app.licenseOrRcNumber ? ` · Ref: ${app.licenseOrRcNumber}` : ''}
                    </div>
                    <div className="text-slate-600">{app.estateOrExperienceDetails}</div>
                    {app.documentSummary && (
                      <div className="text-[11px] text-slate-500 flex items-center gap-1">
                        <FileText className="w-3 h-3 text-sky-600" />
                        <span>Private Docs: {app.documentSummary}</span>
                      </div>
                    )}
                  </div>

                  {app.status === 'PENDING_REVIEW' ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        disabled={processingId === app.id}
                        onClick={() => handleDecision(app.id, 'REJECTED')}
                        className="px-3.5 py-2 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Decline</span>
                      </button>
                      <button
                        disabled={processingId === app.id}
                        onClick={() => handleDecision(app.id, 'APPROVED')}
                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve &amp; Activate Role</span>
                      </button>
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Reviewed by {app.reviewedBy || 'Platform Admin'}</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {subTab === 'USERS' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5">User</th>
                  <th className="px-4 py-2.5">Contact</th>
                  <th className="px-4 py-2.5">Authorised Roles</th>
                  <th className="px-4 py-2.5">Assigned Organisations</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{u.fullName}</td>
                    <td className="px-4 py-3 text-slate-600">
                      <div>{u.email}</div>
                      {u.phone && <div className="text-[11px] text-slate-400">{u.phone}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {u.roles.length > 0 ? (
                          u.roles.map((r) => (
                            <span
                              key={r}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                r === 'PLATFORM_ADMIN'
                                  ? 'bg-slate-900 text-sky-300 border-slate-700'
                                  : r === 'ESTATE_MANAGER'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-sky-50 text-sky-700 border-sky-200'
                              }`}
                            >
                              {r}
                            </span>
                          ))
                        ) : (
                          <span className="text-[10px] text-slate-400">No active role</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-600">
                      {u.memberships && u.memberships.length > 0 ? (
                        <div className="space-y-0.5">
                          {u.memberships.map((m, idx) => (
                            <div key={`${m.developerId}-${idx}`}>
                              <strong>{m.developerName}</strong>{' '}
                              <span className="text-slate-400">({m.role})</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openModal('ASSIGN_USER', u.id)}
                        className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white border border-sky-200 font-bold text-[11px] transition-colors cursor-pointer"
                      >
                        Assign Role
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'DIRECTORY' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-sky-600" />
                  Registered Developers ({developersList.length})
                </span>
                <button
                  onClick={() => openModal('ADD_DEVELOPER')}
                  className="text-sky-700 hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {developersList.map((dev) => (
                  <div key={dev.id} className="p-3.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">{dev.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {dev.contactPerson} · {dev.businessEmail}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                      {dev.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Home className="w-4 h-4 text-emerald-600" />
                  Assigned Estates ({estatesList.length})
                </span>
                <button
                  onClick={() => openModal('ADD_ESTATE')}
                  className="text-sky-700 hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {estatesList.map((est) => (
                  <div key={est.id} className="p-3.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">{est.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {est.developerName} · {est.district}, {est.locationCity}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold tabular-nums">
                      {est.totalPlots} plots
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {subTab === 'MEDIA_PUBLISHER' && <AdminMediaPublisher />}

        {subTab === 'AUDIT' && (
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="px-3 py-2">Time</th>
                  <th className="px-3 py-2">Actor</th>
                  <th className="px-3 py-2">Action</th>
                  <th className="px-3 py-2">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="px-3 py-2 font-semibold text-slate-800 whitespace-nowrap">
                      {log.actor}
                    </td>
                    <td className="px-3 py-2 font-mono font-bold text-sky-700 whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="px-3 py-2 text-slate-600">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* UNIFIED ADMIN PROVISIONING & ASSIGNMENT MODAL */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 my-auto">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {handover
                    ? handover.title
                    : activeModal === 'ADD_DEVELOPER'
                    ? 'Add & Assign Developer Organisation'
                    : activeModal === 'ADD_ESTATE'
                    ? 'Add Estate & Assign to Developer'
                    : activeModal === 'ADD_ESTATE_MANAGER'
                    ? 'Add & Assign Estate Manager (Estate Control)'
                    : activeModal === 'ADD_AGENT'
                    ? 'Add & Assign Property Agent'
                    : activeModal === 'ADD_CLIENT'
                    ? 'Create Buyer / Client Account'
                    : 'Assign Role & Organisation to Existing User'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  All provisioning actions are persisted live in Cloud SQL PostgreSQL and logged in the audit trail.
                </p>
              </div>
              <button
                onClick={closeModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {handover ? (
              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                  <strong>Provisioned Successfully:</strong> {handover.note}
                </div>

                <div className="p-4 rounded-xl bg-slate-900 text-white space-y-3 border border-slate-800">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" />
                      Handover Login Credentials ({handover.workspaceRoute})
                    </span>
                    {handover.passportId && (
                      <span className="text-[10px] font-mono text-slate-400">{handover.passportId}</span>
                    )}
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-800 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] text-slate-400">Login Email (/login)</div>
                      <div className="font-mono font-bold text-white">{handover.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy('email', handover.email)}
                      className="px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'email' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'email' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  {handover.temporaryPassword && (
                    <div className="p-2.5 rounded-lg bg-sky-950/70 border border-sky-500/40 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] text-sky-300">Temporary Password</div>
                        <div className="font-mono font-extrabold text-base text-white tracking-wider">
                          {handover.temporaryPassword}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('pwd', handover.temporaryPassword || '')}
                        className="px-2.5 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === 'pwd' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === 'pwd' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-5 py-2 bg-slate-900 hover:bg-sky-600 text-white font-bold rounded-lg cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <>
                {modalError && (
                  <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                    {modalError}
                  </div>
                )}

                {/* FORM 1: ADD DEVELOPER */}
                {activeModal === 'ADD_DEVELOPER' && (
                  <form onSubmit={handleAddDeveloper} className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Developer Company Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Royal Crest Properties Ltd"
                        value={devName}
                        onChange={(e) => setDevName(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Managing Director / Contact *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Engr. Musa Bello"
                          value={devContact}
                          onChange={(e) => setDevContact(e.target.value)}
                          className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Phone *</label>
                        <input
                          type="text"
                          required
                          value={devPhone}
                          onChange={(e) => setDevPhone(e.target.value)}
                          className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Developer Login Email *</label>
                      <input
                        type="email"
                        required
                        placeholder="director@company.ng"
                        value={devEmail}
                        onChange={(e) => setDevEmail(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Office Address</label>
                        <input
                          type="text"
                          value={devAddress}
                          onChange={(e) => setDevAddress(e.target.value)}
                          className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Subscription Plan</label>
                        <select
                          value={devPlan}
                          onChange={(e) => setDevPlan(e.target.value)}
                          className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        >
                          <option value="Starter">Starter</option>
                          <option value="Growth">Growth</option>
                          <option value="Professional">Professional</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                      <button type="button" onClick={closeModal} className="px-3 py-2 text-slate-600 font-semibold cursor-pointer">
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingModal}
                        className="px-4 py-2 bg-slate-900 hover:bg-sky-600 text-white font-bold rounded-lg shadow cursor-pointer"
                      >
                        {submittingModal ? 'Creating...' : 'Create Developer & Issue Login'}
                      </button>
                    </div>
                  </form>
                )}

                {/* FORM 2: ADD ESTATE */}
                {activeModal === 'ADD_ESTATE' && (
                  <form onSubmit={handleAddEstate} className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Assign to Developer *</label>
                      <select
                        value={estDevId}
                        onChange={(e) => setEstDevId(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      >
                        {developersList.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Estate Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Velvet Villa Phase II, Apo Gude"
                        value={estName}
                        onChange={(e) => setEstName(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">State *</label>
                        <input
                          type="text"
                          required
                          value={estState}
                          onChange={(e) => setEstState(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">City *</label>
                        <input
                          type="text"
                          required
                          value={estCity}
                          onChange={(e) => setEstCity(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">District *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Katampe"
                          value={estDistrict}
                          onChange={(e) => setEstDistrict(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Starting Price (₦)</label>
                        <input
                          type="number"
                          required
                          value={estPrice}
                          onChange={(e) => setEstPrice(Number(e.target.value))}
                          className="w-full p-2.5 rounded-lg border border-slate-300 font-bold tabular-nums focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Total Plots</label>
                        <input
                          type="number"
                          required
                          value={estTotalPlots}
                          onChange={(e) => setEstTotalPlots(Number(e.target.value))}
                          className="w-full p-2.5 rounded-lg border border-slate-300 font-bold tabular-nums focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Estate Tagline</label>
                      <input
                        type="text"
                        placeholder="Short marketing highlight..."
                        value={estTagline}
                        onChange={(e) => setEstTagline(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                      <button type="button" onClick={closeModal} className="px-3 py-2 text-slate-600 font-semibold cursor-pointer">
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingModal}
                        className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg shadow cursor-pointer"
                      >
                        {submittingModal ? 'Creating...' : 'Create & Assign Estate'}
                      </button>
                    </div>
                  </form>
                )}

                {/* FORM 3 & 4: ADD ESTATE MANAGER OR AGENT */}
                {(activeModal === 'ADD_ESTATE_MANAGER' || activeModal === 'ADD_AGENT') && (
                  <form onSubmit={handleAddStaff} className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Assign to Developer / Estate Organisation *
                      </label>
                      <select
                        value={staffDevId}
                        onChange={(e) => setStaffDevId(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      >
                        {developersList.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                        <input
                          type="text"
                          required
                          placeholder={activeModal === 'ADD_ESTATE_MANAGER' ? 'e.g. Engr. Sadiq Ibrahim' : 'e.g. Agent Blessing Eze'}
                          value={staffName}
                          onChange={(e) => setStaffName(e.target.value)}
                          className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Phone *</label>
                        <input
                          type="text"
                          required
                          value={staffPhone}
                          onChange={(e) => setStaffPhone(e.target.value)}
                          className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Login Email *</label>
                      <input
                        type="email"
                        required
                        placeholder={activeModal === 'ADD_ESTATE_MANAGER' ? 'estate.mgr@shieldnethub.com.ng' : 'agent@shieldnethub.com.ng'}
                        value={staffEmail}
                        onChange={(e) => setStaffEmail(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                      <button type="button" onClick={closeModal} className="px-3 py-2 text-slate-600 font-semibold cursor-pointer">
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingModal}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg shadow cursor-pointer"
                      >
                        {submittingModal
                          ? 'Provisioning...'
                          : activeModal === 'ADD_ESTATE_MANAGER'
                          ? 'Create Estate Manager Login'
                          : 'Create Agent Login'}
                      </button>
                    </div>
                  </form>
                )}

                {/* FORM 5: CREATE CLIENT / BUYER */}
                {activeModal === 'ADD_CLIENT' && (
                  <form onSubmit={handleAddClient} className="space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Developer Organisation *</label>
                        <select
                          value={clientDevId}
                          onChange={(e) => setClientDevId(e.target.value)}
                          className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        >
                          {developersList.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Estate *</label>
                        <select
                          value={clientEstateId}
                          onChange={(e) => setClientEstateId(e.target.value)}
                          className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        >
                          {(clientDevEstates.length > 0 ? clientDevEstates : estatesList).map((est) => (
                            <option key={est.id} value={est.id}>
                              {est.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Buyer Full Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Chief Obinna Eze"
                          value={buyerName}
                          onChange={(e) => setBuyerName(e.target.value)}
                          className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Buyer Phone *</label>
                        <input
                          type="text"
                          required
                          value={buyerPhone}
                          onChange={(e) => setBuyerPhone(e.target.value)}
                          className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Buyer Login Email *</label>
                      <input
                        type="email"
                        required
                        placeholder="buyer@example.com"
                        value={buyerEmail}
                        onChange={(e) => setBuyerEmail(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>

                    <div className="pt-2 border-t border-slate-100">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-sky-700 mb-2 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Company-Locked Plot &amp; Payment Record</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Plot Ref *</label>
                          <input
                            type="text"
                            required
                            placeholder="VV-A18"
                            value={plotRef}
                            onChange={(e) => setPlotRef(e.target.value)}
                            className="w-full p-2 rounded-lg border border-slate-300 font-mono uppercase focus:ring-2 focus:ring-sky-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Size (sqm) *</label>
                          <input
                            type="number"
                            required
                            value={plotSizeSqm}
                            onChange={(e) => setPlotSizeSqm(Number(e.target.value))}
                            className="w-full p-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Dimensions</label>
                          <input
                            type="text"
                            value={dimensions}
                            onChange={(e) => setDimensions(e.target.value)}
                            className="w-full p-2 rounded-lg border border-slate-300 font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 mt-3">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Agreed Price (₦) *</label>
                          <input
                            type="number"
                            required
                            value={agreedPrice}
                            onChange={(e) => setAgreedPrice(Number(e.target.value))}
                            className="w-full p-2.5 rounded-lg border border-slate-300 font-bold tabular-nums focus:ring-2 focus:ring-sky-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Verified Amount Paid (₦) *</label>
                          <input
                            type="number"
                            required
                            value={amountPaid}
                            onChange={(e) => setAmountPaid(Number(e.target.value))}
                            className="w-full p-2.5 rounded-lg border border-slate-300 font-bold text-emerald-700 tabular-nums focus:ring-2 focus:ring-sky-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="mt-3">
                        <label className="block font-semibold text-slate-700 mb-1">Payment Plan</label>
                        <select
                          value={paymentPlan}
                          onChange={(e) => setPaymentPlan(e.target.value)}
                          className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        >
                          <option value="Outright">Outright Settlement</option>
                          <option value="6-Month Spread">6-Month Milestone Plan</option>
                          <option value="12-Month Spread">12-Month Installment Plan</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                      <button type="button" onClick={closeModal} className="px-3 py-2 text-slate-600 font-semibold cursor-pointer">
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingModal}
                        className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg shadow cursor-pointer"
                      >
                        {submittingModal ? 'Provisioning...' : 'Create Buyer Account'}
                      </button>
                    </div>
                  </form>
                )}

                {/* FORM 6: ASSIGN ROLE & ORGANISATION TO EXISTING USER */}
                {activeModal === 'ASSIGN_USER' && (
                  <form onSubmit={handleAssignExistingUser} className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Select Registered User *</label>
                      <select
                        value={assignUserId}
                        onChange={(e) => setAssignUserId(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      >
                        {users.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.fullName} ({u.email})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Workspace Role to Assign *</label>
                      <select
                        value={assignRole}
                        onChange={(e) => setAssignRole(e.target.value as any)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      >
                        <option value="DEVELOPER">Developer Workspace (/developer)</option>
                        <option value="ESTATE_MANAGER">Estate Control Workspace (/estate)</option>
                        <option value="AGENT">Agent Workspace (/agent)</option>
                        <option value="CLIENT">Client Account Portal (/account)</option>
                        <option value="PLATFORM_ADMIN">ShieldNet Platform Admin (/platform-admin)</option>
                      </select>
                    </div>

                    {(assignRole === 'DEVELOPER' || assignRole === 'ESTATE_MANAGER' || assignRole === 'AGENT') && (
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Assign to Developer / Estate Organisation *
                        </label>
                        <select
                          value={assignDevId}
                          onChange={(e) => setAssignDevId(e.target.value)}
                          className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        >
                          {developersList.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                      <button type="button" onClick={closeModal} className="px-3 py-2 text-slate-600 font-semibold cursor-pointer">
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingModal}
                        className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg shadow cursor-pointer"
                      >
                        {submittingModal ? 'Assigning...' : 'Save Role & Assignment'}
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
