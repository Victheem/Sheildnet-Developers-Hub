import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { usePlatform } from '../../context/PlatformContext';
import {
  Search,
  MapPin,
  ShieldCheck,
  Bookmark,
  ArrowRight,
  SlidersHorizontal,
  X,
  CheckCircle2,
  Calendar,
  Building2,
  Home,
  Landmark,
  FileCheck2,
  Calculator,
  Phone,
  Mail,
  User,
  Trash2,
  Send,
  ArrowUpRight,
} from 'lucide-react';

import heroMarketVillasImg from '../../assets/images/market_hero_abuja_villas_1797096942655.jpg';
import maitamaDuplexImg from '../../assets/images/market_house_maitama_duplex_1797096943755.jpg';
import servicedLandImg from '../../assets/images/market_land_serviced_plots_1797096943405.jpg';
import smartTerracesImg from '../../assets/images/market_property_smart_terraces_1797096943532.jpg';
import velvetDetachedImg from '../../assets/images/velvet_flyer_detached_500_1796905202096.jpg';
import velvetSemiDetImg from '../../assets/images/velvet_flyer_semidet_350_1796905197529.jpg';
import velvetTerraceImg from '../../assets/images/velvet_flyer_terrace_250_1796905200372.jpg';
import commercialPlazaImg from '../../assets/images/prototype_commercial_plaza_1796882050313.jpg';
const LOVE_GATE_PROTO_180_IMG = '/assets/aistudio/diedie1_cd052190.jpeg';
const LOVE_GATE_PROTO_250_IMG = '/assets/aistudio/diedie2_f76a2177.jpeg';
const LOVE_GATE_PROTO_450_PENTHOUSE_IMG = '/assets/aistudio/diedie3_8caf312a.jpeg';
const LOVE_GATE_PROTO_450_BUNGALOW_IMG = '/assets/aistudio/diedie4_92157534.jpeg';
const LOVE_GATE_PROTO_500_IMG = '/assets/aistudio/diedie5_91b89769.jpeg';

export type MarketAssetCategory = 'ALL' | 'LAND' | 'HOUSE' | 'COMMERCIAL';

interface VerifiedMarketListing {
  id: string;
  title: string;
  category: Exclude<MarketAssetCategory, 'ALL'>;
  categoryLabel: string;
  city: string;
  district: string;
  priceNgn: number;
  sizeSqm: number;
  bedrooms?: number;
  bathrooms?: number;
  parkingBays?: number;
  titleType: string;
  registryRef: string;
  sellerName: string;
  estateId?: string;
  availabilityLabel: string;
  paymentPlanAvailable: boolean;
  featured?: boolean;
  image: string;
  extraImages?: string[];
  videos?: Array<{ id: string; name: string; src: string }>;
  summary: string;
  highlights: string[];
}

