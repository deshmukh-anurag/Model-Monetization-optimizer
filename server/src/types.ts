export type UseCase = 'coding' | 'writing' | 'research' | 'multimodal' | 'general';

export interface UserToolInput {
  toolId: string;
  planId: string;
  seats: number;
  monthlySpend: number;
  useCase: UseCase;
  // Metadata for advanced logic
  tokenUsageMillions?: number;
  monthlyOverages?: number; // In USD
  requiresSSO?: boolean;
  requiresKnowledgeBase?: boolean;
  hitsRateLimits?: boolean;
}

export interface AuditRecommendation {
  tool: string;
  action: 'KEEP' | 'DOWNGRADE' | 'UPGRADE' | 'SWITCH' | 'CREDEX_ARBITRAGE';
  suggestedPlan: string;
  monthlySavings: number;
  reason: string;
}

export interface FinalAudit {
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  recommendations: AuditRecommendation[];
  isHonestOptimal: boolean; // For [cite: 71]
  credexHeroTrigger: boolean; // For [cite: 70]
}
