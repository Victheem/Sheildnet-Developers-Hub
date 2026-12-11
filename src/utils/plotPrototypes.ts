import { Plot } from '../types';
import terraceImg from '../assets/images/prototype_250sqm_terrace_1796882046253.jpg';
import semiDetachedImg from '../assets/images/prototype_350sqm_semidetached_1796882047904.jpg';
import detachedVillaImg from '../assets/images/prototype_500sqm_detached_villa_1796882051316.jpg';
import commercialPlazaImg from '../assets/images/prototype_commercial_plaza_1796882050313.jpg';

// Exact prototypes extracted from the official Velvet Villa Apo Gude Flyer
import velvetFlyerTerraceImg from '../assets/images/velvet_flyer_terrace_250_1796905200372.jpg';
import velvetFlyerSemiDetImg from '../assets/images/velvet_flyer_semidet_350_1796905197529.jpg';
import velvetFlyerDetachedImg from '../assets/images/velvet_flyer_detached_500_1796905202096.jpg';

export type PrototypeTierId =
  | 'PROTO_TERRACE_250'
  | 'PROTO_SEMIDET_350'
  | 'PROTO_DETACHED_500'
  | 'PROTO_COMMERCIAL';

export interface FloorScheduleSection {
  level: string;
  rooms: string[];
}

export interface PlotPrototypeSpec {
  id: PrototypeTierId;
  code: string;
  name: string;
  shortLabel: string;
  tagline: string;
  image: string;
  sizeBandLabel: string;
  buildingType: string;
  floors: string;
  bedrooms: number;
  bathrooms: number;
  parkingBays: number;
  builtUpAreaSqm: number;
  maxGroundCoveragePct: number;
  estimatedBuildCostNgn: number;
  projectedAnnualAppreciationPct: number;
  estimatedAnnualRentNgn: number;
  fcdaPlanApprovalRef: string;
  architecturalHighlights: string[];
  floorSchedule: FloorScheduleSection[];
  exteriorCompliance: string[];
}

export const VELVET_VILLA_ASSETS = {
  colouredLayout: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_10.42.43_AM__1__497b08ef.jpeg',
  officialFlyer: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_10.42.44_AM_221bf0dc.jpeg',
  aerial3DMasterplan: '/assets/aistudio/WhatsApp_Image_2026-12-10_at_10.42.43_AM_d1c59cb5.jpeg',
  prototypeWalkthroughVideo: '/assets/aistudio/WhatsApp_Video_2026-12-11_at_1.21.15_AM_864ee51b.mp4',
  flyerTerrace250: velvetFlyerTerraceImg,
  flyerSemiDet350: velvetFlyerSemiDetImg,
  flyerDetached500: velvetFlyerDetachedImg,
} as const;

