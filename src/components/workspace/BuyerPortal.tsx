import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { usePlatform } from '../../context/PlatformContext';
import { useAuth } from '../../context/AuthContext';
import {
  UserCheck,
  ShieldCheck,
  FileText,
  Download,
  Wrench,
  CheckCircle2,
  ArrowRight,
  Lock,
  KeyRound,
  UserCog,
  X,
  AlertCircle,
} from 'lucide-react';

interface PersistedAllocation {
  id: string;
  developerId: string;
  estateId: string;
  estateName: string;
  plotRef: string;
  plotSizeSqm: number;
  dimensions: string;
  agreedPrice: string;
  amountPaid: string;
  outstandingBalance: string;
  paymentPlan: string;
  paymentStatus: string;
  allocationStatus: string;
  passportId: string;
  assignedBy: string | null;
  createdAt: string;
}

export const BuyerPortal: React.FC = () => {
  const {
    buyerPassport,
    estates,
    createMaintenanceOrder,
    setCurrentEnvironment,
    setSelectedMarketplaceEstateId,
    showToast,
  } = usePlatform();
  const { user, updateClientProfile, changeClientPassword } = useAuth();

  const [allocations, setAllocations] = useState<PersistedAllocation[]>([]);
  const [loadingAllocations, setLoadingAllocations] = useState(true);
  const [selectedAllocationIndex, setSelectedAllocationIndex] = useState(0);

  // Maintenance Modal
  const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(false);
  const [ticketCategory, setTicketCategory] = useState<
    'Drainage Clearing' | 'Solar Streetlight Repair' | 'Road Sub-Base' | 'Security Patrol'
  >('Drainage Clearing');
  const [ticketDescription, setTicketDescription] = useState('');

  // Personal Profile & Password Modal
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileTab, setProfileTab] = useState<'PROFILE' | 'PASSWORD'>('PROFILE');

  // Permitted editable personal details
  const [fullNameInput, setFullNameInput] = useState(user?.fullName || '');
  const [phoneInput, setPhoneInput] = useState(user?.phone || '');
  const [addressInput, setAddressInput] = useState(user?.residentialAddress || '');
  const [nokNameInput, setNokNameInput] = useState(user?.nextOfKinName || '');
  const [nokPhoneInput, setNokPhoneInput] = useState(user?.nextOfKinPhone || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Password Change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setFullNameInput(user?.fullName || '');
    setPhoneInput(user?.phone || '');
    setAddressInput(user?.residentialAddress || '');
    setNokNameInput(user?.nextOfKinName || '');
    setNokPhoneInput(user?.nextOfKinPhone || '');
  }, [user]);

  const loadAccountAllocations = useCallback(async () => {
    setLoadingAllocations(true);
    try {
      const res = await fetch('/api/workspaces/account', {
        credentials: 'include',
        headers: { 'X-Requested-With': 'ShieldNetHub' },
      });
      if (res.ok) {
        const data = await res.json();
        setAllocations(data.allocations || []);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoadingAllocations(false);
    }
  }, []);

  useEffect(() => {
    loadAccountAllocations();
  }, [loadAccountAllocations]);

  const activeAllocation = allocations[selectedAllocationIndex] || null;
  const matchedEstate =
    estates.find((e) => e.id === activeAllocation?.estateId) ||
    estates.find((e) => e.id === 'estate-velvet-villa') ||
    estates[0];

  const activeBuyerName = user?.fullName || buyerPassport.buyerName;
  const hasRealAllocation = allocations.length > 0;

  // Derived display values — strictly from PostgreSQL company-assigned allocation if available
  const displayPlotRef = activeAllocation ? activeAllocation.plotRef : buyerPassport.plotRef;
  const displayPlotSize = activeAllocation ? activeAllocation.plotSizeSqm : buyerPassport.plotSizeSqm;
  const displayDimensions = activeAllocation ? activeAllocation.dimensions : '15m x 23.3m';
  const displayEstateName = activeAllocation ? activeAllocation.estateName : buyerPassport.estateName;
  const displayAllocationStatus = activeAllocation
    ? activeAllocation.allocationStatus
    : buyerPassport.allocationStatus;
  const displayAgreedPrice = activeAllocation
    ? Number(activeAllocation.agreedPrice)
    : buyerPassport.totalAgreedPrice;
  const displayAmountPaid = activeAllocation
    ? Number(activeAllocation.amountPaid)
    : buyerPassport.totalAmountPaid;
  const displayOutstanding = activeAllocation
    ? Number(activeAllocation.outstandingBalance)
    : buyerPassport.outstandingBalance;
  const displayPaymentPlan = activeAllocation ? activeAllocation.paymentPlan : 'Milestone Plan';
  const displayPaymentStatus = activeAllocation ? activeAllocation.paymentStatus : 'VERIFIED_PART_PAYMENT';
  const displayPassportId = activeAllocation
    ? activeAllocation.passportId
    : `SHN-ACC-${(user?.id || 'NEW').slice(0, 8).toUpperCase()}`;
  const displayAssignedBy = activeAllocation?.assignedBy || 'GrandView Estates & Shelters Ltd';
  const displayAllocationDate = activeAllocation
    ? new Date(activeAllocation.createdAt).toISOString().split('T')[0]
    : buyerPassport.purchaseDate;

  const percentPaid =
    displayAgreedPrice > 0
      ? Math.min(100, Math.round((displayAmountPaid / displayAgreedPrice) * 100))
      : 0;

  const handleMaintenanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMaintenanceOrder({
      estateId: matchedEstate.id,
      plotRef: displayPlotRef,
      category: ticketCategory,
      description: ticketDescription,
      priority: 'MEDIUM',
    });
    setMaintenanceModalOpen(false);
    setTicketDescription('');
  };

  const handleSavePersonalInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileFeedback(null);
    const res = await updateClientProfile({
      fullName: fullNameInput,
      phone: phoneInput,
      residentialAddress: addressInput,
      nextOfKinName: nokNameInput,
      nextOfKinPhone: nokPhoneInput,
    });
    setProfileSaving(false);
    if (res.ok) {
      setProfileFeedback({
        type: 'success',
        text: 'Personal contact details updated. Company-assigned plot and payment fields remain locked.',
      });
      showToast('success', 'Profile Updated', 'Your permitted personal details have been saved.');
    } else {
      setProfileFeedback({ type: 'error', text: res.message || 'Unable to update personal details.' });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordFeedback({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    setPasswordSaving(true);
    const res = await changeClientPassword(currentPassword, newPassword);
    setPasswordSaving(false);
    if (res.ok) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback({
        type: 'success',
        text: 'Password updated successfully. Use your new password on future sign-ins.',
      });
      showToast('success', 'Password Changed', 'Your Client Portal password has been updated.');
    } else {
      setPasswordFeedback({ type: 'error', text: res.message || 'Unable to change password.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Property Passport ID Badge + Profile/Password Action */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-600 mb-1">
            <UserCheck className="w-3.5 h-3.5" />
            <span>Digital Property Account · {activeBuyerName}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">
            Client Property Account & Vault
          </h1>
          <p className="text-xs text-slate-500">
            Official cadastral title documentation, payment schedules, and estate development oversight strictly scoped to {user?.email || buyerPassport.buyerEmail}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => {
              setProfileTab('PROFILE');
              setProfileFeedback(null);
              setPasswordFeedback(null);
              setProfileModalOpen(true);
            }}
            className="px-4 py-2.5 bg-white hover:bg-sky-50 text-slate-900 border border-slate-300 hover:border-sky-400 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
          >
            <UserCog className="w-4 h-4 text-sky-600" />
            <span>Edit Personal Info</span>
          </button>

          <button
            onClick={() => {
              setProfileTab('PASSWORD');
              setProfileFeedback(null);
              setPasswordFeedback(null);
              setProfileModalOpen(true);
            }}
            className="px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>Change Password</span>
          </button>

          {/* Passport ID Card */}
          <div className="p-3 rounded-xl bg-slate-900 text-white flex items-center gap-3 border border-slate-800 shadow-sm">
            <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0" />
            <div>
              <div className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
                {hasRealAllocation ? 'Verified Property Passport ID' : 'Client Account Reference'}
              </div>
              <div className="text-xs sm:text-sm font-mono font-bold tracking-wider text-sky-300">
                {displayPassportId}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Multiple Allocations Switcher (if developer assigned >1 plot to this client) */}
      {allocations.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 bg-white p-3 rounded-xl border border-slate-200 text-xs">
          <span className="font-bold text-slate-600 px-1">Your Assigned Plots:</span>
          {allocations.map((alloc, idx) => (
            <button
              key={alloc.id}
              onClick={() => setSelectedAllocationIndex(idx)}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                idx === selectedAllocationIndex
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Plot {alloc.plotRef} · {alloc.estateName}
            </button>
          ))}
        </div>
      )}

      {/* Personal Contact Summary Strip (Permitted Editable Fields) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 flex-1 text-xs">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
              Full Name (Editable)
            </span>
            <span className="font-bold text-slate-900">{user?.fullName || activeBuyerName}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
              Phone Number (Editable)
            </span>
            <span className="font-semibold text-slate-800">{user?.phone || 'Not set'}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
              Residential Address (Editable)
            </span>
            <span className="font-semibold text-slate-800">
              {user?.residentialAddress || 'Add residential address'}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
              Next of Kin (Editable)
            </span>
            <span className="font-semibold text-slate-800">
              {user?.nextOfKinName
                ? `${user.nextOfKinName}${user.nextOfKinPhone ? ` (${user.nextOfKinPhone})` : ''}`
                : 'Add next of kin'}
            </span>
          </div>
        </div>
        <button
          onClick={() => {
            setProfileTab('PROFILE');
            setProfileModalOpen(true);
          }}
          className="text-xs font-bold text-sky-600 hover:text-sky-700 whitespace-nowrap self-start md:self-center cursor-pointer"
        >
          Update Personal Info →
        </button>
      </div>

      {!loadingAllocations && !hasRealAllocation && (
        <div className="bg-sky-50 border border-sky-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-sky-950">
              Welcome to your ShieldNet Property Account, {activeBuyerName}
            </h3>
            <p className="text-xs text-sky-800 mt-1">
              You have no purchased or reserved plots linked to <strong>{user?.email}</strong> yet. Once a verified developer records your payment and assigns your plot, your locked Property Passport, plot size, and receipts will appear here automatically.
            </p>
          </div>
          <button
            onClick={() => {
              setSelectedMarketplaceEstateId(null);
              setCurrentEnvironment('MARKETPLACE');
              window.history.pushState(null, '', '/estates');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl whitespace-nowrap cursor-pointer"
          >
            Browse Approved Estates
          </button>
        </div>
      )}

      {/* Company-Assigned Property Allocation Overview Card (Read-Only Locked Fields) */}
      {hasRealAllocation && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-100">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="font-mono text-lg font-bold text-slate-900">
                  Plot {displayPlotRef}
                </span>
                <span className="text-xs font-semibold text-slate-600">
                  ({displayPlotSize} sqm · {displayDimensions})
                </span>
                <span className="text-[10px] font-bold bg-sky-50 text-sky-700 px-2 py-0.5 rounded border border-sky-200 uppercase">
                  {displayAllocationStatus.replace(/_/g, ' ')}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                  <Lock className="w-3 h-3 text-slate-500" />
                  Company Assigned · Read-Only
                </span>
              </div>
              <div className="text-xs text-slate-600">
                <strong>{displayEstateName}</strong> · Assigned by {displayAssignedBy} on {displayAllocationDate}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => setMaintenanceModalOpen(true)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5 text-slate-500" />
                <span>Submit Resident Request</span>
              </button>
              <button
                onClick={() => {
                  setSelectedMarketplaceEstateId(null);
                  setCurrentEnvironment('MARKETPLACE');
                  window.history.pushState(null, '', '/estates');
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <span>Explore More Estates</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Financial Progress Bar */}
          <div className="mb-6">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>Verified Payment Progress ({displayPaymentPlan})</span>
              </span>
              <span className="font-bold text-sky-700 tabular-nums">{percentPaid}% Settled</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-sky-600 h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${percentPaid}%` }}
              />
            </div>
          </div>

          {/* Financial Schedule Grid — Strictly Locked by Company */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">
                  Total Agreed Price
                </span>
                <Lock className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <div className="text-xl font-bold text-slate-900 tabular-nums">
                ₦{displayAgreedPrice.toLocaleString()}
              </div>
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                Locked company-approved plot rate
              </span>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] text-emerald-800 uppercase tracking-wider font-semibold">
                  Confirmed Paid to Date
                </span>
                <Lock className="w-3.5 h-3.5 text-emerald-600" />
              </div>
              <div className="text-xl font-bold text-emerald-950 tabular-nums">
                ₦{displayAmountPaid.toLocaleString()}
              </div>
              <span className="text-[10px] text-emerald-700 mt-0.5 block">
                {displayPaymentStatus.replace(/_/g, ' ')} · Verified by developer
              </span>
            </div>

            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] text-amber-800 uppercase tracking-wider font-semibold">
                  Outstanding Balance
                </span>
                <Lock className="w-3.5 h-3.5 text-amber-600" />
              </div>
              <div className="text-xl font-bold text-amber-950 tabular-nums">
                ₦{displayOutstanding.toLocaleString()}
              </div>
              <span className="text-[10px] text-amber-700 mt-0.5 block">
                {displayOutstanding === 0
                  ? 'Fully settled — Ready for final deed handover'
                  : `Payment Plan: ${displayPaymentPlan}`}
              </span>
            </div>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>
              <strong>Data Integrity Notice:</strong> Payment totals, plot reference ({displayPlotRef}), plot size ({displayPlotSize} sqm), dimensions ({displayDimensions}), and allocation status are controlled exclusively by your estate developer and cannot be altered from the Client Portal.
            </span>
          </div>
        </motion.div>
      )}

      {/* Verified Document Vault */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 font-display mb-1">
          Cryptographically Verified Document Vault
        </h3>
        <p className="text-xs text-slate-500 mb-6">
          Statutory title instruments, registered cadastral surveys, and confirmed electronic receipts.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {buyerPassport.documents.map((doc) => (
            <div
              key={doc.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <FileText className="w-5 h-5 text-sky-600" />
                  {doc.verified ? (
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Verified</span>
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      Pending
                    </span>
                  )}
                </div>
                <h4 className="text-xs font-bold text-slate-900">{doc.title}</h4>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {doc.type} · {doc.date}
                </div>
              </div>

              <button
                onClick={() => window.print()}
                className="w-full py-1.5 px-3 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>View / Download Document</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Live Estate Development Updates */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 font-display mb-1">
          Estate Infrastructure Progress Feed
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Real-time physical audit records from {matchedEstate.name}.
        </p>

        <div className="space-y-3">
          {matchedEstate.infrastructure.slice(0, 3).map((inf) => (
            <div
              key={inf.id}
              className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-bold text-slate-900 block">{inf.name}</span>
                <span className="text-[11px] text-slate-500">Contractor: {inf.responsibleParty}</span>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-sky-700 tabular-nums block">
                  {inf.progressPercent}%
                </span>
                <span className="text-[10px] font-semibold text-slate-500 uppercase">
                  {inf.status.replace(/_/g, ' ')}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Client Personal Info & Change Password Modal */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 my-auto">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-display">
                  Client Account Preferences & Security
                </h3>
                <p className="text-xs text-slate-500">
                  Update permitted personal contact details or change your login password.
                </p>
              </div>
              <button
                onClick={() => setProfileModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl mb-4 text-xs font-bold">
              <button
                type="button"
                onClick={() => setProfileTab('PROFILE')}
                className={`flex-1 py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                  profileTab === 'PROFILE' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                <UserCog className="w-3.5 h-3.5" />
                <span>Permitted Personal Info</span>
              </button>
              <button
                type="button"
                onClick={() => setProfileTab('PASSWORD')}
                className={`flex-1 py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                  profileTab === 'PASSWORD' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Change Password</span>
              </button>
            </div>

            {profileTab === 'PROFILE' ? (
              <form onSubmit={handleSavePersonalInfo} className="space-y-3 text-xs">
                {profileFeedback && (
                  <div
                    className={`p-3 rounded-xl border font-semibold flex items-start gap-2 ${
                      profileFeedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {profileFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span>{profileFeedback.text}</span>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullNameInput}
                    onChange={(e) => setFullNameInput(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                    <input
                      type="text"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-500 mb-1 flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      <span>Registered Email (Locked)</span>
                    </label>
                    <input
                      type="email"
                      readOnly
                      disabled
                      value={user?.email || ''}
                      className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Residential Address</label>
                  <input
                    type="text"
                    placeholder="Enter your current residential address"
                    value={addressInput}
                    onChange={(e) => setAddressInput(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Next of Kin Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Mrs. Ngozi Nwosu"
                      value={nokNameInput}
                      onChange={(e) => setNokNameInput(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Next of Kin Phone</label>
                    <input
                      type="text"
                      placeholder="+234 800 000 0000"
                      value={nokPhoneInput}
                      onChange={(e) => setNokPhoneInput(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
                  <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                  <span>
                    Payment records, plot size, dimensions, estate assignment, and title status are managed exclusively by the developer company and cannot be edited here.
                  </span>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setProfileModalOpen(false)}
                    className="px-3 py-2 text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-bold rounded-lg shadow cursor-pointer"
                  >
                    {profileSaving ? 'Saving...' : 'Save Personal Info'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-3 text-xs">
                {passwordFeedback && (
                  <div
                    className={`p-3 rounded-xl border font-semibold flex items-start gap-2 ${
                      passwordFeedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {passwordFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span>{passwordFeedback.text}</span>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Current (or Temporary) Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    New Password (minimum 8 characters) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Choose a strong new password"
                    className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Confirm New Password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setProfileModalOpen(false)}
                    className="px-3 py-2 text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={passwordSaving}
                    className="px-4 py-2 bg-slate-900 hover:bg-sky-600 disabled:opacity-60 text-white font-bold rounded-lg shadow cursor-pointer"
                  >
                    {passwordSaving ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Maintenance Request Modal */}
      {maintenanceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 font-display mb-1">
              Submit Resident / Plot Maintenance Request
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Dispatched directly to the on-site {matchedEstate.name} Estate Operations Manager.
            </p>

            <form onSubmit={handleMaintenanceSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Issue Category *</label>
                <select
                  value={ticketCategory}
                  onChange={(e) => setTicketCategory(e.target.value as any)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  <option value="Drainage Clearing">Drainage Channel Clearing</option>
                  <option value="Solar Streetlight Repair">Solar Streetlight Servicing</option>
                  <option value="Road Sub-Base">Access Road Grading</option>
                  <option value="Security Patrol">Security Access Request</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Plot Location</label>
                <input
                  type="text"
                  readOnly
                  value={`Plot ${displayPlotRef} · ${displayEstateName}`}
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Detailed Description *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe the issue requiring contractor inspection..."
                  value={ticketDescription}
                  onChange={(e) => setTicketDescription(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setMaintenanceModalOpen(false)}
                  className="px-3 py-1.5 text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg shadow cursor-pointer"
                >
                  Dispatch to Estate Operations
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
