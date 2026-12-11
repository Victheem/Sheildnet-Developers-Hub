import { db, pool, isDatabaseConfigured } from './index.ts';
import { developers, estates, plots, reservations, paymentRecords, users } from './schema.ts';
import { eq } from 'drizzle-orm';

export async function validateDatabase() {
  console.log('=== SHIELDNET HUB DATABASE VALIDATION SUITE ===\n');

  // Test 1: Database Connection & Configuration Check
  console.log('Test 1: Validating database configuration and connection...');
  if (!isDatabaseConfigured()) {
    throw new Error('FAILED: Database environment variables are not configured.');
  }
  const client = await pool!.connect();
  const res = await client.query('SELECT NOW() as current_time, current_database() as db_name, version();');
  client.release();
  console.log(' [PASS] Connected to PostgreSQL successfully.');
  console.log(`        Database: ${res.rows[0].db_name}`);
  console.log(`        Time: ${res.rows[0].current_time}`);

  // Test 2 & 3: Table Creation Verification
  console.log('\nTest 2 & 3: Verifying all 11 required tables exist...');
  const tableQuery = await pool!.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    ORDER BY table_name;
  `);
  const existingTables = tableQuery.rows.map((r: any) => r.table_name);
  const requiredTables = [
    'audit_logs',
    'developer_memberships',
    'developers',
    'estates',
    'lead_interactions',
    'leads',
    'payment_records',
    'plots',
    'reservations',
    'users',
    'viewing_appointments',
  ];
  for (const table of requiredTables) {
    if (!existingTables.includes(table)) {
      throw new Error(`FAILED: Required table "${table}" is missing from PostgreSQL.`);
    }
  }
  console.log(` [PASS] All ${requiredTables.length} required tables verified in PostgreSQL.`);

  // Test 4: Retrieval of Developers, Estates, Plots
  console.log('\nTest 4: Querying seeded demonstration records...');
  const devList = await db.select().from(developers);
  console.log(` [PASS] Retrieved ${devList.length} developers:`, devList.map((d: any) => `${d.name} (${d.id})`).join(' | '));

  const estateList = await db.select().from(estates);
  console.log(` [PASS] Retrieved ${estateList.length} estates:`, estateList.map((e: any) => `${e.name} (${e.id})`).join(' | '));

  const plotList = await db.select().from(plots);
  console.log(` [PASS] Retrieved ${plotList.length} cadastral plots across estates.`);

  // Test 5: Foreign-Key Relationships
  console.log('\nTest 5: Validating relational foreign keys...');
  const velvetVilla = await db.select().from(estates).where(eq(estates.id, 'estate-velvet-villa'));
  if (!velvetVilla[0] || velvetVilla[0].developerId !== 'dev-grandview') {
    throw new Error('FAILED: Foreign key relationship between estate and developer mismatch.');
  }
  const vvPlots = await db.select().from(plots).where(eq(plots.estateId, 'estate-velvet-villa'));
  if (vvPlots.length === 0) {
    throw new Error('FAILED: No plots associated with Velvet Villa.');
  }
  console.log(` [PASS] Foreign keys verified: ${vvPlots.length} plots linked to Velvet Villa (${velvetVilla[0].developerName}).`);

  // Test 6: Unique Constraints (Anti-Double-Booking Constraint)
  console.log('\nTest 6: Validating partial unique constraint on active plot reservations...');
  // Plot VV-A03 already has an active APPROVED reservation (res-vv-003).
  // Attempting to insert another active PENDING_APPROVAL reservation on VV-A03 must be rejected by PostgreSQL!
  let doubleBookingPrevented = false;
  try {
    await db.insert(reservations).values({
      id: 'res-test-duplicate-attempt',
      developerId: 'dev-grandview',
      estateId: 'estate-velvet-villa',
      estateName: 'Velvet Villa, Apo Gude',
      plotId: 'plot-vv-a03', // Same plot!
      plotRef: 'VV-A03',
      plotSizeSqm: 500,
      priceApproved: '14000000.00',
      buyerOrLeadName: 'Duplicate Attempt Lead',
      buyerEmail: 'duplicate@test.com',
      buyerPhone: '+234 800 000 0000',
      initialDepositRequired: '4200000.00',
      requestDate: '2026-11-11',
      expiryDate: '2026-11-25',
      status: 'PENDING_APPROVAL', // Active status!
    });
  } catch (err: any) {
    const msg = err.message + ' ' + (err.cause?.message || '');
    const code = err.code || err.cause?.code;
    if (msg.includes('unique_active_plot_reservation_idx') || code === '23505') {
      doubleBookingPrevented = true;
    } else {
      throw err;
    }
  }

  if (!doubleBookingPrevented) {
    throw new Error('FAILED: Database allowed double reservation on Plot VV-A03!');
  }
  console.log(' [PASS] Anti-double-booking verified: PostgreSQL blocked duplicate active reservation on Plot VV-A03.');

  // Test 7: Unique Constraint on Payment Reference Number
  console.log('\nTest 7: Validating unique constraint on payment reference numbers...');
  let duplicatePaymentPrevented = false;
  try {
    await db.insert(paymentRecords).values({
      id: 'pay-test-duplicate',
      developerId: 'dev-grandview',
      estateId: 'estate-velvet-villa',
      estateName: 'Velvet Villa, Apo Gude',
      plotId: 'plot-vv-a04',
      plotRef: 'VV-A04',
      buyerId: 'user-test',
      buyerName: 'Test Buyer',
      buyerEmail: 'test@example.com',
      amount: '1000000.00',
      paymentDate: '2026-11-11',
      referenceNo: 'GTB-TRX-2026-901124', // Duplicate reference!
      status: 'AWAITING_VERIFICATION',
    });
  } catch (err: any) {
    const msg = err.message + ' ' + (err.cause?.message || '');
    const code = err.code || err.cause?.code;
    if (msg.includes('payment_records_reference_no_unique') || code === '23505') {
      duplicatePaymentPrevented = true;
    } else {
      throw err;
    }
  }

  if (!duplicatePaymentPrevented) {
    throw new Error('FAILED: Database allowed duplicate payment reference!');
  }
  console.log(' [PASS] Immutable financial integrity verified: Duplicate payment reference was rejected.');

  console.log('\n=== ALL DATABASE VALIDATION TESTS PASSED (7/7) ===\n');
}

// Allow direct execution
if (process.argv[1]?.endsWith('validate.ts')) {
  validateDatabase()
    .then(async () => {
      if (pool) await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Validation failed:', err);
      if (pool) await pool.end();
      process.exit(1);
    });
}
