import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { usePlatform } from '../../context/PlatformContext';
import { Plot } from '../../types';
import { getPlotPrototype } from '../../utils/plotPrototypes';
import {
  Building2,
  Layers,
  DollarSign,
  Plus,
  Users,
  CheckCircle2,
  TrendingUp,
  MapPin,
  UserPlus,
  Lock,
  Copy,
  Check,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  X,
  Eye,
  ArrowRight,
  Receipt,
  BarChart3,
  Briefcase,
} from 'lucide-react';

interface ProvisionedClientRecord {
  allocationId: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string | null;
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

interface CreatedClientHandover {
  fullName: string;
  email: string;
  temporaryPassword: string | null;
  loginUrl: string;
  passportId: string;
  plotRef: string;
  estateName: string;
  amountPaid: number;
  agreedPrice: number;
  note: string;
}

interface DeveloperAdminDashboardProps {
  section?: 'OVERVIEW' | 'CLIENTS' | 'INVENTORY';
  onJumpSection?: (target: string) => void;
}

export const DeveloperAdminDashboard: React.FC<DeveloperAdminDashboardProps> = ({
  section = 'OVERVIEW',
  onJumpSection,
}) => {
  const {
    developers,
    activeDeveloperId,
    estates,
    plots,
    addPlot,
    leads,
    payments,
    reservations,
    showToast,
  } = usePlatform();

  const developer = developers.find((d) => d.id === activeDeveloperId) || developers[0];
  const devEstates = estates.filter((e) => e.developerId === developer.id);
  const devPlots = plots.filter((p) => p.developerId === developer.id);

  const availablePlots = devPlots.filter((p) => p.status === 'AVAILABLE').length;
  const reservedPlots = devPlots.filter((p) => p.status === 'RESERVED').length;
  const soldPlots = devPlots.filter((p) => p.status === 'SOLD').length;

  const totalSalesVolume = devPlots
    .filter((p) => p.status === 'SOLD')
    .reduce((sum, p) => sum + p.priceApproved, 0);

  const verifiedPaymentsCollected = payments
    .filter((p) => p.developerId === developer.id && p.status === 'VERIFIED')
    .reduce((sum, p) => sum + p.amount, 0);

  // Modal to add new plot
  const [addPlotModalOpen, setAddPlotModalOpen] = useState(false);
  const [plotRef, setPlotRef] = useState('');
  const [plotSize, setPlotSize] = useState<number>(350);
  const [plotDimensions, setPlotDimensions] = useState('15m x 23.3m');
  const [plotPrice, setPlotPrice] = useState<number>(9800000);
  const [plotCategory, setPlotCategory] = useState<Plot['category']>('Residential Regular');

  // Provisioned Clients State (backed by PostgreSQL)
  const [provisionedClients, setProvisionedClients] = useState<ProvisionedClientRecord[]>([]);
  const [loadingClients, setLoadingClients] = useState(false);
  const [previewProtoPlot, setPreviewProtoPlot] = useState<Plot | null>(null);

  // Post-Payment Client Account Creation Modal
  const [createClientModalOpen, setCreateClientModalOpen] = useState(false);
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('+234 ');
  const [clientEstateId, setClientEstateId] = useState(devEstates[0]?.id || 'estate-velvet-villa');
  const [clientPlotRef, setClientPlotRef] = useState('');
  const [clientPlotSize, setClientPlotSize] = useState<number>(350);
  const [clientDimensions, setClientDimensions] = useState('15m x 23.3m');
  const [clientAgreedPrice, setClientAgreedPrice] = useState<number>(9800000);
  const [clientAmountPaid, setClientAmountPaid] = useState<number>(9800000);
  const [clientPaymentPlan, setClientPaymentPlan] = useState('Outright');
  const [clientSubmitting, setClientSubmitting] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [handoverCard, setHandoverCard] = useState<CreatedClientHandover | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (devEstates[0]) {
      setClientEstateId(devEstates[0].id);
    }
  }, [developer.id]);

  const loadProvisionedClients = useCallback(async () => {
    setLoadingClients(true);
    try {
      const res = await fetch(`/api/workspaces/developer/${encodeURIComponent(developer.id)}/clients`, {
        credentials: 'include',
        headers: { 'X-Requested-With': 'ShieldNetHub' },
      });
      if (res.ok) {
        const data = await res.json();
        setProvisionedClients(data.clients || []);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoadingClients(false);
    }
  }, [developer.id]);

  useEffect(() => {
    loadProvisionedClients();
  }, [loadProvisionedClients]);

  const handleAddPlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!devEstates[0]) return;

    addPlot({
      estateId: devEstates[0].id,
      plotRef: plotRef || `VV-X${Math.floor(Math.random() * 90 + 10)}`,
      sizeSqm: Number(plotSize),
      dimensions: plotDimensions,
      priceApproved: Number(plotPrice),
      category: plotCategory,
    });

    setAddPlotModalOpen(false);
    setPlotRef('');
  };

  const handleCreateClientAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setClientError(null);
    setClientSubmitting(true);
    try {
      const selectedEstate = devEstates.find((est) => est.id === clientEstateId) || devEstates[0];
      const res = await fetch(`/api/workspaces/developer/${encodeURIComponent(developer.id)}/clients`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'ShieldNetHub',
        },
        body: JSON.stringify({
          fullName: clientName,
          email: clientEmail,
          phone: clientPhone,
          estateId: selectedEstate?.id || clientEstateId,
          estateName: selectedEstate?.name || developer.name,
          plotRef: clientPlotRef,
          plotSizeSqm: Number(clientPlotSize),
          dimensions: clientDimensions,
          agreedPrice: Number(clientAgreedPrice),
          amountPaid: Number(clientAmountPaid),
          paymentPlan: clientPaymentPlan,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setClientError(data.message || 'Unable to create client account.');
        return;
      }

      setHandoverCard({
        fullName: data.client.fullName,
        email: data.client.email,
        temporaryPassword: data.credentials?.temporaryPassword || null,
        loginUrl: data.credentials?.loginUrl || '/login',
        passportId: data.allocation?.passportId || '',
        plotRef: data.allocation?.plotRef || clientPlotRef,
        estateName: data.allocation?.estateName || selectedEstate?.name || '',
        amountPaid: Number(data.allocation?.amountPaid || clientAmountPaid),
        agreedPrice: Number(data.allocation?.agreedPrice || clientAgreedPrice),
        note: data.credentials?.note || '',
      });

      showToast(
        'success',
        'Client Account Provisioned',
        `Login details and company-locked Property Passport generated for ${data.client.fullName}.`
      );
      await loadProvisionedClients();
    } catch {
      setClientError('Network error while creating client account.');
    } finally {
      setClientSubmitting(false);
    }
  };

  const handleCopy = (label: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const resetClientModal = () => {
    setCreateClientModalOpen(false);
    setHandoverCard(null);
    setClientError(null);
    setClientName('');
    setClientEmail('');
    setClientPhone('+234 ');
    setClientPlotRef('');
  };

  return (
    <div className="space-y-6">
      {/* Header — Strictly Scoped to Authenticated Developer Organisation */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-600 mb-1">
            <Building2 className="w-3.5 h-3.5" />
            <span>Dedicated Workspace · {developer.name}</span>
            <span className="text-slate-300">|</span>
            <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-[10px]">
              Private Isolated Tenant
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">
            {section === 'CLIENTS'
              ? 'Clients & Post-Payment Account Provisioning'
              : section === 'INVENTORY'
              ? 'Demarcated Plot Inventory & Architectural Prototypes'
              : 'Business Headquarters & Executive Overview'}
          </h1>
          <p className="text-xs text-slate-500">
            {section === 'CLIENTS'
              ? `Create buyer accounts after confirmed payment and manage company-locked allocations for ${developer.name}.`
              : section === 'INVENTORY'
              ? `Inspect plot pricing, availability, and estate-approved building prototypes across ${devEstates[0]?.name || developer.name}.`
              : `Dedicated private workspace managing ${devEstates[0]?.name || developer.name} cadastral inventory, staff, expenses, analytics, and client onboarding.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <button
            onClick={() => {
              setHandoverCard(null);
              setClientError(null);
              setCreateClientModalOpen(true);
            }}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-lg shadow-sm transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Create Buyer Account (Post-Payment)</span>
          </button>

          <button
            onClick={() => setAddPlotModalOpen(true)}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Plot</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {section === 'OVERVIEW' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Total Inventory',
                icon: Layers,
                iconColor: 'text-sky-600',
                value: `${devPlots.length} Plots`,
                sub: (
                  <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
                    <span className="text-emerald-700 font-semibold">{availablePlots} Available</span>
                    <span>·</span>
                    <span className="text-amber-700 font-semibold">{reservedPlots} Reserved</span>
                    <span>·</span>
                    <span className="text-slate-500 font-semibold">{soldPlots} Sold</span>
                  </div>
                ),
              },
              {
                label: 'Confirmed Sold Volume',
                icon: TrendingUp,
                iconColor: 'text-emerald-600',
                value: `₦${totalSalesVolume.toLocaleString()}`,
                sub: <div className="text-[11px] text-slate-500 mt-1">From {soldPlots} fully allocated plots</div>,
              },
              {
                label: 'Verified Collections',
                icon: DollarSign,
                iconColor: 'text-sky-600',
                value: `₦${verifiedPaymentsCollected.toLocaleString()}`,
                sub: <div className="text-[11px] text-slate-500 mt-1">Reconciled bank transfers by Finance Officer</div>,
              },
              {
                label: 'Provisioned Client Portals',
                icon: Users,
                iconColor: 'text-purple-600',
                value: `${provisionedClients.length}`,
                sub: (
                  <div className="text-[11px] text-slate-500 mt-1">
                    {leads.length} active CRM leads · {reservations.length} reservations
                  </div>
                ),
              },
            ].map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                    <span>{card.label}</span>
                    <Icon className={`w-4 h-4 ${card.iconColor}`} />
                  </div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">{card.value}</div>
                  {card.sub}
                </motion.div>
              );
            })}
          </div>

          {/* Quick Jump Modules Strip */}
          {onJumpSection && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { key: 'CLIENTS', label: 'Manage Clients', sub: `${provisionedClients.length} provisioned portals`, icon: Users },
                { key: 'STAFF', label: 'Staff & Team', sub: 'Payroll & departments', icon: Briefcase },
                { key: 'EXPENSES', label: 'Expenses & Budgets', sub: 'Vouchers & civil spend', icon: Receipt },
                { key: 'ANALYTICS', label: 'Executive Analytics', sub: 'Revenue & ROI charts', icon: BarChart3 },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onJumpSection(item.key)}
                    className="p-4 rounded-xl bg-white border border-slate-200 hover:border-sky-400 text-left transition-all flex items-center justify-between gap-3 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-lg bg-sky-50 text-sky-600 shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{item.label}</div>
                        <div className="text-[11px] text-slate-500 truncate">{item.sub}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-600 shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Provisioned Client Accounts (Post-Payment Allocations) */}
      {(section === 'OVERVIEW' || section === 'CLIENTS') && (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 font-display">
                Provisioned Client Accounts & Company-Locked Allocations ({provisionedClients.length})
              </h3>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 rounded">
                <Lock className="w-3 h-3" />
                Payment & Plot Fields Locked for Clients
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Clients created after payment receive secure login credentials. They can change their password and personal contact info, while payment, plot size, and allocation fields remain read-only.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={loadProvisionedClients}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
              title="Refresh client list"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingClients ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => {
                setHandoverCard(null);
                setClientError(null);
                setCreateClientModalOpen(true);
              }}
              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>New Client Account</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Client & Login Email</th>
                <th className="px-5 py-3">Estate & Plot</th>
                <th className="px-5 py-3">Size / Dimensions</th>
                <th className="px-5 py-3">Paid / Agreed Price</th>
                <th className="px-5 py-3">Payment Status</th>
                <th className="px-5 py-3 text-right">Property Passport ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {provisionedClients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    No post-payment client accounts provisioned for this organisation yet. Click &ldquo;Create Client Account (Post-Payment)&rdquo; above to issue a buyer&rsquo;s login credentials.
                  </td>
                </tr>
              ) : (
                provisionedClients.map((client) => (
                  <tr key={client.allocationId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-slate-900">{client.fullName}</div>
                      <div className="text-[11px] text-slate-500">{client.email}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-bold font-mono text-slate-900">{client.plotRef}</div>
                      <div className="text-[11px] text-slate-500">{client.estateName}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-800">{client.plotSizeSqm} sqm</div>
                      <div className="text-[11px] font-mono text-slate-500">{client.dimensions}</div>
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">
                      <div className="font-bold text-emerald-700">
                        ₦{Number(client.amountPaid).toLocaleString()}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        of ₦{Number(client.agreedPrice).toLocaleString()} ({client.paymentPlan})
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                          Number(client.outstandingBalance) === 0
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-sky-50 text-sky-700 border-sky-200'
                        }`}
                      >
                        {client.paymentStatus.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold text-sky-700">
                      {client.passportId}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Active Managed Estate Summary */}
      {section === 'OVERVIEW' && devEstates[0] && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2 text-xs text-sky-600 font-semibold mb-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>{devEstates[0].district}, {devEstates[0].locationCity}</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 font-display">
                {devEstates[0]?.name || 'Estate'} (Active Managed Space)
              </h3>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-md font-semibold border border-emerald-200">
                Live on Public Marketplace
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-400 block mb-0.5">Approved Starting Price</span>
              <strong className="text-sm font-bold text-slate-900 tabular-nums">
                ₦{devEstates[0].startingPrice.toLocaleString()}
              </strong>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-400 block mb-0.5">Plot Size Schedule</span>
              <strong className="text-sm font-bold text-slate-900">
                {devEstates[0].plotSizesAvailable.join(' · ')}
              </strong>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-400 block mb-0.5">Infrastructure Audits</span>
              <strong className="text-sm font-bold text-slate-900">
                {devEstates[0].infrastructure.length} Milestones Tracked
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* Real-Time Plot Inventory Table */}
      {(section === 'OVERVIEW' || section === 'INVENTORY') && (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 font-display">
              Demarcated Plot Inventory ({devPlots.length} Plots)
            </h3>
            <p className="text-xs text-slate-500">
              Live database state reflecting availability, approved prices, and active reservations.
            </p>
          </div>
          <button
            onClick={() => setAddPlotModalOpen(true)}
            className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1 self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Plot</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Plot Reference</th>
                <th className="px-5 py-3">Approved Prototype</th>
                <th className="px-5 py-3">Dimensions</th>
                <th className="px-5 py-3">Area (sqm)</th>
                <th className="px-5 py-3">Approved Price</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Buyer / Prototype</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {devPlots.map((plot) => {
                const proto = getPlotPrototype(plot);
                let badge = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                if (plot.status === 'RESERVED') {
                  badge = 'bg-amber-50 text-amber-700 border-amber-200';
                } else if (plot.status === 'SOLD') {
                  badge = 'bg-slate-100 text-slate-500 border-slate-200';
                }

                return (
                  <tr key={plot.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5 font-bold font-mono text-slate-900">
                      {plot.plotRef}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-800">{proto.shortLabel}</div>
                      <div className="text-[11px] font-mono text-slate-500">{proto.code}</div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-500">{plot.dimensions}</td>
                    <td className="px-5 py-3.5 font-semibold text-slate-800">{plot.sizeSqm} sqm</td>
                    <td className="px-5 py-3.5 font-bold text-slate-900 tabular-nums">
                      ₦{plot.priceApproved.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border uppercase ${badge}`}>
                        {plot.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <span className="font-medium text-slate-800">
                          {plot.buyerName || <span className="text-slate-400 italic">Open</span>}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPreviewProtoPlot(plot)}
                          className="px-2 py-1 rounded border border-slate-200 hover:border-sky-400 text-[11px] font-semibold text-sky-700 hover:bg-sky-50 inline-flex items-center gap-1 cursor-pointer"
                          title="Inspect Architectural Prototype"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Prototype</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Quick Prototype Preview Modal inside Developer Inventory */}
      {previewProtoPlot && (() => {
        const proto = getPlotPrototype(previewProtoPlot);
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200">
              <div className="relative aspect-[16/9] bg-slate-900">
                <img
                  src={proto.image}
                  alt={proto.name}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPreviewProtoPlot(null)}
                  className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-900/80 text-white hover:bg-sky-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <div className="text-[10px] font-mono text-sky-300 uppercase">
                    Plot {previewProtoPlot.plotRef} · {proto.code}
                  </div>
                  <div className="text-lg font-bold">{proto.name}</div>
                </div>
              </div>
              <div className="p-5 text-xs space-y-3">
                <p className="text-slate-600">{proto.tagline}</p>
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[10px] uppercase text-slate-400 font-bold">Plot Area</div>
                    <div className="font-bold text-slate-900 mt-0.5">{previewProtoPlot.sizeSqm} sqm</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[10px] uppercase text-slate-400 font-bold">Built-Up Area</div>
                    <div className="font-bold text-slate-900 mt-0.5">{proto.builtUpAreaSqm} sqm</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[10px] uppercase text-slate-400 font-bold">Approved Price</div>
                    <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                      ₦{previewProtoPlot.priceApproved.toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setPreviewProtoPlot(null)}
                    className="px-4 py-2 bg-slate-900 text-white font-bold rounded-lg cursor-pointer"
                  >
                    Close Preview
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Create Client Account (Post-Payment) Modal */}
      {createClientModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 my-auto">
            <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-display flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-sky-600" />
                  <span>
                    {handoverCard
                      ? 'Client Login Credentials Ready'
                      : 'Create Client Account After Payment'}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {handoverCard
                    ? 'Hand over these official credentials to the buyer so they can access their Property Passport.'
                    : `Assign verified plot & payment details for ${developer.name}. Major company-assigned fields will be locked on the client portal.`}
                </p>
              </div>
              <button
                onClick={resetClientModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {handoverCard ? (
              <div className="space-y-4 text-xs">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-sm">Client Account & Allocation Created</div>
                    <p className="text-[11px] text-emerald-800 mt-0.5">{handoverCard.note}</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-900 text-white space-y-3 border border-slate-800">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[10px] uppercase tracking-wider text-sky-400 font-bold flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" />
                      Client Portal Login Handover
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {handoverCard.passportId}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-2.5 rounded-lg bg-slate-800/80">
                      <div className="text-[10px] text-slate-400">Client Name</div>
                      <div className="font-bold text-white">{handoverCard.fullName}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-800/80">
                      <div className="text-[10px] text-slate-400">Assigned Plot & Payment</div>
                      <div className="font-bold text-sky-300">
                        {handoverCard.plotRef} · ₦{handoverCard.amountPaid.toLocaleString()} paid
                      </div>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-800/80 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] text-slate-400">Sign-In Email (Login at /login)</div>
                      <div className="font-mono font-bold text-white">{handoverCard.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy('email', handoverCard.email)}
                      className="px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'email' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedField === 'email' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  {handoverCard.temporaryPassword && (
                    <div className="p-2.5 rounded-lg bg-sky-950/70 border border-sky-500/40 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] text-sky-300">Temporary Password (Client can change after login)</div>
                        <div className="font-mono font-extrabold text-base text-white tracking-wider">
                          {handoverCard.temporaryPassword}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('password', handoverCard.temporaryPassword || '')}
                        className="px-2.5 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedField === 'password' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedField === 'password' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-[11px] text-sky-900 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  <span>
                    Once signed in, the client can change their password and update personal contact info (phone, residential address, next of kin). Payment totals, plot reference, and plot size are permanently locked by the company.
                  </span>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const summary = `ShieldNet Hub Client Portal Access\nPortal: www.shieldnethub.com.ng/login\nEmail: ${handoverCard.email}${
                        handoverCard.temporaryPassword ? `\nTemporary Password: ${handoverCard.temporaryPassword}` : ''
                      }\nProperty Passport: ${handoverCard.passportId}\nPlot: ${handoverCard.plotRef} (${handoverCard.estateName})`;
                      handleCopy('all', summary);
                      showToast('info', 'Copied Handover Pack', 'Client login details copied to clipboard.');
                    }}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg cursor-pointer"
                  >
                    Copy Full Handover Message
                  </button>
                  <button
                    type="button"
                    onClick={resetClientModal}
                    className="px-5 py-2 bg-slate-900 hover:bg-sky-600 text-white font-bold rounded-lg cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateClientAccount} className="space-y-3 text-xs">
                {clientError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                    {clientError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Client Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alhaji Musa Danjuma"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Client Phone *</label>
                    <input
                      type="text"
                      required
                      placeholder="+234 803 000 0000"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Client Login Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="client@example.com"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-sky-700 mb-2 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Company-Assigned Plot & Payment Details (Locked for Client)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Estate *</label>
                      <select
                        value={clientEstateId}
                        onChange={(e) => setClientEstateId(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      >
                        {devEstates.map((est) => (
                          <option key={est.id} value={est.id}>
                            {est.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Plot Reference *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. VV-A12"
                        value={clientPlotRef}
                        onChange={(e) => setClientPlotRef(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 font-mono uppercase focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Plot Size (sqm) *</label>
                      <select
                        value={clientPlotSize}
                        onChange={(e) => {
                          const s = Number(e.target.value);
                          setClientPlotSize(s);
                          if (s === 250) {
                            setClientAgreedPrice(7000000);
                            setClientAmountPaid(7000000);
                            setClientDimensions('12.5m x 20m');
                          } else if (s === 350) {
                            setClientAgreedPrice(9800000);
                            setClientAmountPaid(9800000);
                            setClientDimensions('15m x 23.3m');
                          } else if (s === 500) {
                            setClientAgreedPrice(14000000);
                            setClientAmountPaid(14000000);
                            setClientDimensions('20m x 25m');
                          }
                        }}
                        className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      >
                        <option value={250}>250 sqm</option>
                        <option value={350}>350 sqm</option>
                        <option value={500}>500 sqm</option>
                        <option value={750}>750 sqm</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Dimensions *</label>
                      <input
                        type="text"
                        required
                        value={clientDimensions}
                        onChange={(e) => setClientDimensions(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Agreed Plot Price (₦) *</label>
                      <input
                        type="number"
                        required
                        min={100000}
                        value={clientAgreedPrice}
                        onChange={(e) => setClientAgreedPrice(Number(e.target.value))}
                        className="w-full p-2.5 rounded-lg border border-slate-300 font-bold tabular-nums focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Verified Amount Paid (₦) *</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={clientAmountPaid}
                        onChange={(e) => setClientAmountPaid(Number(e.target.value))}
                        className="w-full p-2.5 rounded-lg border border-slate-300 font-bold text-emerald-700 tabular-nums focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="mt-3">
                    <label className="block font-semibold text-slate-700 mb-1">Payment Plan</label>
                    <select
                      value={clientPaymentPlan}
                      onChange={(e) => setClientPaymentPlan(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    >
                      <option value="Outright">Outright Settlement</option>
                      <option value="6-Month Spread">6-Month Milestone Plan</option>
                      <option value="12-Month Spread">12-Month Installment Plan</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={resetClientModal}
                    className="px-3 py-2 text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={clientSubmitting}
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-bold rounded-lg shadow cursor-pointer"
                  >
                    {clientSubmitting ? 'Creating Account...' : 'Create Client & Issue Credentials'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Add Plot Modal */}
      {addPlotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 font-display mb-1">
              Add Demarcated Plot to {devEstates[0]?.name || developer.name}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Enter official survey plot coordinates, area, and approved price.
            </p>

            <form onSubmit={handleAddPlot} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Plot Reference *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. VV-B05"
                  value={plotRef}
                  onChange={(e) => setPlotRef(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Area (sqm) *</label>
                  <select
                    value={plotSize}
                    onChange={(e) => {
                      const size = Number(e.target.value);
                      setPlotSize(size);
                      if (size === 250) {
                        setPlotPrice(7000000);
                        setPlotDimensions('12.5m x 20m');
                      } else if (size === 350) {
                        setPlotPrice(9800000);
                        setPlotDimensions('15m x 23.3m');
                      } else if (size === 500) {
                        setPlotPrice(14000000);
                        setPlotDimensions('20m x 25m');
                      }
                    }}
                    className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  >
                    <option value={250}>250 sqm (₦7.0M)</option>
                    <option value={350}>350 sqm (₦9.8M)</option>
                    <option value={500}>500 sqm (₦14.0M)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Dimensions *</label>
                  <input
                    type="text"
                    required
                    value={plotDimensions}
                    onChange={(e) => setPlotDimensions(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Approved Price (NGN) *
                </label>
                <input
                  type="number"
                  required
                  value={plotPrice}
                  onChange={(e) => setPlotPrice(Number(e.target.value))}
                  className="w-full p-2.5 rounded-lg border border-slate-300 tabular-nums font-bold focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  Conforms to {devEstates[0]?.name || 'Estate'} approved pricing schedule.
                </span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Plot Category *</label>
                <select
                  value={plotCategory}
                  onChange={(e) => setPlotCategory(e.target.value as Plot['category'])}
                  className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  <option value="Residential Regular">Residential Regular</option>
                  <option value="Residential Corner Piece">Residential Corner Piece</option>
                  <option value="Commercial Boulevard">Commercial Boulevard</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setAddPlotModalOpen(false)}
                  className="px-3 py-2 text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-sky-600 text-white font-bold rounded-lg shadow cursor-pointer"
                >
                  Save & Publish to Marketplace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
