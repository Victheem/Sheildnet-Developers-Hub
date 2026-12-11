import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import { usePlatform } from '../../context/PlatformContext';
import {
  Building2,
  Users,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Lock,
} from 'lucide-react';

interface RegisterPageProps {
  initialTab?: 'agent' | 'developer';
  onNavigate: (path: string) => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({
  initialTab = 'developer',
  onNavigate,
}) => {
  const { applyOnboarding, user } = useAuth();
  const { developers } = usePlatform();

  const [tab, setTab] = useState<'agent' | 'developer'>(initialTab);
  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // Agent / Developer Controlled Onboarding Form
  const [companyOrAgencyName, setCompanyOrAgencyName] = useState('');
  const [contactPerson, setContactPerson] = useState(user?.fullName || '');
  const [appEmail, setAppEmail] = useState(user?.email || '');
  const [appPhone, setAppPhone] = useState(user?.phone || '');
  const [licenseOrRcNumber, setLicenseOrRcNumber] = useState('');
  const [targetDeveloperId, setTargetDeveloperId] = useState('dev-grandview');
  const [estateOrExperienceDetails, setEstateOrExperienceDetails] = useState('');
  const [documentSummary, setDocumentSummary] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [appSubmittedMsg, setAppSubmittedMsg] = useState<string | null>(null);

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setAppSubmittedMsg(null);
    setSubmitting(true);

    const res = await applyOnboarding({
      applicationType: tab === 'developer' ? 'DEVELOPER' : 'AGENT',
      companyOrAgencyName: companyOrAgencyName.trim(),
      contactPerson: contactPerson.trim(),
      email: appEmail.trim(),
      phone: appPhone.trim(),
      licenseOrRcNumber: licenseOrRcNumber.trim(),
      estateOrExperienceDetails: estateOrExperienceDetails.trim(),
      documentSummary: documentSummary.trim(),
      targetDeveloperId: tab === 'agent' ? targetDeveloperId : undefined,
    });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Unable to submit onboarding application.');
      return;
    }

    setAppSubmittedMsg(
      res.message ||
        'Application submitted for ShieldNetCore compliance review. Workspace access activates only after Platform Administration approval.'
    );
  };

  const activeDevelopers = developers.filter((d) => d.status === 'ACTIVE');

  return (
    <div className="min-h-[calc(100vh-72px)] bg-slate-50 py-12 px-4 sm:px-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="max-w-2xl mx-auto"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-600 mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>ShieldNet Hub Controlled Partner Onboarding</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Partner Onboarding Application
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-xl mx-auto">
            Developer and Agent workspaces are provisioned after compliance verification by ShieldNetCore Platform Administration.
          </p>
        </div>

        {/* Buyer Account Policy Notice */}
        <div className="mb-6 p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 text-xs flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          <div>
            <strong>Looking for a Buyer / Client Account?</strong> Buyer accounts are created directly by your estate developer or ShieldNet Platform Administration after payment verification. Once created, you will receive your official login details to sign in via{' '}
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="underline font-bold cursor-pointer"
            >
              Sign In
            </button>
            .
          </div>
        </div>

        {/* Account Type Tabs (Developer & Agent Applications Only) */}
        <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-200/80 rounded-2xl mb-6">
          <button
            type="button"
            onClick={() => {
              setTab('developer');
              setErrorMsg(null);
              setAppSubmittedMsg(null);
            }}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              tab === 'developer'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Developer Application</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('agent');
              setErrorMsg(null);
              setAppSubmittedMsg(null);
            }}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              tab === 'agent'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Agent Application</span>
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-6 sm:p-8">
          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {appSubmittedMsg ? (
            <div className="text-center py-8 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                <Clock className="w-7 h-7" />
              </div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 px-3 py-1 rounded-md">
                Status: PENDING_REVIEW
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                {tab === 'developer' ? 'Developer Onboarding Submitted' : 'Agent Application Submitted'}
              </h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                {appSubmittedMsg}
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Return to Marketplace
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  Go to Sign In
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleOnboardingSubmit} className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 leading-relaxed">
                <strong>Controlled Verification Policy:</strong> Submitting this application registers your request as <strong>PENDING_REVIEW</strong>. It does not grant immediate workspace access until ShieldNetCore Platform Administration verifies your credentials and approves your role.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {tab === 'developer' ? 'Development Company Name *' : 'Agency / Independent Practice Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={companyOrAgencyName}
                    onChange={(e) => setCompanyOrAgencyName(e.target.value)}
                    placeholder={tab === 'developer' ? 'e.g. Prime Horizon Estates Ltd' : 'e.g. Abuja Prime Realtors'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {tab === 'developer' ? 'CAC / RC Number' : 'REALTOR / Agency ID (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={licenseOrRcNumber}
                    onChange={(e) => setLicenseOrRcNumber(e.target.value)}
                    placeholder={tab === 'developer' ? 'RC-1982741' : 'REDAN / Agency ID'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Primary Contact Person *</label>
                  <input
                    type="text"
                    required
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    placeholder="Full name of applicant"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Official Phone *</label>
                  <input
                    type="tel"
                    required
                    value={appPhone}
                    onChange={(e) => setAppPhone(e.target.value)}
                    placeholder="+23480..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Official Email Address *</label>
                <input
                  type="email"
                  required
                  value={appEmail}
                  onChange={(e) => setAppEmail(e.target.value)}
                  placeholder="contact@company.ng"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {tab === 'agent' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Requested Partner Developer Workspace *
                  </label>
                  <select
                    value={targetDeveloperId}
                    onChange={(e) => setTargetDeveloperId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    {activeDevelopers.map((dev) => (
                      <option key={dev.id} value={dev.id}>
                        {dev.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {tab === 'developer'
                    ? 'Estate Portfolio & Land Title Details *'
                    : 'Sales Track Record & Coverage Areas *'}
                </label>
                <textarea
                  required
                  rows={3}
                  value={estateOrExperienceDetails}
                  onChange={(e) => setEstateOrExperienceDetails(e.target.value)}
                  placeholder={
                    tab === 'developer'
                      ? 'Describe your active estates, locations, total plot count, and title type (C of O, R of O, FCDA Allocation)...'
                      : 'Describe your experience selling estates in Abuja/Lagos and client coverage...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Verification Documents Available (Private Compliance Record)
                </label>
                <input
                  type="text"
                  value={documentSummary}
                  onChange={(e) => setDocumentSummary(e.target.value)}
                  placeholder="e.g. CAC Certificate, Survey Plan, FCDA TDP, Director ID (stored privately for admin review only)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-slate-900 hover:bg-sky-600 disabled:bg-slate-400 text-white text-sm font-bold rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Submitting for Compliance Review...'
                    : tab === 'developer'
                    ? 'Submit Developer Onboarding Application'
                    : 'Submit Agent Onboarding Application'}
                </span>
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};