export const PLOT_PROTOTYPES: Record<PrototypeTierId, PlotPrototypeSpec> = {
  PROTO_TERRACE_250: {
    id: 'PROTO_TERRACE_250',
    code: 'VV-PROTO-T250',
    name: 'Terrace Duplex Building Land (250 SQM Prototype)',
    shortLabel: 'Terrace Duplex Prototype (250 sqm)',
    tagline:
      'Signature white and slate-grey 2-storey contemporary terrace duplex with arched portico entrance, recessed glass windows, and paved frontage.',
    image: terraceImg,
    sizeBandLabel: '180 – 250 sqm Plots',
    buildingType: 'Residential Terrace Duplex (2 Storeys)',
    floors: 'Ground + First Floor',
    bedrooms: 3,
    bathrooms: 4,
    parkingBays: 2,
    builtUpAreaSqm: 175,
    maxGroundCoveragePct: 45,
    estimatedBuildCostNgn: 42000000,
    projectedAnnualAppreciationPct: 24,
    estimatedAnnualRentNgn: 6500000,
    fcdaPlanApprovalRef: 'FCDA/DEV/PROTO-T250/2026',
    architecturalHighlights: [
      'Signature Velvet Villa white stucco & cool slate-grey architectural facade',
      'All 3 bedrooms en-suite plus visitor powder room on ground floor',
      'Open-plan dining and fitted kitchen with rear service yard',
      'Pre-wired for 5kVA hybrid solar inverter & fiber-to-the-home',
    ],
    floorSchedule: [
      {
        level: 'Ground Floor (88 sqm)',
        rooms: [
          'Arched Entrance Porch, Ante-Room & Visitor WC',
          'Main Living Lounge (28 sqm)',
          'Dining Area & Modern Fitted Kitchen',
          'Laundry / Store & Rear Service Exit',
          'Paved Frontage Carport Bays',
        ],
      },
      {
        level: 'First Floor (87 sqm)',
        rooms: [
          'Master Bedroom Suite with Walk-in Closet & Balcony',
          'Bedroom 2 (En-suite)',
          'Bedroom 3 (En-suite)',
          'Compact Family Study / Upper Lobby',
        ],
      },
    ],
    exteriorCompliance: [
      'Approved Estate White & Slate-Grey Facade Palette',
      'Uniform Low Hedge / Front Perimeter Line with Street Lamp',
      'Uniform Interlocked Compound Paving & Green Verge',
    ],
  },

  PROTO_SEMIDET_350: {
    id: 'PROTO_SEMIDET_350',
    code: 'VV-PROTO-SD350',
    name: 'Semi-Detached Duplex Building Land (350 SQM Prototype)',
    shortLabel: 'Semi-Detached Duplex Prototype (350 sqm)',
    tagline:
      'Spacious 4-bedroom semi-detached smart duplex featuring twin arched porches, cantilevered glass terrace balcony, and private paved frontage.',
    image: semiDetachedImg,
    sizeBandLabel: '300 – 400 sqm Plots',
    buildingType: 'Semi-Detached Duplex + Attached BQ',
    floors: 'Ground + First Floor + Roof Parapet',
    bedrooms: 4,
    bathrooms: 5,
    parkingBays: 3,
    builtUpAreaSqm: 265,
    maxGroundCoveragePct: 45,
    estimatedBuildCostNgn: 68000000,
    projectedAnnualAppreciationPct: 27,
    estimatedAnnualRentNgn: 10500000,
    fcdaPlanApprovalRef: 'FCDA/DEV/PROTO-SD350/2026',
    architecturalHighlights: [
      'Signature twin-wing white & cool grey geometric facade with horizontal band grooves',
      '4 spacious en-suite bedrooms plus self-contained 1-room BQ',
      'Private family lounge upstairs opening onto glass-balustrade balcony',
      'Dedicated 3-car paved forecourt with trimmed ornamental hedge border',
    ],
    floorSchedule: [
      {
        level: 'Ground Floor (132 sqm)',
        rooms: [
          'Formal Reception Ante-Room & Guest Toilet',
          'Expansive Main Living Room & Dining Hall',
          'Chef Kitchen with Island, Pantry & Rear Utility Patio',
          'Ground-Floor Guest Bedroom (En-suite)',
          'Detached / Rear 1-Room Boys Quarters (BQ)',
        ],
      },
      {
        level: 'First Floor (133 sqm)',
        rooms: [
          'Executive Master Suite with Walk-in Wardrobe & Glass Balcony',
          'Upper Family Lounge & Entertainment Area',
          'Bedroom 2 & Bedroom 3 (Both En-suite)',
          'Rooftop Solar Array Mounting Ready',
        ],
      },
    ],
    exteriorCompliance: [
      'Approved Velvet Villa Slate-Grey & White Envelope',
      'Minimum 4.5m Front Setback & 3.0m Side Clearance',
      'Central Estate Underground Storm Drainage Tie-In',
    ],
  },

  PROTO_DETACHED_500: {
    id: 'PROTO_DETACHED_500',
    code: 'VV-PROTO-FD500',
    name: 'Fully Detached Duplex Building Land (500 SQM Prototype)',
    shortLabel: 'Fully Detached Duplex Prototype (500 sqm)',
    tagline:
      'Flagship 5-bedroom fully detached contemporary residence on a generous 500 sqm parcel with private compound, grand parapet roofline, and BQ.',
    image: detachedVillaImg,
    sizeBandLabel: '450 – 1,000 sqm Plots',
    buildingType: 'Fully Detached Luxury Duplex + 2-Room BQ',
    floors: 'Ground + First Floor + Grand Parapet',
    bedrooms: 5,
    bathrooms: 6,
    parkingBays: 5,
    builtUpAreaSqm: 410,
    maxGroundCoveragePct: 40,
    estimatedBuildCostNgn: 115000000,
    projectedAnnualAppreciationPct: 30,
    estimatedAnnualRentNgn: 18500000,
    fcdaPlanApprovalRef: 'FCDA/DEV/PROTO-FD500/2026',
    architecturalHighlights: [
      'Bold double-height contemporary front elevation facing landscaped boulevard',
      '5 grand en-suite bedrooms, private home office, and family lounge',
      'Generous private compound accommodating 4–5 SUVs and optional courtyard pool',
      'Includes attached/rear 2-room Boys Quarters & solar microgrid conduit',
    ],
    floorSchedule: [
      {
        level: 'Ground Floor (185 sqm)',
        rooms: [
          'Grand Entrance Foyer, Ante-Room & Powder Room',
          'Double-Volume Main Living Lounge & Formal Dining',
          'Dry & Wet Kitchens with Walk-in Pantry',
          'En-suite Guest Suite & Private Home Office',
          '2-Room Boys Quarters & Private Courtyard Zone',
        ],
      },
      {
        level: 'First Floor (165 sqm)',
        rooms: [
          'Signature Master Suite with Walk-in Dressing Gallery & Balcony',
          'Family Lounge & Private Media Room',
          '3 Large En-suite Bedrooms with Tall Recessed Glazing',
          'Box Room & Linen Closet',
        ],
      },
    ],
    exteriorCompliance: [
      'Signature Velvet Villa White & Cool Slate-Grey Elevation',
      'Minimum 6.0m Front Building Line for Grand Arrival Driveway',
      'Full Smart Home Automation & 10kVA Solar Microgrid Conduit',
    ],
  },

  PROTO_COMMERCIAL: {
    id: 'PROTO_COMMERCIAL',
    code: 'SNH-PROTO-CM01',
    name: '3-Storey Boulevard Commercial & Retail Plaza',
    shortLabel: 'Boulevard Commercial Plaza Prototype',
    tagline:
      'High-visibility mixed-use boulevard commercial block with ground-floor retail arcade, corporate office floors, and dedicated customer forecourt.',
    image: commercialPlazaImg,
    sizeBandLabel: 'Commercial Boulevard Plots',
    buildingType: '3-Storey Mixed-Use Commercial & Retail Plaza',
    floors: 'Ground Retail Arcade + 2 Corporate Office Floors',
    bedrooms: 0,
    bathrooms: 8,
    parkingBays: 14,
    builtUpAreaSqm: 680,
    maxGroundCoveragePct: 55,
    estimatedBuildCostNgn: 165000000,
    projectedAnnualAppreciationPct: 32,
    estimatedAnnualRentNgn: 36000000,
    fcdaPlanApprovalRef: 'FCDA/DEV/PROTO-CM01/2026',
    architecturalHighlights: [
      'Double-glazed blue curtain-wall glass facade with navy vertical sun fins',
      'Shaded ground-floor retail arcade ideal for pharmacy, lounge, bank or supermarket',
      'Open-plan upper office floors with elevator shaft provision',
      'High-capacity paved customer forecourt facing the 15m Estate Dual Boulevard',
    ],
    floorSchedule: [
      {
        level: 'Ground Floor Arcade (240 sqm)',
        rooms: [
          '4–6 High-Footfall Frontage Retail Shops',
          'Shaded Pedestrian Colonnade Walkway',
          'Service Core, Loading Bay & Customer Restrooms',
        ],
      },
      {
        level: 'First & Second Floors (440 sqm Combined)',
        rooms: [
          'Flexible Grade-A Corporate Office Suites',
          'Executive Conference Floor & Reception Lobby',
          'Dedicated Passenger Lift Core & Fire Escape Stairwell',
        ],
      },
    ],
    exteriorCompliance: [
      'Estate Commercial Boulevard Curtain-Wall Facade Standard',
      'Standardized Illuminated Fascia Signage Band',
      '14-Bay Paved Frontage Customer Parking Forecourt',
    ],
  },
};

