import { db, pool } from './index.ts';
import {
  developers,
  estates,
  plots,
  leads,
  leadInteractions,
  viewingAppointments,
  reservations,
  paymentRecords,
  users,
  developerMemberships,
  auditLogs,
} from './schema.ts';
import { eq } from 'drizzle-orm';

/**
 * Repeatable, idempotent seed script for demonstration estates:
 * 1. Velvet Villa, Apo Gude, Abuja (Grandview Estates Ltd)
 * 2. Love Gate Estate, Dei-Dei, Abuja (Gallant Grace Properties Limited)
 *
 * Uses onConflictDoNothing() so it can be safely re-run without duplicate key errors.
 */
export async function seedDatabase() {
  console.log('--- Starting ShieldNet Hub Database Seed ---');

  if (!db) {
    throw new Error('Database is not configured. Cannot seed.');
  }

  // 1. Seed Developers
  console.log('Seeding developers...');
  await db
    .insert(developers)
    .values([
      {
        id: 'dev-grandview',
        name: 'Atasun Group',
        slug: 'atasun-group',
        contactPerson: 'AMB Sunday Atawodi (Founder & CEO)',
        businessEmail: 'info@grandviewestates.ng',
        phone: '+234 803 294 1100',
        address: '5, Ikeja Close, Off Oyo Street, Area 2, Garki, Abuja FCT',
        status: 'ACTIVE',
        registrationDate: '2025-08-14',
        subscriptionPlan: 'Professional',
        estatesCount: 1,
        totalPlotsManaged: 1000,
      },
      {
        id: 'dev-lovegate',
        name: 'Gallant Grace Properties Limited',
        slug: 'gallant-grace-properties',
        contactPerson: 'Gallant Grace Properties Limited (RC: 7651567)',
        businessEmail: '',
        phone: '',
        address: 'Behind Tipper Garage, After Grace City Estate, Dantata Bridge Dei-Dei, Abuja',
        status: 'ACTIVE',
        registrationDate: '2025-11-03',
        subscriptionPlan: 'Growth',
        estatesCount: 1,
        totalPlotsManaged: 36,
      },
    ])
    .onConflictDoNothing();

  // 2. Seed Users
  console.log('Seeding users...');
  const seededUsers = await db
    .insert(users)
    .values([
      {
        uid: 'user-superadmin-01',
        email: 'superadmin@shieldnet.ng',
        fullName: 'ShieldNet Master Governance Admin',
        role: 'SUPER_ADMIN',
      },
      {
        uid: 'user-grandview-admin',
        email: 'info@grandviewestates.ng',
        fullName: 'Arc. Babatunde Adeleke',
        role: 'DEVELOPER_ADMIN',
      },
      {
        uid: 'user-lovegate-admin',
        email: 'director@lovegateestate.ng',
        fullName: 'High Chief Emmanuel Okafor',
        role: 'DEVELOPER_ADMIN',
      },
      {
        uid: 'user-agent-chidi',
        email: 'chidi.okafor@shieldnet.ng',
        fullName: 'Agent Chidi Okafor',
        role: 'PROPERTY_AGENT',
      },
      {
        uid: 'user-finance-amina',
        email: 'amina.bello@grandviewestates.ng',
        fullName: 'Amina Bello (CFO Desk)',
        role: 'FINANCE_OFFICER',
      },
      {
        uid: 'user-buyer-emeka',
        email: 'emeka.nwosu@gmail.com',
        fullName: 'Dr. Emeka Nwosu',
        role: 'BUYER',
      },
    ])
    .onConflictDoNothing()
    .returning();

  // 3. Seed Estates
  console.log('Seeding estates (Velvet Villa & Love Gate)...');
  await db
    .insert(estates)
    .values([
      {
        id: 'estate-velvet-villa',
        developerId: 'dev-grandview',
        developerName: 'Atasun Group',
        name: 'Velvet Villa, Apo Gude',
        slug: 'velvet-villa-apo-gude',
        tagline: 'Powered by Atasun Group — Modern Villas, Duplexes & Land Plots in Apo Gude, Abuja',
        description:
          'Velvet Villa is a prime, gated, 1,000-plot masterplanned residential enclave powered by Atasun Group in Apo Gude, Abuja FCT. Featuring comprehensive infrastructure with active road sub-base works, perimeter fencing, industrial borehole, and solar street illumination.',
        locationState: 'Abuja FCT',
        locationCity: 'Abuja',
        district: 'Apo Gude District',
        heroImage: '/src/assets/images/velvet_villa_estate_1794323126140.jpg',
        startingPrice: '7000000.00',
        plotSizesAvailable: ['250 sqm', '350 sqm', '500 sqm'],
        status: 'SELLING',
        amenities: [
          'Perimeter Wall & Armed Security Gatehouse',
          'Dual-Lane Asphalt Access Boulevard & Kerbs',
          'Underground Concrete Stormwater Channels',
          'Dedicated 500kVA Solar Micro-Substation',
          'Industrial Potable Borehole with 40,000L Overhead Reservoir',
        ],
        totalPlots: 1000,
        availablePlots: 680,
        reservedPlots: 120,
        soldPlots: 200,
        developerVerified: true,
      },
      {
        id: 'estate-love-gate',
        developerId: 'dev-lovegate',
        developerName: 'Gallant Grace Properties Limited',
        name: 'Love Gate Estate, Dei-Dei, Abuja',
        slug: 'love-gate-estate-dei-dei',
        tagline: 'Now Selling · FCDA R of O · Flexible Payment Plan — ...Hub of Trust and Comfort',
        description:
          'Now selling from Gallant Grace Properties Limited (RC: 7651567) — Love Gate Estate is located Behind Tipper Garage, After Grace City Estate, Dantata Bridge Dei-Dei, Abuja. Backed by an FCDA R of O with a Flexible Payment Plan.',
        locationState: 'Abuja FCT',
        locationCity: 'Abuja',
        district: 'Dei-Dei (Dantata Bridge)',
        heroImage: '/assets/aistudio/diedie5_91b89769.jpeg',
        startingPrice: '2500000.00',
        plotSizesAvailable: ['180 sqm', '250 sqm', '450 sqm', '500 sqm'],
        status: 'SELLING',
        amenities: [
          'FCDA R of O Title',
          'Flexible Payment Plan',
          '180 sqm · 2-Bed Terrace Duplex + Attached BQ (₦2.5M)',
          '250 sqm · 4-Bed Terrace Duplex (₦3M)',
          '450 sqm · 3-Bed Fully Detached Penthouse + BQ (₦4.5M)',
          '450 sqm · 3-Bed Fully Detached Bungalow + BQ (₦4.5M)',
          '500 sqm · 4-Bed Fully Detached Duplex + Detached BQ (₦5M)',
        ],
        totalPlots: 36,
        availablePlots: 24,
        reservedPlots: 7,
        soldPlots: 5,
        developerVerified: true,
      },
    ])
    .onConflictDoNothing();

  // 4. Seed Demarcated Plots
  console.log('Seeding demarcated cadastral plots...');
  await db
    .insert(plots)
    .values([
      // Velvet Villa Plots
      {
        id: 'plot-vv-a01',
        estateId: 'estate-velvet-villa',
        estateName: 'Velvet Villa, Apo Gude',
        developerId: 'dev-grandview',
        plotRef: 'VV-A01',
        sizeSqm: 500,
        dimensions: '20m x 25m',
        priceApproved: '14000000.00',
        status: 'AVAILABLE',
        category: 'Residential Corner Piece',
        paymentOptions: ['Outright', '6-Month Spread', '12-Month Spread'],
      },
      {
        id: 'plot-vv-a02',
        estateId: 'estate-velvet-villa',
        estateName: 'Velvet Villa, Apo Gude',
        developerId: 'dev-grandview',
        plotRef: 'VV-A02',
        sizeSqm: 350,
        dimensions: '15m x 23.3m',
        priceApproved: '9800000.00',
        status: 'AVAILABLE',
        category: 'Residential Regular',
        paymentOptions: ['Outright', '6-Month Spread', '12-Month Spread'],
      },
      {
        id: 'plot-vv-a03',
        estateId: 'estate-velvet-villa',
        estateName: 'Velvet Villa, Apo Gude',
        developerId: 'dev-grandview',
        plotRef: 'VV-A03',
        sizeSqm: 500,
        dimensions: '20m x 25m',
        priceApproved: '14000000.00',
        status: 'RESERVED',
        category: 'Residential Regular',
        paymentOptions: ['Outright', '6-Month Spread', '12-Month Spread'],
        currentReservationId: 'res-vv-003',
        buyerName: 'Dr. Emeka Nwosu',
        buyerId: 'user-buyer-emeka',
      },
      {
        id: 'plot-vv-a04',
        estateId: 'estate-velvet-villa',
        estateName: 'Velvet Villa, Apo Gude',
        developerId: 'dev-grandview',
        plotRef: 'VV-A04',
        sizeSqm: 250,
        dimensions: '12.5m x 20m',
        priceApproved: '7000000.00',
        status: 'AVAILABLE',
        category: 'Residential Regular',
        paymentOptions: ['Outright', '6-Month Spread'],
      },
      {
        id: 'plot-vv-com01',
        estateId: 'estate-velvet-villa',
        estateName: 'Velvet Villa, Apo Gude',
        developerId: 'dev-grandview',
        plotRef: 'VV-COM01',
        sizeSqm: 800,
        dimensions: '25m x 32m',
        priceApproved: '22400000.00',
        status: 'AVAILABLE',
        category: 'Commercial Boulevard',
        paymentOptions: ['Outright', '6-Month Spread'],
      },

      // Love Gate Plots (Approved Individual Prototypes)
      {
        id: 'plot-lg-a01',
        estateId: 'estate-love-gate',
        estateName: 'Love Gate Estate, Dei-Dei, Abuja',
        developerId: 'dev-lovegate',
        plotRef: 'LG-A01',
        sizeSqm: 180,
        dimensions: '10m x 18m',
        priceApproved: '2500000.00',
        status: 'AVAILABLE',
        category: '2 Bedroom Terrace Duplex + Attached BQ',
        paymentOptions: ['Flexible Payment Plan'],
      },
      {
        id: 'plot-lg-a02',
        estateId: 'estate-love-gate',
        estateName: 'Love Gate Estate, Dei-Dei, Abuja',
        developerId: 'dev-lovegate',
        plotRef: 'LG-A02',
        sizeSqm: 250,
        dimensions: '12.5m x 20m',
        priceApproved: '3000000.00',
        status: 'AVAILABLE',
        category: '4 Bedroom Terrace Duplex',
        paymentOptions: ['Flexible Payment Plan'],
      },
      {
        id: 'plot-lg-b01',
        estateId: 'estate-love-gate',
        estateName: 'Love Gate Estate, Dei-Dei, Abuja',
        developerId: 'dev-lovegate',
        plotRef: 'LG-B01',
        sizeSqm: 450,
        dimensions: '18m x 25m',
        priceApproved: '4500000.00',
        status: 'AVAILABLE',
        category: '3 Bedroom Fully Detached Penthouse + BQ',
        paymentOptions: ['Flexible Payment Plan'],
      },
      {
        id: 'plot-lg-b02',
        estateId: 'estate-love-gate',
        estateName: 'Love Gate Estate, Dei-Dei, Abuja',
        developerId: 'dev-lovegate',
        plotRef: 'LG-B02',
        sizeSqm: 450,
        dimensions: '18m x 25m',
        priceApproved: '4500000.00',
        status: 'AVAILABLE',
        category: '3 Bedroom Fully Detached Bungalow + BQ',
        paymentOptions: ['Flexible Payment Plan'],
      },
      {
        id: 'plot-lg-c01',
        estateId: 'estate-love-gate',
        estateName: 'Love Gate Estate, Dei-Dei, Abuja',
        developerId: 'dev-lovegate',
        plotRef: 'LG-C01',
        sizeSqm: 500,
        dimensions: '20m x 25m',
        priceApproved: '5000000.00',
        status: 'AVAILABLE',
        category: '4 Bedroom Fully Detached Duplex + Detached BQ',
        paymentOptions: ['Flexible Payment Plan'],
      },
    ])
    .onConflictDoNothing();

  // 5. Seed Leads
  console.log('Seeding sales CRM leads...');
  await db
    .insert(leads)
    .values([
      {
        id: 'lead-vv-101',
        developerId: 'dev-grandview',
        estateId: 'estate-velvet-villa',
        estateName: 'Velvet Villa, Apo Gude',
        plotRefInterest: 'VV-A03',
        fullName: 'Dr. Emeka Nwosu',
        email: 'emeka.nwosu@gmail.com',
        phone: '+234 803 771 9022',
        budgetBand: '₦10M - ₦15M',
        source: 'MARKETPLACE_WEB',
        stage: 'RESERVATION_APPROVED',
        assignedAgentId: 'agent-chidi',
        assignedAgentName: 'Agent Chidi Okafor',
        createdDate: '2026-11-01 10:14',
        lastContactedDate: '2026-11-09',
        notes: 'Inquired on 500 sqm corner allocation. Viewing completed; initial deposit paid.',
        qualificationScore: 94,
      },
      {
        id: 'lead-lg-101',
        developerId: 'dev-lovegate',
        estateId: 'estate-love-gate',
        estateName: 'Love Gate Estate, Dei-Dei, Abuja',
        plotRefInterest: 'LG-C01',
        fullName: 'Barrister Tony Nwachukwu',
        email: 'tony.nwachukwu@lawchambers.ng',
        phone: '+234 802 331 4488',
        budgetBand: '₦3M - ₦5M',
        source: 'MARKETPLACE_WEB',
        stage: 'QUALIFIED',
        assignedAgentId: 'agent-chidi',
        assignedAgentName: 'Agent Chidi Okafor',
        createdDate: '2026-11-08 14:30',
        lastContactedDate: '2026-11-10',
        notes: 'Interested in 500 sqm 4-Bed Fully Detached Duplex + Detached BQ prototype (FCDA R of O).',
        qualificationScore: 91,
      },
    ])
    .onConflictDoNothing();

  // 6. Seed Reservations
  console.log('Seeding reservations...');
  await db
    .insert(reservations)
    .values([
      {
        id: 'res-vv-003',
        developerId: 'dev-grandview',
        estateId: 'estate-velvet-villa',
        estateName: 'Velvet Villa, Apo Gude',
        plotId: 'plot-vv-a03',
        plotRef: 'VV-A03',
        plotSizeSqm: 500,
        priceApproved: '14000000.00',
        buyerOrLeadName: 'Dr. Emeka Nwosu',
        buyerEmail: 'emeka.nwosu@gmail.com',
        buyerPhone: '+234 803 771 9022',
        initialDepositRequired: '4200000.00',
        requestDate: '2026-11-03',
        expiryDate: '2026-11-25',
        status: 'APPROVED',
        approvedBy: 'Sales Director (Alhaji Yusuf)',
        approvalDate: '2026-11-04 11:30',
      },
    ])
    .onConflictDoNothing();

  // 7. Seed Payment Records
  console.log('Seeding payment records...');
  await db
    .insert(paymentRecords)
    .values([
      {
        id: 'pay-vv-001',
        developerId: 'dev-grandview',
        estateId: 'estate-velvet-villa',
        estateName: 'Velvet Villa, Apo Gude',
        plotId: 'plot-vv-a03',
        plotRef: 'VV-A03',
        buyerId: 'user-buyer-emeka',
        buyerName: 'Dr. Emeka Nwosu',
        buyerEmail: 'emeka.nwosu@gmail.com',
        amount: '4200000.00',
        paymentDate: '2026-11-05',
        referenceNo: 'GTB-TRX-2026-901124',
        paymentMethod: 'BANK_TRANSFER',
        status: 'VERIFIED',
        verifiedBy: 'Amina Bello (CFO Desk)',
        verifiedDate: '2026-11-05 16:45',
        receiptNumber: 'SHN-REC-2026-1049',
        notes: 'Initial 30% milestone deposit for Plot VV-A03 verified against GTBank corporate statement.',
      },
    ])
    .onConflictDoNothing();

  // 8. Seed Audit Logs
  console.log('Seeding initial audit trail...');
  await db
    .insert(auditLogs)
    .values([
      {
        timestamp: '2026-11-11 10:00:00',
        actor: 'ShieldNet System Bootstrapper',
        role: 'SUPER_ADMIN',
        action: 'DATABASE_INITIALIZED',
        targetEntity: 'POSTGRESQL_SCHEMA',
        targetRef: 'STAGE_1_SCHEMA',
        details: 'Initial relational PostgreSQL schema created and seeded with demonstration estates.',
      },
    ])
    .onConflictDoNothing();

  console.log('--- Seed Completed Successfully! ---');
}

// Allow direct execution from CLI: npx tsx src/db/seed.ts
if (process.argv[1]?.endsWith('seed.ts')) {
  seedDatabase()
    .then(async () => {
      if (pool) await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed script failed:', err);
      if (pool) await pool.end();
      process.exit(1);
    });
}
