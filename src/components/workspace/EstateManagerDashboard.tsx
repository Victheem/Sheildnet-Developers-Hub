import React, { useState, useEffect, useCallback } from 'react';
import { usePlatform } from '../../context/PlatformContext';
import { useAuth } from '../../context/AuthContext';
import { MaintenanceWorkOrder } from '../../types';
import {
  Wrench,
  CheckCircle2,
  Building,
  ShieldCheck,
  Plus,
  Users,
  UserPlus,
  KeyRound,
  Copy,
  Check,
  X,
  RefreshCw,
  MapPin,
  Lock,
  Home,
} from 'lucide-react';

interface LiveEstateRow {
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
  reservedPlots: number;
  soldPlots: number;
  status: string;
}

interface LiveTenantRow {
  allocationId: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string | null;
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
  assignedBy: string;
}

const TENANT_STATUS_OPTIONS = [
  { value: 'OCCUPIED_TENANT', label: 'Occupied / Active Tenant' },
  { value: 'PROVISIONAL_ALLOCATION', label: 'Provisional Allocation' },
  { value: 'FINAL_DEED_CONFIRMED', label: 'Final Deed Confirmed' },
  { value: 'SERVICE_CHARGE_DUE', label: 'Service Charge Due' },
  { value: 'GATE_ACCESS_SUSPENDED', label: 'Gate Access Suspended' },
] as const;

