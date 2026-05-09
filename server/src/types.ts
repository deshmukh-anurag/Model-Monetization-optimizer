// UseCase values match the form options specified in the assignment brief exactly.
// Previous version had 'multimodal' and 'general' which don't exist in the spec.
export type UseCase = 'coding' | 'writing' | 'data' | 'research' | 'mixed';

export type ActionType =
  | 'KEEP'           // Already on optimal plan — be honest, no manufactured savings
  | 'DOWNGRADE'      // Cheaper plan from same vendor covers the use case
  | 'UPGRADE'        // Current plan is causing overage charges; upgrading is cheaper
  | 'SWITCH'         // Different vendor is substantially cheaper for this use case
  | 'CONSOLIDATE'    // Detected by the cross-tool overlap pass, not per-tool analysis
  | 'CREDEX_ARBITRAGE'; // Volume threshold met; secondary-market credits are cheaper

export interface UserToolInput {
  toolId: string;
  planId: string;
  seats: number;
  monthlySpend: number;
  useCase: UseCase;
  // Optional enrichment — collected by advanced form fields
  tokenUsageMillions?: number;  // Monthly token volume for API tools
  monthlyOverages?: number;     // USD in overage/burst charges on top of base plan
  requiresSSO?: boolean;        // SAML/SSO enforcement required by IT/security
  requiresCompliance?: boolean; // SOC 2 Type II, GDPR SCCs, data residency, audit logs
  hitsRateLimits?: boolean;     // Regularly throttled; rate limits are a real blocker
  billingCycle?: 'monthly' | 'annual'; // Whether currently on annual or monthly billing
}

export interface AuditRecommendation {
  tool: string;
  action: ActionType;
  suggestedPlan: string;
  monthlySavings: number;
  annualSavings: number; // Always monthlySavings * 12 — pre-computed for the UI
  reason: string;        // One sentence. A finance person should read this and agree.
}

// Detected after the per-tool pass — catches redundant spend across tools.
export interface OverlapWarning {
  tools: string[];       // Display names of the overlapping tools
  reason: string;
  estimatedMonthlySavings: number;
}

export interface FinalAudit {
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  recommendations: AuditRecommendation[];
  overlapWarnings: OverlapWarning[];
  // Drives two distinct UI states per the spec:
  isHonestOptimal: boolean;   // < $100/mo savings → "You're spending well"
  credexHeroTrigger: boolean; // > $500/mo savings → surface Credex prominently
}