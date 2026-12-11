import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ShieldCheck,
  FileText,
  Compass,
  Building2,
  Map as MapIcon,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  Copy,
  Check,
  Printer,
  BadgeCheck,
  Landmark,
} from 'lucide-react';
import { Estate, EstateDocument, EstateDocumentCategory, Plot } from '../../types';
import {
  DocumentVerificationResult,
  getDocumentsForScope,
  verifyDocumentAgainstRegistry,
} from '../../utils/estateDocuments';

interface PropertyDocumentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  estate: Estate | null;
  selectedPlot?: Plot | null;
  initialDocId?: string | null;
}

const CATEGORY_TABS: { id: 'ALL' | EstateDocumentCategory; label: string }[] = [
  { id: 'ALL', label: 'All Docs' },
  { id: 'LAND_PAPERS', label: 'Land Papers' },
  { id: 'LAYOUT', label: 'Layout' },
  { id: 'TDP', label: 'TDP' },
  { id: 'BUILDING_PLAN', label: 'Building Plans' },
  { id: 'SURVEY_PLAN', label: 'Survey & Approvals' },
];

export const PropertyDocumentsModal: React.FC<PropertyDocumentsModalProps> = ({
  isOpen,
  onClose,
  estate,
  selectedPlot,
  initialDocId,
}) => {
  const [activeFilter, setActiveFilter] = useState<'ALL' | EstateDocumentCategory>('ALL');
  const [activeDocId, setActiveDocId] = useState<string>('');
  const [registryInput, setRegistryInput] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [verificationResult, setVerificationResult] = useState<DocumentVerificationResult | null>(null);
  const [copiedRef, setCopiedRef] = useState<boolean>(false);

  const documents = useMemo(() => {
    if (!estate) return [];
    return getDocumentsForScope(estate, selectedPlot);
  }, [estate, selectedPlot]);

  const filteredDocuments = useMemo(() => {
    if (activeFilter === 'ALL') return documents;
    if (activeFilter === 'SURVEY_PLAN') {
      return documents.filter((d) => d.category === 'SURVEY_PLAN' || d.category === 'APPROVAL');
    }
    return documents.filter((d) => d.category === activeFilter);
  }, [documents, activeFilter]);

  const activeDoc: EstateDocument | undefined = useMemo(() => {
    return (
      filteredDocuments.find((d) => d.id === activeDocId) ||
      filteredDocuments[0] ||
      documents[0]
    );
  }, [filteredDocuments, documents, activeDocId]);

  useEffect(() => {
    if (isOpen && documents.length > 0) {
      const targetDoc = (initialDocId && documents.find((d) => d.id === initialDocId)) || documents[0];
      setActiveFilter('ALL');
      setActiveDocId(targetDoc.id);
      setRegistryInput(targetDoc.registryRef);
      setVerificationResult(null);
    }
  }, [isOpen, estate?.id, selectedPlot?.id, initialDocId, documents]);

  useEffect(() => {
    if (activeDoc) {
      setRegistryInput(activeDoc.registryRef);
      setVerificationResult(null);
    }
  }, [activeDoc?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!estate) return null;

  const verifiedCount = documents.filter((d) => d.verifiedStatus === 'VERIFIED').length;

  const handleRunVerification = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeDoc) return;
    setIsVerifying(true);
    setVerificationResult(null);
    setTimeout(() => {
      const result = verifyDocumentAgainstRegistry(activeDoc, registryInput);
      setVerificationResult(result);
      setIsVerifying(false);
    }, 350);
  };

  const handleCopyRef = () => {
    if (!activeDoc) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(activeDoc.registryRef).catch(() => {});
    }
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 1800);
  };

  const renderCategoryIcon = (category: EstateDocumentCategory) => {
    switch (category) {
      case 'LAND_PAPERS':
        return <Landmark className="w-4 h-4 text-sky-600 shrink-0" />;
      case 'LAYOUT':
        return <MapIcon className="w-4 h-4 text-sky-600 shrink-0" />;
      case 'TDP':
      case 'SURVEY_PLAN':
        return <Compass className="w-4 h-4 text-sky-600 shrink-0" />;
      case 'BUILDING_PLAN':
        return <Building2 className="w-4 h-4 text-sky-600 shrink-0" />;
      default:
        return <FileText className="w-4 h-4 text-sky-600 shrink-0" />;
    }
  };

  const renderBlueprintPreview = (doc: EstateDocument) => {
    if (doc.category === 'TDP' || doc.category === 'SURVEY_PLAN') {
      const refLabel = doc.plotRef || estate.name.split(',')[0];
      return (
        <div className="bg-slate-950 rounded-xl border border-slate-800 p-4 text-slate-100">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-3 border-b border-slate-800 pb-2">
            <span>MINNA DATUM · UTM ZONE 32N · SCALE 1:500</span>
            <span className="text-sky-400 font-semibold">{doc.registryRef}</span>
          </div>
          <svg viewBox="0 0 640 250" className="w-full h-auto select-none">
            <defs>
              <pattern id="surveyGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#1e293b" strokeWidth="0.8" />
              </pattern>
            </defs>
            <rect width="640" height="250" fill="url(#surveyGrid)" rx="6" />
            {/* Access Road Strip */}
            <rect x="20" y="195" width="420" height="36" fill="#0f172a" stroke="#334155" strokeWidth="1" />
            <text x="140" y="217" fill="#94a3b8" fontSize="10" fontFamily="monospace" letterSpacing="1.5">
              15.0M ESTATE ARTERIAL ACCESS ROAD
            </text>
            {/* Demarcated Parcel Polygon */}
            <polygon
              points="95,42 365,42 365,175 95,175"
              fill="#0284c7"
              fillOpacity="0.14"
              stroke="#ef4444"
              strokeWidth="2.5"
            />
            {/* Inner Building Setback Envelope */}
            <rect
              x="120"
              y="62"
              width="220"
              height="93"
              fill="none"
              stroke="#38bdf8"
              strokeDasharray="5 4"
              strokeWidth="1.2"
            />
            {/* Corner Concrete Beacons */}
            {[
              { x: 95, y: 42, label: 'BN-01 (992841N, 334102E)' },
              { x: 365, y: 42, label: 'BN-02' },
              { x: 365, y: 175, label: 'BN-03' },
              { x: 95, y: 175, label: 'BN-04' },
            ].map((b, idx) => (
              <g key={idx}>
                <circle cx={b.x} cy={b.y} r="5" fill="#f8fafc" stroke="#ef4444" strokeWidth="2" />
                <text
                  x={b.x + (idx === 1 || idx === 2 ? 10 : -4)}
                  y={b.y + (idx < 2 ? -10 : 16)}
                  fill="#cbd5e1"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  {b.label}
                </text>
              </g>
            ))}
            {/* Parcel Center Spec */}
            <text x="230" y="102" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="bold" fontFamily="monospace">
              {refLabel}
            </text>
            <text x="230" y="122" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontFamily="monospace">
              {selectedPlot ? `${selectedPlot.sizeSqm} SQM · ${selectedPlot.dimensions}` : `${estate.totalPlots} SURVEYED PARCELS`}
            </text>
            <text x="230" y="140" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
              BEARING 090°00&apos;E · RED COPY VERIFIED
            </text>

            {/* Right Title Block Stamp */}
            <rect x="462" y="20" width="160" height="210" rx="6" fill="#0f172a" stroke="#334155" strokeWidth="1.2" />
            <text x="476" y="45" fill="#38bdf8" fontSize="10" fontWeight="bold" fontFamily="monospace">
              TITLE DEED PLAN
            </text>
            <line x1="476" y1="54" x2="608" y2="54" stroke="#1e293b" />
            <text x="476" y="74" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">ESTATE:</text>
            <text x="476" y="88" fill="#f8fafc" fontSize="9.5" fontWeight="bold">{estate.name.slice(0, 22)}</text>
            <text x="476" y="110" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">DISTRICT:</text>
            <text x="476" y="124" fill="#e2e8f0" fontSize="9.5">{estate.district}, {estate.locationCity}</text>
            <text x="476" y="146" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">SURVEYOR:</text>
            <text x="476" y="160" fill="#e2e8f0" fontSize="8.5">{doc.surveyorOrArchitect.slice(0, 24)}</text>
            <circle cx="542" cy="198" r="22" fill="none" stroke={doc.verifiedStatus === 'VERIFIED' ? '#10b981' : '#f59e0b'} strokeWidth="1.5" strokeDasharray="3 2" />
            <text x="542" y="201" textAnchor="middle" fill={doc.verifiedStatus === 'VERIFIED' ? '#34d399' : '#fbbf24'} fontSize="8" fontWeight="bold" fontFamily="monospace">
              {doc.verifiedStatus === 'VERIFIED' ? 'CHARTED' : 'IN REVIEW'}
            </text>
          </svg>
        </div>
      );
    }

    if (doc.category === 'LAYOUT') {
      return (
        <div className="bg-slate-950 rounded-xl border border-slate-800 p-4 text-slate-100">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-3 border-b border-slate-800 pb-2">
            <span>APPROVED CADASTRAL MASTERPLAN LAYOUT</span>
            <span className="text-sky-400 font-semibold">{doc.registryRef}</span>
          </div>
          <svg viewBox="0 0 640 250" className="w-full h-auto select-none">
            <rect width="640" height="250" fill="#090d16" rx="6" />
            {/* Central Spine Road */}
            <rect x="20" y="108" width="600" height="34" fill="#1e293b" />
            <line x1="20" y1="125" x2="620" y2="125" stroke="#94a3b8" strokeDasharray="8 6" strokeWidth="1.5" opacity="0.6" />
            <text x="320" y="129" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace" letterSpacing="2">
              PRIMARY DUAL CARRIAGE BOULEVARD (15.0M)
            </text>
            {/* Top Row Plots */}
            {['A-01', 'A-02', 'A-03', 'A-04', 'A-05', 'PARK'].map((label, idx) => {
              const x = 28 + idx * 98;
              const isPark = label === 'PARK';
              return (
                <g key={label}>
                  <rect
                    x={x}
                    y="20"
                    width="88"
                    height="78"
                    rx="4"
                    fill={isPark ? '#064e3b' : '#0f172a'}
                    stroke={isPark ? '#10b981' : '#38bdf8'}
                    strokeWidth="1.2"
                  />
                  <text x={x + 44} y="56" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold" fontFamily="monospace">
                    {label}
                  </text>
                  <text x={x + 44} y="73" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                    {isPark ? 'GREEN RESERVE' : 'RESIDENTIAL'}
                  </text>
                </g>
              );
            })}
            {/* Bottom Row Plots */}
            {['B-01', 'B-02', 'B-03', 'B-04', 'C-01', 'GATE'].map((label, idx) => {
              const x = 28 + idx * 98;
              const isGate = label === 'GATE';
              return (
                <g key={label}>
                  <rect
                    x={x}
                    y="152"
                    width="88"
                    height="78"
                    rx="4"
                    fill={isGate ? '#1e3a8a' : '#0f172a'}
                    stroke={isGate ? '#60a5fa' : '#38bdf8'}
                    strokeWidth="1.2"
                  />
                  <text x={x + 44} y="188" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold" fontFamily="monospace">
                    {label}
                  </text>
                  <text x={x + 44} y="205" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                    {isGate ? 'SECURITY PLAZA' : 'RESIDENTIAL'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      );
    }

    if (doc.category === 'BUILDING_PLAN') {
      return (
        <div className="bg-[#082f49] rounded-xl border border-sky-800 p-4 text-sky-100">
          <div className="flex items-center justify-between text-[11px] font-mono text-sky-300 mb-3 border-b border-sky-800 pb-2">
            <span>ARCHITECTURAL & STRUCTURAL WORKING DRAWING</span>
            <span className="text-white font-semibold">{doc.registryRef}</span>
          </div>
          <svg viewBox="0 0 640 250" className="w-full h-auto select-none">
            <defs>
              <pattern id="archGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#0c4a6e" strokeWidth="0.8" />
              </pattern>
            </defs>
            <rect width="640" height="250" fill="url(#archGrid)" rx="6" />
            {/* Ground Floor Plan Envelope */}
            <rect x="35" y="28" width="275" height="190" fill="#0369a1" fillOpacity="0.22" stroke="#bae6fd" strokeWidth="2.2" />
            {/* Interior Partition Rooms */}
            <rect x="35" y="28" width="145" height="100" fill="none" stroke="#7dd3fc" strokeWidth="1.2" />
            <text x="107" y="82" textAnchor="middle" fill="#e0f2fe" fontSize="10" fontFamily="monospace">MAIN LOUNGE</text>
            <rect x="180" y="28" width="130" height="100" fill="none" stroke="#7dd3fc" strokeWidth="1.2" />
            <text x="245" y="82" textAnchor="middle" fill="#e0f2fe" fontSize="10" fontFamily="monospace">DINING / KITCHEN</text>
            <rect x="35" y="128" width="110" height="90" fill="none" stroke="#7dd3fc" strokeWidth="1.2" />
            <text x="90" y="176" textAnchor="middle" fill="#e0f2fe" fontSize="9.5" fontFamily="monospace">GUEST SUITE</text>
            <rect x="145" y="128" width="165" height="90" fill="none" stroke="#7dd3fc" strokeWidth="1.2" />
            <text x="227" y="176" textAnchor="middle" fill="#e0f2fe" fontSize="9.5" fontFamily="monospace">FOYER & CARPORT</text>

            {/* Front Elevation Silhouette */}
            <rect x="345" y="28" width="265" height="190" fill="#0c4a6e" fillOpacity="0.45" stroke="#38bdf8" strokeWidth="1.2" />
            <text x="477" y="48" textAnchor="middle" fill="#bae6fd" fontSize="10" fontWeight="bold" fontFamily="monospace">
              FRONT ELEVATION · G+1 DUPLEX
            </text>
            {/* Roof & Upper Floor */}
            <polygon points="370,105 477,68 585,105" fill="none" stroke="#f0f9ff" strokeWidth="2" />
            <rect x="382" y="105" width="190" height="45" fill="none" stroke="#bae6fd" strokeWidth="1.6" />
            <rect x="382" y="150" width="190" height="45" fill="none" stroke="#bae6fd" strokeWidth="1.6" />
            {/* Windows */}
            <rect x="400" y="115" width="40" height="22" fill="#38bdf8" fillOpacity="0.3" stroke="#e0f2fe" strokeWidth="1" />
            <rect x="514" y="115" width="40" height="22" fill="#38bdf8" fillOpacity="0.3" stroke="#e0f2fe" strokeWidth="1" />
            <rect x="457" y="160" width="40" height="35" fill="#38bdf8" fillOpacity="0.3" stroke="#e0f2fe" strokeWidth="1" />
            <text x="477" y="210" textAnchor="middle" fill="#7dd3fc" fontSize="8.5" fontFamily="monospace">
              SETBACK 6.0M FRONT · ARCON / COREN APPROVED
            </text>
          </svg>
        </div>
      );
    }

    // LAND_PAPERS or APPROVAL
    return (
      <div className="bg-slate-50 rounded-xl border border-slate-300 p-5 text-slate-900 shadow-inner">
        <div className="border-2 border-slate-300 rounded-lg p-5 bg-white relative overflow-hidden">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 mb-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-sky-700 mb-1">
                {doc.issuingAuthority}
              </div>
              <h4 className="text-sm sm:text-base font-bold font-display text-slate-900">
                {doc.title}
              </h4>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-[10px] uppercase text-slate-400 font-semibold">Registry Ref</div>
              <div className="font-mono text-xs font-bold text-slate-900">{doc.registryRef}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs mb-4">
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
              <span className="text-[10px] uppercase text-slate-400 block">Registered Holder / Developer</span>
              <strong className="text-slate-900">{estate.developerName}</strong>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
              <span className="text-[10px] uppercase text-slate-400 block">Property / Jurisdiction</span>
              <strong className="text-slate-900">{estate.district}, {estate.locationState}</strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
            <span>Issue Date: <strong className="text-slate-800">{doc.issueDate}</strong></span>
            <span className="font-mono text-[10px] text-slate-600">{doc.verificationHash}</span>
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                doc.verifiedStatus === 'VERIFIED' ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {doc.verifiedStatus === 'VERIFIED' ? (
                <>
                  <BadgeCheck className="w-3.5 h-3.5" />
                  <span>Registry Seal Confirmed</span>
                </>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5" />
                  <span>Statutory Filing In Progress</span>
                </>
              )}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-6xl max-h-[92vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col"
          >
            {/* Header */}
            <div className="bg-slate-900 text-white px-5 sm:px-7 py-4 border-b border-slate-800 flex items-start justify-between gap-4 shrink-0">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-sky-400 mb-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Client Document Vault & Registry Verification</span>
                  <span aria-hidden="true">·</span>
                  <span>{verifiedCount} Verified Records</span>
                  {selectedPlot && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-300 font-mono">
                        Scoped to Plot {selectedPlot.plotRef} ({selectedPlot.sizeSqm} sqm)
                      </span>
                    </>
                  )}
                </div>
                <h2 className="text-lg sm:text-xl font-bold font-display text-white">
                  {estate.name} — Statutory Title, Layout, TDP & Building Plans
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
                aria-label="Close document viewer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter Strip */}
            <div className="bg-slate-50 border-b border-slate-200 px-5 sm:px-7 py-2.5 flex items-center gap-2 overflow-x-auto shrink-0">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeFilter === tab.id
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Body: Split Document List & Interactive Inspector */}
            <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
              {/* Left Document Index */}
              <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-1 mb-2">
                  Available Documents ({filteredDocuments.length})
                </div>

                {filteredDocuments.map((doc) => {
                  const isActive = activeDoc?.id === doc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => setActiveDocId(doc.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-white border-sky-500 ring-1 ring-sky-500 shadow-sm'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2">
                          {renderCategoryIcon(doc.category)}
                          <span className="text-[11px] font-semibold text-sky-700 uppercase tracking-wide">
                            {doc.categoryLabel}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0 ${
                            doc.verifiedStatus === 'VERIFIED'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {doc.verifiedStatus === 'VERIFIED' ? 'Verified' : 'In Progress'}
                        </span>
                      </div>

                      <div className="text-xs font-bold text-slate-900 leading-snug mb-1.5">
                        {doc.title}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                        <span className="truncate">{doc.registryRef}</span>
                        {doc.plotRef && (
                          <span className="text-sky-600 font-semibold ml-2 shrink-0">
                            {doc.plotRef}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Active Document Canvas & Verification Console */}
              <div className="lg:col-span-8 p-5 sm:p-7 space-y-6 bg-white">
                {activeDoc && (
                  <>
                    {/* Document Heading */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                          <span className="font-semibold text-sky-700">{activeDoc.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{activeDoc.issuingAuthority}</span>
                          <span aria-hidden="true">·</span>
                          <span>Issued {activeDoc.issueDate}</span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 font-display">
                          {activeDoc.title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                          {activeDoc.summary}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleCopyRef}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          {copiedRef ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Copied Ref</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-slate-500" />
                              <span>Copy Ref</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5 text-slate-500" />
                          <span>Print Summary</span>
                        </button>
                      </div>
                    </div>

                    {/* Visual Specimen / Technical Blueprint Preview */}
                    {renderBlueprintPreview(activeDoc)}

                    {/* Technical Metadata Specs */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {activeDoc.specifications.map((spec, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col"
                        >
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            {spec.label}
                          </span>
                          <span className="text-xs font-bold text-slate-900 mt-0.5">
                            {spec.value}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Interactive Document Verification Check */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                            <ShieldCheck className="w-4 h-4 text-sky-600" />
                            <span>Verify Document Authenticity & Registry Reference</span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Cross-check the document reference number against the registered {activeDoc.issuingAuthority} record and SHA-256 checksum.
                          </p>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 bg-white px-2.5 py-1 rounded border border-slate-200 shrink-0">
                          {activeDoc.verificationHash}
                        </span>
                      </div>

                      <form onSubmit={handleRunVerification} className="flex flex-col sm:flex-row gap-2.5">
                        <div className="flex-1 relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                          <input
                            type="text"
                            value={registryInput}
                            onChange={(e) => setRegistryInput(e.target.value)}
                            placeholder="Enter Registry Reference No. to verify..."
                            className="w-full pl-9 pr-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none text-slate-900"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={isVerifying}
                          className="px-5 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-bold rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>{isVerifying ? 'Checking Registry...' : 'Verify Document Now'}</span>
                        </button>
                      </form>

                      {verificationResult && (
                        <div
                          className={`p-4 rounded-xl border text-xs flex items-start gap-3 ${
                            verificationResult.verifiedStatus === 'VERIFIED'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                              : verificationResult.verifiedStatus === 'IN_PROGRESS'
                              ? 'bg-amber-50 border-amber-200 text-amber-950'
                              : 'bg-rose-50 border-rose-200 text-rose-950'
                          }`}
                        >
                          {verificationResult.verifiedStatus === 'VERIFIED' ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                          ) : verificationResult.verifiedStatus === 'IN_PROGRESS' ? (
                            <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                          ) : (
                            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                          )}

                          <div className="space-y-1 flex-1">
                            <div className="font-bold">
                              {verificationResult.verifiedStatus === 'VERIFIED'
                                ? 'Authentic Record Confirmed'
                                : verificationResult.verifiedStatus === 'IN_PROGRESS'
                                ? 'Valid Filing — Endorsement In Progress'
                                : 'Registry Reference Mismatch'}
                            </div>
                            <p className="leading-relaxed opacity-90">{verificationResult.message}</p>
                            <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-mono opacity-75">
                              <span>Checked: {verificationResult.checkedAt}</span>
                              <span>·</span>
                              <span>Ref: {verificationResult.registryRefChecked}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