export const EstateManagerDashboard: React.FC = () => {
  const { user } = useAuth();
  const {
    estates: contextEstates,
    activeDeveloperId,
    updateInfrastructureProgress,
    maintenanceOrders,
    createMaintenanceOrder,
    updateMaintenanceStatus,
    showToast,
  } = usePlatform();

  const [activeTab, setActiveTab] = useState<'TENANTS' | 'INFRASTRUCTURE' | 'MAINTENANCE'>('TENANTS');

  // Live PostgreSQL Estate & Tenants state
  const [liveEstates, setLiveEstates] = useState<LiveEstateRow[]>([]);
  const [selectedEstateId, setSelectedEstateId] = useState<string>('');
  const [activeLiveEstate, setActiveLiveEstate] = useState<LiveEstateRow | null>(null);
  const [tenants, setTenants] = useState<LiveTenantRow[]>([]);
  const [loadingLive, setLoadingLive] = useState(true);
  const [updatingAllocId, setUpdatingAllocId] = useState<string | null>(null);

  // Add Tenant Modal state
  const [tenantModalOpen, setTenantModalOpen] = useState(false);
  const [tName, setTName] = useState('');
  const [tEmail, setTEmail] = useState('');
  const [tPhone, setTPhone] = useState('+234 ');
  const [tPlotRef, setTPlotRef] = useState('');
  const [tSizeSqm, setTSizeSqm] = useState(350);
  const [tDimensions, setTDimensions] = useState('15m x 23.3m');
  const [tAgreedPrice, setTAgreedPrice] = useState(9800000);
  const [tAmountPaid, setTAmountPaid] = useState(9800000);
  const [tPaymentPlan, setTPaymentPlan] = useState('Outright');
  const [tStatus, setTStatus] = useState('OCCUPIED_TENANT');
  const [savingTenant, setSavingTenant] = useState(false);
  const [tenantError, setTenantError] = useState<string | null>(null);
  const [tenantHandover, setTenantHandover] = useState<{
    fullName: string;
    email: string;
    temporaryPassword: string | null;
    passportId: string;
    plotRef: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Work order modal
  const [newOrderModal, setNewOrderModal] = useState(false);
  const [orderCategory, setOrderCategory] = useState<MaintenanceWorkOrder['category']>('Drainage Clearing');
  const [orderDesc, setOrderDesc] = useState('');
  const [orderContractor, setOrderContractor] = useState('HydroCivil Contractors');
  const [orderCost, setOrderCost] = useState<number>(350000);

  const fetchEstateData = useCallback(async (estateIdParam?: string) => {
    setLoadingLive(true);
    try {
      const qs = estateIdParam ? `?estateId=${encodeURIComponent(estateIdParam)}` : '';
      const res = await fetch(`/api/workspaces/estate${qs}`, {
        credentials: 'include',
        headers: { 'X-Requested-With': 'ShieldNetHub' },
      });
      if (res.ok) {
        const data = await res.json();
        setLiveEstates(data.estates || []);
        setActiveLiveEstate(data.activeEstate || null);
        if (data.activeEstate?.id) {
          setSelectedEstateId(data.activeEstate.id);
        }
        setTenants(data.tenants || []);
      }
    } catch {
      // Fallback gracefully to context estate metadata if offline
    } finally {
      setLoadingLive(false);
    }
  }, []);

  useEffect(() => {
    fetchEstateData();
  }, [fetchEstateData]);

  // Match context estate for infrastructure milestones & work orders
  const contextEstate =
    contextEstates.find((e) => e.id === activeLiveEstate?.id) ||
    contextEstates.find((e) => e.developerId === (activeLiveEstate?.developerId || activeDeveloperId)) ||
    contextEstates[0];

  const displayEstateName = activeLiveEstate?.name || contextEstate?.name || 'Velvet Villa Estate, Apo Gude';
  const displayLocation = activeLiveEstate
    ? `${activeLiveEstate.district}, ${activeLiveEstate.locationCity}, ${activeLiveEstate.locationState}`
    : `${contextEstate?.district || 'Apo Gude'}, ${contextEstate?.locationCity || 'Abuja FCT'}`;

  const handleRegisterTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEstateId = activeLiveEstate?.id || contextEstate?.id || 'estate-velvet-villa';
    setTenantError(null);
    setSavingTenant(true);
    try {
      const res = await fetch('/api/workspaces/estate/tenants', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'ShieldNetHub',
        },
        body: JSON.stringify({
          estateId: targetEstateId,
          fullName: tName,
          email: tEmail,
          phone: tPhone,
          plotRef: tPlotRef,
          plotSizeSqm: Number(tSizeSqm),
          dimensions: tDimensions,
          agreedPrice: Number(tAgreedPrice),
          amountPaid: Number(tAmountPaid),
          paymentPlan: tPaymentPlan,
          allocationStatus: tStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTenantError(data.message || 'Unable to register tenant.');
        return;
      }

      setTenantHandover({
        fullName: data.tenant.fullName,
        email: data.tenant.email,
        temporaryPassword: data.credentials?.temporaryPassword || null,
        passportId: data.allocation?.passportId || '',
        plotRef: data.allocation?.plotRef || tPlotRef,
      });
      showToast('success', 'Tenant Registered', `${data.tenant.fullName} assigned to Plot ${tPlotRef.toUpperCase()}.`);
      await fetchEstateData(targetEstateId);
    } catch {
      setTenantError('Network error while registering tenant.');
    } finally {
      setSavingTenant(false);
    }
  };

  const handleUpdateTenantStatus = async (allocationId: string, nextStatus: string) => {
    setUpdatingAllocId(allocationId);
    try {
      const res = await fetch(`/api/workspaces/estate/tenants/${encodeURIComponent(allocationId)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'ShieldNetHub',
        },
        body: JSON.stringify({ allocationStatus: nextStatus }),
      });
      if (res.ok) {
        setTenants((prev) =>
          prev.map((t) => (t.allocationId === allocationId ? { ...t, allocationStatus: nextStatus } : t))
        );
        showToast('success', 'Tenant Control Updated', `Resident status updated to ${nextStatus.replace(/_/g, ' ')}.`);
      }
    } finally {
      setUpdatingAllocId(null);
    }
  };

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const closeTenantModal = () => {
    setTenantModalOpen(false);
    setTenantHandover(null);
    setTenantError(null);
    setTName('');
    setTEmail('');
    setTPhone('+234 ');
    setTPlotRef('');
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    createMaintenanceOrder({
      estateId: activeLiveEstate?.id || contextEstate.id,
      category: orderCategory,
      description: orderDesc,
      contractorName: orderContractor,
      cost: Number(orderCost),
    });
    setNewOrderModal(false);
    setOrderDesc('');
  };

  const activeTenantsCount = tenants.filter(
    (t) => t.allocationStatus === 'OCCUPIED_TENANT' || t.allocationStatus === 'FINAL_DEED_CONFIRMED'
  ).length;
  const duesAlertCount = tenants.filter(
    (t) => t.allocationStatus === 'SERVICE_CHARGE_DUE' || t.allocationStatus === 'GATE_ACCESS_SUSPENDED'
  ).length;
  const totalCollected = tenants.reduce((sum, t) => sum + Number(t.amountPaid || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-600 mb-1">
            <Home className="w-3.5 h-3.5" />
            <span>Estate & Tenant Control Portal · {user?.fullName || 'Estate Operations Manager'}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">{displayEstateName}</h1>
          <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
            <MapPin className="w-3.5 h-3.5 text-sky-600" />
            <span>{displayLocation}</span>
            {activeLiveEstate && (
              <span className="ml-2 px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-700 font-bold text-[10px]">
                {activeLiveEstate.developerName}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {liveEstates.length > 1 && (
            <select
              value={selectedEstateId}
              onChange={(e) => {
                setSelectedEstateId(e.target.value);
                fetchEstateData(e.target.value);
              }}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
            >
              {liveEstates.map((est) => (
                <option key={est.id} value={est.id}>
                  {est.name}
                </option>
              ))}
            </select>
          )}

          {/* Tab Controls */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              onClick={() => setActiveTab('TENANTS')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'TENANTS'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tenants & Residents ({tenants.length})
            </button>
            <button
              onClick={() => setActiveTab('INFRASTRUCTURE')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'INFRASTRUCTURE'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Infrastructure ({contextEstate?.infrastructure?.length || 0})
            </button>
            <button
              onClick={() => setActiveTab('MAINTENANCE')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'MAINTENANCE'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Work Orders ({maintenanceOrders.length})
            </button>
          </div>
        </div>
      </div>

      {/* Estate Control KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>Estate Plot Capacity</span>
            <Building className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            {(activeLiveEstate?.totalPlots ?? contextEstate?.totalPlots ?? 1000).toLocaleString()} Plots
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {(activeLiveEstate?.availablePlots ?? contextEstate?.availablePlots ?? 0).toLocaleString()} available ·{' '}
            {(activeLiveEstate?.soldPlots ?? contextEstate?.soldPlots ?? 0).toLocaleString()} sold
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>Registered Tenants & Owners</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{tenants.length}</div>
          <div className="text-[11px] text-emerald-700 mt-1 font-semibold">
            {activeTenantsCount} active gate-cleared residents
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>Verified Tenant Collections</span>
            <ShieldCheck className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            ₦{totalCollected.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Tracked against allocated plots</div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>Dues / Gate Access Alerts</span>
            <Wrench className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">{duesAlertCount}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            {duesAlertCount === 0 ? 'All residents in good standing' : 'Requires estate office follow-up'}
          </div>
        </div>
      </div>

      {/* TAB 1: TENANTS & RESIDENTS CONTROL (LIVE POSTGRESQL) */}
      {activeTab === 'TENANTS' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 font-display">
                Estate Tenants, Plot Residents & Gate Access Control
              </h2>
              <p className="text-xs text-slate-500">
                Manage residents assigned to {displayEstateName}, update occupancy or service-charge standing, and onboard new tenants.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => fetchEstateData(activeLiveEstate?.id)}
                className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 cursor-pointer"
                title="Refresh estate tenants"
              >
                <RefreshCw className={`w-4 h-4 ${loadingLive ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => {
                  setTenantHandover(null);
                  setTenantError(null);
                  setTenantModalOpen(true);
                }}
                className="px-4 py-2 bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Register & Assign Tenant</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {tenants.length === 0 ? (
              <div className="text-center py-12 text-xs text-slate-500">
                {loadingLive
                  ? 'Loading estate residents from database...'
                  : 'No tenants registered for this estate yet. Click "Register & Assign Tenant" to onboard the first resident.'}
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3">Tenant / Resident</th>
                    <th className="px-5 py-3">Plot & Passport</th>
                    <th className="px-5 py-3">Verified Payment</th>
                    <th className="px-5 py-3">Estate Control Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tenants.map((t) => (
                    <tr key={t.allocationId} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900">{t.fullName}</div>
                        <div className="text-[11px] text-slate-500">
                          {t.email}
                          {t.phone ? ` · ${t.phone}` : ''}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900">
                          Plot {t.plotRef} ({t.plotSizeSqm} sqm)
                        </div>
                        <div className="text-[11px] font-mono text-sky-700">{t.passportId}</div>
                      </td>
                      <td className="px-5 py-3.5 tabular-nums">
                        <div className="font-bold text-emerald-700">
                          Paid: ₦{Number(t.amountPaid || 0).toLocaleString()}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Balance: ₦{Number(t.outstandingBalance || 0).toLocaleString()} · {t.paymentPlan}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          disabled={updatingAllocId === t.allocationId}
                          value={t.allocationStatus}
                          onChange={(e) => handleUpdateTenantStatus(t.allocationId, e.target.value)}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer ${
                            t.allocationStatus === 'GATE_ACCESS_SUSPENDED'
                              ? 'bg-rose-50 border-rose-300 text-rose-800'
                              : t.allocationStatus === 'SERVICE_CHARGE_DUE'
                              ? 'bg-amber-50 border-amber-300 text-amber-800'
                              : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          }`}
                        >
                          {TENANT_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: INFRASTRUCTURE MILESTONES TRACKER */}
      {activeTab === 'INFRASTRUCTURE' && contextEstate && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900 font-display">
                  Physical Infrastructure Audit & Status Verification
                </h2>
                <p className="text-xs text-slate-500">
                  Track Roads, Electricity, Water, Drainage, Perimeter, Security, Street lighting, and Landscaping for {displayEstateName}.
                </p>
              </div>
              <span className="text-xs text-slate-500">Live Cadastral Log</span>
            </div>

            <div className="space-y-4">
              {contextEstate.infrastructure.map((item) => {
                let badge = 'bg-amber-50 text-amber-800 border-amber-200';
                if (item.status === 'VERIFIED_COMPLETED') {
                  badge = 'bg-emerald-50 text-emerald-800 border-emerald-200';
                } else if (item.status === 'IN_PROGRESS') {
                  badge = 'bg-sky-50 text-sky-800 border-sky-200';
                }

                return (
                  <div
                    key={item.id}
                    className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white transition-colors"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-bold text-sm text-slate-900">{item.name}</span>
                          <span className="text-xs font-mono text-slate-400">({item.category})</span>
                        </div>
                        <div className="text-xs text-slate-500">
                          Responsible Contractor: <strong className="text-slate-700">{item.responsibleParty}</strong> · Target: {item.targetCompletion}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded border uppercase tracking-wider ${badge}`}>
                          {item.status.replace(/_/g, ' ')}
                        </span>
                        <div className="text-right">
                          <span className="text-base font-black text-slate-900 tabular-nums">
                            {item.progressPercent}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden mb-3">
                      <div
                        className="bg-sky-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${item.progressPercent}%` }}
                      />
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500">Update Progress:</span>
                        {[50, 75, 90, 100].map((pct) => (
                          <button
                            key={pct}
                            onClick={() =>
                              updateInfrastructureProgress(
                                contextEstate.id,
                                item.id,
                                pct === 100 ? 'VERIFIED_COMPLETED' : 'IN_PROGRESS',
                                pct,
                                pct === 100 ? 'Physical inspection verified and commissioned.' : undefined
                              )
                            }
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer ${
                              item.progressPercent === pct
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>

                      {item.verifiedBy && (
                        <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{item.verifiedBy} ({item.verificationDate})</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MAINTENANCE WORK ORDERS */}
      {activeTab === 'MAINTENANCE' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-display">
                Contractor Work Orders & Resident Dispatches
              </h2>
              <p className="text-xs text-slate-500">
                Log maintenance requests, assign engineering contractors, and verify completed site works.
              </p>
            </div>
            <button
              onClick={() => setNewOrderModal(true)}
              className="px-4 py-2 bg-slate-900 hover:bg-sky-600 text-white text-xs font-semibold rounded-lg shadow-sm flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Issue New Work Order</span>
            </button>
          </div>

          <div className="space-y-3">
            {maintenanceOrders.map((order) => {
              let badge = 'bg-sky-50 text-sky-800 border-sky-200';
              if (order.status === 'COMPLETED_VERIFIED') {
                badge = 'bg-emerald-50 text-emerald-800 border-emerald-200';
              } else if (order.status === 'OPEN') {
                badge = 'bg-amber-50 text-amber-800 border-amber-200';
              }

              return (
                <div
                  key={order.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-xs text-slate-900">{order.category}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${badge}`}>
                        {order.status.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">Priority: {order.priority}</span>
                    </div>
                    <p className="text-xs text-slate-600 mb-1">{order.description}</p>
                    <div className="text-[11px] text-slate-500">
                      Contractor: <strong className="text-slate-800">{order.contractorName}</strong> · Estimated Cost: ₦{order.cost.toLocaleString()} · Logged: {order.requestedDate}
                    </div>
                  </div>

                  {order.status !== 'COMPLETED_VERIFIED' ? (
                    <button
                      onClick={() => updateMaintenanceStatus(order.id, 'COMPLETED_VERIFIED')}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg shadow-sm whitespace-nowrap self-start sm:self-center cursor-pointer"
                    >
                      Verify Work Completed
                    </button>
                  ) : (
                    <span className="text-xs text-emerald-700 font-semibold self-start sm:self-center">
                      ✓ Inspected & Certified
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Register & Assign Tenant Modal */}
      {tenantModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 my-auto">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-sky-600" />
                  <span>{tenantHandover ? 'Tenant Portal Account Issued' : `Register Tenant — ${displayEstateName}`}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Assign a verified resident/plot owner to {displayEstateName} with locked plot & gate-access records.
                </p>
              </div>
              <button onClick={closeTenantModal} className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {tenantHandover ? (
              <div className="space-y-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-900 text-white space-y-3 border border-slate-800">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" />
                      Tenant Portal Handover Credentials
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{tenantHandover.passportId}</span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-800 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-slate-400">Login Email (/login)</div>
                      <div className="font-mono font-bold text-white">{tenantHandover.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy('email', tenantHandover.email)}
                      className="px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'email' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'email' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  {tenantHandover.temporaryPassword && (
                    <div className="p-2.5 rounded-lg bg-sky-950/70 border border-sky-500/40 flex items-center justify-between">
                      <div>
                        <div className="text-[10px] text-sky-300">Temporary Password</div>
                        <div className="font-mono font-extrabold text-base text-white tracking-wider">
                          {tenantHandover.temporaryPassword}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('pwd', tenantHandover.temporaryPassword || '')}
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
                    onClick={closeTenantModal}
                    className="px-5 py-2 bg-slate-900 hover:bg-sky-600 text-white font-bold rounded-lg cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRegisterTenant} className="space-y-3 text-xs">
                {tenantError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                    {tenantError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Tenant Full Name *</label>
                    <input
                      type="text"
                      required
                      value={tName}
                      onChange={(e) => setTName(e.target.value)}
                      placeholder="e.g. Alhaji Musa Garba"
                      className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
                    <input
                      type="text"
                      required
                      value={tPhone}
                      onChange={(e) => setTPhone(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tenant Login Email *</label>
                  <input
                    type="email"
                    required
                    value={tEmail}
                    onChange={(e) => setTEmail(e.target.value)}
                    placeholder="tenant@example.com"
                    className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-sky-700 mb-2 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Assigned Plot & Occupancy Details</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Plot Ref *</label>
                      <input
                        type="text"
                        required
                        placeholder="VV-C04"
                        value={tPlotRef}
                        onChange={(e) => setTPlotRef(e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 font-mono uppercase focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Size (sqm) *</label>
                      <input
                        type="number"
                        required
                        value={tSizeSqm}
                        onChange={(e) => setTSizeSqm(Number(e.target.value))}
                        className="w-full p-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Dimensions</label>
                      <input
                        type="text"
                        value={tDimensions}
                        onChange={(e) => setTDimensions(e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Agreed Value (₦)</label>
                      <input
                        type="number"
                        required
                        value={tAgreedPrice}
                        onChange={(e) => setTAgreedPrice(Number(e.target.value))}
                        className="w-full p-2.5 rounded-lg border border-slate-300 font-bold tabular-nums focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Amount Paid (₦)</label>
                      <input
                        type="number"
                        required
                        value={tAmountPaid}
                        onChange={(e) => setTAmountPaid(Number(e.target.value))}
                        className="w-full p-2.5 rounded-lg border border-slate-300 font-bold text-emerald-700 tabular-nums focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Payment Plan</label>
                      <select
                        value={tPaymentPlan}
                        onChange={(e) => setTPaymentPlan(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      >
                        <option value="Outright">Outright</option>
                        <option value="6-Month Spread">6-Month Milestone Plan</option>
                        <option value="12-Month Spread">12-Month Installment Plan</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Initial Control Status</label>
                      <select
                        value={tStatus}
                        onChange={(e) => setTStatus(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      >
                        {TENANT_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={closeTenantModal}
                    className="px-3 py-2 text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingTenant}
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-bold rounded-lg shadow cursor-pointer"
                  >
                    {savingTenant ? 'Registering...' : 'Register Tenant & Issue Login'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* New Work Order Modal */}
      {newOrderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 font-display mb-1">
              Issue Contractor Work Order
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Authorize maintenance or civil repairs at {displayEstateName}.
            </p>

            <form onSubmit={handleCreateOrder} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Work Category *</label>
                <select
                  value={orderCategory}
                  onChange={(e) => setOrderCategory(e.target.value as any)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  <option value="Drainage Clearing">Drainage Channel Clearing</option>
                  <option value="Solar Streetlight Repair">Solar Streetlight Servicing</option>
                  <option value="Road Sub-Base">Road Sub-Base Paving</option>
                  <option value="Security Patrol">Security Access Maintenance</option>
                  <option value="Perimeter Masonry">Perimeter Wall Masonry</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assigned Contractor *</label>
                <input
                  type="text"
                  required
                  value={orderContractor}
                  onChange={(e) => setOrderContractor(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Estimated Cost (NGN) *</label>
                <input
                  type="number"
                  required
                  value={orderCost}
                  onChange={(e) => setOrderCost(Number(e.target.value))}
                  className="w-full p-2.5 rounded-lg border border-slate-300 font-bold tabular-nums focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Detailed Description *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Specify exact milestones, location within estate, and deliverables..."
                  value={orderDesc}
                  onChange={(e) => setOrderDesc(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setNewOrderModal(false)}
                  className="px-3 py-1.5 text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-sky-600 text-white font-bold rounded-lg shadow cursor-pointer"
                >
                  Dispatch Work Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
