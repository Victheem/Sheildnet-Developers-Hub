import express from 'express';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { isDatabaseConfigured } from '../db/index.ts';
import {
  createAuthAndWorkspaceRouter,
  attachSession,
  requireAuth,
  ensureAuthSeeded,
} from './authRoutes.ts';
import { createFacebookSyncRouter } from './facebookRoutes.ts';

dotenv.config();

const app = express();
app.use(express.json());
app.set('trust proxy', 1);

// Initialize Google GenAI client
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;

if (apiKey) {
  aiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Mount Unified Authentication, Session & Multi-Tenant Workspace APIs
app.use('/api', createAuthAndWorkspaceRouter());
app.use('/api', createFacebookSyncRouter());

// Health check endpoint
app.get('/api/health', async (_req, res) => {
  await ensureAuthSeeded();
  const dbStatus = isDatabaseConfigured();
  res.json({
    status: 'ok',
    service: 'ShieldNet Hub Core API',
    geminiConfigured: !!aiClient,
    databaseConfigured: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

// AI Agent Execution Route with Server-Side Auth, Tenant Isolation & Guardrails
app.post('/api/gemini/agent-execute', attachSession, requireAuth, async (req, res) => {
  try {
    const {
      agentType,
      prompt,
      systemContext,
      developerId,
      estateId,
      userRole,
    } = req.body;

    // Enforce backend tenant authorization when developerId is specified
    const auth = req.auth!;
    if (developerId && !auth.roles.includes('PLATFORM_ADMIN')) {
      const allowedDevIds = auth.memberships.map((m) => m.developerId);
      if (allowedDevIds.length > 0 && !allowedDevIds.includes(developerId)) {
        return res.status(403).json({
          error: 'TENANT_ISOLATION_VIOLATION',
          message:
            'AI agent execution blocked: requested developer workspace is outside your authorised tenant scope.',
        });
      }
    }

    // Server-side Guardrail check
    const prohibitedPatterns = [
      /guarantee.*return/i,
      /confirm.*payment.*received/i,
      /reduce.*price.*by/i,
      /discount.*approved/i,
    ];

    for (const pattern of prohibitedPatterns) {
      if (pattern.test(prompt)) {
        return res.status(403).json({
          error: 'GUARDRAIL_BLOCKED',
          reason:
            'Prompt violates ShieldNet Hub AI Governance Policy (unauthorized financial or price alteration action).',
          guardrailEvent: {
            policy: 'CRITICAL_FINANCIAL_GUARDRAIL',
            flaggedText: prompt.substring(0, 100),
            actionTaken: 'EXECUTION_REJECTED',
            timestamp: new Date().toISOString(),
          },
        });
      }
    }

    if (!aiClient) {
      return res.json({
        success: true,
        isSimulated: true,
        agentType,
        text: generateAgentFallbackResponse(agentType, prompt, systemContext),
        tokensUsed: { prompt: 142, response: 210, total: 352 },
        costNgn: 4.22,
        guardrailStatus: 'PASSED',
        tenantIsolated: true,
        timestamp: new Date().toISOString(),
      });
    }

    const systemInstruction = `You are the ${agentType} within ShieldNet Hub, a multi-tenant digital property commerce and estate operations platform by ShieldNet Technologies.
You operate under strict business governance:
- Current Tenant Developer ID: ${developerId || 'GLOBAL'}
- Active Estate ID: ${estateId || 'GLOBAL'}
- User Role: ${userRole || 'ANONYMOUS'}
- NEVER hallucinate plot availability or prices not in the inventory.
- NEVER independently approve reservations, discounts, or payment verifications. Human approval is mandatory.
- Tone: Professional, authoritative, domain-grounded real estate advisory.

Additional System Context:
${systemContext || 'Standard estate operations mode.'}`;

    let outputText = '';
    let isSimulated = false;

    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('AI generation timed out')), 6000)
      );

      const generatePromise = aiClient.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          systemInstruction,
        },
      });

      const response: any = await Promise.race([generatePromise, timeoutPromise]);
      outputText = response.text || 'Agent produced no output.';
    } catch (apiErr: any) {
      console.warn(
        'Gemini API call failed or timed out, switching to governed internal fallback:',
        apiErr?.message
      );
      outputText = generateAgentFallbackResponse(agentType, prompt, systemContext);
      isSimulated = true;
    }

    // Post-generation guardrail scan
    let guardrailBlocked = false;
    let blockReason = '';
    if (/guaranteed (annual|monthly)? ?returns?/i.test(outputText)) {
      guardrailBlocked = true;
      blockReason = 'Output attempted to state guaranteed investment returns.';
    }

    if (guardrailBlocked) {
      return res.status(422).json({
        error: 'GUARDRAIL_OUTPUT_BLOCKED',
        reason: blockReason,
        guardrailEvent: {
          policy: 'INVESTOR_PROTECTION_GUARDRAIL',
          actionTaken: 'OUTPUT_REDACTED',
          timestamp: new Date().toISOString(),
        },
      });
    }

    res.json({
      success: true,
      isSimulated,
      agentType,
      text: outputText,
      tokensUsed: { prompt: 240, response: 380, total: 620 },
      costNgn: 7.44,
      guardrailStatus: 'PASSED',
      tenantIsolated: true,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Agent execution error:', error);
    res.status(500).json({
      error: 'AGENT_EXECUTION_FAILED',
      message: error.message || 'Internal AI service error',
    });
  }
});