const VERIFIED_MARKET_LISTINGS: VerifiedMarketListing[] = [
  {
    id: 'mkt-vv-500-land',
    title: 'Velvet Villa 500 sqm Fully Detached Plot',
    category: 'LAND',
    categoryLabel: 'Verified Land',
    city: 'Abuja',
    district: 'Apo Gude',
    priceNgn: 14000000,
    sizeSqm: 500,
    titleType: 'Certificate of Occupancy (C of O)',
    registryRef: 'FCDA/COFO/APO/VV-500-2026',
    sellerName: 'Atasun Group',
    estateId: 'estate-velvet-villa',
    availabilityLabel: 'Instant Allocation',
    paymentPlanAvailable: true,
    featured: true,
    image: velvetDetachedImg,
    summary:
      'Prime 500 sqm serviced building plot inside Velvet Villa Estate by Atasun Group with verified Certificate of Occupancy (C of O). Approved for a 5-bedroom fully detached duplex with BQ, dual paved road access, and 24/7 gated security.',
    highlights: [
      'Verified FCDA Certificate of Occupancy (C of O) & AGIS survey coordinates',
      'Asphalted internal boulevards, concrete drainage & solar lighting',
      'Flexible initial deposit with extended 12, 18 & 24-month spread plans',
      'Backed by Atasun Group corporate title perfection guarantee',
    ],
  },
  {
    id: 'mkt-maitama-5bed',
    title: '5-Bedroom Detached Smart Villa with BQ',
    category: 'HOUSE',
    categoryLabel: 'Finished House',
    city: 'Abuja',
    district: 'Maitama Extension',
    priceNgn: 185000000,
    sizeSqm: 620,
    bedrooms: 5,
    bathrooms: 6,
    parkingBays: 5,
    titleType: 'Certificate of Occupancy (C of O)',
    registryRef: 'FCDA/COFO/MTM-8821',
    sellerName: 'Atasun Group Private Collection',
    availabilityLabel: 'Ready to Move In',
    paymentPlanAvailable: true,
    featured: true,
    image: maitamaDuplexImg,
    summary:
      'Turnkey 5-bedroom contemporary detached residence featuring floor-to-ceiling glazing, home automation, fitted Italian kitchen, landscaped garden, and independent gatehouse.',
    highlights: [
      'Verified C of O cleared at AGIS with zero encumbrances',
      'Smart lighting, CCTV security perimeter & solar inverter readiness',
      'Double-volume living room, rooftop terrace & fitted wet/dry kitchen',
      'Private interlocking compound accommodating up to 5 SUVs',
    ],
  },
  {
    id: 'mkt-lg-500-duplex',
    title: 'Love Gate Estate 500 sqm — 4 Bedroom Fully Detached Duplex + Detached BQ',
    category: 'LAND',
    categoryLabel: 'Verified Estate Prototype',
    city: 'Abuja',
    district: 'Dei-Dei (Dantata Bridge)',
    priceNgn: 5000000,
    sizeSqm: 500,
    bedrooms: 4,
    titleType: 'FCDA R of O',
    registryRef: 'FCDA/ROFO/DEI-DEI-LG500',
    sellerName: 'Gallant Grace Properties Limited',
    estateId: 'estate-love-gate',
    availabilityLabel: 'Now Selling',
    paymentPlanAvailable: true,
    featured: true,
    image: LOVE_GATE_PROTO_500_IMG,
    summary:
      'Official 500 sqm allocation at Love Gate Estate, located Behind Tipper Garage, After Grace City Estate, Dantata Bridge Dei-Dei, Abuja. Prototype approved for a 4 Bedroom Fully Detached Duplex + Detached BQ with FCDA R of O and Flexible Payment Plan.',
    highlights: [
      'Gallant Grace Properties Limited (RC: 7651567) — ...Hub of Trust and Comfort',
      'FCDA R of O title document verified',
      'Flexible Payment Plan available',
      'Behind Tipper Garage, After Grace City Estate, Dantata Bridge Dei-Dei, Abuja',
    ],
  },
  {
    id: 'mkt-lg-450-penthouse',
    title: 'Love Gate Estate 450 sqm — 3 Bedroom Fully Detached Penthouse + BQ',
    category: 'LAND',
    categoryLabel: 'Verified Estate Prototype',
    city: 'Abuja',
    district: 'Dei-Dei (Dantata Bridge)',
    priceNgn: 4500000,
    sizeSqm: 450,
    bedrooms: 3,
    titleType: 'FCDA R of O',
    registryRef: 'FCDA/ROFO/DEI-DEI-LG450P',
    sellerName: 'Gallant Grace Properties Limited',
    estateId: 'estate-love-gate',
    availabilityLabel: 'Now Selling',
    paymentPlanAvailable: true,
    image: LOVE_GATE_PROTO_450_PENTHOUSE_IMG,
    summary:
      'Official 450 sqm allocation at Love Gate Estate approved for a 3 Bedroom Fully Detached Penthouse + BQ. Backed by FCDA R of O with a Flexible Payment Plan.',
    highlights: [
      'Gallant Grace Properties Limited (RC: 7651567)',
      'FCDA R of O title document',
      'Flexible Payment Plan available',
      'Behind Tipper Garage, After Grace City Estate, Dantata Bridge Dei-Dei, Abuja',
    ],
  },
  {
    id: 'mkt-lg-450-bungalow',
    title: 'Love Gate Estate 450 sqm — 3 Bedroom Fully Detached Bungalow + BQ',
    category: 'LAND',
    categoryLabel: 'Verified Estate Prototype',
    city: 'Abuja',
    district: 'Dei-Dei (Dantata Bridge)',
    priceNgn: 4500000,
    sizeSqm: 450,
    bedrooms: 3,
    titleType: 'FCDA R of O',
    registryRef: 'FCDA/ROFO/DEI-DEI-LG450B',
    sellerName: 'Gallant Grace Properties Limited',
    estateId: 'estate-love-gate',
    availabilityLabel: 'Now Selling',
    paymentPlanAvailable: true,
    image: LOVE_GATE_PROTO_450_BUNGALOW_IMG,
    summary:
      'Official 450 sqm allocation at Love Gate Estate approved for a 3 Bedroom Fully Detached Bungalow + BQ. Backed by FCDA R of O with a Flexible Payment Plan.',
    highlights: [
      'Gallant Grace Properties Limited (RC: 7651567)',
      'FCDA R of O title document',
      'Flexible Payment Plan available',
      'Behind Tipper Garage, After Grace City Estate, Dantata Bridge Dei-Dei, Abuja',
    ],
  },
  {
    id: 'mkt-kyami-land',
    title: '600 sqm Serviced Boulevard Plot — Airport Corridor',
    category: 'LAND',
    categoryLabel: 'Verified Land',
    city: 'Abuja',
    district: 'Kyami (Airport Road)',
    priceNgn: 11500000,
    sizeSqm: 600,
    titleType: 'FCDA R of O & Survey Beaconed',
    registryRef: 'AGIS/KYM/2026-119',
    sellerName: 'Atasun Group',
    availabilityLabel: 'Fast Selling',
    paymentPlanAvailable: true,
    image: servicedLandImg,
    summary:
      'Dry, level, beaconed 600 sqm residential plot along the high-growth Kyami Airport Road corridor with paved estate roads, perimeter fence, and rapid capital appreciation.',
    highlights: [
      '12 minutes to Nnamdi Azikiwe International Airport & Centenary City',
      'Physical beacons planted and ready for immediate site inspection',
      'Ideal for luxury family residence or medium-term land banking',
      'Deed of Assignment & Survey Plan issued upon 50% milestone',
    ],
  },
  {
    id: 'mkt-vv-350-land',
    title: 'Velvet Villa 350 sqm Semi-Detached Plot',
    category: 'LAND',
    categoryLabel: 'Verified Land',
    city: 'Abuja',
    district: 'Apo Gude',
    priceNgn: 9800000,
    sizeSqm: 350,
    titleType: 'Certificate of Occupancy (C of O)',
    registryRef: 'FCDA/COFO/APO/VV-350-2026',
    sellerName: 'Atasun Group',
    estateId: 'estate-velvet-villa',
    availabilityLabel: 'Available Now',
    paymentPlanAvailable: true,
    image: velvetSemiDetImg,
    summary:
      'Approved 350 sqm plot at Velvet Villa Apo Gude with perfected Certificate of Occupancy (C of O), earmarked for a contemporary 4-bedroom semi-detached duplex with dedicated 3-car forecourt and green setback.',
    highlights: [
      'Official Atasun Group approved price — zero hidden agency markup',
      'Flexible initial deposit with extended 12, 18 & 24-month spread options',
      'Direct access to estate shopping plaza, crèche & sports courts',
      'Verifiable C of O documentation inside ShieldNet Document Vault',
    ],
  },
  {
    id: 'mkt-vv-250-land',
    title: 'Velvet Villa 250 sqm Terrace Duplex Plot',
    category: 'LAND',
    categoryLabel: 'Verified Land',
    city: 'Abuja',
    district: 'Apo Gude',
    priceNgn: 7000000,
    sizeSqm: 250,
    titleType: 'Certificate of Occupancy (C of O)',
    registryRef: 'FCDA/COFO/APO/VV-250-2026',
    sellerName: 'Atasun Group',
    estateId: 'estate-velvet-villa',
    availabilityLabel: 'Entry Investment',
    paymentPlanAvailable: true,
    image: velvetTerraceImg,
    summary:
      'Accessible entry into Apo Gude’s premier gated community backed by a verified Certificate of Occupancy (C of O). 250 sqm building plot approved for a 3-bedroom modern terrace duplex with full estate infrastructure.',
    highlights: [
      'Start with ₦2,100,000 deposit and spread balance over 12, 18, or 24 months',
      'High-demand rental and resale tier for young Abuja families',
      'Verified FCDA C of O & perimeter security wall complete',
      'Instant digital Property Passport generated upon payment verification',
    ],
  },
  {
    id: 'mkt-apo-commercial',
    title: '800 sqm Mixed-Use Commercial & Retail Corner Plot',
    category: 'COMMERCIAL',
    categoryLabel: 'Commercial & Investment',
    city: 'Abuja',
    district: 'Apo / Kugbo Corridor',
    priceNgn: 48000000,
    sizeSqm: 800,
    parkingBays: 16,
    titleType: 'Commercial C of O (Verified)',
    registryRef: 'FCDA/COM/KGB-7704',
    sellerName: 'Atasun Group Commercial Desk',
    availabilityLabel: 'Prime Corner Piece',
    paymentPlanAvailable: true,
    image: commercialPlazaImg,
    summary:
      'Strategic 800 sqm commercial corner lot zoned for a 3-storey neighborhood retail mall, medical plaza, or corporate office hub serving 1,200+ surrounding households.',
    highlights: [
      'Dual-road commercial frontage with high daily vehicular visibility',
      'Approved commercial zoning with dedicated customer parking bay setback',
      'Strong commercial lease demand from banks, pharmacies & supermarkets',
      'Complete AGIS commercial search report ready for legal inspection',
    ],
  },
  {
    id: 'mkt-lg-250-terrace',
    title: 'Love Gate Estate 250 sqm — 4 Bedroom Terrace Duplex',
    category: 'LAND',
    categoryLabel: 'Verified Estate Prototype',
    city: 'Abuja',
    district: 'Dei-Dei (Dantata Bridge)',
    priceNgn: 3000000,
    sizeSqm: 250,
    bedrooms: 4,
    titleType: 'FCDA R of O',
    registryRef: 'FCDA/ROFO/DEI-DEI-LG250',
    sellerName: 'Gallant Grace Properties Limited',
    estateId: 'estate-love-gate',
    availabilityLabel: 'Now Selling',
    paymentPlanAvailable: true,
    image: LOVE_GATE_PROTO_250_IMG,
    summary:
      'Official 250 sqm allocation at Love Gate Estate approved for a 4 Bedroom Terrace Duplex. Backed by FCDA R of O with a Flexible Payment Plan.',
    highlights: [
      'Gallant Grace Properties Limited (RC: 7651567)',
      'FCDA R of O title document',
      'Flexible Payment Plan available',
      'Behind Tipper Garage, After Grace City Estate, Dantata Bridge Dei-Dei, Abuja',
    ],
  },
  {
    id: 'mkt-lg-180-terrace',
    title: 'Love Gate Estate 180 sqm — 2 Bedroom Terrace Duplex + Attached BQ',
    category: 'LAND',
    categoryLabel: 'Verified Estate Prototype',
    city: 'Abuja',
    district: 'Dei-Dei (Dantata Bridge)',
    priceNgn: 2500000,
    sizeSqm: 180,
    bedrooms: 2,
    titleType: 'FCDA R of O',
    registryRef: 'FCDA/ROFO/DEI-DEI-LG180',
    sellerName: 'Gallant Grace Properties Limited',
    estateId: 'estate-love-gate',
    availabilityLabel: 'Now Selling',
    paymentPlanAvailable: true,
    image: LOVE_GATE_PROTO_180_IMG,
    summary:
      'Official 180 sqm allocation at Love Gate Estate approved for a 2 Bedroom Terrace Duplex + Attached BQ. Backed by FCDA R of O with a Flexible Payment Plan.',
    highlights: [
      'Gallant Grace Properties Limited (RC: 7651567)',
      'FCDA R of O title document',
      'Flexible Payment Plan available',
      'Behind Tipper Garage, After Grace City Estate, Dantata Bridge Dei-Dei, Abuja',
    ],
  },
  {
    id: 'mkt-kaba-landbank',
    title: '1,000 sqm Land-Banking Investment Acre Parcel',
    category: 'COMMERCIAL',
    categoryLabel: 'Commercial & Investment',
    city: 'Abuja',
    district: 'Kubwa Expressway (Kaba)',
    priceNgn: 18500000,
    sizeSqm: 1000,
    titleType: 'FCDA Allocation & Registered Survey',
    registryRef: 'AGIS/KBA/INV-2026',
    sellerName: 'Atasun Group',
    availabilityLabel: 'Investor Special',
    paymentPlanAvailable: true,
    image: servicedLandImg,
    summary:
      'Expansive 1,000 sqm multi-unit investment parcel along the rapidly expanding Kubwa Expressway (Kaba) growth axis — ideal for mini-estate development or 3-year land banking.',
    highlights: [
      'High-appreciation suburban corridor with active road infrastructure',
      'Suitable for block of flats, terrace row, or corporate land bank',
      'Bulk buyer documentation & physical beacon demarcation included',
      '5% outright purchase discount available for verified investors',
    ],
  },
];

