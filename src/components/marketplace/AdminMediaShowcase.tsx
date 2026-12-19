import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { usePlatform } from '../../context/PlatformContext';
import { AdminMediaListing, MediaPlacementLocation } from '../../types';
import {
  MapPin,
  Image as ImageIcon,
  Video,
  CheckCircle2,
  ArrowRight,
  X,
  Building2,
  Send,
  ShieldCheck,
  Sparkles,
  Share2,
  Copy,
} from 'lucide-react';
import { SmartVideoPlayer } from '../common/SmartVideoPlayer';
import { buildListingSharePackage } from '../../utils/mediaEmbed';

interface AdminMediaShowcaseProps {
  location: MediaPlacementLocation;
  linkedEstateId?: string;
  sectionEyebrow?: string;
  sectionTitle?: string;
  sectionSubtitle?: string;
  onSelectEstate?: (estateId: string) => void;
}

export const AdminMediaShowcase: React.FC<AdminMediaShowcaseProps> = ({
  location,
  linkedEstateId,
  sectionEyebrow = 'Featured Showcase',
  sectionTitle = 'Curated Properties & Walkthrough Media',
  sectionSubtitle = 'Newly published properties, photos, and walkthrough videos.',
  onSelectEstate,
}) => {
  const { adminMediaListings, submitMarketplaceEnquiry, showToast } = usePlatform();

  const items = useMemo(
    () =>
      adminMediaListings.filter((item) => {
        if (!item.isPublished) return false;
        if (!item.placementLocations.includes(location)) return false;
        if (location === 'ESTATE_DETAIL' && linkedEstateId && item.linkedEstateId) {
          return item.linkedEstateId === linkedEstateId;
        }
        return true;
      }),
    [adminMediaListings, location, linkedEstateId]
  );

  const [cardMediaMode, setCardMediaMode] = useState<Record<string, 'PHOTO' | 'VIDEO'>>({});
  const [selectedItem, setSelectedItem] = useState<AdminMediaListing | null>(null);
  const [modalMediaIdx, setModalMediaIdx] = useState<number>(0);
  const [modalTab, setModalTab] = useState<'PHOTOS' | 'VIDEOS'>('PHOTOS');

  // Quick Enquiry form
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerNotes, setBuyerNotes] = useState('');

  if (items.length === 0) return null;

  const openItemModal = (item: AdminMediaListing) => {
    setSelectedItem(item);
    setModalMediaIdx(0);
    setModalTab(item.images.length > 0 ? 'PHOTOS' : 'VIDEOS');
    setBuyerNotes(`Requesting full dossier and viewing for "${item.title}" in ${item.district}, ${item.city}.`);
  };

  const handleEnquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    submitMarketplaceEnquiry({
      estateId: selectedItem.linkedEstateId || 'estate-velvet-villa',
      fullName: buyerName,
      email: buyerEmail,
      phone: buyerPhone,
      budgetBand: `₦${selectedItem.priceNgn.toLocaleString()}`,
      plotRefInterest: selectedItem.title,
      notes: buyerNotes,
    });
    setSelectedItem(null);
    setBuyerName('');
    setBuyerEmail('');
    setBuyerPhone('');
  };

  return (
    <section className="py-10 px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 w-full">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7 pb-3 border-b border-slate-200"
      >
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-sky-600 mb-1 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{sectionEyebrow}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-display">
            {sectionTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">{sectionSubtitle}</p>
        </div>
        <span className="text-xs font-semibold text-slate-500">
          Showing <strong className="text-slate-900">{items.length}</strong> published showcase(s)
        </span>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {items.map((item, idx) => {
          const hasPhotos = item.images.length > 0;
          const hasVideos = item.videos.length > 0;
          const activeMode =
            cardMediaMode[item.id] || (hasPhotos ? 'PHOTO' : 'VIDEO');

          return (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 0.42, delay: (idx % 3) * 0.06, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4 }}
              className="bg-white rounded-2xl border border-slate-200 hover:border-sky-400/80 overflow-hidden shadow-sm hover:shadow-xl transition-all flex flex-col justify-between"
            >
              <div>
                {/* Media Frame */}
                <div className="relative aspect-[16/10] bg-slate-950 overflow-hidden">
                  {activeMode === 'VIDEO' && hasVideos ? (
                    <SmartVideoPlayer
                      src={item.videos[0].src}
                      poster={item.images[0]?.src}
                      title={item.title}
                      className="w-full h-full"
                    />
                  ) : hasPhotos ? (
                    <img
                      src={item.images[0].src}
                      alt={item.title}
                      onClick={() => openItemModal(item)}
                      className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-sky-400">
                      <Building2 className="w-10 h-10" />
                    </div>
                  )}

                  {/* Top Badges */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 pointer-events-none">
                    <span className="px-2.5 py-1 rounded-md bg-slate-950/85 text-white text-[11px] font-semibold border border-white/15">
                      {item.availabilityLabel}
                    </span>
                  </div>

                  {/* Photo / Video Switcher if both exist */}
                  {hasPhotos && hasVideos && (
                    <div className="absolute top-3 right-3 flex items-center gap-1 bg-slate-950/85 p-0.5 rounded-lg border border-white/15">
                      <button
                        type="button"
                        onClick={() =>
                          setCardMediaMode((prev) => ({ ...prev, [item.id]: 'PHOTO' }))
                        }
                        className={`px-2 py-1 rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                          activeMode === 'PHOTO'
                            ? 'bg-sky-600 text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <ImageIcon className="w-3 h-3" />
                        <span>{item.images.length}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCardMediaMode((prev) => ({ ...prev, [item.id]: 'VIDEO' }))
                        }
                        className={`px-2 py-1 rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                          activeMode === 'VIDEO'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <Video className="w-3 h-3" />
                        <span>{item.videos.length}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-700">
                    <span>{item.category.replace('_', ' ')}</span>
                    <span>·</span>
                    <span className="text-emerald-700">{item.titleType}</span>
                  </div>

                  <h3
                    onClick={() => openItemModal(item)}
                    className="text-base font-bold text-slate-900 leading-snug hover:text-sky-600 transition-colors cursor-pointer"
                  >
                    {item.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-sky-600" />
                      {item.district}, {item.city}
                    </span>
                    {item.sizeSqm ? (
                      <>
                        <span>·</span>
                        <span className="tabular-nums font-semibold">{item.sizeSqm} sqm</span>
                      </>
                    ) : null}
                    {item.bedrooms ? (
                      <>
                        <span>·</span>
                        <span>{item.bedrooms} Beds</span>
                      </>
                    ) : null}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] uppercase font-semibold text-slate-400">
                    Approved Price
                  </div>
                  <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                    ₦{item.priceNgn.toLocaleString()}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {item.linkedEstateId && onSelectEstate && (
                    <button
                      type="button"
                      onClick={() => onSelectEstate(item.linkedEstateId!)}
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      Estate
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openItemModal(item)}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Inspect Media</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Full Media Gallery, Video Player & Enquiry Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden border border-slate-200 shadow-2xl my-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-600">
                  {selectedItem.sellerName} · {selectedItem.district}, {selectedItem.city}
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 truncate">
                  {selectedItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 max-h-[82vh] overflow-y-auto">
              {/* Left: Photos & Videos Viewer */}
              <div className="lg:col-span-7 space-y-4">
                {selectedItem.images.length > 0 && selectedItem.videos.length > 0 && (
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setModalTab('PHOTOS');
                        setModalMediaIdx(0);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                        modalTab === 'PHOTOS'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Photos ({selectedItem.images.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModalTab('VIDEOS');
                        setModalMediaIdx(0);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                        modalTab === 'VIDEOS'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Videos ({selectedItem.videos.length})</span>
                    </button>
                  </div>
                )}

                <div className="aspect-[16/10] w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-200">
                  {modalTab === 'VIDEOS' && selectedItem.videos[modalMediaIdx] ? (
                    <SmartVideoPlayer
                      src={selectedItem.videos[modalMediaIdx].src}
                      poster={selectedItem.images[0]?.src}
                      title={selectedItem.title}
                      className="w-full h-full"
                    />
                  ) : selectedItem.images[modalMediaIdx] ? (
                    <img
                      src={selectedItem.images[modalMediaIdx].src}
                      alt={selectedItem.title}
                      className="w-full h-full object-cover"
                    />
                  ) : selectedItem.videos[0] ? (
                    <SmartVideoPlayer
                      src={selectedItem.videos[0].src}
                      title={selectedItem.title}
                      className="w-full h-full"
                    />
                  ) : null}
                </div>

                {/* Thumbnails */}
                {modalTab === 'PHOTOS' && selectedItem.images.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {selectedItem.images.map((img, idx) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setModalMediaIdx(idx)}
                        className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                          modalMediaIdx === idx ? 'border-sky-500' : 'border-transparent opacity-70'
                        }`}
                      >
                        <img src={img.src} alt={img.name} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                {modalTab === 'VIDEOS' && selectedItem.videos.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {selectedItem.videos.map((vid, idx) => (
                      <button
                        key={vid.id}
                        type="button"
                        onClick={() => setModalMediaIdx(idx)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border shrink-0 cursor-pointer ${
                          modalMediaIdx === idx
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        Video {idx + 1}
                      </button>
                    ))}
                  </div>
                )}

                <div className="space-y-2 pt-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Description &amp; Specifications
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {selectedItem.description}
                  </p>
                  {selectedItem.highlights.length > 0 && (
                    <ul className="space-y-1.5 pt-2">
                      {selectedItem.highlights.map((pt, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Right: Pricing & Enquiry Form */}
              <div className="lg:col-span-5 bg-slate-50 rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="pb-3 border-b border-slate-200">
                  <div className="text-xs text-slate-500">Approved Price</div>
                  <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
                    ₦{selectedItem.priceNgn.toLocaleString()}
                  </div>
                  <div className="text-xs text-sky-700 font-semibold mt-1">
                    {selectedItem.paymentPlanText}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-semibold mt-2">
                    <ShieldCheck className="w-4 h-4" />
                    <span>{selectedItem.titleType}</span>
                  </div>

                  {/* Quick Social Share */}
                  {(() => {
                    const share = buildListingSharePackage(selectedItem);
                    const copyCaption = async (platform: string) => {
                      try {
                        await navigator.clipboard.writeText(share.caption);
                        showToast('success', `${platform} Caption Copied`, `Paste the ready caption and link into ${platform}.`);
                      } catch {
                        showToast('error', 'Copy Failed', 'Please select and copy the listing details manually.');
                      }
                    };
                    return (
                      <div className="mt-3 pt-3 border-t border-slate-200 space-y-2">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                          <Share2 className="w-3 h-3" />
                          <span>Share Listing</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <a
                            href={share.whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                          >
                            WhatsApp
                          </a>
                          <a
                            href={share.facebookHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold"
                          >
                            Facebook
                          </a>
                          <button
                            type="button"
                            onClick={() => copyCaption('Instagram')}
                            className="px-2.5 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Instagram</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => copyCaption('TikTok')}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>TikTok</span>
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <form onSubmit={handleEnquirySubmit} className="space-y-3">
                  <div className="text-xs font-bold text-slate-900">
                    Request Purchase Dossier or Inspection
                  </div>
                  <input
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Your Full Name"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                  <input
                    type="tel"
                    required
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder="Phone / WhatsApp Number"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                  <input
                    type="email"
                    required
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder="Email Address"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                  <textarea
                    rows={3}
                    value={buyerNotes}
                    onChange={(e) => setBuyerNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl shadow-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit Enquiry</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