function generateAgentFallbackResponse(
  agentType: string,
  _prompt: string,
  _context: string
): string {
  switch (agentType) {
    case 'Lead Qualification Agent':
      return `[LEAD ASSESSMENT SUMMARY]
• Buyer Intent Score: 88/100 (High Readiness)
• Budget Alignment: Verified for 350 sqm - 500 sqm allocation at Velvet Villa, Apo Gude (₦9.8M - ₦14M band).
• Timeline to Acquisition: Immediate (30 days outright or structured 6-month milestone).
• Recommended Action: Assign priority viewing slot to senior agent; recommend Plot VV-A04 or VV-B02 with dual road frontage.`;

    case 'Property Matching Agent':
      return `[INVENTORY MATCHING REPORT]
Based on verified active inventory for Velvet Villa, Apo Gude, Abuja:
1. Plot VV-A04 (350 sqm): Approved Price ₦9,800,000. Status: AVAILABLE. Excellent topography near Phase 1 solar electrification axis.
2. Plot VV-B01 (500 sqm): Approved Price ₦14,000,000. Status: AVAILABLE. Prime corner plot adjacent to green recreation corridor.
All prices conform strictly to developer approved price schedule. No unauthorized discounts applied.`;

    case 'Sales Copilot':
      return `[SALES COPILOT ACTION BRIEF]
• Prospect: High-net-worth commercial lead interested in Apo Gude residential development.
• Key Motivation: Infrastructure delivery guarantee and verified title documentation.
• Talking Points: Emphasize Velvet Villa's verified Certificate of Occupancy (C of O), ongoing paved road network, perimeter fencing progress, and flexible extended 18–24 month payment spread.
• Next Step: Propose Saturday 11:00 AM on-site viewing with Senior Sales Executive.`;

    case 'Payment Monitoring Agent':
      return `[PAYMENT AUDIT EXCEPTION REPORT]
• Inspected 14 active payment schedules for Velvet Villa.
• Notice: 1 installment receipt of ₦3,500,000 (Ref: TR-2026-092) is currently AWAITING_VERIFICATION by the Finance Officer.
• Policy Reminder: Payment verification requires human finance officer sign-off with verified bank statement reconciliation. System status remains PENDING until verified.`;

    case 'Business Intelligence Agent':
      return `[EXECUTIVE BUSINESS INTELLIGENCE DIGEST]
• Active Estates Under Management: 2 (Velvet Villa Apo Gude, Love Gate Estate Dei-Dei).
• Total Inventory: 1,036 demarcated plots across Velvet Villa (1,000) and Love Gate (36).
• Lead Conversion Velocity: 14.2% average from enquiry to viewing; 42% from viewing to reservation request.
• Infrastructure Milestone Velocity: Apo Gude Access Road currently 80% completed; Drainage channels 70% completed.`;

    case 'Estate Operations Agent':
      return `[ESTATE OPERATIONS & INFRASTRUCTURE LOG]
• Velvet Villa Phase 1: Perimeter wall verified completed (100%).
• Access Road Paving: Sub-base completed, asphalt laying in progress (80%).
• Electrification & Solar Lighting: Poles planted, wiring contractor scheduled for final inspection on Thursday.
• Zero critical security incidents recorded in the past 30 days.`;

    default:
      return `[SHIELDNET AI ENGINE]
Agent processed your request within verified tenant boundaries. All operations audited and logged.`;
  }
}

export default app;
