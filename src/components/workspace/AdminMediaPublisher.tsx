import React, { useState, useRef, useEffect } from 'react';
import { usePlatform } from '../../context/PlatformContext';
import {
  AdminMediaImage,
  AdminMediaListing,
  AdminMediaVideo,
  MediaPlacementLocation,
} from '../../types';
import {
  PLACEMENT_LOCATION_OPTIONS,
  processImageFileToDataUrl,
  saveVideoBlob,
} from '../../utils/adminMediaStore';
import {
  buildListingSharePackage,
  parseVideoEmbed,
  sanitizeImageUrl,
} from '../../utils/mediaEmbed';
import { SmartVideoPlayer } from '../common/SmartVideoPlayer';
import {
  Upload,
  Image as ImageIcon,
  Video,
  MapPin,
  CheckCircle2,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Sparkles,
  Link2,
  Layers,
  Star,
  X,
  Building2,
  Share2,
  Copy,
  RefreshCw,
  ExternalLink,
  Download,
} from 'lucide-react';

interface FacebookSyncedPost {
  externalId: string;
  title: string;
  description: string;
  suggestedPriceNgn: number | null;
  imageUrls: string[];
  videoUrls: string[];
  permalinkUrl: string;
  createdTime: string;
}

interface AdminMediaPublisherProps {
  onClose?: () => void;
}

