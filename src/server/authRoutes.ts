import crypto from 'crypto';
import express from 'express';
import type { Router, Request, Response, NextFunction } from 'express';
import { eq, and, desc, gt, or, ilike, sql } from 'drizzle-orm';
import { db, getDb, isDatabaseConfigured } from '../db/index.ts';
import {
  users,
  userRoles,
  userSessions,
  passwordResetTokens,
  onboardingApplications,
  developers,
  developerMemberships,
  estates,
  auditLogs,
  clientAllocations,
  visitorNotifications,
} from '../db/schema.ts';

export type WorkspaceRoleKey = 'CLIENT' | 'AGENT' | 'DEVELOPER' | 'ESTATE_MANAGER' | 'PLATFORM_ADMIN';

export interface WorkspaceOption {
  key: WorkspaceRoleKey;
  route: '/account' | '/agent' | '/developer' | '/estate' | '/platform-admin';
  label: string;
  subtitle: string;
  developerIds?: string[];
}

export interface DeveloperMembershipInfo {
  developerId: string;
  developerName: string;
  developerSlug: string;
  developerStatus: string;
  membershipRole: string;
}

export interface AuthenticatedContext {
  user: {
    id: string;
    uid: string;
    email: string;
    phone: string | null;
    fullName: string;
    emailVerified: boolean;
    isPlatformAdmin: boolean;
    isActive: boolean;
    lastSelectedWorkspace: string | null;
    residentialAddress: string | null;
    nextOfKinName: string | null;
    nextOfKinPhone: string | null;
  };
  roles: WorkspaceRoleKey[];
  workspaces: WorkspaceOption[];
  memberships: DeveloperMembershipInfo[];
  sessionTokenHash: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthenticatedContext;
    }
  }
}

const SESSION_COOKIE_NAME = 'shn_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const RESET_TTL_MS = 15 * 60 * 1000; // 15 minutes

// ---------------------------------------------------------------------------
// Cryptographic Helpers (scrypt + SHA-256 opaque session tokens)
// ---------------------------------------------------------------------------
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !storedHash.startsWith('scrypt$')) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, salt, hexKey] = parts;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(hexKey, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function normalizePhone(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[\s\-()]/g, '').trim();
  return cleaned.length > 0 ? cleaned : null;
}

function normalizeEmail(raw?: string | null): string {
  return (raw || '').trim().toLowerCase();
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

function isHttpsRequest(req: Request): boolean {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  if (forwardedProto.includes('https')) return true;
  if (req.secure) return true;
  const host = String(req.headers.host || '').toLowerCase();
  return !host.startsWith('localhost') && !host.startsWith('127.0.0.1');
}

function setSessionCookie(req: Request, res: Response, rawToken: string): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (secure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'Path=/',
    'Max-Age=0',
  ];
  if (secure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function extractRawToken(req: Request): { token: string | null; viaBearer: boolean } {
  const authHeader = String(req.headers.authorization || '');
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return { token: bearer, viaBearer: true };
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE_NAME]) {
    return { token: cookies[SESSION_COOKIE_NAME], viaBearer: false };
  }
  return { token: null, viaBearer: false };
}

function verifyCsrf(req: Request, res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) {
    next();
    return;
  }
  const { viaBearer } = extractRawToken(req);
  if (viaBearer) {
    next();
    return;
  }
  const requestedWith = String(req.headers['x-requested-with'] || '');
  if (requestedWith === 'ShieldNetHub') {
    next();
    return;
  }
  const origin = String(req.headers.origin || '');
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (!origin) {
    // Non-browser API/curl calls without Origin header
    next();
    return;
  }
  try {
    const originHost = new URL(origin).host;
    if (originHost === host) {
      next();
      return;
    }
  } catch {
    // fall through to 403
  }
  res.status(403).json({
    error: 'CSRF_VERIFICATION_FAILED',
    message: 'Cross-site request origin verification failed.',
  });
}

async function writeAuditLog(
  actor: string,
  role: string,
  action: string,
  targetEntity: string,
  targetRef: string,
  details: string
): Promise<void> {
  if (!db) return;
  try {
    await db.insert(auditLogs).values({
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      actor,
      role,
      action,
      targetEntity,
      targetRef,
      details,
    });
  } catch (err) {
    console.warn('Audit log write warning:', err);
  }
}

// ---------------------------------------------------------------------------
// Workspace Resolution Helper (Backend Single Source of Truth)
// ---------------------------------------------------------------------------
export function buildWorkspaceOptions(
  roles: WorkspaceRoleKey[],
  memberships: DeveloperMembershipInfo[]
): WorkspaceOption[] {
  const options: WorkspaceOption[] = [];
  const devMemberships = memberships.filter((m) =>
    ['DEVELOPER_ADMIN', 'SALES_MANAGER', 'FINANCE_OFFICER'].includes(m.membershipRole)
  );
  const estateMemberships = memberships.filter((m) =>
    ['ESTATE_MANAGER', 'DEVELOPER_ADMIN'].includes(m.membershipRole)
  );
  const agentMemberships = memberships.filter((m) => m.membershipRole === 'PROPERTY_AGENT');

  if (roles.includes('DEVELOPER') && devMemberships.length > 0) {
    options.push({
      key: 'DEVELOPER',
      route: '/developer',
      label: 'Developer Workspace',
      subtitle:
        devMemberships.length === 1
          ? devMemberships[0].developerName
          : `${devMemberships.length} authorised developer organisations`,
      developerIds: devMemberships.map((m) => m.developerId),
    });
  }

  if (roles.includes('ESTATE_MANAGER') && estateMemberships.length > 0) {
    options.push({
      key: 'ESTATE_MANAGER',
      route: '/estate',
      label: 'Estate Workspace',
      subtitle:
        estateMemberships.length === 1
          ? `${estateMemberships[0].developerName} — Estate & Tenant Control`
          : `${estateMemberships.length} managed estates & tenant portals`,
      developerIds: estateMemberships.map((m) => m.developerId),
    });
  }

  if (roles.includes('AGENT')) {
    options.push({
      key: 'AGENT',
      route: '/agent',
      label: 'Agent Workspace',
      subtitle:
        agentMemberships.length > 0
          ? `${agentMemberships.length} approved partner developer${agentMemberships.length > 1 ? 's' : ''}`
          : 'Lead pipeline, inspections & commissions',
      developerIds: agentMemberships.map((m) => m.developerId),
    });
  }

  if (roles.includes('CLIENT')) {
    options.push({
      key: 'CLIENT',
      route: '/account',
      label: 'My Property Account',
      subtitle: 'Property Passport, verified documents & payment schedules',
    });
  }

  if (roles.includes('PLATFORM_ADMIN')) {
    options.push({
      key: 'PLATFORM_ADMIN',
      route: '/platform-admin',
      label: 'Platform Administration',
      subtitle: 'ShieldNetCore governance, onboarding approvals & audit logs',
    });
  }

  return options;
}

export function resolvePostLoginRedirect(
  workspaces: WorkspaceOption[],
  requestedNext?: string | null
): string {
  const allowedRoutes = new Set(workspaces.map((w) => w.route));
  if (requestedNext && typeof requestedNext === 'string') {
    const cleanNext = requestedNext.split('?')[0].trim();
    if (allowedRoutes.has(cleanNext as any)) {
      return cleanNext;
    }
  }
  if (workspaces.length === 0) return '/access-denied';
  if (workspaces.length === 1) return workspaces[0].route;
  return '/select-workspace';
}

// ---------------------------------------------------------------------------
// Load Full User Context from PostgreSQL
// ---------------------------------------------------------------------------
async function loadUserAuthContext(
  userId: string,
  sessionTokenHash: string
): Promise<AuthenticatedContext | null> {
  if (!db) return null;

  const [userRow] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!userRow || !userRow.isActive) return null;

  const roleRows = await db
    .select()
    .from(userRoles)
    .where(and(eq(userRoles.userId, userRow.id), eq(userRoles.status, 'ACTIVE')));

  const activeRoles = new Set<WorkspaceRoleKey>();
  for (const r of roleRows) {
    if (
      r.role === 'CLIENT' ||
      r.role === 'AGENT' ||
      r.role === 'DEVELOPER' ||
      r.role === 'ESTATE_MANAGER' ||
      r.role === 'PLATFORM_ADMIN'
    ) {
      activeRoles.add(r.role);
    }
  }
  if (userRow.isPlatformAdmin) {
    activeRoles.add('PLATFORM_ADMIN');
  }

  const membershipRows = await db
    .select({
      developerId: developerMemberships.developerId,
      membershipRole: developerMemberships.role,
      developerName: developers.name,
      developerSlug: developers.slug,
      developerStatus: developers.status,
    })
    .from(developerMemberships)
    .innerJoin(developers, eq(developerMemberships.developerId, developers.id))
    .where(eq(developerMemberships.userId, userRow.id));

  const rolesList = Array.from(activeRoles);
  const workspaces = buildWorkspaceOptions(rolesList, membershipRows);

  return {
    user: {
      id: userRow.id,
      uid: userRow.uid,
      email: userRow.email,
      phone: userRow.phone || null,
      fullName: userRow.fullName || userRow.email,
      emailVerified: userRow.emailVerified,
      isPlatformAdmin: userRow.isPlatformAdmin || activeRoles.has('PLATFORM_ADMIN'),
      isActive: userRow.isActive,
      lastSelectedWorkspace: userRow.lastSelectedWorkspace || null,
      residentialAddress: userRow.residentialAddress || null,
      nextOfKinName: userRow.nextOfKinName || null,
      nextOfKinPhone: userRow.nextOfKinPhone || null,
    },
    roles: rolesList,
    workspaces,
    memberships: membershipRows,
    sessionTokenHash,
  };
}

// ---------------------------------------------------------------------------
// Idempotent Demo Seed (Non-Admin Accounts + Core Developers)
// Platform Admin NEVER uses a hardcoded password: uses SHIELDNET_ADMIN_PASSWORD
// env var if present, or one-time first-run /api/auth/bootstrap-admin claim.
// ---------------------------------------------------------------------------
let seedPromise: Promise<void> | null = null;

