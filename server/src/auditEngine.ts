import { AuditRecommendation, FinalAudit, UserToolInput } from './types';

export class AuditEngine {
  public static run(inputs: UserToolInput[]): FinalAudit {
    const recommendations: AuditRecommendation[] = [];
    let totalMonthlySavings = 0;

    inputs.forEach((input) => {
      const rec = this.analyzeTool(input);
      recommendations.push(rec);
      totalMonthlySavings += rec.monthlySavings;
    });

    return {
      totalMonthlySavings,
      totalAnnualSavings: totalMonthlySavings * 12,
      recommendations,
      // Logic for[cite: 71]: Be honest if savings are low
      isHonestOptimal: totalMonthlySavings < 100,
      // Logic for[cite: 70]: Prominent Credex surfacing
      credexHeroTrigger: totalMonthlySavings > 500,
    };
  }

  private static analyzeTool(input: UserToolInput): AuditRecommendation {
    const { toolId, planId, seats, monthlySpend, useCase } = input;

    // --- CURSOR LOGIC ---
    if (toolId === 'cursor') {
      // Rule: Over-provisioning check
      if (useCase === 'writing' || useCase === 'research') {
        return {
          tool: 'Cursor',
          action: 'SWITCH',
          suggestedPlan: 'Claude Pro',
          monthlySavings: monthlySpend - 20,
          reason:
            'Cursor is a specialized IDE. Technical writing and research use cases are 100% covered by Claude Pro at a lower overhead.',
        };
      }
      // Rule: Pro+ Upgrade Logic for Heavy Agents
      if (planId === 'pro' && (input.monthlyOverages ?? 0) > 40) {
        return {
          tool: 'Cursor',
          action: 'UPGRADE',
          suggestedPlan: 'Pro+',
          monthlySavings: (input.monthlyOverages ?? 0) - 40,
          reason:
            'Regular on-demand overages exceed $40. Upgrading to Pro+ provides a 3x credit multiplier, stabilizing monthly burn.',
        };
      }
      // Rule: Credex Trigger [cite: 70, 185]
      if (seats >= 20 || monthlySpend * 12 >= 10000) {
        return {
          tool: 'Cursor',
          action: 'CREDEX_ARBITRAGE',
          suggestedPlan: 'Enterprise Credits',
          monthlySavings: monthlySpend * 0.5,
          reason:
            'Volume threshold met. Sourcing secondary market credits via Credex reduces cost by 50% while lifting rate limits.',
        };
      }
    }

    // --- CLAUDE API BREAKEVEN LOGIC ---
    if (toolId === 'claude_api' && input.tokenUsageMillions) {
      if (input.tokenUsageMillions > 200) {
        return {
          tool: 'Claude API',
          action: 'UPGRADE',
          suggestedPlan: 'Claude Max 20x',
          monthlySavings: monthlySpend - 200,
          reason:
            'At >200M tokens/mo, the Max 20x subscription is 18x cheaper than raw API billing for agentic workflows.',
        };
      }
    }

    // --- GITHUB COPILOT BUSINESS TRAP ---
    if (toolId === 'copilot' && planId === 'business' && !input.requiresSSO) {
      return {
        tool: 'GitHub Copilot',
        action: 'DOWNGRADE',
        suggestedPlan: 'Individual (Pro)',
        monthlySavings: (19 - 10) * seats,
        reason:
          'SSO/SAML compliance not required. Maintaining individual seats saves $108/yr per user with identical coding features.',
      };
    }

    // --- GEMINI MULTIMODAL EFFICIENCY ---
    if (useCase === 'multimodal' && toolId !== 'gemini') {
      return {
        tool: toolId,
        action: 'SWITCH',
        suggestedPlan: 'Gemini 3.1 Pro',
        monthlySavings: monthlySpend * 0.4,
        reason:
          "Gemini's native multimodal billing for video/audio analysis is 40-60% cheaper than frame-based competitors.",
      };
    }

    // DEFAULT: HONESTY LAYER [cite: 71]
    return {
      tool: toolId,
      action: 'KEEP',
      suggestedPlan: planId,
      monthlySavings: 0,
      reason: 'You are currently on the optimal plan for your usage profile.',
    };
  }
}