/**
 * Deterministically maps any plot to its estate-approved architectural prototype.
 * Velvet Villa plots automatically receive the exact building prototypes extracted
 * from the official Velvet Villa Apo Gude flyer (250 sqm, 350 sqm, 500 sqm).
 */
export function getPlotPrototype(
  plot: Pick<Plot, 'sizeSqm' | 'category'> & { estateId?: string; estateName?: string }
): PlotPrototypeSpec {
  const isVelvetVilla =
    plot.estateId === 'estate-velvet-villa' ||
    (plot.estateName || '').toLowerCase().includes('velvet villa');

  const cat = (plot.category || '').toLowerCase();
  if (cat.includes('commercial')) {
    return PLOT_PROTOTYPES.PROTO_COMMERCIAL;
  }
  if (plot.sizeSqm <= 260) {
    const base = PLOT_PROTOTYPES.PROTO_TERRACE_250;
    return isVelvetVilla ? { ...base, image: velvetFlyerTerraceImg } : base;
  }
  if (plot.sizeSqm <= 400) {
    const base = PLOT_PROTOTYPES.PROTO_SEMIDET_350;
    return isVelvetVilla ? { ...base, image: velvetFlyerSemiDetImg } : base;
  }
  const base = PLOT_PROTOTYPES.PROTO_DETACHED_500;
  return isVelvetVilla ? { ...base, image: velvetFlyerDetachedImg } : base;
}