interface VerifiedMarketplacePageProps {
  onSelectEstate: (estateId: string) => void;
  onNavigate: (path: string) => void;
}

export const VerifiedMarketplacePage: React.FC<VerifiedMarketplacePageProps> = ({
  onSelectEstate,
  onNavigate,
}) => {
  const {
    submitMarketplaceEnquiry,
    scheduleViewingAppointment,
    showToast,
    adminMediaListings,
  } = usePlatform();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<MarketAssetCategory>('ALL');
  const [cityFilter, setCityFilter] = useState<'ALL' | 'Abuja' | 'Lagos'>('ALL');
  const [budgetFilter, setBudgetFilter] = useState<'ALL' | 'UNDER_15M' | '15M_60M' | 'ABOVE_60M'>('ALL');
  const [sortBy, setSortBy] = useState<'FEATURED' | 'PRICE_ASC' | 'PRICE_DESC' | 'SIZE_DESC'>('FEATURED');

  // Shortlist (Cart/Compare) Drawer State
  const [shortlistIds, setShortlistIds] = useState<string[]>([]);
  const [shortlistOpen, setShortlistOpen] = useState(false);
  const [bulkName, setBulkName] = useState('');
  const [bulkPhone, setBulkPhone] = useState('');
  const [bulkEmail, setBulkEmail] = useState('');
  const [bulkSubmittedRef, setBulkSubmittedRef] = useState<string | null>(null);

  // Selected Property Detail & Buy/Inspect Modal State
  const [activeListing, setActiveListing] = useState<VerifiedMarketListing | null>(null);
  const [detailTab, setDetailTab] = useState<'RESERVE' | 'INSPECT'>('RESERVE');
  const [paymentPlanMonths, setPaymentPlanMonths] = useState<0 | 6 | 12 | 18 | 24>(0);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [inspectDate, setInspectDate] = useState('2026-12-20');
  const [buyerNotes, setBuyerNotes] = useState('');
  const [orderConfirmation, setOrderConfirmation] = useState<{
    ref: string;
    type: 'RESERVE' | 'INSPECT';
    listingTitle: string;
    totalPayable: number;
  } | null>(null);

  // List Your Verified Property Modal State
  const [listPropertyOpen, setListPropertyOpen] = useState(false);
  const [sellerFullName, setSellerFullName] = useState('');
  const [sellerPhone, setSellerPhone] = useState('');
  const [sellerEmail, setSellerEmail] = useState('');
  const [sellerPropType, setSellerPropType] = useState('Verified Land');
  const [sellerLocation, setSellerLocation] = useState('');
  const [sellerTitleDoc, setSellerTitleDoc] = useState('FCDA R of O / C of O');

  // Image error fallback tracking
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [modalGalleryIdx, setModalGalleryIdx] = useState<number>(0);

  const allMarketListings = useMemo(() => {
    const adminMarketItems: VerifiedMarketListing[] = adminMediaListings
      .filter((item) => item.isPublished && item.placementLocations.includes('PROPERTY_MARKET'))
      .map((item) => ({
        id: item.id,
        title: item.title,
        category:
          item.category === 'ESTATE_SHOWCASE' ? 'HOUSE' : item.category,
        categoryLabel:
          item.category === 'LAND'
            ? 'Verified Land'
            : item.category === 'COMMERCIAL'
            ? 'Commercial & Investment'
            : item.category === 'ESTATE_SHOWCASE'
            ? 'Featured Showcase'
            : 'Finished House',
        city: item.city,
        district: item.district,
        priceNgn: item.priceNgn,
        sizeSqm: item.sizeSqm || 350,
        bedrooms: item.bedrooms,
        bathrooms: item.bathrooms,
        parkingBays: item.parkingBays,
        titleType: item.titleType,
        registryRef: `SHN-ADM-${item.id.slice(-6).toUpperCase()}`,
        sellerName: item.sellerName,
        estateId: item.linkedEstateId,
        availabilityLabel: item.availabilityLabel,
        paymentPlanAvailable: true,
        featured: true,
        image: item.images[0]?.src || heroMarketVillasImg,
        extraImages: item.images.map((im) => im.src),
        videos: item.videos.map((v) => ({ id: v.id, name: v.name, src: v.src })),
        summary: item.description,
        highlights: item.highlights,
      }));
    return [...adminMarketItems, ...VERIFIED_MARKET_LISTINGS];
  }, [adminMediaListings]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allMarketListings.filter((item) => {
      if (activeCategory !== 'ALL' && item.category !== activeCategory) return false;
      if (cityFilter !== 'ALL' && item.city.toLowerCase() !== cityFilter.toLowerCase()) return false;
      if (budgetFilter === 'UNDER_15M' && item.priceNgn >= 15000000) return false;
      if (budgetFilter === '15M_60M' && (item.priceNgn < 15000000 || item.priceNgn > 60000000)) {
        return false;
      }
      if (budgetFilter === 'ABOVE_60M' && item.priceNgn <= 60000000) return false;
      if (q) {
        const hay = `${item.title} ${item.district} ${item.city} ${item.sellerName} ${item.titleType} ${item.categoryLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'PRICE_ASC') return [...list].sort((a, b) => a.priceNgn - b.priceNgn);
    if (sortBy === 'PRICE_DESC') return [...list].sort((a, b) => b.priceNgn - a.priceNgn);
    if (sortBy === 'SIZE_DESC') return [...list].sort((a, b) => b.sizeSqm - a.sizeSqm);
    return list;
  }, [allMarketListings, searchQuery, activeCategory, cityFilter, budgetFilter, sortBy]);

  const shortlistedItems = useMemo(
    () => allMarketListings.filter((item) => shortlistIds.includes(item.id)),
    [allMarketListings, shortlistIds]
  );

  const shortlistTotalValue = useMemo(
    () => shortlistedItems.reduce((acc, item) => acc + item.priceNgn, 0),
    [shortlistedItems]
  );

  const toggleShortlist = (listing: VerifiedMarketListing, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setShortlistIds((prev) => {
      const exists = prev.includes(listing.id);
      if (exists) {
        showToast('info', 'Removed from Shortlist', `${listing.title} removed from your shortlist.`);
        return prev.filter((id) => id !== listing.id);
      }
      showToast('success', 'Added to Shortlist', `${listing.title} saved for comparison & inspection.`);
      return [...prev, listing.id];
    });
  };

  const openListingModal = (listing: VerifiedMarketListing, initialTab: 'RESERVE' | 'INSPECT' = 'RESERVE') => {
    setActiveListing(listing);
    setModalGalleryIdx(0);
    setDetailTab(initialTab);
    setPaymentPlanMonths(0);
    setOrderConfirmation(null);
  };

  const handleListingActionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeListing) return;

    const discount = paymentPlanMonths === 0 ? Math.round(activeListing.priceNgn * 0.05) : 0;
    const finalPayable = activeListing.priceNgn - discount;
    const refCode = `SHN-MKT-${Math.floor(100000 + Math.random() * 900000)}`;

    if (detailTab === 'RESERVE') {
      submitMarketplaceEnquiry({
        estateId: activeListing.estateId || 'estate-velvet-villa',
        fullName: buyerName,
        email: buyerEmail,
        phone: buyerPhone,
        budgetBand: `₦${finalPayable.toLocaleString()} (${
          paymentPlanMonths === 0 ? 'Outright - 5% Discount' : `${paymentPlanMonths}-Month Plan`
        })`,
        plotRefInterest: activeListing.registryRef,
        notes:
          buyerNotes ||
          `Verified Property Market purchase reservation for ${activeListing.title} (${activeListing.district}, ${activeListing.city}) · Ref ${refCode}.`,
      });
    } else {
      scheduleViewingAppointment({
        estateId: activeListing.estateId || 'estate-velvet-villa',
        leadName: buyerName,
        leadEmail: buyerEmail,
        leadPhone: buyerPhone,
        date: inspectDate,
        time: '11:00 AM',
        notes:
          buyerNotes ||
          `Physical site & title inspection request for ${activeListing.title} (${activeListing.district}, ${activeListing.city}) · Ref ${refCode}.`,
      });
    }

    setOrderConfirmation({
      ref: refCode,
      type: detailTab,
      listingTitle: activeListing.title,
      totalPayable: finalPayable,
    });
    setBuyerName('');
    setBuyerPhone('');
    setBuyerEmail('');
    setBuyerNotes('');
  };

  const handleBulkShortlistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (shortlistedItems.length === 0) return;
    const refCode = `SHN-BLK-${Math.floor(10000 + Math.random() * 90000)}`;
    submitMarketplaceEnquiry({
      estateId: shortlistedItems[0].estateId || 'estate-velvet-villa',
      fullName: bulkName,
      email: bulkEmail,
      phone: bulkPhone,
      budgetBand: `₦${shortlistTotalValue.toLocaleString()} (${shortlistedItems.length} Shortlisted Properties)`,
      plotRefInterest: shortlistedItems.map((i) => i.registryRef).join(', '),
      notes: `Shortlist bulk inspection & offer request for: ${shortlistedItems
        .map((i) => i.title)
        .join(' | ')}.`,
    });
    setBulkSubmittedRef(refCode);
    setBulkName('');
    setBulkPhone('');
    setBulkEmail('');
  };

  const handleSellerSubmission = (e: React.FormEvent) => {
    e.preventDefault();
    submitMarketplaceEnquiry({
      estateId: 'estate-velvet-villa',
      fullName: sellerFullName,
      email: sellerEmail,
      phone: sellerPhone,
      budgetBand: `Seller Verification Request · ${sellerPropType}`,
      notes: `Property listing verification request for ${sellerPropType} in ${sellerLocation} with ${sellerTitleDoc}.`,
    });
    setListPropertyOpen(false);
    setSellerFullName('');
    setSellerPhone('');
    setSellerEmail('');
    setSellerLocation('');
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setActiveCategory('ALL');
    setCityFilter('ALL');
    setBudgetFilter('ALL');
    setSortBy('FEATURED');
  };

  const categoryCounts = useMemo(
    () => ({
      ALL: VERIFIED_MARKET_LISTINGS.length,
      LAND: VERIFIED_MARKET_LISTINGS.filter((i) => i.category === 'LAND').length,
      HOUSE: VERIFIED_MARKET_LISTINGS.filter((i) => i.category === 'HOUSE').length,
      COMMERCIAL: VERIFIED_MARKET_LISTINGS.filter((i) => i.category === 'COMMERCIAL').length,
    }),
    []
  );

  // Payment calculation for active modal
  const activeDiscount =
    activeListing && paymentPlanMonths === 0 ? Math.round(activeListing.priceNgn * 0.05) : 0;
  const activeNetTotal = activeListing ? activeListing.priceNgn - activeDiscount : 0;
  const activeDeposit30 =
    paymentPlanMonths === 0 ? activeNetTotal : Math.round(activeNetTotal * 0.3);
  const activeMonthly =
    paymentPlanMonths === 0
      ? 0
      : Math.round((activeNetTotal - activeDeposit30) / paymentPlanMonths);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* 1. STOREFRONT CAMPAIGN HERO */}
      <section className="relative bg-[#081121] text-white overflow-hidden border-b border-slate-800">
        <div className="absolute inset-0">
          <img
            src={heroMarketVillasImg}
            alt="Verified luxury villas and serviced residential lands in Abuja"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070f1e] via-[#070f1e]/85 to-[#070f1e]/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070f1e] via-transparent to-[#070f1e]/35" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 pt-12 pb-14 lg:pt-16 lg:pb-16">
          <div className="max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-sky-300 tracking-wide">
              <span>ShieldNet Property Market</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span>AGIS &amp; State Registry Cleared</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span>Abuja FCT</span>
            </div>

            <h1
              className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display tracking-tight leading-[1.12] text-white"
              style={{ textWrap: 'balance' }}
            >
              Verified Lands, Completed Houses &amp; Prime Investment Properties
            </h1>

            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
              Every listing on ShieldNet Property Market undergoes legal title search, physical beacon verification, and approved pricing confirmation before publication — buy directly with full confidence.
            </p>
          </div>

          {/* Integrated Storefront Search & Quick Filter Bar */}
          <div className="mt-8 bg-white rounded-2xl p-3 sm:p-4 shadow-xl border border-slate-200 text-slate-900">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search district, estate, developer or title (e.g. Apo Gude, Maitama, C of O)..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="md:col-span-2">
                <select
                  aria-label="Filter by city"
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value as 'ALL' | 'Abuja' | 'Lagos')}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
                >
                  <option value="ALL">All Cities</option>
                  <option value="Abuja">Abuja FCT</option>
                  <option value="Lagos">Lagos State</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <select
                  aria-label="Filter by budget"
                  value={budgetFilter}
                  onChange={(e) =>
                    setBudgetFilter(
                      e.target.value as 'ALL' | 'UNDER_15M' | '15M_60M' | 'ABOVE_60M'
                    )
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
                >
                  <option value="ALL">Any Budget</option>
                  <option value="UNDER_15M">Under ₦15,000,000</option>
                  <option value="15M_60M">₦15M – ₦60,000,000</option>
                  <option value="ABOVE_60M">Above ₦60,000,000</option>
                </select>
              </div>

              <div className="md:col-span-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('verified-market-catalog');
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  Browse ({filteredListings.length})
                </button>
              </div>
            </div>
          </div>

          {/* Unboxed Quantitative Trust Metrics Row */}
          <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-2 lg:grid-cols-4 gap-6 text-left">
            <div>
              <div className="text-xl sm:text-2xl font-extrabold text-white tabular-nums">100%</div>
              <div className="text-xs text-slate-300 mt-0.5">Title &amp; Survey Verified Before Listing</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-extrabold text-white tabular-nums">₦7M – ₦185M</div>
              <div className="text-xs text-slate-300 mt-0.5">Verified Lands, Houses &amp; Commercial Lots</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-extrabold text-white tabular-nums">5% Off</div>
              <div className="text-xs text-slate-300 mt-0.5">Outright Settlement · Extended 18–24 Month Plans</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-extrabold text-white tabular-nums">Zero Omo-Onile</div>
              <div className="text-xs text-slate-300 mt-0.5">Direct Developer &amp; Registry-Backed Sales</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CATEGORY SEGMENTED FILTER BAR + SHORTLIST COUNTER */}
      <section
        id="verified-market-catalog"
        className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 pt-10 space-y-8 scroll-mt-24"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          {/* Interactive Category Segmented Control */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl self-start">
            {(
              [
                { key: 'ALL', label: `All Listings (${categoryCounts.ALL})` },
                { key: 'LAND', label: `Verified Lands (${categoryCounts.LAND})` },
                { key: 'HOUSE', label: `Finished Houses (${categoryCounts.HOUSE})` },
                { key: 'COMMERCIAL', label: `Commercial & Investment (${categoryCounts.COMMERCIAL})` },
              ] as { key: MarketAssetCategory; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveCategory(tab.key)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCategory === tab.key
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Sort + Saved Shortlist Drawer Trigger */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 text-xs text-slate-600">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
              <select
                aria-label="Sort listings"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
              >
                <option value="FEATURED">Sort: Featured Verified</option>
                <option value="PRICE_ASC">Price: Low to High</option>
                <option value="PRICE_DESC">Price: High to Low</option>
                <option value="SIZE_DESC">Land Area: Largest First</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setBulkSubmittedRef(null);
                setShortlistOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5 text-sky-400" />
              <span>Shortlist ({shortlistIds.length})</span>
            </button>
          </div>
        </div>

        {/* 3. FEATURED VERIFIED PROPERTY GRID (3-COL UNIFORM ASPECT RATIO) */}
        {filteredListings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <div className="text-lg font-bold text-slate-900">
              No verified properties match those filters
            </div>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Try broadening your budget range, clearing the search term, or switching back to all locations.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-5 py-2.5 bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredListings.map((item) => {
              const isSaved = shortlistIds.includes(item.id);
              return (
                <article
                  key={item.id}
                  onClick={() => openListingModal(item, 'RESERVE')}
                  className="group bg-white rounded-2xl border border-slate-200 hover:border-sky-400/80 overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer"
                >
                  <div>
                    {/* Uniform 4:3 Photography Header */}
                    <div className="relative aspect-[4/3] w-full bg-slate-900 overflow-hidden">
                      {!failedImages[item.id] ? (
                        <img
                          src={item.image}
                          alt={`${item.title} in ${item.district}, ${item.city}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-slate-900 via-[#0d1f3a] to-sky-950 flex flex-col items-center justify-center p-6 text-center text-white">
                          <Building2 className="w-10 h-10 text-sky-400 mb-2" />
                          <span className="text-sm font-bold">{item.title}</span>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent pointer-events-none" />

                      {/* Single subtle availability text tag top-left */}
                      <div className="absolute top-3.5 left-3.5 bg-[#0b1526]/85 backdrop-blur-sm text-white text-[11px] font-semibold px-2.5 py-1 rounded-md">
                        {item.availabilityLabel}
                      </div>

                      {/* Functional Shortlist Toggle top-right */}
                      <button
                        type="button"
                        aria-label={isSaved ? 'Remove from shortlist' : 'Save to shortlist'}
                        onClick={(e) => toggleShortlist(item, e)}
                        className={`absolute top-3.5 right-3.5 w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                          isSaved
                            ? 'bg-sky-600 text-white'
                            : 'bg-[#0b1526]/80 hover:bg-sky-600 text-white'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                      </button>

                      {/* Bottom Location Caption on Image */}
                      <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-xs text-white font-medium">
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                          <span className="truncate">
                            {item.district}, {item.city}
                          </span>
                        </span>
                        <span className="font-mono text-[11px] text-sky-200 shrink-0 tabular-nums">
                          {item.sizeSqm.toLocaleString()} sqm
                        </span>
                      </div>
                    </div>

                    {/* Clean Unboxed Metadata & Title */}
                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-700">
                        <span>{item.categoryLabel}</span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="text-emerald-700">{item.titleType}</span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 leading-snug group-hover:text-sky-700 transition-colors">
                        {item.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                        <span>{item.sellerName}</span>
                        {item.bedrooms ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{item.bedrooms} Beds</span>
                          </>
                        ) : null}
                        {item.bathrooms ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{item.bathrooms} Baths</span>
                          </>
                        ) : null}
                        {item.parkingBays ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{item.parkingBays} Parking</span>
                          </>
                        ) : null}
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2 pt-0.5">
                        {item.summary}
                      </p>
                    </div>
                  </div>

                  {/* Consistent Aligned Price Baseline & Primary Action */}
                  <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-slate-500">Approved Price</div>
                      <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                        ₦{item.priceNgn.toLocaleString()}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openListingModal(item, 'RESERVE');
                      }}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Inspect &amp; Buy</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* 4. VERIFICATION ASSURANCE & LIST YOUR PROPERTY BANNER */}
        <section className="pt-8">
          <div className="bg-[#0b1526] text-white rounded-2xl border border-slate-800 p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-3">
              <div className="text-xs font-semibold text-sky-300 tracking-wide">
                ShieldNet Title Verification Protocol · For Developers &amp; Verified Property Owners
              </div>
              <h2
                className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Have Verified Land, Houses or Commercial Property to Sell?
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                Submit your property documentation for AGIS / State Land Registry audit and physical beacon verification. Once cleared, your listing goes live to vetted local and diaspora buyers on ShieldNet Property Market.
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-slate-300">
                <span>01. Registry Title Search</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>02. Physical Survey Verification</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>03. Verified Buyer Matching</span>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
              <button
                type="button"
                onClick={() => setListPropertyOpen(true)}
                className="w-full py-3 px-5 bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <FileCheck2 className="w-4 h-4" />
                <span>Submit Property for Verification</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/estates')}
                className="w-full py-3 px-5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-sm font-bold rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Landmark className="w-4 h-4 text-sky-400" />
                <span>Explore Full Estates</span>
              </button>
            </div>
          </div>
        </section>
      </section>

      {/* MODAL 1: CONTIGUOUS PROPERTY DETAIL & PURCHASE / INSPECTION MODULE */}
      <AnimatePresence>
        {activeListing && (
          <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[92vh] overflow-y-auto text-slate-900"
            >
              {/* Modal Top Bar */}
              <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-sky-700">{activeListing.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{activeListing.registryRef}</span>
                  </div>
                  <h2 className="text-lg font-extrabold text-slate-900 truncate">
                    {activeListing.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleShortlist(activeListing)}
                    className={`px-3 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                      shortlistIds.includes(activeListing.id)
                        ? 'bg-sky-50 border-sky-300 text-sky-700'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${
                        shortlistIds.includes(activeListing.id) ? 'fill-current' : ''
                      }`}
                    />
                    <span>{shortlistIds.includes(activeListing.id) ? 'Shortlisted' : 'Shortlist'}</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Close property details"
                    onClick={() => setActiveListing(null)}
                    className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-7">
                {/* Left 7 Cols: Visual & Verified Dossier */}
                <div className="lg:col-span-7 space-y-5">
                  <div className="aspect-[16/10] w-full rounded-xl overflow-hidden bg-slate-900">
                    <img
                      src={
                        activeListing.extraImages && activeListing.extraImages[modalGalleryIdx]
                          ? activeListing.extraImages[modalGalleryIdx]
                          : activeListing.image
                      }
                      alt={activeListing.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {activeListing.extraImages && activeListing.extraImages.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {activeListing.extraImages.map((src, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setModalGalleryIdx(idx)}
                          className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                            modalGalleryIdx === idx ? 'border-sky-500' : 'border-transparent opacity-70'
                          }`}
                        >
                          <img src={src} alt={`${activeListing.title} ${idx + 1}`} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}

                  {activeListing.videos && activeListing.videos.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-slate-900">
                        Uploaded Property Walkthrough Video
                      </div>
                      {activeListing.videos.map((vid) => (
                        <video
                          key={vid.id}
                          src={vid.src}
                          poster={activeListing.image}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full max-h-64 rounded-xl bg-black object-contain border border-slate-200"
                        />
                      ))}
                    </div>
                  )}

                  {/* Clean Spec Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-y border-slate-200 text-xs">
                    <div>
                      <div className="text-slate-500">Location</div>
                      <div className="font-bold text-slate-900 mt-0.5">
                        {activeListing.district}, {activeListing.city}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Land / Floor Size</div>
                      <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                        {activeListing.sizeSqm.toLocaleString()} sqm
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Title Status</div>
                      <div className="font-bold text-emerald-700 mt-0.5">
                        {activeListing.titleType}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Verified Seller</div>
                      <div className="font-bold text-slate-900 mt-0.5">
                        {activeListing.sellerName}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-900">Property Overview</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{activeListing.summary}</p>
                    <ul className="space-y-2 pt-1">
                      {activeListing.highlights.map((pt) => (
                        <li key={pt} className="flex items-start gap-2 text-xs text-slate-700">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {activeListing.estateId && (
                    <div className="pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          const targetEstate = activeListing.estateId!;
                          setActiveListing(null);
                          onSelectEstate(targetEstate);
                        }}
                        className="inline-flex items-center gap-2 text-xs font-bold text-sky-700 hover:text-sky-800 cursor-pointer"
                      >
                        <Building2 className="w-4 h-4" />
                        <span>Explore Full Estate Masterplan, 3D Layout &amp; Video Walkthrough</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Right 5 Cols: Contiguous Purchase / Inspection Module */}
                <div className="lg:col-span-5 bg-slate-50 rounded-xl border border-slate-200 p-5 flex flex-col justify-between space-y-5">
                  {orderConfirmation ? (
                    <div className="py-8 text-center space-y-4">
                      <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <div className="text-xs font-mono font-bold text-emerald-700">
                          Reference: {orderConfirmation.ref}
                        </div>
                        <h3 className="text-lg font-extrabold text-slate-900">
                          {orderConfirmation.type === 'RESERVE'
                            ? 'Purchase Reservation Logged'
                            : 'Inspection Request Confirmed'}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          Our verified sales desk has received your request for{' '}
                          <strong>{orderConfirmation.listingTitle}</strong> (₦
                          {orderConfirmation.totalPayable.toLocaleString()}). A sales advisor will
                          contact you with official payment &amp; inspection details.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveListing(null)}
                        className="w-full py-2.5 bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                      >
                        Return to Property Market
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-4">
                        {/* Pricing & Payment Plan Selector */}
                        <div className="space-y-2 pb-4 border-b border-slate-200">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs text-slate-500">Approved Total</span>
                            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                              ₦{activeNetTotal.toLocaleString()}
                            </span>
                          </div>
                          {activeDiscount > 0 && (
                            <div className="text-[11px] font-semibold text-emerald-700 text-right tabular-nums">
                              Includes 5% Outright Discount (Save ₦{activeDiscount.toLocaleString()})
                            </div>
                          )}

                          <div className="pt-2">
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 mb-1.5">
                              <Calculator className="w-3.5 h-3.5 text-sky-600" />
                              <span>Payment Plan Option</span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                              {(
                                [
                                  { m: 0, label: 'Outright (-5%)' },
                                  { m: 6, label: '6 Months' },
                                  { m: 12, label: '12 Months' },
                                  { m: 18, label: '18 Months' },
                                  { m: 24, label: '24 Months' },
                                ] as { m: 0 | 6 | 12 | 18 | 24; label: string }[]
                              ).map((opt) => (
                                <button
                                  key={opt.m}
                                  type="button"
                                  onClick={() => setPaymentPlanMonths(opt.m)}
                                  className={`py-2 px-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                                    paymentPlanMonths === opt.m
                                      ? 'bg-slate-900 text-white border-slate-900'
                                      : 'bg-white text-slate-700 border-slate-200 hover:border-sky-400'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {paymentPlanMonths > 0 && (
                            <div className="pt-2 flex items-center justify-between text-xs text-slate-700 tabular-nums">
                              <span>
                                30% Deposit: <strong>₦{activeDeposit30.toLocaleString()}</strong>
                              </span>
                              <span>
                                Monthly: <strong>₦{activeMonthly.toLocaleString()}</strong>
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Reserve vs Inspect Mode Tabs */}
                        <div className="grid grid-cols-2 p-1 rounded-lg bg-slate-200/80 text-xs">
                          <button
                            type="button"
                            onClick={() => setDetailTab('RESERVE')}
                            className={`py-2 rounded-md font-bold transition-colors cursor-pointer ${
                              detailTab === 'RESERVE'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Reserve / Buy
                          </button>
                          <button
                            type="button"
                            onClick={() => setDetailTab('INSPECT')}
                            className={`py-2 rounded-md font-bold transition-colors cursor-pointer ${
                              detailTab === 'INSPECT'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Book Inspection
                          </button>
                        </div>

                        {/* Contiguous Form */}
                        <form onSubmit={handleListingActionSubmit} className="space-y-3 text-xs">
                          <div>
                            <label className="block font-semibold text-slate-700 mb-1">
                              Full Name
                            </label>
                            <div className="relative">
                              <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                              <input
                                type="text"
                                required
                                value={buyerName}
                                onChange={(e) => setBuyerName(e.target.value)}
                                placeholder="e.g. Dr. Musa Ibrahim"
                                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block font-semibold text-slate-700 mb-1">
                                Phone Number
                              </label>
                              <div className="relative">
                                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                                <input
                                  type="tel"
                                  required
                                  value={buyerPhone}
                                  onChange={(e) => setBuyerPhone(e.target.value)}
                                  placeholder="+234 80..."
                                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block font-semibold text-slate-700 mb-1">
                                Email Address
                              </label>
                              <div className="relative">
                                <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                                <input
                                  type="email"
                                  required
                                  value={buyerEmail}
                                  onChange={(e) => setBuyerEmail(e.target.value)}
                                  placeholder="you@email.com"
                                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                />
                              </div>
                            </div>
                          </div>

                          {detailTab === 'INSPECT' && (
                            <div>
                              <label className="block font-semibold text-slate-700 mb-1">
                                Preferred Inspection Date
                              </label>
                              <div className="relative">
                                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                                <input
                                  type="date"
                                  required
                                  value={inspectDate}
                                  onChange={(e) => setInspectDate(e.target.value)}
                                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                                />
                              </div>
                            </div>
                          )}

                          <div>
                            <label className="block font-semibold text-slate-700 mb-1">
                              Notes or Questions (Optional)
                            </label>
                            <textarea
                              rows={2}
                              value={buyerNotes}
                              onChange={(e) => setBuyerNotes(e.target.value)}
                              placeholder="Any specific title verification or payment questions..."
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                            />
                          </div>

                          <button
                            type="submit"
                            className="w-full py-3 bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Send className="w-4 h-4" />
                            <span>
                              {detailTab === 'RESERVE'
                                ? 'Lock Price & Request Offer Letter'
                                : 'Confirm Physical Inspection'}
                            </span>
                          </button>
                        </form>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-2 border-t border-slate-200">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          Protected by ShieldNet Hub Title Verification — no funds released without verified allocation.
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DRAWER 2: SAVED SHORTLIST / COMPARE & BULK INSPECTION */}
      <AnimatePresence>
        {shortlistOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex justify-end">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col justify-between text-slate-900"
            >
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Property Shortlist ({shortlistedItems.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Compare saved properties and book a single joint inspection.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close shortlist drawer"
                  onClick={() => setShortlistOpen(false)}
                  className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {bulkSubmittedRef ? (
                  <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                    <div className="text-xs font-mono font-bold text-emerald-700">
                      Ref: {bulkSubmittedRef}
                    </div>
                    <div className="text-sm font-bold text-slate-900">
                      Joint Inspection Request Received
                    </div>
                    <p className="text-xs text-slate-600">
                      A senior property advisor will coordinate viewing slots and title dossiers for your {shortlistedItems.length} shortlisted properties.
                    </p>
                  </div>
                ) : null}

                {shortlistedItems.length === 0 ? (
                  <div className="py-12 text-center space-y-3">
                    <Home className="w-9 h-9 text-slate-300 mx-auto" />
                    <div className="text-sm font-bold text-slate-800">Your shortlist is empty</div>
                    <p className="text-xs text-slate-500">
                      Click the bookmark icon on any verified land, house, or commercial listing to save it here.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                      {shortlistedItems.map((item) => (
                        <div
                          key={item.id}
                          className="p-3.5 flex items-center gap-3 bg-white hover:bg-slate-50 transition-colors"
                        >
                          <img
                            src={item.image}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-16 h-14 rounded-lg object-cover shrink-0 bg-slate-200"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {item.district} · {item.sizeSqm} sqm
                            </div>
                            <div className="text-xs font-extrabold text-sky-700 tabular-nums mt-0.5">
                              ₦{item.priceNgn.toLocaleString()}
                            </div>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${item.title}`}
                            onClick={() => toggleShortlist(item)}
                            className="p-2 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">Combined Portfolio Value</span>
                      <span className="text-base font-extrabold text-slate-900 tabular-nums">
                        ₦{shortlistTotalValue.toLocaleString()}
                      </span>
                    </div>

                    <form onSubmit={handleBulkShortlistSubmit} className="space-y-3 pt-2 text-xs">
                      <div className="font-bold text-slate-900">
                        Book Joint Inspection / Request Offer Pack
                      </div>
                      <input
                        type="text"
                        required
                        value={bulkName}
                        onChange={(e) => setBulkName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                      <input
                        type="tel"
                        required
                        value={bulkPhone}
                        onChange={(e) => setBulkPhone(e.target.value)}
                        placeholder="Phone number (+234...)"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                      <input
                        type="email"
                        required
                        value={bulkEmail}
                        onChange={(e) => setBulkEmail(e.target.value)}
                        placeholder="Email address"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                      <button
                        type="submit"
                        className="w-full py-3 bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                      >
                        Request Joint Inspection ({shortlistedItems.length} Properties)
                      </button>
                    </form>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 3: SUBMIT VERIFIED PROPERTY FOR SALE */}
      <AnimatePresence>
        {listPropertyOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 text-slate-900 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Submit Property for ShieldNet Verification
                  </h3>
                  <p className="text-xs text-slate-500">
                    Only title-verified lands, houses &amp; commercial assets are published.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setListPropertyOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-900 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSellerSubmission} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Owner / Developer Name
                  </label>
                  <input
                    type="text"
                    required
                    value={sellerFullName}
                    onChange={(e) => setSellerFullName(e.target.value)}
                    placeholder="Full name or company name"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                    <input
                      type="tel"
                      required
                      value={sellerPhone}
                      onChange={(e) => setSellerPhone(e.target.value)}
                      placeholder="+234..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Email</label>
                    <input
                      type="email"
                      required
                      value={sellerEmail}
                      onChange={(e) => setSellerEmail(e.target.value)}
                      placeholder="owner@company.com"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Property Category
                    </label>
                    <select
                      value={sellerPropType}
                      onChange={(e) => setSellerPropType(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      <option>Verified Land</option>
                      <option>Finished House / Duplex</option>
                      <option>Commercial / Investment Property</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Title Document Type
                    </label>
                    <input
                      type="text"
                      required
                      value={sellerTitleDoc}
                      onChange={(e) => setSellerTitleDoc(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Property District &amp; Asking Price
                  </label>
                  <input
                    type="text"
                    required
                    value={sellerLocation}
                    onChange={(e) => setSellerLocation(e.target.value)}
                    placeholder="e.g. Apo Gude, Abuja · 500 sqm · ₦14,000,000"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 bg-slate-900 hover:bg-sky-600 text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Submit for Title Audit &amp; Listing
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