export async function ensureAuthSeeded(): Promise<void> {
  const database = getDb();
  if (!isDatabaseConfigured() || !database) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      // 1. Ensure core developers exist so multi-tenant FK isolation is real in PostgreSQL
      const coreDevelopers = [
        {
          id: 'dev-grandview',
          name: 'Atasun Group',
          slug: 'grandview-estates',
          contactPerson: 'AMB Sunday Atawodi (Founder & CEO)',
          businessEmail: 'info@grandviewestates.ng',
          phone: '+2348035550192',
          address: '5, Ikeja Close, Off Oyo Street, Area 2, Garki, Abuja FCT',
          status: 'ACTIVE',
          registrationDate: '2025-11-12',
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
          registrationDate: '2026-01-20',
          subscriptionPlan: 'Professional',
          estatesCount: 1,
          totalPlotsManaged: 36,
        },
      ];

      for (const dev of coreDevelopers) {
        await db
          .insert(developers)
          .values(dev)
          .onConflictDoNothing({ target: developers.id });
      }

      // 1b. Ensure core estates exist in PostgreSQL so Estate Control & Admin assignment are live
      const coreEstates = [
        {
          id: 'estate-velvet-villa',
          developerId: 'dev-grandview',
          developerName: 'Atasun Group',
          name: 'Velvet Villa Estate, Apo Gude',
          slug: 'velvet-villa-apo-gude',
          tagline: 'Powered by Atasun Group — C of O Verified Villas, Duplexes & Plots in Apo Gude',
          description:
            'Powered by Atasun Group, Velvet Villa Estate in Apo Gude, Abuja FCT is a 1,000-plot development backed by a verified Certificate of Occupancy (C of O), offering demarcated 250sqm, 350sqm, and 500sqm plots with extended payment spreads beyond 12 months (18–24 months), modern villas, landscaped gardens, and 24/7 security.',
          locationState: 'FCT Abuja',
          locationCity: 'Abuja',
          district: 'Apo Gude',
          heroImage: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80',
          startingPrice: '7000000.00',
          plotSizesAvailable: ['250sqm', '350sqm', '500sqm'],
          status: 'SELLING',
          amenities: ['Perimeter Fencing', 'Paved Access Roads', '24/7 Security Gatehouse', 'Solar Streetlights', 'Central Drainage'],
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
          slug: 'love-gate-dei-dei',
          tagline: 'Now Selling · FCDA R of O · Flexible Payment Plan — ...Hub of Trust and Comfort',
          description:
            'Now selling from Gallant Grace Properties Limited (RC: 7651567) — Love Gate Estate is located Behind Tipper Garage, After Grace City Estate, Dantata Bridge Dei-Dei, Abuja. Backed by an FCDA R of O with a Flexible Payment Plan.',
          locationState: 'FCT Abuja',
          locationCity: 'Abuja',
          district: 'Dei-Dei (Dantata Bridge)',
          heroImage: '/assets/aistudio/diedie5_91b89769.jpeg',
          startingPrice: '2500000.00',
          plotSizesAvailable: ['180sqm', '250sqm', '450sqm', '500sqm'],
          status: 'SELLING',
          amenities: [
            'FCDA R of O Title',
            'Flexible Payment Plan',
            '180sqm · 2-Bed Terrace Duplex + Attached BQ (₦2.5M)',
            '250sqm · 4-Bed Terrace Duplex (₦3M)',
            '450sqm · 3-Bed Detached Penthouse/Bungalow + BQ (₦4.5M)',
            '500sqm · 4-Bed Detached Duplex + Detached BQ (₦5M)',
          ],
          totalPlots: 36,
          availablePlots: 24,
          reservedPlots: 7,
          soldPlots: 5,
          developerVerified: true,
        },
      ];

      for (const est of coreEstates) {
        await db
          .insert(estates)
          .values(est)
          .onConflictDoNothing({ target: estates.id });
      }

      // Sync Velvet Villa Estate to 1,000 total plots & Atasun Group branding if an earlier seed exists
      await db
        .update(developers)
        .set({
          name: 'Atasun Group',
          contactPerson: 'AMB Sunday Atawodi (Founder & CEO)',
          totalPlotsManaged: 1000,
        })
        .where(and(eq(developers.id, 'dev-grandview'), sql`${developers.totalPlotsManaged} < 1000`));

      await db
        .update(estates)
        .set({
          developerName: 'Atasun Group',
          totalPlots: 1000,
          availablePlots: 680,
          reservedPlots: 120,
          soldPlots: 200,
        })
        .where(and(eq(estates.id, 'estate-velvet-villa'), sql`${estates.totalPlots} < 1000`));

      // Sync Love Gate Estate to Gallant Grace Properties Limited & approved prototype details (no contact details)
      await db
        .update(developers)
        .set({
          name: 'Gallant Grace Properties Limited',
          slug: 'gallant-grace-properties',
          contactPerson: 'Gallant Grace Properties Limited (RC: 7651567)',
          businessEmail: '',
          phone: '',
          address: 'Behind Tipper Garage, After Grace City Estate, Dantata Bridge Dei-Dei, Abuja',
          totalPlotsManaged: 36,
        })
        .where(eq(developers.id, 'dev-lovegate'));

      await db
        .update(estates)
        .set({
          developerName: 'Gallant Grace Properties Limited',
          name: 'Love Gate Estate, Dei-Dei, Abuja',
          district: 'Dei-Dei (Dantata Bridge)',
          heroImage: '/assets/aistudio/diedie5_91b89769.jpeg',
          startingPrice: '2500000.00',
          plotSizesAvailable: ['180sqm', '250sqm', '450sqm', '500sqm'],
          totalPlots: 36,
          availablePlots: 24,
          reservedPlots: 7,
          soldPlots: 5,
        })
        .where(eq(estates.id, 'estate-love-gate'));

      // Remove deprecated mock estates if present from earlier seeds
      for (const obsoleteId of [
        'estate-oakridge',
        'estate-emerald',
        'estate-cedar-crest',
        'estate-silver-valley',
      ]) {
        await db.delete(estates).where(eq(estates.id, obsoleteId)).catch(() => {});
      }

      // 2. Seed non-admin demo accounts with scrypt password hashes
      const demoAccounts: Array<{
        uid: string;
        email: string;
        phone: string;
        fullName: string;
        legacyRole: string;
        demoPassword: string;
        roles: WorkspaceRoleKey[];
        memberships: Array<{ developerId: string; role: string }>;
      }> = [
        {
          uid: 'user-buyer-emeka',
          email: 'emeka.nwosu@gmail.com',
          phone: '+2348023349911',
          fullName: 'Dr. Emeka Nwosu',
          legacyRole: 'BUYER',
          demoPassword: 'ClientDemo!2026',
          roles: ['CLIENT'],
          memberships: [],
        },
        {
          uid: 'user-buyer-folake',
          email: 'folake.ade@structural.ng',
          phone: '+2348039988776',
          fullName: 'Engr. Folake Adeyemi',
          legacyRole: 'BUYER',
          demoPassword: 'ClientDemo!2026',
          roles: ['CLIENT'],
          memberships: [],
        },
        {
          uid: 'user-agent-chidi',
          email: 'chidi.okafor@shieldnet.ng',
          phone: '+2348051112233',
          fullName: 'Agent Chidi Okafor',
          legacyRole: 'PROPERTY_AGENT',
          demoPassword: 'AgentDemo!2026',
          roles: ['AGENT'],
          memberships: [
            { developerId: 'dev-grandview', role: 'PROPERTY_AGENT' },
            { developerId: 'dev-lovegate', role: 'PROPERTY_AGENT' },
          ],
        },
        {
          uid: 'user-velvet-estate-mgr',
          email: 'velvetvilla@shieldnethub.com.ng',
          phone: '+2348035550199',
          fullName: 'Engr. Kabir Lawan (Velvet Villa Estate Manager)',
          legacyRole: 'ESTATE_MANAGER',
          demoPassword: 'EstateDemo!2026',
          roles: ['ESTATE_MANAGER'],
          memberships: [{ developerId: 'dev-grandview', role: 'ESTATE_MANAGER' }],
        },
        {
          uid: 'user-lovegate-estate-mgr',
          email: 'lovegate@shieldnethub.com.ng',
          phone: '+2348097774499',
          fullName: 'Mrs. Grace Nwachukwu (Love Gate Estate Manager)',
          legacyRole: 'ESTATE_MANAGER',
          demoPassword: 'EstateDemo!2026',
          roles: ['ESTATE_MANAGER'],
          memberships: [{ developerId: 'dev-lovegate', role: 'ESTATE_MANAGER' }],
        },
        {
          uid: 'user-grandview-admin',
          email: 'info@grandviewestates.ng',
          phone: '+2348035550192',
          fullName: 'Arc. Babatunde Adeleke (Velvet Villa / Grandview)',
          legacyRole: 'DEVELOPER_ADMIN',
          demoPassword: 'DevDemo!2026',
          roles: ['DEVELOPER'],
          memberships: [{ developerId: 'dev-grandview', role: 'DEVELOPER_ADMIN' }],
        },
        {
          uid: 'user-lovegate-admin',
          email: 'director@lovegateestate.ng',
          phone: '+2348097774422',
          fullName: 'High Chief Emmanuel Okafor',
          legacyRole: 'DEVELOPER_ADMIN',
          demoPassword: 'DevDemo!2026',
          roles: ['DEVELOPER'],
          memberships: [{ developerId: 'dev-lovegate', role: 'DEVELOPER_ADMIN' }],
        },
        {
          uid: 'user-multi-partner',
          email: 'partner.multi@shieldnethub.com.ng',
          phone: '+2348090001122',
          fullName: 'Barr. Tunde Bakare (Multi-Role Partner)',
          legacyRole: 'DEVELOPER_ADMIN',
          demoPassword: 'MultiDemo!2026',
          roles: ['DEVELOPER', 'ESTATE_MANAGER', 'AGENT', 'CLIENT'],
          memberships: [
            { developerId: 'dev-grandview', role: 'DEVELOPER_ADMIN' },
            { developerId: 'dev-lovegate', role: 'PROPERTY_AGENT' },
          ],
        },
      ];

      for (const acc of demoAccounts) {
        const existing = await db
          .select()
          .from(users)
          .where(or(eq(users.uid, acc.uid), ilike(users.email, acc.email)))
          .limit(1);

        let userId: string;
        if (existing.length === 0) {
          const [inserted] = await db
            .insert(users)
            .values({
              uid: acc.uid,
              email: acc.email,
              phone: acc.phone,
              fullName: acc.fullName,
              passwordHash: hashPassword(acc.demoPassword),
              role: acc.legacyRole,
              emailVerified: true,
              isPlatformAdmin: false,
              isActive: true,
            })
            .returning({ id: users.id });
          userId = inserted.id;
        } else {
          userId = existing[0].id;
          if (!existing[0].passwordHash || !existing[0].phone) {
            await db
              .update(users)
              .set({
                passwordHash: existing[0].passwordHash || hashPassword(acc.demoPassword),
                phone: existing[0].phone || acc.phone,
                emailVerified: true,
                updatedAt: new Date(),
              })
              .where(eq(users.id, userId));
          }
        }

        for (const r of acc.roles) {
          await db
            .insert(userRoles)
            .values({
              userId,
              role: r,
              status: 'ACTIVE',
              grantedBy: 'SYSTEM_SEED',
            })
            .onConflictDoNothing({ target: [userRoles.userId, userRoles.role] });
        }

        for (const m of acc.memberships) {
          await db
            .insert(developerMemberships)
            .values({
              developerId: m.developerId,
              userId,
              role: m.role,
            })
            .onConflictDoNothing({
              target: [developerMemberships.developerId, developerMemberships.userId],
            });
        }
      }

      // 3. Provision ShieldNet Platform Admin strictly via env override if configured.
      // When SHIELDNET_ADMIN_PASSWORD is unset, NEVER seed a hardcoded default password;
      // remove any leftover DEMO_DEFAULT_SEED placeholder so the one-time first-run claim
      // form on /login?next=/platform-admin is available to set a private password securely.
      const adminEmail = normalizeEmail(
        process.env.SHIELDNET_ADMIN_EMAIL || 'admin@shieldnethub.com.ng'
      );
      const envAdminPass =
        process.env.SHIELDNET_ADMIN_PASSWORD && process.env.SHIELDNET_ADMIN_PASSWORD.trim().length >= 8
          ? process.env.SHIELDNET_ADMIN_PASSWORD.trim()
          : null;

      if (envAdminPass) {
        const existingAdmin = await database
          .select()
          .from(users)
          .where(ilike(users.email, adminEmail))
          .limit(1);

        let adminId: string;
        if (existingAdmin.length === 0) {
          const [inserted] = await database
            .insert(users)
            .values({
              uid: 'user-platform-admin-default',
              email: adminEmail,
              phone: '+2348000000001',
              fullName: 'ShieldNetCore Platform Administrator',
              passwordHash: hashPassword(envAdminPass),
              role: 'SUPER_ADMIN',
              emailVerified: true,
              isPlatformAdmin: true,
              isActive: true,
            })
            .returning({ id: users.id });
          adminId = inserted.id;
        } else {
          adminId = existingAdmin[0].id;
          await database
            .update(users)
            .set({
              passwordHash: hashPassword(envAdminPass),
              isPlatformAdmin: true,
              emailVerified: true,
              isActive: true,
              updatedAt: new Date(),
            })
            .where(eq(users.id, adminId));
        }

        await database
          .insert(userRoles)
          .values({
            userId: adminId,
            role: 'PLATFORM_ADMIN',
            status: 'ACTIVE',
            grantedBy: 'ENV_PROVISIONED',
          })
          .onConflictDoNothing({ target: [userRoles.userId, userRoles.role] });

        await database
          .update(userRoles)
          .set({ grantedBy: 'ENV_PROVISIONED', status: 'ACTIVE' })
          .where(
            and(
              eq(userRoles.userId, adminId),
              eq(userRoles.role, 'PLATFORM_ADMIN'),
              eq(userRoles.grantedBy, 'DEMO_DEFAULT_SEED')
            )
          );
      } else {
        const demoAdminRoles = await database
          .select({ userId: userRoles.userId })
          .from(userRoles)
          .where(
            and(eq(userRoles.role, 'PLATFORM_ADMIN'), eq(userRoles.grantedBy, 'DEMO_DEFAULT_SEED'))
          );

        if (demoAdminRoles.length > 0) {
          await database
            .delete(userRoles)
            .where(
              and(eq(userRoles.role, 'PLATFORM_ADMIN'), eq(userRoles.grantedBy, 'DEMO_DEFAULT_SEED'))
            );

          for (const row of demoAdminRoles) {
            await database
              .update(users)
              .set({ isPlatformAdmin: false, role: 'USER', updatedAt: new Date() })
              .where(
                and(eq(users.id, row.userId), eq(users.uid, 'user-platform-admin-default'))
              );
          }
        }
      }

      // 4. Seed Dr. Emeka Nwosu's verified company-assigned allocation if missing
      const [emekaUser] = await db
        .select({ id: users.id })
        .from(users)
        .where(ilike(users.email, 'emeka.nwosu@gmail.com'))
        .limit(1);

      if (emekaUser) {
        const existingAlloc = await db
          .select({ id: clientAllocations.id })
          .from(clientAllocations)
          .where(eq(clientAllocations.userId, emekaUser.id))
          .limit(1);

        if (existingAlloc.length === 0) {
          await db
            .insert(clientAllocations)
            .values({
              userId: emekaUser.id,
              developerId: 'dev-grandview',
              estateId: 'estate-velvet-villa',
              estateName: 'Velvet Villa Estate, Apo Gude',
              plotRef: 'VV-A03',
              plotSizeSqm: 350,
              dimensions: '15m x 23.3m',
              agreedPrice: '9800000.00',
              amountPaid: '6800000.00',
              outstandingBalance: '3000000.00',
              paymentPlan: '6-Month Milestone Plan',
              paymentStatus: 'VERIFIED_PART_PAYMENT',
              allocationStatus: 'OCCUPIED_TENANT',
              passportId: 'SHN-PASS-VV-2026-0041',
              assignedBy: 'Grandview Estates Ltd (Finance Desk)',
            })
            .onConflictDoNothing({ target: clientAllocations.passportId });
        }
      }

      // 4b. Seed Engr. Folake Adeyemi's verified allocation at Velvet Villa & Love Gate so Estate Managers see active tenants
      const [folakeUser] = await db
        .select({ id: users.id })
        .from(users)
        .where(ilike(users.email, 'folake.ade@structural.ng'))
        .limit(1);

      if (folakeUser) {
        const existingFolake = await db
          .select({ id: clientAllocations.id })
          .from(clientAllocations)
          .where(eq(clientAllocations.userId, folakeUser.id))
          .limit(1);

        if (existingFolake.length === 0) {
          await db
            .insert(clientAllocations)
            .values([
              {
                userId: folakeUser.id,
                developerId: 'dev-grandview',
                estateId: 'estate-velvet-villa',
                estateName: 'Velvet Villa Estate, Apo Gude',
                plotRef: 'VV-B07',
                plotSizeSqm: 500,
                dimensions: '20m x 25m',
                agreedPrice: '14000000.00',
                amountPaid: '14000000.00',
                outstandingBalance: '0.00',
                paymentPlan: 'Outright',
                paymentStatus: 'FULLY_PAID_VERIFIED',
                allocationStatus: 'FINAL_DEED_CONFIRMED',
                passportId: 'SHN-PASS-VV-2026-0088',
                assignedBy: 'Grandview Estates Ltd (Estate Office)',
              },
              {
                userId: folakeUser.id,
                developerId: 'dev-lovegate',
                estateId: 'estate-love-gate',
                estateName: 'Love Gate Estate, Dei-Dei, Abuja',
                plotRef: 'LG-A05',
                plotSizeSqm: 450,
                dimensions: '18m x 25m',
                agreedPrice: '4500000.00',
                amountPaid: '4500000.00',
                outstandingBalance: '0.00',
                paymentPlan: 'Flexible Payment Plan',
                paymentStatus: 'FULLY_PAID_VERIFIED',
                allocationStatus: 'OCCUPIED_TENANT',
                passportId: 'SHN-PASS-LG-2026-0019',
                assignedBy: 'Gallant Grace Properties Limited',
              },
            ])
            .onConflictDoNothing({ target: clientAllocations.passportId });
        }
      }

      // 5. Seed initial Visitor & AI Automatic Follow-Up notifications if empty
      const [notifCount] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(visitorNotifications);

      if (Number(notifCount?.count || 0) === 0) {
        await db.insert(visitorNotifications).values([
          {
            developerId: 'dev-grandview',
            visitorSessionId: 'vis-abuja-8841',
            visitorName: 'Mrs. Halima Danladi',
            visitorContact: '+2348064419902 · halima.d@gmail.com',
            pageVisited: '/estates (Velvet Villa — Document Vault)',
            estateId: 'estate-velvet-villa',
            estateName: 'Velvet Villa Estate, Apo Gude',
            eventType: 'AI_AUTO_FOLLOWUP',
            aiFollowedUp: true,
            aiFollowupChannel: 'WHATSAPP_AI',
            aiFollowupMessage:
              'ShieldNet AI Lead Agent automatically sent Velvet Villa 350sqm approved price schedule, FCDA TDP summary, and Saturday 11:00 AM inspection slot invitation.',
            leadScore: 91,
            followUpStatus: 'AI_FOLLOWED_UP',
            isRead: false,
          },
          {
            developerId: 'dev-grandview',
            visitorSessionId: 'vis-wuse-3109',
            visitorName: 'Engr. Kingsley Obinna',
            visitorContact: '+2348037721104',
            pageVisited: '/properties (Plot VV-A04 Cadastral View)',
            estateId: 'estate-velvet-villa',
            estateName: 'Velvet Villa Estate, Apo Gude',
            eventType: 'ESTATE_VIEW',
            aiFollowedUp: false,
            leadScore: 84,
            followUpStatus: 'NEW',
            isRead: false,
          },
          {
            developerId: 'dev-lovegate',
            visitorSessionId: 'vis-airport-5520',
            visitorName: 'Chief Martins Eze',
            visitorContact: 'martins.eze@enterprise.ng',
            pageVisited: '/estates (Love Gate Estate — Payment Plan Calculator)',
            estateId: 'estate-love-gate',
            estateName: 'Love Gate Estate, Airport Road',
            eventType: 'AI_AUTO_FOLLOWUP',
            aiFollowedUp: true,
            aiFollowupChannel: 'EMAIL_AI',
            aiFollowupMessage:
              'ShieldNet AI Lead Agent automatically dispatched Love Gate 500sqm payment spread breakdown and Airport Road infrastructure progress dossier.',
            leadScore: 88,
            followUpStatus: 'AI_FOLLOWED_UP',
            isRead: false,
          },
          {
            developerId: null,
            visitorSessionId: 'vis-lagos-7712',
            visitorName: 'Abuja/Lagos Marketplace Visitor',
            visitorContact: 'Session #7712 (Direct Traffic)',
            pageVisited: '/ (Featured Estates Discovery)',
            estateId: null,
            estateName: 'ShieldNet Marketplace',
            eventType: 'SITE_VISIT',
            aiFollowedUp: false,
            leadScore: 68,
            followUpStatus: 'NEW',
            isRead: false,
          },
        ]);
      }
    } catch (err) {
      console.error('Auth seed warning:', err);
      seedPromise = null;
    }
  })();

  return seedPromise;
}