export const AdminMediaPublisher: React.FC<AdminMediaPublisherProps> = ({ onClose }) => {
  const {
    estates,
    developers,
    adminMediaListings,
    addAdminMediaListing,
    updateAdminMediaListing,
    deleteAdminMediaListing,
    toggleAdminMediaListingStatus,
    showToast,
  } = usePlatform();

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AdminMediaListing['category']>('HOUSE');
  const [priceNgn, setPriceNgn] = useState<string>('14000000');
  const [sizeSqm, setSizeSqm] = useState<string>('500');
  const [bedrooms, setBedrooms] = useState<string>('4');
  const [bathrooms, setBathrooms] = useState<string>('5');
  const [parkingBays, setParkingBays] = useState<string>('3');
  const [city, setCity] = useState('Abuja');
  const [district, setDistrict] = useState('Apo Gude');
  const [address, setAddress] = useState('');
  const [titleType, setTitleType] = useState('Certificate of Occupancy (C of O)');
  const [paymentPlanText, setPaymentPlanText] = useState(
    'Outright (-5%) · 6, 12, 18 & 24-Month Spread'
  );
  const [availabilityLabel, setAvailabilityLabel] = useState('Available Now');
  const [sellerName, setSellerName] = useState(developers[0]?.name || 'Atasun Group');
  const [linkedEstateId, setLinkedEstateId] = useState<string>(estates[0]?.id || 'estate-velvet-villa');
  const [description, setDescription] = useState('');
  const [highlightsText, setHighlightsText] = useState('');

  const [images, setImages] = useState<AdminMediaImage[]>([]);
  const [videos, setVideos] = useState<AdminMediaVideo[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadingVideos, setUploadingVideos] = useState(false);

  const [placementLocations, setPlacementLocations] = useState<MediaPlacementLocation[]>([
    'HOME_FEATURED',
    'PROPERTY_MARKET',
  ]);
  const [monetizationTier, setMonetizationTier] = useState<
    NonNullable<AdminMediaListing['monetizationTier']>
  >('FEATURED');
  const [listingSearch, setListingSearch] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  // Facebook Business Page Draft Sync State
  const [fbConfigured, setFbConfigured] = useState<boolean | null>(null);
  const [fbPageMasked, setFbPageMasked] = useState<string | null>(null);
  const [fbSyncLoading, setFbSyncLoading] = useState(false);
  const [fbSyncMessage, setFbSyncMessage] = useState<string | null>(null);
  const [fbPosts, setFbPosts] = useState<FacebookSyncedPost[]>([]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/facebook-sync/status', {
      credentials: 'include',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setFbConfigured(Boolean(data.configured));
        setFbPageMasked(data.pageIdMasked || null);
      })
      .catch(() => {
        if (active) setFbConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleFacebookSync = async () => {
    setFbSyncLoading(true);
    setFbSyncMessage(null);
    try {
      const res = await fetch('/api/admin/facebook-sync', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'ShieldNetHub',
        },
      });
      const data = await res.json().catch(() => ({}));
      setFbConfigured(Boolean(data.configured));
      if (Array.isArray(data.posts)) {
        setFbPosts(data.posts);
      }
      setFbSyncMessage(
        data.message ||
          (res.ok ? 'Sync finished.' : 'Could not fetch posts from Facebook right now.')
      );
      if (res.ok && data.configured) {
        showToast('success', 'Facebook Synced', `${(data.posts || []).length} post(s) ready to load.`);
      }
    } catch {
      setFbSyncMessage('Network error while checking Facebook Page sync.');
    } finally {
      setFbSyncLoading(false);
    }
  };

  const handleLoadFacebookPost = (post: FacebookSyncedPost) => {
    setEditingId(null);
    setTitle(post.title);
    setDescription(post.description);
    if (post.suggestedPriceNgn) {
      setPriceNgn(String(post.suggestedPriceNgn));
    }
    setImages(
      post.imageUrls.map((src, i) => ({
        id: `fb-img-${Date.now()}-${i}`,
        name: `Facebook Photo ${i + 1}`,
        src,
      }))
    );
    setVideos(
      post.videoUrls.map((src, i) => ({
        id: `fb-vid-${Date.now()}-${i}`,
        name: `Facebook Video ${i + 1}`,
        src,
      }))
    );
    setFormError(null);
    showToast(
      'success',
      'Facebook Draft Loaded',
      'Confirm price, district, title document, and placement before publishing.'
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopySocialCaption = async (item: AdminMediaListing, platform: string) => {
    const share = buildListingSharePackage(item);
    try {
      await navigator.clipboard.writeText(share.caption);
      showToast(
        'success',
        `${platform} Caption Copied`,
        `Paste your caption & listing link directly inside ${platform}.`
      );
    } catch {
      showToast('error', 'Copy Failed', 'Please copy the listing text manually.');
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('HOUSE');
    setPriceNgn('14000000');
    setSizeSqm('500');
    setBedrooms('4');
    setBathrooms('5');
    setParkingBays('3');
    setCity('Abuja');
    setDistrict('Apo Gude');
    setAddress('');
    setTitleType('Certificate of Occupancy (C of O)');
    setPaymentPlanText('Outright (-5%) · 6, 12, 18 & 24-Month Spread');
    setAvailabilityLabel('Available Now');
    setSellerName(developers[0]?.name || 'Atasun Group');
    setLinkedEstateId(estates[0]?.id || 'estate-velvet-villa');
    setDescription('');
    setHighlightsText('');
    setImages([]);
    setVideos([]);
    setImageUrlInput('');
    setVideoUrlInput('');
    setPlacementLocations(['HOME_FEATURED', 'PROPERTY_MARKET']);
    setMonetizationTier('FEATURED');
    setIsPublished(true);
    setFormError(null);
  };

  const handleLoadForEdit = (item: AdminMediaListing) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setPriceNgn(String(item.priceNgn));
    setSizeSqm(item.sizeSqm ? String(item.sizeSqm) : '');
    setBedrooms(item.bedrooms ? String(item.bedrooms) : '');
    setBathrooms(item.bathrooms ? String(item.bathrooms) : '');
    setParkingBays(item.parkingBays ? String(item.parkingBays) : '');
    setCity(item.city);
    setDistrict(item.district);
    setAddress(item.address || '');
    setTitleType(item.titleType);
    setPaymentPlanText(item.paymentPlanText);
    setAvailabilityLabel(item.availabilityLabel);
    setSellerName(item.sellerName);
    setLinkedEstateId(item.linkedEstateId || '');
    setDescription(item.description);
    setHighlightsText(item.highlights.join('\n'));
    setImages(item.images);
    setVideos(item.videos);
    setPlacementLocations(item.placementLocations);
    setMonetizationTier(item.monetizationTier || 'STANDARD');
    setIsPublished(item.isPublished);
    setFormError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingImages(true);
    try {
      const uploaded: AdminMediaImage[] = [];
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await processImageFileToDataUrl(file);
        uploaded.push({
          id: `img-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
          name: file.name,
          src: dataUrl,
        });
      }
      if (uploaded.length > 0) {
        setImages((prev) => [...prev, ...uploaded]);
        showToast('success', 'Images Added', `${uploaded.length} image(s) ready to publish.`);
      }
    } catch {
      showToast('error', 'Upload Failed', 'Unable to process one or more selected images.');
    } finally {
      setUploadingImages(false);
      if (imageInputRef.current) imageInputRef.current.value = '';
    }
  };

  const handleVideoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingVideos(true);
    try {
      const uploaded: AdminMediaVideo[] = [];
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        if (!file.type.startsWith('video/')) continue;
        const blobKey = `vid-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
        await saveVideoBlob(blobKey, file);
        const objectUrl = URL.createObjectURL(file);
        uploaded.push({
          id: blobKey,
          name: file.name,
          src: objectUrl,
          blobKey,
          mimeType: file.type,
        });
      }
      if (uploaded.length > 0) {
        setVideos((prev) => [...prev, ...uploaded]);
        showToast('success', 'Video(s) Uploaded', `${uploaded.length} video file(s) attached.`);
      }
    } catch {
      showToast('error', 'Video Upload Issue', 'Could not attach video file. Please try MP4/WebM.');
    } finally {
      setUploadingVideos(false);
      if (videoInputRef.current) videoInputRef.current.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const safeSrc = sanitizeImageUrl(imageUrlInput);
    if (!safeSrc) {
      showToast('error', 'Invalid Image URL', 'Paste a valid https:// image link.');
      return;
    }
    setImages((prev) => [
      ...prev,
      {
        id: `img-url-${Date.now()}`,
        name: safeSrc.split('/').pop()?.split('?')[0] || 'Linked Image',
        src: safeSrc,
      },
    ]);
    setImageUrlInput('');
    showToast('success', 'Image Link Added', 'Linked with zero storage used.');
  };

  const handleAddVideoUrl = () => {
    const parsed = parseVideoEmbed(videoUrlInput);
    if (!parsed) {
      showToast(
        'error',
        'Invalid Video Link',
        'Paste a valid YouTube, TikTok, Instagram, Facebook, Vimeo, or MP4 https:// link.'
      );
      return;
    }
    setVideos((prev) => [
      ...prev,
      {
        id: `vid-url-${Date.now()}`,
        name: `${parsed.platformLabel} Video`,
        src: parsed.safeUrl,
      },
    ]);
    // Automatically reuse YouTube cover thumbnail if no image is added yet
    if (parsed.thumbnailUrl && images.length === 0) {
      setImages([
        {
          id: `img-yt-${Date.now()}`,
          name: 'YouTube Cover Thumbnail',
          src: parsed.thumbnailUrl,
        },
      ]);
    }
    setVideoUrlInput('');
    showToast('success', `${parsed.platformLabel} Link Linked`, 'Streams directly with zero storage used.');
  };

  const toggleLocation = (loc: MediaPlacementLocation) => {
    setPlacementLocations((prev) =>
      prev.includes(loc) ? prev.filter((item) => item !== loc) : [...prev, loc]
    );
  };

  const makeCoverImage = (idx: number) => {
    setImages((prev) => {
      if (idx <= 0 || idx >= prev.length) return prev;
      const picked = prev[idx];
      return [picked, ...prev.filter((_, i) => i !== idx)];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('Please enter a property or media title.');
      return;
    }
    const parsedPrice = Number(String(priceNgn).replace(/[^0-9.]/g, '')) || 0;
    if (parsedPrice <= 0) {
      setFormError('Please enter a valid price in Naira (₦).');
      return;
    }
    if (!description.trim()) {
      setFormError('Please provide a description for this property or media showcase.');
      return;
    }
    if (images.length === 0 && videos.length === 0) {
      setFormError('Please upload at least one image or video before publishing.');
      return;
    }
    if (placementLocations.length === 0) {
      setFormError('Choose at least one website location where this upload should appear.');
      return;
    }

    const highlights = highlightsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload: Omit<AdminMediaListing, 'id' | 'createdAt'> = {
      title: title.trim(),
      category,
      priceNgn: parsedPrice,
      sizeSqm: sizeSqm ? Number(sizeSqm) : undefined,
      bedrooms: category === 'HOUSE' && bedrooms ? Number(bedrooms) : undefined,
      bathrooms: category === 'HOUSE' && bathrooms ? Number(bathrooms) : undefined,
      parkingBays: category === 'HOUSE' && parkingBays ? Number(parkingBays) : undefined,
      city: city.trim() || 'Abuja',
      district: district.trim() || 'Apo Gude',
      address: address.trim() || undefined,
      titleType: titleType.trim() || 'Certificate of Occupancy (C of O)',
      paymentPlanText: paymentPlanText.trim() || 'Outright · Flexible Installment Spread',
      availabilityLabel: availabilityLabel.trim() || 'Available Now',
      sellerName: sellerName.trim() || 'ShieldNet Verified Partner',
      linkedEstateId: linkedEstateId || undefined,
      description: description.trim(),
      highlights:
        highlights.length > 0
          ? highlights
          : [
              `${titleType.trim() || 'Verified Title'} cleared for allocation`,
              `${paymentPlanText.trim() || 'Flexible payment spread supported'}`,
            ],
      images,
      videos,
      placementLocations,
      monetizationTier,
      isPublished,
    };

    if (editingId) {
      updateAdminMediaListing(editingId, payload);
    } else {
      addAdminMediaListing(payload);
    }
    resetForm();
  };

  return (
    <div className="space-y-6">
      {/* Facebook Business Page Auto-Fetch Panel (Zero-Storage Draft Import) */}
      <div className="bg-white rounded-2xl border border-blue-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-blue-50 via-white to-sky-50 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 font-display flex items-center gap-2">
              <Share2 className="w-4 h-4 text-blue-600" />
              <span>Import Drafts from Facebook Business Page</span>
              {fbConfigured === true && fbPageMasked && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
                  Connected ({fbPageMasked})
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Pull recent posts, image links, and video links straight from your Facebook Business Page into the form below — zero extra storage used.
            </p>
          </div>
          <button
            type="button"
            disabled={fbSyncLoading}
            onClick={handleFacebookSync}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${fbSyncLoading ? 'animate-spin' : ''}`} />
            <span>{fbSyncLoading ? 'Fetching...' : 'Fetch Facebook Posts'}</span>
          </button>
        </div>

        {(fbSyncMessage || fbConfigured === false || fbPosts.length > 0) && (
          <div className="px-6 py-3.5 border-t border-blue-100 space-y-3 bg-white">
            {fbSyncMessage && (
              <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                {fbSyncMessage}
              </div>
            )}

            {fbConfigured === false && !fbSyncMessage && (
              <div className="text-[11px] text-slate-600 bg-amber-50/70 border border-amber-200 rounded-lg px-3 py-2">
                To enable Facebook Business Page sync, add <code className="font-mono font-bold">FACEBOOK_PAGE_ID</code> and <code className="font-mono font-bold">FACEBOOK_PAGE_ACCESS_TOKEN</code> in your project Secrets. You can also post directly below and share to WhatsApp, Facebook, Instagram, and TikTok in one click.
              </div>
            )}

            {fbPosts.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {fbPosts.map((post) => (
                  <div
                    key={post.externalId}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1.5">
                      {post.imageUrls[0] && (
                        <img
                          src={post.imageUrls[0]}
                          alt={post.title}
                          className="w-full h-24 object-cover rounded-lg border border-slate-200"
                        />
                      )}
                      <div className="text-xs font-bold text-slate-900 line-clamp-2">
                        {post.title}
                      </div>
                      <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2">
                        <span>{post.imageUrls.length} photo(s)</span>
                        <span>·</span>
                        <span>{post.videoUrls.length} video(s)</span>
                        {post.suggestedPriceNgn && (
                          <>
                            <span>·</span>
                            <span className="font-bold text-emerald-700">
                              ₦{post.suggestedPriceNgn.toLocaleString()}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                      {post.permalinkUrl ? (
                        <a
                          href={post.permalinkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
                        >
                          <span>View Post</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        onClick={() => handleLoadFacebookPost(post)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>Load into Form</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Form Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold font-display">
                {editingId
                  ? 'ShieldNet Hub Admin — Edit Property Listing'
                  : 'ShieldNet Hub Admin — Post & Monetize Property Listings'}
              </h2>
              <p className="text-[11px] text-slate-400">
                Create, edit, publish, sponsor, and place verified estate listings with photos, videos, pricing, and SEO-friendly descriptions.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                aria-label="Close publisher"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
              {formError}
            </div>
          )}

          {/* Section 1: Core Property Info & Pricing */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Property / Media Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Velvet Villa 5-Bedroom Contemporary Smart Duplex"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Listing Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as AdminMediaListing['category'])}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-sky-500 focus:outline-none"
              >
                <option value="HOUSE">Finished House / Duplex</option>
                <option value="LAND">Verified Land / Plot</option>
                <option value="COMMERCIAL">Commercial &amp; Investment</option>
                <option value="ESTATE_SHOWCASE">Estate Showcase / Media</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Price (₦ Naira) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={priceNgn}
                onChange={(e) => setPriceNgn(e.target.value)}
                placeholder="e.g. 14000000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
              <span className="text-[11px] text-sky-600 font-semibold mt-1 block">
                Formatted: ₦{(Number(priceNgn) || 0).toLocaleString()}
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Size / Area (sqm)
              </label>
              <input
                type="number"
                min={0}
                value={sizeSqm}
                onChange={(e) => setSizeSqm(e.target.value)}
                placeholder="e.g. 500"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Availability Badge
              </label>
              <input
                type="text"
                value={availabilityLabel}
                onChange={(e) => setAvailabilityLabel(e.target.value)}
                placeholder="e.g. Available Now, Selling Fast, Ready to Move In"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                City *
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Abuja or Lagos"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                District / Corridor *
              </label>
              <input
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g. Apo Gude, Maitama, Kyami, Lekki"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Street / Plot Address (Optional)
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Sector B Boulevard, Apo Gude"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Title Document
              </label>
              <input
                type="text"
                value={titleType}
                onChange={(e) => setTitleType(e.target.value)}
                placeholder="e.g. Certificate of Occupancy (C of O)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Payment Plan / Spread Info
              </label>
              <input
                type="text"
                value={paymentPlanText}
                onChange={(e) => setPaymentPlanText(e.target.value)}
                placeholder="e.g. Outright (-5%) · 6, 12, 18 & 24-Month Spread"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Developer / Seller Name
              </label>
              <input
                type="text"
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                placeholder="e.g. Atasun Group"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Link to Estate (Optional)
              </label>
              <select
                value={linkedEstateId}
                onChange={(e) => setLinkedEstateId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-sky-500 focus:outline-none"
              >
                <option value="">Independent / Standalone Listing</option>
                {estates.map((est) => (
                  <option key={est.id} value={est.id}>
                    {est.name} ({est.district})
                  </option>
                ))}
              </select>
            </div>

            {category === 'HOUSE' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Bedrooms</label>
                  <input
                    type="number"
                    min={0}
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Bathrooms</label>
                  <input
                    type="number"
                    min={0}
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Parking Bays</label>
                  <input
                    type="number"
                    min={0}
                    value={parkingBays}
                    onChange={(e) => setParkingBays(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
              </>
            )}
          </div>

          {/* Section 2: Description & Highlights */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Full Property Description *
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe architectural finishes, neighborhood infrastructure, title security, and buyer benefits..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Key Features &amp; Highlights (One per line)
              </label>
              <textarea
                rows={4}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                placeholder={`Perfected Certificate of Occupancy (C of O)\nExtended 18 & 24-month payment spread available\nDual paved road network & solar street lighting`}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Section 3: Images & Videos Upload Dropzones */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Images Upload Card */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <ImageIcon className="w-4 h-4 text-sky-600" />
                  <span>Upload Property Images ({images.length})</span>
                </div>
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{uploadingImages ? 'Processing...' : 'Select Photos'}</span>
                </button>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => handleImageUpload(e.target.files)}
                  className="hidden"
                />
              </div>

              <div
                onClick={() => imageInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-sky-400 rounded-xl p-5 text-center cursor-pointer transition-colors bg-white"
              >
                <ImageIcon className="w-7 h-7 text-sky-500 mx-auto mb-1.5" />
                <p className="text-xs font-semibold text-slate-700">
                  Click to upload JPG, PNG or WebP images (multiple supported)
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  First image is used as the primary card &amp; hero cover.
                </p>
              </div>

              {/* Optional Image URL Paste */}
              <div className="flex gap-2">
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="Or paste an image URL (https://...)"
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Add URL</span>
                </button>
              </div>

              {images.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                  {images.map((img, idx) => (
                    <div
                      key={img.id}
                      className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-[4/3] group"
                    >
                      <img src={img.src} alt={img.name} className="w-full h-full object-cover" />
                      {idx === 0 && (
                        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-sky-600 text-white text-[10px] font-bold flex items-center gap-1">
                          <Star className="w-2.5 h-2.5 fill-current" />
                          Cover
                        </span>
                      )}
                      <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between gap-1">
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => makeCoverImage(idx)}
                            className="px-1.5 py-0.5 rounded bg-slate-900/85 hover:bg-sky-600 text-white text-[10px] font-semibold cursor-pointer"
                          >
                            Set Cover
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setImages((prev) => prev.filter((item) => item.id !== img.id))}
                          className="ml-auto p-1 rounded bg-rose-600/90 hover:bg-rose-500 text-white cursor-pointer"
                          title="Remove image"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Videos Link-First Card (Zero Storage) */}
            <div className="p-4 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Video className="w-4 h-4 text-emerald-600" />
                  <span>Property Video Links ({videos.length})</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Zero Storage
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{uploadingVideos ? 'Uploading...' : 'Optional Upload'}</span>
                </button>
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  multiple
                  onChange={(e) => handleVideoUpload(e.target.files)}
                  className="hidden"
                />
              </div>

              {/* Primary Video Link Paste Box */}
              <div className="rounded-xl bg-white border border-emerald-200 p-3.5 space-y-2">
                <p className="text-[11px] font-semibold text-slate-700">
                  Paste any link from <strong>YouTube, Shorts, TikTok, Instagram Reels, Facebook Video, Vimeo</strong> or direct <strong>MP4</strong>. It plays inline and saves your server storage!
                </p>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddVideoUrl();
                      }
                    }}
                    placeholder="https://youtube.com/... or TikTok / Instagram / Facebook / MP4 link"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddVideoUrl}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Fetch Link</span>
                  </button>
                </div>
              </div>

              {videos.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  {videos.map((vid) => (
                    <div
                      key={vid.id}
                      className="rounded-xl overflow-hidden border border-slate-200 bg-slate-950 p-2 space-y-1.5"
                    >
                      <div className="w-full h-44 rounded-lg overflow-hidden bg-black">
                        <SmartVideoPlayer
                          src={vid.src}
                          title={vid.name}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-300 px-1 gap-2">
                        <span className="truncate font-medium">
                          {vid.name}
                          {!vid.blobKey ? ' · External Stream' : ' · Local Upload'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setVideos((prev) => prev.filter((item) => item.id !== vid.id))}
                          className="text-rose-400 hover:text-rose-300 font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Section 4: Choose Website Locations Where It Should Appear */}
          <div className="p-5 rounded-2xl border border-sky-200 bg-sky-50/70 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <MapPin className="w-4 h-4 text-sky-600" />
                  <span>Choose Location(s) Where This Should Appear *</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Select one or multiple sections across ShieldNet Hub where this property, its photos, and videos will appear immediately.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPlacementLocations(PLACEMENT_LOCATION_OPTIONS.map((opt) => opt.id))
                  }
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:border-sky-400 text-[11px] font-bold text-slate-700 cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setPlacementLocations([])}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:border-rose-400 text-[11px] font-bold text-slate-700 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {PLACEMENT_LOCATION_OPTIONS.map((loc) => {
                const selected = placementLocations.includes(loc.id);
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => toggleLocation(loc.id)}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                      selected
                        ? 'bg-slate-900 text-white border-sky-500 shadow-sm'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-sky-400'
                    }`}
                  >
                    <div
                      className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                        selected
                          ? 'bg-sky-500 border-sky-400 text-white'
                          : 'border-slate-300 bg-slate-50'
                      }`}
                    >
                      {selected && <CheckCircle2 className="w-3 h-3" />}
                    </div>
                    <div>
                      <div className="text-xs font-bold leading-snug">{loc.label}</div>
                      <div
                        className={`text-[11px] mt-0.5 leading-snug ${
                          selected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {loc.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Monetization & Promotion Tier */}
          <div className="rounded-xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 to-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                  Monetization &amp; Promotion Tier
                </h4>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Assign a revenue/sponsorship level to prioritize visibility and drive faster buyer enquiries.
                </p>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                Revenue Ready
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {(
                [
                  {
                    id: 'STANDARD',
                    label: 'Standard',
                    note: 'Regular marketplace indexing',
                  },
                  {
                    id: 'FEATURED',
                    label: 'Featured',
                    note: 'Highlighted badge & boosted rank',
                  },
                  {
                    id: 'SPONSORED_TOP',
                    label: 'Sponsored Top',
                    note: 'Pinned priority slot for buyers',
                  },
                  {
                    id: 'HERO_TAKEOVER',
                    label: 'Hero Takeover',
                    note: 'Top homepage banner placement',
                  },
                ] as const
              ).map((tier) => {
                const active = monetizationTier === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setMonetizationTier(tier.id)}
                    className={`text-left rounded-lg border px-3 py-2.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-amber-300'
                    }`}
                  >
                    <div className="text-xs font-bold">{tier.label}</div>
                    <div className={`text-[10px] mt-0.5 ${active ? 'text-amber-300' : 'text-slate-500'}`}>
                      {tier.note}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit & Visibility Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-200">
            <label className="inline-flex items-center gap-2.5 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 rounded accent-sky-600"
              />
              <span>Publish immediately (visible on selected website sections)</span>
            </label>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Reset Form
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-md inline-flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{editingId ? 'Save Changes & Update Placements' : 'Upload & Publish Listing'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Published Listings Manager */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 font-display flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-600" />
              <span>ShieldNet Hub Live Listings ({adminMediaListings.length})</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              Search, edit pricing/descriptions, toggle visibility, or manage sponsored tiers.
            </p>
          </div>
          <input
            type="search"
            value={listingSearch}
            onChange={(e) => setListingSearch(e.target.value)}
            placeholder="Search listings by title or location..."
            className="w-full sm:w-64 px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div className="p-5">
          {adminMediaListings.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-slate-200 rounded-xl text-xs text-slate-500">
              No custom admin listings yet. Use the form above to post verified properties, photos, videos, and sponsored placements.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {adminMediaListings
                .filter((item) => {
                  const q = listingSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    item.title.toLowerCase().includes(q) ||
                    item.district.toLowerCase().includes(q) ||
                    item.city.toLowerCase().includes(q) ||
                    item.sellerName.toLowerCase().includes(q)
                  );
                })
                .map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex gap-3.5">
                    <div className="w-24 h-20 rounded-lg bg-slate-900 overflow-hidden shrink-0 border border-slate-200">
                      {item.images[0] ? (
                        <img
                          src={item.images[0].src}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : item.videos[0] ? (
                        (() => {
                          const parsed = parseVideoEmbed(item.videos[0].src);
                          if (parsed?.thumbnailUrl) {
                            return (
                              <img
                                src={parsed.thumbnailUrl}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                            );
                          }
                          if (parsed?.kind === 'video') {
                            return (
                              <video src={parsed.safeUrl} className="w-full h-full object-cover" muted />
                            );
                          }
                          return (
                            <div className="w-full h-full flex flex-col items-center justify-center text-emerald-400 gap-1">
                              <Video className="w-5 h-5" />
                              <span className="text-[9px] font-bold uppercase">{parsed?.platformLabel || 'Video'}</span>
                            </div>
                          );
                        })()
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-sky-400">
                          <Building2 className="w-6 h-6" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-100 text-sky-800">
                            {item.category.replace('_', ' ')}
                          </span>
                          {item.monetizationTier && item.monetizationTier !== 'STANDARD' && (
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                                item.monetizationTier === 'HERO_TAKEOVER'
                                  ? 'bg-amber-500 text-white border-amber-600'
                                  : item.monetizationTier === 'SPONSORED_TOP'
                                  ? 'bg-indigo-600 text-white border-indigo-700'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {item.monetizationTier.replace('_', ' ')}
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                            item.isPublished
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {item.isPublished ? 'Live' : 'Hidden'}
                        </span>
                      </div>
                      <h4 className="text-xs font-extrabold text-slate-900 truncate">{item.title}</h4>
                      <div className="text-xs font-bold text-sky-700 tabular-nums">
                        ₦{item.priceNgn.toLocaleString()} · {item.district}, {item.city}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.images.length} photo(s) · {item.videos.length} video(s)
                      </div>
                    </div>
                  </div>

                  {/* Placement Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {item.placementLocations.map((locId) => {
                      const opt = PLACEMENT_LOCATION_OPTIONS.find((o) => o.id === locId);
                      return (
                        <span
                          key={locId}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-900 text-sky-300"
                        >
                          {opt?.label || locId}
                        </span>
                      );
                    })}
                  </div>

                  {/* One-Click Social Share Bar */}
                  {(() => {
                    const share = buildListingSharePackage(item);
                    return (
                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 inline-flex items-center gap-1 mr-1">
                          <Share2 className="w-3 h-3" />
                          <span>Share:</span>
                        </span>
                        <a
                          href={share.whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold"
                        >
                          WhatsApp
                        </a>
                        <a
                          href={share.facebookHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold"
                        >
                          Facebook
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopySocialCaption(item, 'Instagram')}
                          className="px-2.5 py-1 rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-2.5 h-2.5" />
                          <span>Instagram</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopySocialCaption(item, 'TikTok')}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-700 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-2.5 h-2.5" />
                          <span>TikTok</span>
                        </button>
                      </div>
                    );
                  })()}

                  {/* Actions */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => toggleAdminMediaListingStatus(item.id)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {item.isPublished ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Hide</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Publish</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleLoadForEdit(item)}
                        className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAdminMediaListing(item.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