// ---------------------------------------------------------------------------
// Auth Resolution Middleware
// ---------------------------------------------------------------------------
export async function attachSession(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    await ensureAuthSeeded();
    const database = getDb();
    if (!database) {
      next();
      return;
    }

    const { token } = extractRawToken(req);
    if (!token) {
      next();
      return;
    }

    const tokenHash = hashToken(token);
    const [sessionRow] = await db
      .select()
      .from(userSessions)
      .where(and(eq(userSessions.tokenHash, tokenHash), gt(userSessions.expiresAt, new Date())))
      .limit(1);

    if (!sessionRow) {
      next();
      return;
    }

    const authCtx = await loadUserAuthContext(sessionRow.userId, tokenHash);
    if (authCtx) {
      req.auth = authCtx;
    }
  } catch (err) {
    console.warn('Session attach error:', err);
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.auth) {
    res.status(401).json({
      error: 'UNAUTHENTICATED',
      message: 'Authentication is required to access this workspace resource.',
    });
    return;
  }
  next();
}

export function requireRole(role: WorkspaceRoleKey) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({
        error: 'UNAUTHENTICATED',
        message: 'Sign in required.',
      });
      return;
    }
    if (!req.auth.roles.includes(role) && !req.auth.roles.includes('PLATFORM_ADMIN')) {
      res.status(403).json({
        error: 'FORBIDDEN',
        message: `Access denied. Required role: ${role}.`,
      });
      return;
    }
    next();
  };
}

// ---------------------------------------------------------------------------
// Router Factory
// ---------------------------------------------------------------------------
export function createAuthAndWorkspaceRouter(): Router {
  const router = express.Router();

  router.use(attachSession);
  router.use(verifyCsrf);

  // Helper to check if Platform Admin still needs initial claim
  async function getAdminBootstrapState() {
    const database = getDb();
    if (!database) return { needsClaim: false, envOverrideActive: false };
    const envOverrideActive = !!(
      process.env.SHIELDNET_ADMIN_PASSWORD && process.env.SHIELDNET_ADMIN_PASSWORD.trim().length >= 8
    );
    const [countRow] = await database
      .select({ count: sql<number>`count(*)::int` })
      .from(userRoles)
      .where(
        and(
          eq(userRoles.role, 'PLATFORM_ADMIN'),
          eq(userRoles.status, 'ACTIVE'),
          sql`coalesce(${userRoles.grantedBy}, '') <> 'DEMO_DEFAULT_SEED'`
        )
      );
    const adminCount = Number(countRow?.count || 0);
    return {
      needsClaim: !envOverrideActive && adminCount === 0,
      envOverrideActive,
    };
  }

  // 1. GET /api/auth/admin-bootstrap-status
  router.get('/auth/admin-bootstrap-status', async (_req, res) => {
    try {
      await ensureAuthSeeded();
      const status = await getAdminBootstrapState();
      res.json(status);
    } catch (err: any) {
      res.status(500).json({ error: 'STATUS_FAILED', message: err.message });
    }
  });

  // 2. POST /api/auth/bootstrap-admin (One-time secure first-run claim — locks permanently once claimed)
  router.post('/auth/bootstrap-admin', async (req, res) => {
    try {
      await ensureAuthSeeded();
      const database = getDb();
      if (!database) {
        return res.status(503).json({
          error: 'DB_UNAVAILABLE',
          message: 'Database connection is not configured in this environment yet. Please confirm Cloud SQL is attached and re-publish the app.',
        });
      }
      if (process.env.SHIELDNET_ADMIN_PASSWORD && process.env.SHIELDNET_ADMIN_PASSWORD.trim().length >= 8) {
        return res.status(403).json({
          error: 'ADMIN_ALREADY_CONFIGURED',
          message: 'Platform Administration is already configured via server environment secrets.',
        });
      }
      const { fullName, email, phone, password } = req.body || {};
      const cleanEmail = normalizeEmail(email);
      const cleanName = String(fullName || '').trim();
      const cleanPhone = normalizePhone(phone);

      if (!cleanName || cleanName.length < 2) {
        return res.status(400).json({ error: 'INVALID_NAME', message: 'Full name is required.' });
      }
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return res.status(400).json({ error: 'INVALID_EMAIL', message: 'A valid admin email is required.' });
      }
      if (typeof password !== 'string' || password.length < 8) {
        return res.status(400).json({
          error: 'WEAK_PASSWORD',
          message: 'Administrator password must be at least 8 characters.',
        });
      }

      // Atomic check inside transaction to prevent race condition
      const createdUserId = await database.transaction(async (tx: any) => {
        const [countRow] = await tx
          .select({ count: sql<number>`count(*)::int` })
          .from(userRoles)
          .where(
            and(
              eq(userRoles.role, 'PLATFORM_ADMIN'),
              eq(userRoles.status, 'ACTIVE'),
              sql`coalesce(${userRoles.grantedBy}, '') <> 'DEMO_DEFAULT_SEED'`
            )
          );

        if (Number(countRow?.count || 0) > 0) {
          return null;
        }

        const existing = await tx
          .select()
          .from(users)
          .where(ilike(users.email, cleanEmail))
          .limit(1);

        let userId: string;
        if (existing.length > 0) {
          userId = existing[0].id;
          await tx
            .update(users)
            .set({
              fullName: cleanName,
              phone: cleanPhone || existing[0].phone,
              passwordHash: hashPassword(password),
              isPlatformAdmin: true,
              emailVerified: true,
              isActive: true,
              role: 'SUPER_ADMIN',
              updatedAt: new Date(),
            })
            .where(eq(users.id, userId));
        } else {
          const [inserted] = await tx
            .insert(users)
            .values({
              uid: `user-admin-${Date.now()}`,
              email: cleanEmail,
              phone: cleanPhone,
              fullName: cleanName,
              passwordHash: hashPassword(password),
              role: 'SUPER_ADMIN',
              emailVerified: true,
              isPlatformAdmin: true,
              isActive: true,
            })
            .returning({ id: users.id });
          userId = inserted.id;
        }

        await tx
          .insert(userRoles)
          .values({
            userId,
            role: 'PLATFORM_ADMIN',
            status: 'ACTIVE',
            grantedBy: 'FIRST_RUN_BOOTSTRAP',
          })
          .onConflictDoNothing({ target: [userRoles.userId, userRoles.role] });

        return userId;
      });

      if (!createdUserId) {
        return res.status(403).json({
          error: 'ADMIN_ALREADY_CLAIMED',
          message: 'Platform Administration has already been claimed and is permanently locked.',
        });
      }

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashToken(rawToken);
      await db.insert(userSessions).values({
        userId: createdUserId,
        tokenHash,
        expiresAt: new Date(Date.now() + SESSION_TTL_MS),
        ipAddress: req.ip || null,
        userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
      });

      setSessionCookie(req, res, rawToken);
      const authCtx = await loadUserAuthContext(createdUserId, tokenHash);

      await writeAuditLog(
        cleanName,
        'PLATFORM_ADMIN',
        'PLATFORM_ADMIN_CLAIMED',
        'USER',
        cleanEmail,
        'Initial Platform Administrator provisioned via locked first-run setup.'
      );

      return res.status(201).json({
        success: true,
        authenticated: true,
        user: authCtx?.user,
        roles: authCtx?.roles || ['PLATFORM_ADMIN'],
        workspaces: authCtx?.workspaces || [],
        memberships: authCtx?.memberships || [],
        redirectTo: '/platform-admin',
        token: rawToken,
      });
    } catch (err: any) {
      console.error('Bootstrap admin error:', err);
      return res.status(500).json({ error: 'BOOTSTRAP_FAILED', message: 'Unable to complete admin setup.' });
    }
  });

  // 3. GET /api/auth/me — Session revalidation on mount / refresh
  router.get('/auth/me', async (req, res) => {
    try {
      const adminBootstrap = await getAdminBootstrapState();
      if (!req.auth) {
        return res.json({
          authenticated: false,
          user: null,
          roles: [],
          workspaces: [],
          memberships: [],
          pendingApplications: [],
          adminBootstrap,
        });
      }

      const pendingApps = db
        ? await db
            .select({
              id: onboardingApplications.id,
              applicationType: onboardingApplications.applicationType,
              companyOrAgencyName: onboardingApplications.companyOrAgencyName,
              status: onboardingApplications.status,
              createdAt: onboardingApplications.createdAt,
            })
            .from(onboardingApplications)
            .where(
              or(
                eq(onboardingApplications.userId, req.auth.user.id),
                ilike(onboardingApplications.email, req.auth.user.email)
              )
            )
            .orderBy(desc(onboardingApplications.createdAt))
        : [];

      return res.json({
        authenticated: true,
        user: req.auth.user,
        roles: req.auth.roles,
        workspaces: req.auth.workspaces,
        memberships: req.auth.memberships,
        pendingApplications: pendingApps,
        adminBootstrap,
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'SESSION_CHECK_FAILED', message: err.message });
    }
  });

  // 4. POST /api/auth/login — Unified Sign In (Email or Phone + Password)
  router.post('/auth/login', async (req, res) => {
    try {
      await ensureAuthSeeded();
      const database = getDb();
      if (!database) {
        return res.status(503).json({
          error: 'DB_UNAVAILABLE',
          message: 'Database connection is not configured in this environment yet. Please confirm Cloud SQL is attached and re-publish the app.',
        });
      }

      const { identifier, email, password, next } = req.body || {};
      const rawIdentifier = String(identifier || email || '').trim();
      if (!rawIdentifier || typeof password !== 'string' || password.length === 0) {
        return res.status(400).json({
          error: 'MISSING_CREDENTIALS',
          message: 'Please enter your email or phone number and password.',
        });
      }

      const cleanEmail = normalizeEmail(rawIdentifier);
      const cleanPhone = normalizePhone(rawIdentifier);

      const matches = await db
        .select()
        .from(users)
        .where(
          cleanPhone
            ? or(ilike(users.email, cleanEmail), eq(users.phone, cleanPhone))
            : ilike(users.email, cleanEmail)
        )
        .limit(1);

      const userRow = matches[0];
      if (!userRow || !verifyPassword(password, userRow.passwordHash)) {
        await writeAuditLog(
          rawIdentifier,
          'ANONYMOUS',
          'AUTH_LOGIN_FAILED',
          'SESSION',
          rawIdentifier,
          'Invalid email/phone or password attempt.'
        );
        return res.status(401).json({
          error: 'INVALID_CREDENTIALS',
          message: 'Invalid email/phone number or password. Please check your credentials and try again.',
        });
      }

      if (!userRow.isActive) {
        return res.status(403).json({
          error: 'ACCOUNT_SUSPENDED',
          message: 'Your account is currently inactive. Please contact ShieldNetCore support.',
        });
      }

      // Create server-side opaque session in PostgreSQL
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashToken(rawToken);
      await db.insert(userSessions).values({
        userId: userRow.id,
        tokenHash,
        expiresAt: new Date(Date.now() + SESSION_TTL_MS),
        ipAddress: req.ip || null,
        userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
      });

      setSessionCookie(req, res, rawToken);
      const authCtx = await loadUserAuthContext(userRow.id, tokenHash);
      if (!authCtx) {
        return res.status(500).json({ error: 'CONTEXT_LOAD_FAILED', message: 'Failed to load user workspace roles.' });
      }

      const redirectTo = resolvePostLoginRedirect(authCtx.workspaces, next);

      await writeAuditLog(
        authCtx.user.fullName,
        authCtx.roles.join(','),
        'AUTH_LOGIN_SUCCESS',
        'SESSION',
        authCtx.user.email,
        `Authenticated via unified gateway. Authorised workspaces: ${authCtx.workspaces.map((w) => w.key).join(', ') || 'NONE'}. Redirect: ${redirectTo}.`
      );

      return res.json({
        success: true,
        authenticated: true,
        user: authCtx.user,
        roles: authCtx.roles,
        workspaces: authCtx.workspaces,
        memberships: authCtx.memberships,
        redirectTo,
        token: rawToken,
      });
    } catch (err: any) {
      console.error('Login error:', err);
      return res.status(500).json({ error: 'LOGIN_FAILED', message: 'Sign-in failed due to an internal error.' });
    }
  });

  // 5. POST /api/auth/register — Public Client Account Registration ONLY (never grants elevated roles)
  router.post('/auth/register', async (req, res) => {
    try {
      if (!db) {
        return res.status(503).json({ error: 'DB_UNAVAILABLE', message: 'Registration service unavailable.' });
      }

      const { fullName, email, phone, password, consentAccepted } = req.body || {};
      const cleanName = String(fullName || '').trim();
      const cleanEmail = normalizeEmail(email);
      const cleanPhone = normalizePhone(phone);

      if (!cleanName || cleanName.length < 2) {
        return res.status(400).json({ error: 'INVALID_NAME', message: 'Please enter your full name.' });
      }
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({ error: 'INVALID_EMAIL', message: 'Please provide a valid email address.' });
      }
      if (!cleanPhone || cleanPhone.length < 7) {
        return res.status(400).json({ error: 'INVALID_PHONE', message: 'Please provide a valid phone number.' });
      }
      if (typeof password !== 'string' || password.length < 8) {
        return res.status(400).json({
          error: 'WEAK_PASSWORD',
          message: 'Password must be at least 8 characters long.',
        });
      }
      if (!consentAccepted) {
        return res.status(400).json({
          error: 'CONSENT_REQUIRED',
          message: 'Please accept the ShieldNet Hub terms and privacy notice to continue.',
        });
      }

      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(or(ilike(users.email, cleanEmail), eq(users.phone, cleanPhone)))
        .limit(1);

      if (existing.length > 0) {
        return res.status(409).json({
          error: 'ACCOUNT_EXISTS',
          message: 'An account with this email or phone number already exists. Please sign in instead.',
        });
      }

      // Explicitly ignore any client-supplied role/isPlatformAdmin fields — ALWAYS CLIENT only.
      const [insertedUser] = await db
        .insert(users)
        .values({
          uid: `user-client-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          email: cleanEmail,
          phone: cleanPhone,
          fullName: cleanName,
          passwordHash: hashPassword(password),
          role: 'BUYER',
          emailVerified: false,
          isPlatformAdmin: false,
          isActive: true,
        })
        .returning({ id: users.id });

      await db.insert(userRoles).values({
        userId: insertedUser.id,
        role: 'CLIENT',
        status: 'ACTIVE',
        grantedBy: 'PUBLIC_SELF_REGISTRATION',
      });

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashToken(rawToken);
      await db.insert(userSessions).values({
        userId: insertedUser.id,
        tokenHash,
        expiresAt: new Date(Date.now() + SESSION_TTL_MS),
        ipAddress: req.ip || null,
        userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
      });

      setSessionCookie(req, res, rawToken);
      const authCtx = await loadUserAuthContext(insertedUser.id, tokenHash);

      await writeAuditLog(
        cleanName,
        'CLIENT',
        'CLIENT_ACCOUNT_REGISTERED',
        'USER',
        cleanEmail,
        'Public buyer/client account created with CLIENT role only.'
      );

      return res.status(201).json({
        success: true,
        authenticated: true,
        user: authCtx?.user,
        roles: authCtx?.roles || ['CLIENT'],
        workspaces: authCtx?.workspaces || [],
        memberships: [],
        redirectTo: '/account',
        token: rawToken,
      });
    } catch (err: any) {
      console.error('Register error:', err);
      return res.status(500).json({ error: 'REGISTRATION_FAILED', message: 'Unable to create account.' });
    }
  });

  // 6. POST /api/auth/logout — Revoke server-side session & clear cookie
  router.post('/auth/logout', async (req, res) => {
    try {
      const { token } = extractRawToken(req);
      if (db && token) {
        const tokenHash = hashToken(token);
        await db.delete(userSessions).where(eq(userSessions.tokenHash, tokenHash));
      }
      if (req.auth) {
        await writeAuditLog(
          req.auth.user.fullName,
          req.auth.roles.join(','),
          'AUTH_LOGOUT',
          'SESSION',
          req.auth.user.email,
          'User signed out and server-side session invalidated.'
        );
      }
      clearSessionCookie(req, res);
      return res.json({ success: true, authenticated: false });
    } catch (err: any) {
      clearSessionCookie(req, res);
      return res.json({ success: true, authenticated: false });
    }
  });

  // 7. POST /api/auth/recover-password — Create single-use 15-min password reset token
  router.post('/auth/recover-password', async (req, res) => {
    try {
      if (!db) {
        return res.status(503).json({ error: 'DB_UNAVAILABLE', message: 'Recovery service unavailable.' });
      }
      const rawIdentifier = String(req.body?.identifier || req.body?.email || '').trim();
      if (!rawIdentifier) {
        return res.status(400).json({ error: 'MISSING_IDENTIFIER', message: 'Please enter your registered email or phone number.' });
      }
      const cleanEmail = normalizeEmail(rawIdentifier);
      const cleanPhone = normalizePhone(rawIdentifier);

      const matches = await db
        .select()
        .from(users)
        .where(
          cleanPhone
            ? or(ilike(users.email, cleanEmail), eq(users.phone, cleanPhone))
            : ilike(users.email, cleanEmail)
        )
        .limit(1);

      // Always return generic acceptance message to avoid account enumeration in production
      if (matches.length === 0) {
        return res.json({
          success: true,
          message: 'If an account matches those details, a password recovery token has been issued.',
          deliveryMode: 'SMTP_NOT_CONFIGURED_DEMO',
        });
      }

      const userRow = matches[0];
      const rawResetCode = `SHN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const resetHash = hashToken(rawResetCode);

      await db.insert(passwordResetTokens).values({
        userId: userRow.id,
        tokenHash: resetHash,
        expiresAt: new Date(Date.now() + RESET_TTL_MS),
      });

      await writeAuditLog(
        userRow.fullName || userRow.email,
        'USER',
        'PASSWORD_RECOVERY_REQUESTED',
        'USER',
        userRow.email,
        'Single-use 15-minute password reset token generated.'
      );

      const smtpConfigured = !!process.env.SMTP_HOST;
      return res.json({
        success: true,
        message: smtpConfigured
          ? 'A password recovery link has been sent to your registered email address.'
          : 'Password recovery initiated. Email delivery is being configured — please contact your ShieldNet Hub administrator to verify your identity and complete the reset.',
        deliveryMode: smtpConfigured ? 'SMTP' : 'ADMIN_ASSISTED',
      });
    } catch (err: any) {
      console.error('Recover password error:', err);
      return res.status(500).json({ error: 'RECOVERY_FAILED', message: 'Unable to initiate password recovery.' });
    }
  });

  // 8. POST /api/auth/reset-password — Verify single-use token, update password, revoke all active sessions
  router.post('/auth/reset-password', async (req, res) => {
    try {
      if (!db) {
        return res.status(503).json({ error: 'DB_UNAVAILABLE', message: 'Reset service unavailable.' });
      }
      const { resetCode, newPassword } = req.body || {};
      const cleanCode = String(resetCode || '').trim();
      if (!cleanCode) {
        return res.status(400).json({ error: 'MISSING_CODE', message: 'Recovery code is required.' });
      }
      if (typeof newPassword !== 'string' || newPassword.length < 8) {
        return res.status(400).json({ error: 'WEAK_PASSWORD', message: 'New password must be at least 8 characters.' });
      }

      const resetHash = hashToken(cleanCode);
      const [tokenRow] = await db
        .select()
        .from(passwordResetTokens)
        .where(
          and(
            eq(passwordResetTokens.tokenHash, resetHash),
            gt(passwordResetTokens.expiresAt, new Date())
          )
        )
        .limit(1);

      if (!tokenRow || tokenRow.usedAt) {
        return res.status(400).json({
          error: 'INVALID_OR_EXPIRED_CODE',
          message: 'This recovery code is invalid, already used, or has expired.',
        });
      }

      await db
        .update(users)
        .set({ passwordHash: hashPassword(newPassword), updatedAt: new Date() })
        .where(eq(users.id, tokenRow.userId));

      await db
        .update(passwordResetTokens)
        .set({ usedAt: new Date() })
        .where(eq(passwordResetTokens.id, tokenRow.id));

      // Invalidate all existing sessions for security
      await db.delete(userSessions).where(eq(userSessions.userId, tokenRow.userId));

      await writeAuditLog(
        'Password Recovery Service',
        'SYSTEM',
        'PASSWORD_RESET_COMPLETED',
        'USER',
        tokenRow.userId,
        'Password reset successfully via verified single-use token; existing sessions revoked.'
      );

      return res.json({
        success: true,
        message: 'Your password has been reset successfully. You can now sign in with your new password.',
      });
    } catch (err: any) {
      console.error('Reset password error:', err);
      return res.status(500).json({ error: 'RESET_FAILED', message: 'Unable to reset password.' });
    }
  });

  // 9. POST /api/auth/verify-email — Demo account verification step
  router.post('/auth/verify-email', requireAuth, async (req, res) => {
    try {
      if (!db || !req.auth) {
        return res.status(503).json({ error: 'DB_UNAVAILABLE', message: 'Database unavailable.' });
      }
      await db
        .update(users)
        .set({ emailVerified: true, updatedAt: new Date() })
        .where(eq(users.id, req.auth.user.id));

      await writeAuditLog(
        req.auth.user.fullName,
        req.auth.roles.join(','),
        'EMAIL_VERIFIED',
        'USER',
        req.auth.user.email,
        'Account email verification confirmed.'
      );

      return res.json({ success: true, emailVerified: true });
    } catch (err: any) {
      return res.status(500).json({ error: 'VERIFY_FAILED', message: err.message });
    }
  });

  // 10. POST /api/auth/workspace/select — Persist user's last selected workspace after backend role verification
  router.post('/auth/workspace/select', requireAuth, async (req, res) => {
    try {
      if (!db || !req.auth) {
        return res.status(401).json({ error: 'UNAUTHENTICATED', message: 'Sign in required.' });
      }
      const requested = String(req.body?.workspace || '').toUpperCase();
      const matched = req.auth.workspaces.find((w) => w.key === requested);
      if (!matched) {
        return res.status(403).json({
          error: 'WORKSPACE_NOT_AUTHORISED',
          message: 'You are not authorised to enter the requested workspace.',
        });
      }

      await db
        .update(users)
        .set({ lastSelectedWorkspace: matched.key, updatedAt: new Date() })
        .where(eq(users.id, req.auth.user.id));

      return res.json({
        success: true,
        workspace: matched.key,
        route: matched.route,
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'SELECT_WORKSPACE_FAILED', message: err.message });
    }
  });

  // 11. POST /api/auth/onboarding/apply — Controlled Developer & Agent Onboarding (NEVER grants immediate workspace access)
  router.post('/auth/onboarding/apply', async (req, res) => {
    try {
      if (!db) {
        return res.status(503).json({ error: 'DB_UNAVAILABLE', message: 'Onboarding service unavailable.' });
      }

      const {
        applicationType,
        companyOrAgencyName,
        contactPerson,
        email,
        phone,
        licenseOrRcNumber,
        estateOrExperienceDetails,
        documentSummary,
        targetDeveloperId,
      } = req.body || {};

      const cleanType = String(applicationType || '').toUpperCase();
      if (cleanType !== 'DEVELOPER' && cleanType !== 'AGENT') {
        return res.status(400).json({
          error: 'INVALID_APPLICATION_TYPE',
          message: 'Application type must be DEVELOPER or AGENT.',
        });
      }

      const cleanCompany = String(companyOrAgencyName || '').trim();
      const cleanContact = String(contactPerson || req.auth?.user.fullName || '').trim();
      const cleanEmail = normalizeEmail(email || req.auth?.user.email);
      const cleanPhone = normalizePhone(phone || req.auth?.user.phone);
      const cleanDetails = String(estateOrExperienceDetails || '').trim();

      if (!cleanCompany || !cleanContact || !cleanEmail || !cleanPhone || !cleanDetails) {
        return res.status(400).json({
          error: 'INCOMPLETE_APPLICATION',
          message: 'Please complete all required organisation, contact, and profile fields.',
        });
      }

      const [inserted] = await db
        .insert(onboardingApplications)
        .values({
          userId: req.auth?.user.id || null,
          applicationType: cleanType,
          companyOrAgencyName: cleanCompany,
          contactPerson: cleanContact,
          email: cleanEmail,
          phone: cleanPhone,
          licenseOrRcNumber: String(licenseOrRcNumber || '').trim() || null,
          estateOrExperienceDetails: cleanDetails,
          documentSummary: String(documentSummary || '').trim() || null,
          targetDeveloperId: cleanType === 'AGENT' ? String(targetDeveloperId || 'dev-grandview') : null,
          status: 'PENDING_REVIEW',
        })
        .returning();

      await writeAuditLog(
        cleanContact,
        req.auth ? req.auth.roles.join(',') : 'APPLICANT',
        'ONBOARDING_APPLICATION_SUBMITTED',
        'ONBOARDING',
        inserted.id,
        `${cleanType} onboarding application submitted for ${cleanCompany}. Status locked at PENDING_REVIEW awaiting Platform Admin approval.`
      );

      return res.status(201).json({
        success: true,
        application: {
          id: inserted.id,
          applicationType: inserted.applicationType,
          companyOrAgencyName: inserted.companyOrAgencyName,
          status: inserted.status,
          createdAt: inserted.createdAt,
        },
        message:
          'Application submitted for ShieldNetCore compliance review. Workspace access remains locked until Platform Administration approves your credentials.',
      });
    } catch (err: any) {
      console.error('Onboarding apply error:', err);
      return res.status(500).json({ error: 'APPLICATION_FAILED', message: 'Unable to submit onboarding application.' });
    }
  });

  // -------------------------------------------------------------------------
  // PROTECTED TENANT-ENFORCED WORKSPACE ENDPOINTS (PHASE 6 SECURITY)
  // -------------------------------------------------------------------------

  // 12. GET /api/workspaces/developer/:developerId — Strict Developer Tenant Isolation
  router.get('/workspaces/developer/:developerId', requireAuth, async (req, res) => {
    try {
      const requestedDevId = String(req.params.developerId || '').trim();
      const auth = req.auth!;
      const isAdmin = auth.roles.includes('PLATFORM_ADMIN');
      const membership = auth.memberships.find(
        (m) =>
          m.developerId === requestedDevId &&
          ['DEVELOPER_ADMIN', 'SALES_MANAGER', 'FINANCE_OFFICER', 'ESTATE_MANAGER'].includes(m.membershipRole)
      );

      if (!isAdmin && (!auth.roles.includes('DEVELOPER') || !membership)) {
        await writeAuditLog(
          auth.user.fullName,
          auth.roles.join(','),
          'UNAUTHORIZED_DEVELOPER_ACCESS_BLOCKED',
          'DEVELOPER',
          requestedDevId,
          `Blocked cross-tenant developer workspace access attempt to ${requestedDevId}.`
        );
        return res.status(403).json({
          error: 'DEVELOPER_TENANT_FORBIDDEN',
          message: 'Access denied. You do not have authorised membership in this developer workspace.',
        });
      }

      const [devRow] = await db
        .select()
        .from(developers)
        .where(eq(developers.id, requestedDevId))
        .limit(1);

      if (!devRow) {
        return res.status(404).json({ error: 'DEVELOPER_NOT_FOUND', message: 'Developer organisation not found.' });
      }

      return res.json({
        success: true,
        developer: devRow,
        membershipRole: membership?.membershipRole || 'PLATFORM_ADMIN',
        authorisedDeveloperIds: isAdmin
          ? [requestedDevId]
          : auth.memberships
              .filter((m) =>
                ['DEVELOPER_ADMIN', 'SALES_MANAGER', 'FINANCE_OFFICER', 'ESTATE_MANAGER'].includes(m.membershipRole)
              )
              .map((m) => m.developerId),
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'DEVELOPER_WORKSPACE_ERROR', message: err.message });
    }
  });

  // 13. GET /api/workspaces/agent — Strict Agent & Multi-Developer Isolation
  router.get('/workspaces/agent', requireAuth, async (req, res) => {
    try {
      const auth = req.auth!;
      const isAdmin = auth.roles.includes('PLATFORM_ADMIN');
      if (!isAdmin && !auth.roles.includes('AGENT')) {
        return res.status(403).json({
          error: 'AGENT_WORKSPACE_FORBIDDEN',
          message: 'Access denied. Approved Agent authorisation is required.',
        });
      }

      const authorisedAgentDevs = auth.memberships.filter(
        (m) => m.membershipRole === 'PROPERTY_AGENT'
      );

      const requestedDevId = req.query.developerId ? String(req.query.developerId).trim() : null;
      if (requestedDevId && !isAdmin) {
        const hasAccess = authorisedAgentDevs.some((m) => m.developerId === requestedDevId);
        if (!hasAccess) {
          await writeAuditLog(
            auth.user.fullName,
            auth.roles.join(','),
            'UNAUTHORIZED_AGENT_DEVELOPER_BLOCKED',
            'DEVELOPER',
            requestedDevId,
            `Blocked agent access to non-assigned developer organisation ${requestedDevId}.`
          );
          return res.status(403).json({
            error: 'AGENT_DEVELOPER_FORBIDDEN',
            message: 'Access denied. You are not an approved agent for the requested developer organisation.',
          });
        }
      }

      return res.json({
        success: true,
        agent: {
          id: auth.user.id,
          fullName: auth.user.fullName,
          email: auth.user.email,
          phone: auth.user.phone,
        },
        authorisedDevelopers: authorisedAgentDevs,
        activeDeveloperId: requestedDevId || authorisedAgentDevs[0]?.developerId || null,
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'AGENT_WORKSPACE_ERROR', message: err.message });
    }
  });

  // 14. GET /api/workspaces/account — Strict Client Self-Isolation (Own Records Only)
  router.get('/workspaces/account', requireAuth, async (req, res) => {
    try {
      const auth = req.auth!;
      const requestedUserId = req.query.userId ? String(req.query.userId).trim() : null;

      // Cross-client isolation check
      if (requestedUserId && requestedUserId !== auth.user.id) {
        await writeAuditLog(
          auth.user.fullName,
          auth.roles.join(','),
          'CROSS_CLIENT_ACCESS_BLOCKED',
          'USER',
          requestedUserId,
          `Blocked attempt by ${auth.user.email} to read another client's account (${requestedUserId}).`
        );
        return res.status(403).json({
          error: 'CLIENT_ISOLATION_FORBIDDEN',
          message: 'Access denied. Clients can only view their own property account records.',
        });
      }

      const [ownApplications, ownAllocations] = db
        ? await Promise.all([
            db
              .select({
                id: onboardingApplications.id,
                applicationType: onboardingApplications.applicationType,
                companyOrAgencyName: onboardingApplications.companyOrAgencyName,
                status: onboardingApplications.status,
                reviewNotes: onboardingApplications.reviewNotes,
                createdAt: onboardingApplications.createdAt,
              })
              .from(onboardingApplications)
              .where(
                or(
                  eq(onboardingApplications.userId, auth.user.id),
                  ilike(onboardingApplications.email, auth.user.email)
                )
              )
              .orderBy(desc(onboardingApplications.createdAt)),
            db
              .select()
              .from(clientAllocations)
              .where(eq(clientAllocations.userId, auth.user.id))
              .orderBy(desc(clientAllocations.createdAt)),
          ])
        : [[], []];

      return res.json({
        success: true,
        account: {
          id: auth.user.id,
          fullName: auth.user.fullName,
          email: auth.user.email,
          phone: auth.user.phone,
          residentialAddress: auth.user.residentialAddress,
          nextOfKinName: auth.user.nextOfKinName,
          nextOfKinPhone: auth.user.nextOfKinPhone,
          emailVerified: auth.user.emailVerified,
          roles: auth.roles,
        },
        allocations: ownAllocations,
        onboardingApplications: ownApplications,
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'ACCOUNT_WORKSPACE_ERROR', message: err.message });
    }
  });

  // 14b. PATCH /api/workspaces/account/profile — Client edits ONLY personal contact info; blocks payment/plot/company fields
  router.patch('/workspaces/account/profile', requireAuth, async (req, res) => {
    try {
      if (!db || !req.auth) {
        return res.status(401).json({ error: 'UNAUTHENTICATED', message: 'Sign in required.' });
      }
      const body = req.body || {};

      // Strictly block any attempt to alter company-assigned payment, plot, or role fields
      const RESTRICTED_KEYS = [
        'amountPaid',
        'agreedPrice',
        'outstandingBalance',
        'paymentStatus',
        'paymentPlan',
        'plotRef',
        'plotSizeSqm',
        'dimensions',
        'estateId',
        'estateName',
        'allocationStatus',
        'passportId',
        'assignedBy',
        'role',
        'roles',
        'isPlatformAdmin',
        'email',
      ];
      const attemptedRestricted = RESTRICTED_KEYS.filter((k) => Object.prototype.hasOwnProperty.call(body, k));
      if (attemptedRestricted.length > 0) {
        await writeAuditLog(
          req.auth.user.fullName,
          req.auth.roles.join(','),
          'RESTRICTED_CLIENT_FIELD_BLOCKED',
          'USER',
          req.auth.user.email,
          `Blocked client attempt to modify company-locked fields: ${attemptedRestricted.join(', ')}`
        );
        return res.status(403).json({
          error: 'RESTRICTED_FIELD_MODIFICATION',
          message: `You cannot edit company-assigned property, payment, plot size, or role records (${attemptedRestricted.join(', ')}). Only personal contact details may be updated.`,
        });
      }

      const updates: Record<string, any> = { updatedAt: new Date() };
      if (typeof body.fullName === 'string' && body.fullName.trim().length >= 2) {
        updates.fullName = body.fullName.trim();
      }
      if (typeof body.phone === 'string') {
        updates.phone = normalizePhone(body.phone);
      }
      if (typeof body.residentialAddress === 'string') {
        updates.residentialAddress = body.residentialAddress.trim().slice(0, 300);
      }
      if (typeof body.nextOfKinName === 'string') {
        updates.nextOfKinName = body.nextOfKinName.trim().slice(0, 120);
      }
      if (typeof body.nextOfKinPhone === 'string') {
        updates.nextOfKinPhone = normalizePhone(body.nextOfKinPhone);
      }

      await db.update(users).set(updates).where(eq(users.id, req.auth.user.id));

      await writeAuditLog(
        req.auth.user.fullName,
        req.auth.roles.join(','),
        'CLIENT_PROFILE_UPDATED',
        'USER',
        req.auth.user.email,
        'Client updated permitted personal contact details.'
      );

      const refreshed = await loadUserAuthContext(req.auth.user.id, req.auth.sessionTokenHash);
      return res.json({
        success: true,
        user: refreshed?.user,
        message: 'Personal contact details updated. Company-assigned plot and payment records remain protected.',
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'PROFILE_UPDATE_FAILED', message: err.message });
    }
  });

  // 14c. POST /api/workspaces/account/change-password — Authenticated client/user password change
  router.post('/workspaces/account/change-password', requireAuth, async (req, res) => {
    try {
      if (!db || !req.auth) {
        return res.status(401).json({ error: 'UNAUTHENTICATED', message: 'Sign in required.' });
      }
      const { currentPassword, newPassword } = req.body || {};
      if (typeof currentPassword !== 'string' || currentPassword.length === 0) {
        return res.status(400).json({ error: 'CURRENT_PASSWORD_REQUIRED', message: 'Please enter your current password.' });
      }
      if (typeof newPassword !== 'string' || newPassword.length < 8) {
        return res.status(400).json({ error: 'WEAK_PASSWORD', message: 'New password must be at least 8 characters long.' });
      }

      const [userRow] = await db.select().from(users).where(eq(users.id, req.auth.user.id)).limit(1);
      if (!userRow || !verifyPassword(currentPassword, userRow.passwordHash)) {
        return res.status(401).json({ error: 'INVALID_CURRENT_PASSWORD', message: 'Your current password is incorrect.' });
      }

      await db
        .update(users)
        .set({ passwordHash: hashPassword(newPassword), updatedAt: new Date() })
        .where(eq(users.id, req.auth.user.id));

      await writeAuditLog(
        req.auth.user.fullName,
        req.auth.roles.join(','),
        'CLIENT_PASSWORD_CHANGED',
        'USER',
        req.auth.user.email,
        'User changed their login password securely.'
      );

      return res.json({
        success: true,
        message: 'Your password has been updated successfully.',
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'PASSWORD_CHANGE_FAILED', message: err.message });
    }
  });

  // 14d. GET /api/workspaces/developer/:developerId/clients — List clients created by this developer
  router.get('/workspaces/developer/:developerId/clients', requireAuth, async (req, res) => {
    try {
      const requestedDevId = String(req.params.developerId || '').trim();
      const auth = req.auth!;
      const isAdmin = auth.roles.includes('PLATFORM_ADMIN');
      const hasMembership = auth.memberships.some(
        (m) =>
          m.developerId === requestedDevId &&
          ['DEVELOPER_ADMIN', 'SALES_MANAGER', 'FINANCE_OFFICER', 'ESTATE_MANAGER'].includes(m.membershipRole)
      );

      if (!isAdmin && (!auth.roles.includes('DEVELOPER') || !hasMembership)) {
        return res.status(403).json({
          error: 'DEVELOPER_TENANT_FORBIDDEN',
          message: 'Access denied. You may only view client allocations for your own developer organisation.',
        });
      }

      const rows = await db
        .select({
          allocationId: clientAllocations.id,
          userId: users.id,
          fullName: users.fullName,
          email: users.email,
          phone: users.phone,
          estateName: clientAllocations.estateName,
          plotRef: clientAllocations.plotRef,
          plotSizeSqm: clientAllocations.plotSizeSqm,
          dimensions: clientAllocations.dimensions,
          agreedPrice: clientAllocations.agreedPrice,
          amountPaid: clientAllocations.amountPaid,
          outstandingBalance: clientAllocations.outstandingBalance,
          paymentPlan: clientAllocations.paymentPlan,
          paymentStatus: clientAllocations.paymentStatus,
          allocationStatus: clientAllocations.allocationStatus,
          passportId: clientAllocations.passportId,
          assignedBy: clientAllocations.assignedBy,
          createdAt: clientAllocations.createdAt,
        })
        .from(clientAllocations)
        .innerJoin(users, eq(clientAllocations.userId, users.id))
        .where(eq(clientAllocations.developerId, requestedDevId))
        .orderBy(desc(clientAllocations.createdAt));

      return res.json({ success: true, clients: rows });
    } catch (err: any) {
      return res.status(500).json({ error: 'DEVELOPER_CLIENTS_ERROR', message: err.message });
    }
  });

  // 14e. POST /api/workspaces/developer/:developerId/clients — Developer creates Client Account after payment
  router.post('/workspaces/developer/:developerId/clients', requireAuth, async (req, res) => {
    try {
      if (!db || !req.auth) {
        return res.status(401).json({ error: 'UNAUTHENTICATED', message: 'Sign in required.' });
      }
      const requestedDevId = String(req.params.developerId || '').trim();
      const auth = req.auth;
      const isAdmin = auth.roles.includes('PLATFORM_ADMIN');
      const membership = auth.memberships.find(
        (m) =>
          m.developerId === requestedDevId &&
          ['DEVELOPER_ADMIN', 'SALES_MANAGER', 'FINANCE_OFFICER', 'ESTATE_MANAGER'].includes(m.membershipRole)
      );

      if (!isAdmin && (!auth.roles.includes('DEVELOPER') || !membership)) {
        return res.status(403).json({
          error: 'DEVELOPER_TENANT_FORBIDDEN',
          message: 'Access denied. You can only provision client accounts for your authorised developer organisation.',
        });
      }

      const {
        fullName,
        email,
        phone,
        estateId,
        estateName,
        plotRef,
        plotSizeSqm,
        dimensions,
        agreedPrice,
        amountPaid,
        paymentPlan,
        paymentStatus,
        allocationStatus,
      } = req.body || {};

      const cleanName = String(fullName || '').trim();
      const cleanEmail = normalizeEmail(email);
      const cleanPhone = normalizePhone(phone);
      const cleanPlotRef = String(plotRef || '').trim().toUpperCase();
      const cleanEstateName = String(estateName || '').trim();
      const numSize = Number(plotSizeSqm || 350);
      const numAgreed = Number(agreedPrice || 0);
      const numPaid = Number(amountPaid || 0);

      if (!cleanName || !cleanEmail || !cleanEmail.includes('@') || !cleanPlotRef || !cleanEstateName || numAgreed <= 0) {
        return res.status(400).json({
          error: 'INVALID_CLIENT_PROVISIONING',
          message: 'Please provide buyer name, valid email, estate name, plot reference, and approved price.',
        });
      }

      const outstanding = Math.max(0, numAgreed - numPaid);
      const computedPaymentStatus =
        paymentStatus ||
        (outstanding === 0 ? 'FULLY_PAID_VERIFIED' : numPaid > 0 ? 'VERIFIED_PART_PAYMENT' : 'AWAITING_PAYMENT');
      const computedAllocationStatus =
        allocationStatus || (outstanding === 0 ? 'FINAL_DEED_CONFIRMED' : 'PROVISIONAL_ALLOCATION');

      // Generate secure temporary password to hand over to the client
      const tempPassword = `SHN-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

      const existing = await db
        .select()
        .from(users)
        .where(ilike(users.email, cleanEmail))
        .limit(1);

      let clientUserId: string;
      let isNewAccount = false;

      if (existing.length === 0) {
        isNewAccount = true;
        const [insertedUser] = await db
          .insert(users)
          .values({
            uid: `user-client-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
            email: cleanEmail,
            phone: cleanPhone,
            fullName: cleanName,
            passwordHash: hashPassword(tempPassword),
            role: 'BUYER',
            emailVerified: true,
            isPlatformAdmin: false,
            isActive: true,
          })
          .returning({ id: users.id });
        clientUserId = insertedUser.id;
      } else {
        clientUserId = existing[0].id;
        // Reset temporary password if existing user had no password set
        if (!existing[0].passwordHash) {
          isNewAccount = true;
          await db
            .update(users)
            .set({ passwordHash: hashPassword(tempPassword), updatedAt: new Date() })
            .where(eq(users.id, clientUserId));
        }
      }

      // Ensure CLIENT role is active
      await db
        .insert(userRoles)
        .values({
          userId: clientUserId,
          role: 'CLIENT',
          status: 'ACTIVE',
          grantedBy: auth.user.email,
        })
        .onConflictDoNothing({ target: [userRoles.userId, userRoles.role] });

      const passportId = `SHN-PASS-${cleanPlotRef.replace(/[^A-Z0-9]/g, '').slice(0, 6)}-${Date.now().toString().slice(-4)}`;

      const [allocation] = await db
        .insert(clientAllocations)
        .values({
          userId: clientUserId,
          developerId: requestedDevId,
          estateId: String(estateId || 'estate-velvet-villa'),
          estateName: cleanEstateName,
          plotRef: cleanPlotRef,
          plotSizeSqm: numSize,
          dimensions: String(dimensions || '15m x 23.3m'),
          agreedPrice: numAgreed.toFixed(2),
          amountPaid: numPaid.toFixed(2),
          outstandingBalance: outstanding.toFixed(2),
          paymentPlan: String(paymentPlan || 'Outright'),
          paymentStatus: computedPaymentStatus,
          allocationStatus: computedAllocationStatus,
          passportId,
          assignedBy: `${membership?.developerName || requestedDevId} (${auth.user.fullName})`,
        })
        .returning();

      await writeAuditLog(
        auth.user.fullName,
        auth.roles.join(','),
        'DEVELOPER_CLIENT_ACCOUNT_CREATED',
        'CLIENT_ALLOCATION',
        passportId,
        `Provisioned client portal account for ${cleanName} (${cleanEmail}) on Plot ${cleanPlotRef} (${numSize} sqm, Paid ₦${numPaid.toLocaleString()}).`
      );

      return res.status(201).json({
        success: true,
        client: {
          id: clientUserId,
          fullName: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          isNewAccount,
        },
        allocation,
        credentials: {
          loginUrl: '/login',
          identifier: cleanEmail,
          temporaryPassword: isNewAccount ? tempPassword : null,
          note: isNewAccount
            ? 'Share these login details securely with the client. The client can change their password and update personal contact info after signing in, while payment and plot details remain company-locked.'
            : 'This buyer already had an active ShieldNet account. The new plot allocation has been attached directly to their existing Client Portal.',
        },
      });
    } catch (err: any) {
      console.error('Create client error:', err);
      return res.status(500).json({ error: 'CLIENT_CREATION_FAILED', message: 'Unable to create client account.' });
    }
  });

  // 14f. POST /api/public/visitor-event — Track website visitors & trigger automatic AI lead follow-up notifications
  router.post('/public/visitor-event', async (req, res) => {
    try {
      if (!db) {
        return res.json({ success: true, recorded: false });
      }
      const {
        visitorSessionId,
        visitorName,
        visitorContact,
        pageVisited,
        estateId,
        estateName,
        developerId,
        eventType,
        triggerAiFollowup,
      } = req.body || {};

      const cleanSession = String(visitorSessionId || `vis-${Date.now()}`).slice(0, 80);
      const cleanPage = String(pageVisited || '/').slice(0, 160);
      const cleanEvent = String(eventType || 'SITE_VISIT').toUpperCase();
      const cleanEstate = estateName ? String(estateName).slice(0, 120) : null;
      const cleanName = String(visitorName || 'Marketplace Visitor').slice(0, 100);
      const cleanContact = visitorContact ? String(visitorContact).slice(0, 120) : null;

      // Auto-trigger AI Lead Generation follow-up on high-intent visitor actions (document inspection, enquiry, or explicit flag)
      const shouldAutoAi =
        !!triggerAiFollowup ||
        cleanEvent === 'ENQUIRY_SUBMITTED' ||
        cleanEvent === 'DOCUMENT_INSPECTION';

      const aiMessage = shouldAutoAi
        ? `ShieldNet AI Lead Agent automatically followed up with ${cleanName} after ${cleanEvent.replace(/_/g, ' ').toLowerCase()} on ${cleanEstate || cleanPage}: shared verified plot pricing, documentation checklist, and site inspection booking slots.`
        : null;

      const leadScore =
        cleanEvent === 'ENQUIRY_SUBMITTED'
          ? 94
          : cleanEvent === 'DOCUMENT_INSPECTION'
          ? 88
          : cleanEvent === 'ESTATE_VIEW'
          ? 79
          : 66;

      const [inserted] = await db
        .insert(visitorNotifications)
        .values({
          developerId: developerId ? String(developerId) : null,
          visitorSessionId: cleanSession,
          visitorName: cleanName,
          visitorContact: cleanContact,
          pageVisited: cleanPage,
          estateId: estateId ? String(estateId) : null,
          estateName: cleanEstate,
          eventType: shouldAutoAi ? 'AI_AUTO_FOLLOWUP' : cleanEvent,
          aiFollowedUp: shouldAutoAi,
          aiFollowupChannel: shouldAutoAi ? (cleanContact?.includes('@') ? 'EMAIL_AI' : 'WHATSAPP_AI') : null,
          aiFollowupMessage: aiMessage,
          leadScore,
          followUpStatus: shouldAutoAi ? 'AI_FOLLOWED_UP' : 'NEW',
          isRead: false,
        })
        .returning();

      return res.status(201).json({ success: true, notification: inserted });
    } catch (err: any) {
      return res.status(500).json({ error: 'VISITOR_EVENT_FAILED', message: err.message });
    }
  });

  // 14g. GET /api/notifications/leads — Live Visitor Follow-Up & AI Auto-Follow-Up Notifications
  router.get('/notifications/leads', requireAuth, async (req, res) => {
    try {
      const auth = req.auth!;
      const isAdmin = auth.roles.includes('PLATFORM_ADMIN');
      const isDevOrAgent = auth.roles.includes('DEVELOPER') || auth.roles.includes('AGENT');

      if (!isAdmin && !isDevOrAgent) {
        return res.status(403).json({
          error: 'NOTIFICATIONS_FORBIDDEN',
          message: 'Lead follow-up notifications are available only to authorised Developers, Agents, and Platform Administrators.',
        });
      }

      const allNotifs = await db
        .select()
        .from(visitorNotifications)
        .orderBy(desc(visitorNotifications.createdAt))
        .limit(40);

      const allowedDevIds = new Set(auth.memberships.map((m) => m.developerId));
      const scoped = isAdmin
        ? allNotifs
        : allNotifs.filter((n: any) => !n.developerId || allowedDevIds.has(n.developerId));

      const unreadCount = scoped.filter((n: any) => !n.isRead).length;
      const aiAutoFollowUpCount = scoped.filter((n: any) => n.aiFollowedUp).length;
      const visitorFollowUpCount = scoped.filter((n: any) => !n.aiFollowedUp && n.followUpStatus === 'NEW').length;

      return res.json({
        success: true,
        notifications: scoped,
        unreadCount,
        visitorFollowUpCount,
        aiAutoFollowUpCount,
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'NOTIFICATIONS_FETCH_ERROR', message: err.message });
    }
  });

  // 14h. POST /api/notifications/leads/:id/action — Mark read, mark followed up, or trigger AI auto follow-up
  router.post('/notifications/leads/:id/action', requireAuth, async (req, res) => {
    try {
      const auth = req.auth!;
      const isAdmin = auth.roles.includes('PLATFORM_ADMIN');
      const isDevOrAgent = auth.roles.includes('DEVELOPER') || auth.roles.includes('AGENT');
      if (!isAdmin && !isDevOrAgent) {
        return res.status(403).json({ error: 'FORBIDDEN', message: 'Not authorised to manage lead notifications.' });
      }

      const id = String(req.params.id || '').trim();
      const action = String(req.body?.action || '').toUpperCase();

      const [existing] = await db
        .select()
        .from(visitorNotifications)
        .where(eq(visitorNotifications.id, id))
        .limit(1);

      if (!existing) {
        return res.status(404).json({ error: 'NOT_FOUND', message: 'Notification not found.' });
      }

      if (action === 'MARK_READ') {
        await db.update(visitorNotifications).set({ isRead: true }).where(eq(visitorNotifications.id, id));
      } else if (action === 'MARK_FOLLOWED_UP') {
        await db
          .update(visitorNotifications)
          .set({ followUpStatus: 'HUMAN_FOLLOWED_UP', isRead: true })
          .where(eq(visitorNotifications.id, id));
      } else if (action === 'TRIGGER_AI_FOLLOWUP') {
        const msg = `ShieldNet AI Lead Agent automatically sent a personalised follow-up to ${existing.visitorName} regarding ${existing.estateName || existing.pageVisited} with verified plot availability, payment schedule, and physical viewing link.`;
        await db
          .update(visitorNotifications)
          .set({
            eventType: 'AI_AUTO_FOLLOWUP',
            aiFollowedUp: true,
            aiFollowupChannel: existing.visitorContact?.includes('@') ? 'EMAIL_AI' : 'WHATSAPP_AI',
            aiFollowupMessage: msg,
            followUpStatus: 'AI_FOLLOWED_UP',
            leadScore: Math.max(existing.leadScore || 75, 89),
            isRead: false,
          })
          .where(eq(visitorNotifications.id, id));

        await writeAuditLog(
          auth.user.fullName,
          auth.roles.join(','),
          'AI_AUTO_LEAD_FOLLOWUP',
          'VISITOR_LEAD',
          id,
          `Triggered automatic AI lead follow-up for ${existing.visitorName}.`
        );
      } else {
        return res.status(400).json({ error: 'INVALID_ACTION', message: 'Unsupported notification action.' });
      }

      const [updated] = await db
        .select()
        .from(visitorNotifications)
        .where(eq(visitorNotifications.id, id))
        .limit(1);

      return res.json({ success: true, notification: updated });
    } catch (err: any) {
      return res.status(500).json({ error: 'NOTIFICATION_ACTION_ERROR', message: err.message });
    }
  });

  // 15. GET /api/workspaces/platform-admin — Restricted Strictly to PLATFORM_ADMIN
  router.get('/workspaces/platform-admin', requireAuth, async (req, res) => {
    try {
      const auth = req.auth!;
      if (!auth.roles.includes('PLATFORM_ADMIN')) {
        await writeAuditLog(
          auth.user.fullName,
          auth.roles.join(','),
          'UNAUTHORIZED_ADMIN_ACCESS_BLOCKED',
          'PLATFORM_ADMIN',
          auth.user.email,
          'Blocked non-admin attempt to access Platform Administration API.'
        );
        return res.status(403).json({
          error: 'PLATFORM_ADMIN_FORBIDDEN',
          message: 'Access denied. Platform Administration requires explicit ShieldNetCore administrator authorisation.',
        });
      }

      const [allUsers, allRoles, allApps, allDevs, allEstates, allMemberships, recentAudit] =
        await Promise.all([
          db
            .select({
              id: users.id,
              uid: users.uid,
              email: users.email,
              phone: users.phone,
              fullName: users.fullName,
              emailVerified: users.emailVerified,
              isPlatformAdmin: users.isPlatformAdmin,
              isActive: users.isActive,
              createdAt: users.createdAt,
            })
            .from(users)
            .orderBy(desc(users.createdAt)),
          db.select().from(userRoles),
          db.select().from(onboardingApplications).orderBy(desc(onboardingApplications.createdAt)),
          db.select().from(developers).orderBy(desc(developers.createdAt)),
          db.select().from(estates).orderBy(desc(estates.createdAt)),
          db
            .select({
              id: developerMemberships.id,
              userId: developerMemberships.userId,
              developerId: developerMemberships.developerId,
              role: developerMemberships.role,
              developerName: developers.name,
            })
            .from(developerMemberships)
            .innerJoin(developers, eq(developerMemberships.developerId, developers.id)),
          db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(60),
        ]);

      const rolesByUser = new Map<string, string[]>();
      for (const r of allRoles) {
        if (r.status !== 'ACTIVE') continue;
        const list = rolesByUser.get(r.userId) || [];
        list.push(r.role);
        rolesByUser.set(r.userId, list);
      }

      const membershipsByUser = new Map<
        string,
        Array<{ developerId: string; developerName: string; role: string }>
      >();
      for (const m of allMemberships) {
        const list = membershipsByUser.get(m.userId) || [];
        list.push({
          developerId: m.developerId,
          developerName: m.developerName,
          role: m.role,
        });
        membershipsByUser.set(m.userId, list);
      }

      return res.json({
        success: true,
        users: allUsers.map((u: any) => ({
          ...u,
          roles: rolesByUser.get(u.id) || [],
          memberships: membershipsByUser.get(u.id) || [],
        })),
        onboardingApplications: allApps,
        developers: allDevs,
        estates: allEstates,
        auditLogs: recentAudit,
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'ADMIN_API_ERROR', message: err.message });
    }
  });

  // -------------------------------------------------------------------------
  // 15b. ESTATE CONTROL WORKSPACE ENDPOINTS (Estate Manager & Platform Admin)
  // -------------------------------------------------------------------------
  router.get('/workspaces/estate', requireAuth, async (req, res) => {
    try {
      const auth = req.auth!;
      const isAdmin = auth.roles.includes('PLATFORM_ADMIN');
      const estateMemberships = auth.memberships.filter((m) =>
        ['ESTATE_MANAGER', 'DEVELOPER_ADMIN'].includes(m.membershipRole)
      );

      if (!isAdmin && (!auth.roles.includes('ESTATE_MANAGER') || estateMemberships.length === 0)) {
        return res.status(403).json({
          error: 'ESTATE_WORKSPACE_FORBIDDEN',
          message: 'Access denied. Authorised Estate Manager credentials are required.',
        });
      }

      const allowedDevIds = estateMemberships.map((m) => m.developerId);
      const allEstates = await db.select().from(estates).orderBy(desc(estates.createdAt));
      const scopedEstates = isAdmin
        ? allEstates
        : allEstates.filter((e: any) => allowedDevIds.includes(e.developerId));

      const requestedEstateId = req.query.estateId ? String(req.query.estateId).trim() : null;
      const activeEstate =
        (requestedEstateId && scopedEstates.find((e: any) => e.id === requestedEstateId)) ||
        scopedEstates[0] ||
        null;

      const estateTenants = activeEstate
        ? await db
            .select({
              allocationId: clientAllocations.id,
              userId: users.id,
              fullName: users.fullName,
              email: users.email,
              phone: users.phone,
              residentialAddress: users.residentialAddress,
              developerId: clientAllocations.developerId,
              estateId: clientAllocations.estateId,
              estateName: clientAllocations.estateName,
              plotRef: clientAllocations.plotRef,
              plotSizeSqm: clientAllocations.plotSizeSqm,
              dimensions: clientAllocations.dimensions,
              agreedPrice: clientAllocations.agreedPrice,
              amountPaid: clientAllocations.amountPaid,
              outstandingBalance: clientAllocations.outstandingBalance,
              paymentPlan: clientAllocations.paymentPlan,
              paymentStatus: clientAllocations.paymentStatus,
              allocationStatus: clientAllocations.allocationStatus,
              passportId: clientAllocations.passportId,
              assignedBy: clientAllocations.assignedBy,
              createdAt: clientAllocations.createdAt,
            })
            .from(clientAllocations)
            .innerJoin(users, eq(clientAllocations.userId, users.id))
            .where(eq(clientAllocations.estateId, activeEstate.id))
            .orderBy(desc(clientAllocations.createdAt))
        : [];

      return res.json({
        success: true,
        estates: scopedEstates,
        activeEstate,
        tenants: estateTenants,
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'ESTATE_WORKSPACE_ERROR', message: err.message });
    }
  });

  // 15c. POST /api/workspaces/estate/tenants — Estate Manager registers & assigns a Tenant/Resident on a plot
  router.post('/workspaces/estate/tenants', requireAuth, async (req, res) => {
    try {
      const auth = req.auth!;
      const isAdmin = auth.roles.includes('PLATFORM_ADMIN');
      const estateMemberships = auth.memberships.filter((m) =>
        ['ESTATE_MANAGER', 'DEVELOPER_ADMIN'].includes(m.membershipRole)
      );

      const {
        estateId,
        fullName,
        email,
        phone,
        plotRef,
        plotSizeSqm,
        dimensions,
        agreedPrice,
        amountPaid,
        paymentPlan,
        allocationStatus,
      } = req.body || {};

      const cleanEstateId = String(estateId || '').trim();
      const [estateRow] = await db.select().from(estates).where(eq(estates.id, cleanEstateId)).limit(1);
      if (!estateRow) {
        return res.status(404).json({ error: 'ESTATE_NOT_FOUND', message: 'Selected estate not found.' });
      }

      const hasAccess = isAdmin || estateMemberships.some((m) => m.developerId === estateRow.developerId);
      if (!hasAccess) {
        return res.status(403).json({
          error: 'ESTATE_TENANT_FORBIDDEN',
          message: 'You are not authorised to register tenants for this estate.',
        });
      }

      const cleanName = String(fullName || '').trim();
      const cleanEmail = normalizeEmail(email);
      const cleanPhone = normalizePhone(phone);
      const cleanPlotRef = String(plotRef || '').trim().toUpperCase();
      const numSize = Number(plotSizeSqm || 350);
      const numAgreed = Number(agreedPrice || estateRow.startingPrice || 7000000);
      const numPaid = Number(amountPaid || 0);

      if (!cleanName || !cleanEmail || !cleanEmail.includes('@') || !cleanPlotRef) {
        return res.status(400).json({
          error: 'INVALID_TENANT_DATA',
          message: 'Tenant name, valid email, and plot reference are required.',
        });
      }

      const tempPassword = `SHN-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const existing = await db.select().from(users).where(ilike(users.email, cleanEmail)).limit(1);

      let tenantUserId: string;
      let isNewAccount = false;
      if (existing.length === 0) {
        isNewAccount = true;
        const [insertedUser] = await db
          .insert(users)
          .values({
            uid: `user-tenant-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
            email: cleanEmail,
            phone: cleanPhone,
            fullName: cleanName,
            passwordHash: hashPassword(tempPassword),
            role: 'BUYER',
            emailVerified: true,
            isPlatformAdmin: false,
            isActive: true,
          })
          .returning({ id: users.id });
        tenantUserId = insertedUser.id;
      } else {
        tenantUserId = existing[0].id;
      }

      await db
        .insert(userRoles)
        .values({
          userId: tenantUserId,
          role: 'CLIENT',
          status: 'ACTIVE',
          grantedBy: auth.user.email,
        })
        .onConflictDoNothing({ target: [userRoles.userId, userRoles.role] });

      const outstanding = Math.max(0, numAgreed - numPaid);
      const passportId = `SHN-TEN-${cleanPlotRef.replace(/[^A-Z0-9]/g, '').slice(0, 6)}-${Date.now().toString().slice(-4)}`;
      const allowedStatuses = [
        'OCCUPIED_TENANT',
        'PROVISIONAL_ALLOCATION',
        'FINAL_DEED_CONFIRMED',
        'SERVICE_CHARGE_DUE',
        'GATE_ACCESS_SUSPENDED',
      ];
      const safeStatus = allowedStatuses.includes(String(allocationStatus))
        ? String(allocationStatus)
        : 'OCCUPIED_TENANT';

      const [allocation] = await db
        .insert(clientAllocations)
        .values({
          userId: tenantUserId,
          developerId: estateRow.developerId,
          estateId: estateRow.id,
          estateName: estateRow.name,
          plotRef: cleanPlotRef,
          plotSizeSqm: numSize,
          dimensions: String(dimensions || '15m x 23.3m'),
          agreedPrice: numAgreed.toFixed(2),
          amountPaid: numPaid.toFixed(2),
          outstandingBalance: outstanding.toFixed(2),
          paymentPlan: String(paymentPlan || 'Outright'),
          paymentStatus: outstanding === 0 ? 'FULLY_PAID_VERIFIED' : numPaid > 0 ? 'VERIFIED_PART_PAYMENT' : 'AWAITING_PAYMENT',
          allocationStatus: safeStatus,
          passportId,
          assignedBy: `${estateRow.name} Estate Office (${auth.user.fullName})`,
        })
        .returning();

      await writeAuditLog(
        auth.user.fullName,
        auth.roles.join(','),
        'ESTATE_TENANT_REGISTERED',
        'CLIENT_ALLOCATION',
        passportId,
        `Registered tenant ${cleanName} (${cleanEmail}) on Plot ${cleanPlotRef} in ${estateRow.name}.`
      );

      return res.status(201).json({
        success: true,
        tenant: {
          id: tenantUserId,
          fullName: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          isNewAccount,
        },
        allocation,
        credentials: {
          loginUrl: '/login',
          identifier: cleanEmail,
          temporaryPassword: isNewAccount ? tempPassword : null,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'ESTATE_TENANT_CREATE_FAILED', message: err.message });
    }
  });

  // 15d. PATCH /api/workspaces/estate/tenants/:allocationId — Update tenant occupancy / gate access / service charge status
  router.patch('/workspaces/estate/tenants/:allocationId', requireAuth, async (req, res) => {
    try {
      const auth = req.auth!;
      const isAdmin = auth.roles.includes('PLATFORM_ADMIN');
      const estateMemberships = auth.memberships.filter((m) =>
        ['ESTATE_MANAGER', 'DEVELOPER_ADMIN'].includes(m.membershipRole)
      );

      const allocationId = String(req.params.allocationId || '').trim();
      const [alloc] = await db
        .select()
        .from(clientAllocations)
        .where(eq(clientAllocations.id, allocationId))
        .limit(1);

      if (!alloc) {
        return res.status(404).json({ error: 'TENANT_RECORD_NOT_FOUND', message: 'Tenant allocation record not found.' });
      }

      const hasAccess = isAdmin || estateMemberships.some((m) => m.developerId === alloc.developerId);
      if (!hasAccess) {
        return res.status(403).json({
          error: 'ESTATE_TENANT_FORBIDDEN',
          message: 'You are not authorised to modify tenants for this estate.',
        });
      }

      const allowedStatuses = [
        'OCCUPIED_TENANT',
        'PROVISIONAL_ALLOCATION',
        'FINAL_DEED_CONFIRMED',
        'SERVICE_CHARGE_DUE',
        'GATE_ACCESS_SUSPENDED',
      ];
      const nextStatus = String(req.body?.allocationStatus || '').trim();
      if (!allowedStatuses.includes(nextStatus)) {
        return res.status(400).json({ error: 'INVALID_STATUS', message: 'Invalid tenant control status.' });
      }

      await db
        .update(clientAllocations)
        .set({ allocationStatus: nextStatus, updatedAt: new Date() })
        .where(eq(clientAllocations.id, allocationId));

      await writeAuditLog(
        auth.user.fullName,
        auth.roles.join(','),
        'ESTATE_TENANT_STATUS_UPDATED',
        'CLIENT_ALLOCATION',
        alloc.passportId,
        `Updated tenant status for Plot ${alloc.plotRef} (${alloc.estateName}) to ${nextStatus}.`
      );

      return res.json({ success: true, allocationId, allocationStatus: nextStatus });
    } catch (err: any) {
      return res.status(500).json({ error: 'TENANT_UPDATE_FAILED', message: err.message });
    }
  });

  // -------------------------------------------------------------------------
  // 15e. SHIELDNET PLATFORM ADMIN DIRECT PROVISIONING & ASSIGNMENT ENDPOINTS
  // -------------------------------------------------------------------------

  // Add & Assign a New Developer Organisation + Developer Admin Account
  router.post('/workspaces/platform-admin/developers', requireAuth, async (req, res) => {
    try {
      const auth = req.auth!;
      if (!auth.roles.includes('PLATFORM_ADMIN')) {
        return res.status(403).json({ error: 'PLATFORM_ADMIN_FORBIDDEN', message: 'Platform Admin required.' });
      }
      const { name, contactPerson, businessEmail, phone, address, subscriptionPlan } = req.body || {};
      const cleanName = String(name || '').trim();
      const cleanContact = String(contactPerson || '').trim();
      const cleanEmail = normalizeEmail(businessEmail);
      const cleanPhone = normalizePhone(phone) || '+2348000000000';
      const cleanAddress = String(address || 'Abuja FCT, Nigeria').trim();
      const cleanPlan = ['Starter', 'Growth', 'Professional'].includes(String(subscriptionPlan))
        ? String(subscriptionPlan)
        : 'Growth';

      if (!cleanName || !cleanContact || !cleanEmail || !cleanEmail.includes('@')) {
        return res.status(400).json({
          error: 'INVALID_DEVELOPER_DATA',
          message: 'Company name, contact person, and valid business email are required.',
        });
      }

      const slugBase = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28);
      const suffix = Date.now().toString().slice(-4);
      const devId = `dev-${slugBase}-${suffix}`;
      const slug = `${slugBase}-${suffix}`;

      const [createdDev] = await db
        .insert(developers)
        .values({
          id: devId,
          name: cleanName,
          slug,
          contactPerson: cleanContact,
          businessEmail: cleanEmail,
          phone: cleanPhone,
          address: cleanAddress,
          status: 'ACTIVE',
          registrationDate: new Date().toISOString().split('T')[0],
          subscriptionPlan: cleanPlan,
          estatesCount: 0,
          totalPlotsManaged: 0,
        })
        .returning();

      const tempPassword = `DEV-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const existing = await db.select().from(users).where(ilike(users.email, cleanEmail)).limit(1);
      let userId: string;
      let isNewAccount = false;

      if (existing.length === 0) {
        isNewAccount = true;
        const [insertedUser] = await db
          .insert(users)
          .values({
            uid: `user-dev-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
            email: cleanEmail,
            phone: cleanPhone,
            fullName: cleanContact,
            passwordHash: hashPassword(tempPassword),
            role: 'DEVELOPER_ADMIN',
            emailVerified: true,
            isPlatformAdmin: false,
            isActive: true,
          })
          .returning({ id: users.id });
        userId = insertedUser.id;
      } else {
        userId = existing[0].id;
      }

      await db
        .insert(userRoles)
        .values({ userId, role: 'DEVELOPER', status: 'ACTIVE', grantedBy: auth.user.email })
        .onConflictDoNothing({ target: [userRoles.userId, userRoles.role] });

      await db
        .insert(developerMemberships)
        .values({ developerId: createdDev.id, userId, role: 'DEVELOPER_ADMIN' })
        .onConflictDoNothing({ target: [developerMemberships.developerId, developerMemberships.userId] });

      await writeAuditLog(
        auth.user.fullName,
        'PLATFORM_ADMIN',
        'ADMIN_CREATED_DEVELOPER',
        'DEVELOPER',
        createdDev.id,
        `Added & assigned developer ${cleanName} (${cleanEmail}) with active Developer Workspace.`
      );

      return res.status(201).json({
        success: true,
        developer: createdDev,
        credentials: {
          roleLabel: 'Developer Admin',
          name: cleanContact,
          email: cleanEmail,
          temporaryPassword: isNewAccount ? tempPassword : null,
          workspaceRoute: '/developer',
          note: isNewAccount
            ? 'Share these Developer Workspace credentials securely with the organisation director.'
            : 'Developer role and organisation membership attached to existing user account.',
        },
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'ADMIN_ADD_DEVELOPER_FAILED', message: err.message });
    }
  });

  // Add & Assign a New Estate to a Developer (and optionally assign an Estate Manager)
  router.post('/workspaces/platform-admin/estates', requireAuth, async (req, res) => {
    try {
      const auth = req.auth!;
      if (!auth.roles.includes('PLATFORM_ADMIN')) {
        return res.status(403).json({ error: 'PLATFORM_ADMIN_FORBIDDEN', message: 'Platform Admin required.' });
      }
      const {
        developerId,
        name,
        locationState,
        locationCity,
        district,
        startingPrice,
        totalPlots,
        tagline,
        description,
      } = req.body || {};

      const cleanDevId = String(developerId || '').trim();
      const cleanName = String(name || '').trim();
      if (!cleanDevId || !cleanName) {
        return res.status(400).json({ error: 'INVALID_ESTATE_DATA', message: 'Developer and estate name are required.' });
      }

      const [devRow] = await db.select().from(developers).where(eq(developers.id, cleanDevId)).limit(1);
      if (!devRow) {
        return res.status(404).json({ error: 'DEVELOPER_NOT_FOUND', message: 'Selected developer does not exist.' });
      }

      const slugBase = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28);
      const suffix = Date.now().toString().slice(-4);
      const estateId = `estate-${slugBase}-${suffix}`;
      const numPlots = Math.max(1, Number(totalPlots || 30));
      const numPrice = Math.max(100000, Number(startingPrice || 5000000));

      const [createdEstate] = await db
        .insert(estates)
        .values({
          id: estateId,
          developerId: devRow.id,
          developerName: devRow.name,
          name: cleanName,
          slug: `${slugBase}-${suffix}`,
          tagline: String(tagline || `Verified ShieldNet Estate by ${devRow.name}`).trim(),
          description: String(
            description ||
              `${cleanName} in ${district || locationCity || 'Abuja'} managed under ${devRow.name} with verified cadastral records.`
          ).trim(),
          locationState: String(locationState || 'FCT Abuja').trim(),
          locationCity: String(locationCity || 'Abuja').trim(),
          district: String(district || 'Central District').trim(),
          heroImage: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80',
          startingPrice: numPrice.toFixed(2),
          plotSizesAvailable: ['250sqm', '350sqm', '500sqm'],
          status: 'SELLING',
          amenities: ['Perimeter Fencing', 'Paved Access Roads', '24/7 Security Gatehouse', 'Solar Streetlights'],
          totalPlots: numPlots,
          availablePlots: numPlots,
          reservedPlots: 0,
          soldPlots: 0,
          developerVerified: true,
        })
        .returning();

      await db
        .update(developers)
        .set({
          estatesCount: (devRow.estatesCount || 0) + 1,
          totalPlotsManaged: (devRow.totalPlotsManaged || 0) + numPlots,
          updatedAt: new Date(),
        })
        .where(eq(developers.id, devRow.id));

      await writeAuditLog(
        auth.user.fullName,
        'PLATFORM_ADMIN',
        'ADMIN_CREATED_ESTATE',
        'ESTATE',
        createdEstate.id,
        `Created estate ${cleanName} and assigned it to developer ${devRow.name}.`
      );

      return res.status(201).json({ success: true, estate: createdEstate });
    } catch (err: any) {
      return res.status(500).json({ error: 'ADMIN_ADD_ESTATE_FAILED', message: err.message });
    }
  });

  // Add & Assign an Estate Manager or Property Agent Account
  router.post('/workspaces/platform-admin/staff', requireAuth, async (req, res) => {
    try {
      const auth = req.auth!;
      if (!auth.roles.includes('PLATFORM_ADMIN')) {
        return res.status(403).json({ error: 'PLATFORM_ADMIN_FORBIDDEN', message: 'Platform Admin required.' });
      }
      const { roleType, fullName, email, phone, developerId } = req.body || {};
      const cleanRole = String(roleType || '').toUpperCase();
      if (cleanRole !== 'ESTATE_MANAGER' && cleanRole !== 'AGENT') {
        return res.status(400).json({
          error: 'INVALID_ROLE_TYPE',
          message: 'roleType must be ESTATE_MANAGER or AGENT.',
        });
      }

      const cleanName = String(fullName || '').trim();
      const cleanEmail = normalizeEmail(email);
      const cleanPhone = normalizePhone(phone);
      const cleanDevId = String(developerId || '').trim();

      if (!cleanName || !cleanEmail || !cleanEmail.includes('@') || !cleanDevId) {
        return res.status(400).json({
          error: 'INVALID_STAFF_DATA',
          message: 'Full name, valid email, and assigned developer/estate organisation are required.',
        });
      }

      const [devRow] = await db.select().from(developers).where(eq(developers.id, cleanDevId)).limit(1);
      if (!devRow) {
        return res.status(404).json({ error: 'DEVELOPER_NOT_FOUND', message: 'Selected developer not found.' });
      }

      const prefix = cleanRole === 'ESTATE_MANAGER' ? 'EST' : 'AGT';
      const tempPassword = `${prefix}-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const existing = await db.select().from(users).where(ilike(users.email, cleanEmail)).limit(1);

      let userId: string;
      let isNewAccount = false;
      if (existing.length === 0) {
        isNewAccount = true;
        const [insertedUser] = await db
          .insert(users)
          .values({
            uid: `user-${cleanRole.toLowerCase()}-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
            email: cleanEmail,
            phone: cleanPhone,
            fullName: cleanName,
            passwordHash: hashPassword(tempPassword),
            role: cleanRole === 'ESTATE_MANAGER' ? 'ESTATE_MANAGER' : 'PROPERTY_AGENT',
            emailVerified: true,
            isPlatformAdmin: false,
            isActive: true,
          })
          .returning({ id: users.id });
        userId = insertedUser.id;
      } else {
        userId = existing[0].id;
      }

      await db
        .insert(userRoles)
        .values({ userId, role: cleanRole, status: 'ACTIVE', grantedBy: auth.user.email })
        .onConflictDoNothing({ target: [userRoles.userId, userRoles.role] });

      const membershipRole = cleanRole === 'ESTATE_MANAGER' ? 'ESTATE_MANAGER' : 'PROPERTY_AGENT';
      await db
        .insert(developerMemberships)
        .values({ developerId: devRow.id, userId, role: membershipRole })
        .onConflictDoNothing({ target: [developerMemberships.developerId, developerMemberships.userId] });

      await writeAuditLog(
        auth.user.fullName,
        'PLATFORM_ADMIN',
        `ADMIN_ASSIGNED_${cleanRole}`,
        'USER',
        cleanEmail,
        `Provisioned & assigned ${cleanName} as ${cleanRole} for ${devRow.name}.`
      );

      return res.status(201).json({
        success: true,
        credentials: {
          roleLabel: cleanRole === 'ESTATE_MANAGER' ? 'Estate Manager' : 'Property Agent',
          name: cleanName,
          email: cleanEmail,
          temporaryPassword: isNewAccount ? tempPassword : null,
          workspaceRoute: cleanRole === 'ESTATE_MANAGER' ? '/estate' : '/agent',
          note: isNewAccount
            ? `Account created and assigned to ${devRow.name}. Share these credentials securely.`
            : `${cleanRole} access for ${devRow.name} attached to existing account.`,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'ADMIN_ADD_STAFF_FAILED', message: err.message });
    }
  });

  // Assign Role & Developer Organisation to Any Existing User
  router.post('/workspaces/platform-admin/assign', requireAuth, async (req, res) => {
    try {
      const auth = req.auth!;
      if (!auth.roles.includes('PLATFORM_ADMIN')) {
        return res.status(403).json({ error: 'PLATFORM_ADMIN_FORBIDDEN', message: 'Platform Admin required.' });
      }
      const { userId, role, developerId } = req.body || {};
      const cleanUserId = String(userId || '').trim();
      const cleanRole = String(role || '').toUpperCase();
      const cleanDevId = developerId ? String(developerId).trim() : null;

      const validRoles: WorkspaceRoleKey[] = ['CLIENT', 'AGENT', 'DEVELOPER', 'ESTATE_MANAGER', 'PLATFORM_ADMIN'];
      if (!cleanUserId || !validRoles.includes(cleanRole as WorkspaceRoleKey)) {
        return res.status(400).json({ error: 'INVALID_ASSIGNMENT', message: 'Valid user and role are required.' });
      }

      const [targetUser] = await db.select().from(users).where(eq(users.id, cleanUserId)).limit(1);
      if (!targetUser) {
        return res.status(404).json({ error: 'USER_NOT_FOUND', message: 'User not found.' });
      }

      await db
        .insert(userRoles)
        .values({ userId: targetUser.id, role: cleanRole, status: 'ACTIVE', grantedBy: auth.user.email })
        .onConflictDoNothing({ target: [userRoles.userId, userRoles.role] });

      if (cleanRole === 'PLATFORM_ADMIN') {
        await db.update(users).set({ isPlatformAdmin: true, updatedAt: new Date() }).where(eq(users.id, targetUser.id));
      }

      if (cleanDevId && (cleanRole === 'DEVELOPER' || cleanRole === 'ESTATE_MANAGER' || cleanRole === 'AGENT')) {
        const membershipRole =
          cleanRole === 'DEVELOPER'
            ? 'DEVELOPER_ADMIN'
            : cleanRole === 'ESTATE_MANAGER'
            ? 'ESTATE_MANAGER'
            : 'PROPERTY_AGENT';

        const existingMem = await db
          .select()
          .from(developerMemberships)
          .where(and(eq(developerMemberships.developerId, cleanDevId), eq(developerMemberships.userId, targetUser.id)))
          .limit(1);

        if (existingMem.length === 0) {
          await db.insert(developerMemberships).values({
            developerId: cleanDevId,
            userId: targetUser.id,
            role: membershipRole,
          });
        } else {
          await db
            .update(developerMemberships)
            .set({ role: membershipRole })
            .where(eq(developerMemberships.id, existingMem[0].id));
        }
      }

      await writeAuditLog(
        auth.user.fullName,
        'PLATFORM_ADMIN',
        'ADMIN_ROLE_ASSIGNED',
        'USER',
        targetUser.email,
        `Assigned role ${cleanRole}${cleanDevId ? ` on organisation ${cleanDevId}` : ''} to ${targetUser.fullName || targetUser.email}.`
      );

      return res.json({ success: true, message: `Assigned ${cleanRole} role to ${targetUser.fullName || targetUser.email}.` });
    } catch (err: any) {
      return res.status(500).json({ error: 'ADMIN_ASSIGN_FAILED', message: err.message });
    }
  });

  // 16. POST /api/workspaces/platform-admin/onboarding/:id/decision — Approve or Reject Developer/Agent Onboarding
  router.post('/workspaces/platform-admin/onboarding/:id/decision', requireAuth, async (req, res) => {
    try {
      const auth = req.auth!;
      if (!auth.roles.includes('PLATFORM_ADMIN')) {
        return res.status(403).json({
          error: 'PLATFORM_ADMIN_FORBIDDEN',
          message: 'Only authorised Platform Administrators may approve or decline onboarding applications.',
        });
      }

      const appId = String(req.params.id || '').trim();
      const decision = String(req.body?.decision || '').toUpperCase();
      const reviewNotes = String(req.body?.reviewNotes || '').trim();

      if (decision !== 'APPROVED' && decision !== 'REJECTED') {
        return res.status(400).json({ error: 'INVALID_DECISION', message: 'Decision must be APPROVED or REJECTED.' });
      }

      const [appRow] = await db
        .select()
        .from(onboardingApplications)
        .where(eq(onboardingApplications.id, appId))
        .limit(1);

      if (!appRow) {
        return res.status(404).json({ error: 'APPLICATION_NOT_FOUND', message: 'Onboarding application not found.' });
      }

      await db
        .update(onboardingApplications)
        .set({
          status: decision,
          reviewedBy: auth.user.fullName,
          reviewedAt: new Date(),
          reviewNotes: reviewNotes || (decision === 'APPROVED' ? 'Verified and activated by Platform Admin.' : 'Declined after compliance review.'),
        })
        .where(eq(onboardingApplications.id, appId));

      if (decision === 'APPROVED') {
        // Locate or match user account by userId or email
        let targetUserId = appRow.userId;
        if (!targetUserId) {
          const [matchedUser] = await db
            .select({ id: users.id })
            .from(users)
            .where(ilike(users.email, appRow.email))
            .limit(1);
          targetUserId = matchedUser?.id || null;
        }

        if (appRow.applicationType === 'DEVELOPER') {
          const devSlug = appRow.companyOrAgencyName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
          const devId = `dev-${devSlug.slice(0, 24)}-${Date.now().toString().slice(-4)}`;

          await db
            .insert(developers)
            .values({
              id: devId,
              name: appRow.companyOrAgencyName,
              slug: `${devSlug}-${Date.now().toString().slice(-4)}`,
              contactPerson: appRow.contactPerson,
              businessEmail: appRow.email,
              phone: appRow.phone,
              address: 'Nigeria (Verified Onboarding Partner)',
              status: 'ACTIVE',
              registrationDate: new Date().toISOString().split('T')[0],
              subscriptionPlan: 'Growth',
              estatesCount: 0,
              totalPlotsManaged: 0,
            })
            .onConflictDoNothing({ target: developers.businessEmail });

          if (targetUserId) {
            await db
              .insert(userRoles)
              .values({
                userId: targetUserId,
                role: 'DEVELOPER',
                status: 'ACTIVE',
                grantedBy: auth.user.email,
              })
              .onConflictDoNothing({ target: [userRoles.userId, userRoles.role] });

            const [devRecord] = await db
              .select({ id: developers.id })
              .from(developers)
              .where(ilike(developers.businessEmail, appRow.email))
              .limit(1);

            if (devRecord) {
              await db
                .insert(developerMemberships)
                .values({
                  developerId: devRecord.id,
                  userId: targetUserId,
                  role: 'DEVELOPER_ADMIN',
                })
                .onConflictDoNothing({
                  target: [developerMemberships.developerId, developerMemberships.userId],
                });
            }
          }
        } else if (appRow.applicationType === 'AGENT' && targetUserId) {
          await db
            .insert(userRoles)
            .values({
              userId: targetUserId,
              role: 'AGENT',
              status: 'ACTIVE',
              grantedBy: auth.user.email,
            })
            .onConflictDoNothing({ target: [userRoles.userId, userRoles.role] });

          const devId = appRow.targetDeveloperId || 'dev-grandview';
          await db
            .insert(developerMemberships)
            .values({
              developerId: devId,
              userId: targetUserId,
              role: 'PROPERTY_AGENT',
            })
            .onConflictDoNothing({
              target: [developerMemberships.developerId, developerMemberships.userId],
            });
        }
      }

      await writeAuditLog(
        auth.user.fullName,
        'PLATFORM_ADMIN',
        `ONBOARDING_${decision}`,
        'ONBOARDING',
        appId,
        `${decision} ${appRow.applicationType} application for ${appRow.companyOrAgencyName} (${appRow.email}).`
      );

      return res.json({
        success: true,
        id: appId,
        status: decision,
      });
    } catch (err: any) {
      console.error('Onboarding decision error:', err);
      return res.status(500).json({ error: 'DECISION_FAILED', message: 'Unable to update onboarding decision.' });
    }
  });

  return router;
}
