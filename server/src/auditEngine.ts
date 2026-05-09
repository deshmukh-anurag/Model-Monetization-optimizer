import {
  ActionType,
  AuditRecommendation,
  FinalAudit,
  OverlapWarning,
  UserToolInput,
} from './types';
import { PRICING_2026 } from './pricingData';

const P = PRICING_2026;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function rec(
  tool: string,
  action: ActionType,
  suggestedPlan: string,
  monthlySavings: number,
  reason: string
): AuditRecommendation {
  // Guard: savings can never be negative. A recommendation that costs more money
  // is an UPGRADE for capability, not an audit finding.
  const safe = Math.max(0, monthlySavings);
  return {
    tool,
    action,
    suggestedPlan,
    monthlySavings: safe,
    annualSavings: safe * 12,
    reason,
  };
}

function keep(tool: string, planId: string): AuditRecommendation {
  return rec(tool, 'KEEP', planId, 0, 'Current plan is well-matched to this usage profile.');
}

// Credex arbitrage kicks in at: >= 20 seats OR >= $10k annual spend.
// The 50% savings estimate is conservative — Credex sources credits from companies
// that overforecast, typically at 40–65% off retail. 50% is the floor of that range.
function credexArbitrage(
  tool: string,
  monthlySpend: number,
  seats: number
): AuditRecommendation | null {
  if (seats >= 20 || monthlySpend * 12 >= 10_000) {
    return rec(
      tool,
      'CREDEX_ARBITRAGE',
      'Credex enterprise credits',
      monthlySpend * 0.5,
      `At ${seats >= 20 ? `${seats} seats` : `$${monthlySpend * 12}/yr`}, sourcing secondary-market credits via Credex typically cuts cost 40–65% (modelled at 50%) while preserving or lifting rate limits.`
    );
  }
  return null;
}

// ---------------------------------------------------------------------------
// Per-tool audit logic
// Each function returns a single AuditRecommendation.
// Rules are ordered: most impactful first, with a KEEP default at the bottom.
// ---------------------------------------------------------------------------

function auditCursor(input: UserToolInput): AuditRecommendation {
  const { planId, seats, monthlySpend, useCase, monthlyOverages, hitsRateLimits } = input;

  // Cursor is a coding IDE. Non-coding use cases are misfits.
  if (useCase === 'writing' || useCase === 'research') {
    return rec(
      'Cursor',
      'SWITCH',
      'Claude Pro ($20/mo)',
      monthlySpend - P.claude.pro_monthly,
      'Cursor is an IDE optimised for code generation; writing and research use cases are fully covered by Claude Pro at a lower cost with no capability trade-off.'
    );
  }

  // Volume threshold → Credex arbitrage
  const arb = credexArbitrage('Cursor', monthlySpend, seats);
  if (arb) return arb;

  // Pro with consistent overages → upgrading to Pro+ is cheaper than paying overages
  if (planId === 'pro' && (monthlyOverages ?? 0) > 40) {
    return rec(
      'Cursor',
      'UPGRADE',
      `Pro+ ($${P.cursor.pro_plus}/mo)`,
      (monthlyOverages ?? 0) - (P.cursor.pro_plus - P.cursor.pro),
      `Monthly overages of $${monthlyOverages} exceed the $40 step-up cost to Pro+, which bundles a 3× credit multiplier and eliminates burst charges.`
    );
  }

  // Teams plan without hitting rate limits
  if (planId === 'teams' && !hitsRateLimits && seats < 10) {
    return rec(
      'Cursor',
      'DOWNGRADE',
      `Pro ($${P.cursor.pro}/user/mo)`,
      (P.cursor.teams - P.cursor.pro) * seats,
      `Team rate limits are not a current blocker; ${seats} individual Pro seats cost $${P.cursor.pro * seats}/mo vs $${P.cursor.teams * seats}/mo for Teams.`
    );
  }

  return keep('Cursor', planId);
}

function auditGitHubCopilot(input: UserToolInput): AuditRecommendation {
  const { planId, seats, monthlySpend, requiresSSO, requiresCompliance } = input;

  // Enterprise → Business unless compliance/IP indemnity features are required
  if (planId === 'enterprise' && !requiresCompliance) {
    const saving = (P.github_copilot.enterprise - P.github_copilot.business) * seats;
    return rec(
      'GitHub Copilot',
      'DOWNGRADE',
      `Business ($${P.github_copilot.business}/seat/mo)`,
      saving,
      `Enterprise adds IP indemnity and private model fine-tuning; without a compliance requirement, Business delivers identical day-to-day coding features at $${saving}/mo less.`
    );
  }

  // Business → Individual Pro: SSO is the only meaningful feature delta
  if (planId === 'business' && !requiresSSO && !requiresCompliance) {
    const saving = (P.github_copilot.business - P.github_copilot.pro) * seats;
    return rec(
      'GitHub Copilot',
      'DOWNGRADE',
      `Individual Pro ($${P.github_copilot.pro}/seat/mo)`,
      saving,
      `SSO/SAML and org-wide policy enforcement are not required; individual Pro seats deliver identical code completion and chat at $${saving}/mo less.`
    );
  }

  // Pro+ check — only recommend if they're on plain Pro and hitting rate limits
  if (planId === 'pro' && input.hitsRateLimits) {
    return rec(
      'GitHub Copilot',
      'UPGRADE',
      `Pro+ ($${P.github_copilot.pro_plus}/seat/mo)`,
      0, // Costs more — this is a quality recommendation, not a savings one
      'Pro+ unlocks Claude Sonnet and GPT-4o completions; worth the premium if rate limits on Pro are blocking productivity.'
    );
  }

  // Volume trigger
  const arb = credexArbitrage('GitHub Copilot', monthlySpend, seats);
  if (arb) return arb;

  return keep('GitHub Copilot', planId);
}

function auditClaude(input: UserToolInput): AuditRecommendation {
  const { planId, seats, monthlySpend, hitsRateLimits, billingCycle } = input;

  // Max 20x → Max 5x: unless they're genuinely saturating 5x limits
  if (planId === 'max_20x' && !hitsRateLimits) {
    const saving = P.claude.max_20x - P.claude.max_5x;
    return rec(
      'Claude',
      'DOWNGRADE',
      `Max 5x ($${P.claude.max_5x}/mo)`,
      saving,
      `Max 20x is justified only for continuous agentic pipelines; without consistent rate-limit pressure, Max 5x delivers the same model access at $${saving}/mo less.`
    );
  }

  // Team plans with very few seats → individual subscriptions are cheaper
  if ((planId === 'team_standard' || planId === 'team_premium') && seats < 3) {
    const individualCost = P.claude.pro_monthly * seats;
    const teamCost = monthlySpend;
    if (teamCost > individualCost) {
      return rec(
        'Claude',
        'DOWNGRADE',
        `Pro individual per seat ($${P.claude.pro_monthly}/seat/mo)`,
        teamCost - individualCost,
        `Team plan minimum requirements and overhead pricing make ${seats} individual Pro seats ($${individualCost}/mo) cheaper than the Team plan ($${teamCost}/mo) for teams this small.`
      );
    }
  }

  // Annual billing opportunity for Team Standard on monthly billing
  if (planId === 'team_standard' && billingCycle === 'monthly') {
    const saving = (P.claude.team_standard_monthly - P.claude.team_standard_annual_per_seat_monthly) * seats;
    if (saving > 0) {
      return rec(
        'Claude',
        'DOWNGRADE',
        `Team Standard annual ($${P.claude.team_standard_annual_per_seat_monthly}/seat/mo)`,
        saving,
        `Switching to annual billing reduces the per-seat rate from $${P.claude.team_standard_monthly} to $${P.claude.team_standard_annual_per_seat_monthly}, saving $${saving}/mo ($${saving * 12}/yr) at current team size.`
      );
    }
  }

  // Annual billing for Pro
  if (planId === 'pro' && billingCycle === 'monthly') {
    const saving = (P.claude.pro_monthly - P.claude.pro_annual_per_seat_monthly) * seats;
    return rec(
      'Claude',
      'DOWNGRADE',
      `Pro annual ($${P.claude.pro_annual_per_seat_monthly}/seat/mo)`,
      saving,
      `Annual billing reduces the effective monthly rate from $${P.claude.pro_monthly} to $${P.claude.pro_annual_per_seat_monthly}/seat, saving $${saving * 12}/yr with no feature change.`
    );
  }

  // Volume trigger for large team plans
  const arb = credexArbitrage('Claude', monthlySpend, seats);
  if (arb) return arb;

  return keep('Claude', planId);
}

function auditClaudeAPI(input: UserToolInput): AuditRecommendation {
  const { monthlySpend, tokenUsageMillions } = input;

  // Heavy API usage → Max subscription is dramatically cheaper
  // At ~30–50M tokens/mo (mixed i/o), Max 20x ($200) beats per-token billing.
  if (tokenUsageMillions && tokenUsageMillions > 50) {
    const saving = monthlySpend - P.claude.max_20x;
    return rec(
      'Anthropic API',
      'SWITCH',
      `Claude Max 20x ($${P.claude.max_20x}/mo subscription)`,
      saving,
      `At ${tokenUsageMillions}M tokens/mo, the Max 20x flat subscription at $${P.claude.max_20x}/mo undercuts per-token API billing of ~$${monthlySpend}/mo; high-volume agentic workflows also benefit from lifted rate limits.`
    );
  }

  // Moderate usage: suggest Haiku model routing for non-frontier tasks
  if (monthlySpend > 50 && (!tokenUsageMillions || tokenUsageMillions < 50)) {
    return rec(
      'Anthropic API',
      'DOWNGRADE',
      'Model routing: Haiku for routine tasks',
      monthlySpend * 0.4,
      `Routing simple classification, summarisation, and extraction tasks to Claude Haiku (${P.anthropic_api.haiku_input_per_million}/${ P.anthropic_api.haiku_output_per_million} per 1M tokens) instead of Sonnet typically cuts API spend 35–50% with no user-facing quality difference.`
    );
  }

  // Volume threshold
  const arb = credexArbitrage('Anthropic API', monthlySpend, input.seats);
  if (arb) return arb;

  return keep('Anthropic API', input.planId);
}

function auditChatGPT(input: UserToolInput): AuditRecommendation {
  const { planId, seats, monthlySpend, requiresSSO, requiresCompliance, hitsRateLimits, billingCycle, useCase } = input;

  // Enterprise → Business unless data residency or dedicated SLA is a real requirement
  if (planId === 'enterprise' && !requiresCompliance) {
    return rec(
      'ChatGPT',
      'DOWNGRADE',
      `Business ($${P.chatgpt.business_annual_per_seat_monthly}/seat/mo annual)`,
      monthlySpend - P.chatgpt.business_annual_per_seat_monthly * seats,
      'Enterprise adds multi-region data residency, dedicated AI advisors, and 24/7 SLA; without a compliance requirement, Business delivers SSO, SOC 2, and admin controls at a fraction of the cost.'
    );
  }

  // Pro $200 → Pro $100: the $100 tier launched April 9, 2026 and covers 5× Plus limits
  // Recommend downgrade unless they regularly saturate the 5× ceiling
  if (planId === 'pro_200' && !hitsRateLimits) {
    const saving = P.chatgpt.pro_200 - P.chatgpt.pro_100;
    return rec(
      'ChatGPT',
      'DOWNGRADE',
      `Pro $100 ($${P.chatgpt.pro_100}/mo)`,
      saving,
      `The $100 Pro tier (launched April 2026) includes GPT-5.5 Pro and 5× Plus limits; $200 is only justified if you regularly saturate those 5× ceilings or need 250 Deep Research runs/mo.`
    );
  }

  // Business on monthly billing → switch to annual
  if (planId === 'business' && billingCycle === 'monthly') {
    const saving = (P.chatgpt.business_monthly_per_seat - P.chatgpt.business_annual_per_seat_monthly) * seats;
    if (saving > 0) {
      return rec(
        'ChatGPT',
        'DOWNGRADE',
        `Business annual ($${P.chatgpt.business_annual_per_seat_monthly}/seat/mo)`,
        saving,
        `Switching Business to annual billing reduces the per-seat rate from $${P.chatgpt.business_monthly_per_seat} to $${P.chatgpt.business_annual_per_seat_monthly}/mo, saving $${saving}/mo ($${saving * 12}/yr) at current team size.`
      );
    }
  }

  // Business without SSO/compliance → individual Plus is cheaper for small teams
  if (planId === 'business' && !requiresSSO && !requiresCompliance && seats < 5) {
    const plusCost = P.chatgpt.plus * seats;
    const businessCost = P.chatgpt.business_annual_per_seat_monthly * seats;
    if (businessCost > plusCost) {
      return rec(
        'ChatGPT',
        'DOWNGRADE',
        `Plus individual ($${P.chatgpt.plus}/seat/mo)`,
        businessCost - plusCost,
        `Without SSO, SOC 2, or shared workspaces, ${seats} individual Plus subscriptions at $${plusCost}/mo cost less than Business at $${businessCost}/mo with no meaningful feature loss for a team this size.`
      );
    }
  }

  // Plus for coding → Cursor Pro + Claude Pro is a better-fit stack
  if (planId === 'plus' && useCase === 'coding') {
    const cursorPlusClaude = P.cursor.pro + P.claude.pro_monthly; // $40/mo
    const saving = P.chatgpt.plus - cursorPlusClaude;
    if (saving > 0) {
      return rec(
        'ChatGPT',
        'SWITCH',
        'Cursor Pro + Claude Pro ($40/mo combined)',
        saving,
        'For coding-first workflows, Cursor (IDE-native AI) + Claude Pro is a more capable stack than ChatGPT Plus at the same or lower total cost.'
      );
    }
  }

  // Go plan for professional use → a false economy
  if (planId === 'go' && (useCase === 'coding' || useCase === 'data' || useCase === 'research')) {
    // This costs more but is a real recommendation — flag as UPGRADE with 0 savings
    return rec(
      'ChatGPT',
      'UPGRADE',
      `Plus ($${P.chatgpt.plus}/mo)`,
      0,
      `The Go tier ($${P.chatgpt.go}/mo) lacks Agent Mode, full Deep Research, and GPT-5.5 — features material to ${useCase} workflows. The $12/mo step to Plus pays for itself quickly in capability.`
    );
  }

  // Volume trigger
  const arb = credexArbitrage('ChatGPT', monthlySpend, seats);
  if (arb) return arb;

  return keep('ChatGPT', planId);
}

function auditOpenAIAPI(input: UserToolInput): AuditRecommendation {
  const { monthlySpend, seats, tokenUsageMillions } = input;

  // High spend: model routing to Mini is the biggest lever
  if (monthlySpend > 100) {
    return rec(
      'OpenAI API',
      'DOWNGRADE',
      'GPT-5.5 Mini for routine tasks + GPT-5.5 for frontier tasks',
      monthlySpend * 0.45,
      `GPT-5.5 Mini costs $${P.openai_api.gpt55_mini_input_per_million}/$${P.openai_api.gpt55_mini_output_per_million} per 1M tokens vs $${P.openai_api.gpt55_input_per_million}/$${P.openai_api.gpt55_output_per_million} for GPT-5.5; routing classification, extraction, and summarisation tasks to Mini typically cuts spend 40–55% with no user-visible quality difference.`
    );
  }

  // Large team spending on API while also having ChatGPT Business → overlap (handled in cross-tool pass)
  // Here just catch the Credex threshold
  const arb = credexArbitrage('OpenAI API', monthlySpend, seats);
  if (arb) return arb;

  return keep('OpenAI API', input.planId);
}

function auditGemini(input: UserToolInput): AuditRecommendation {
  const { planId, seats, monthlySpend, useCase, hitsRateLimits } = input;

  // Ultra is $249.99/mo — only justified for very heavy agentic/multimodal workflows
  if (planId === 'ai_ultra' && !hitsRateLimits) {
    const saving = P.gemini.ai_ultra - P.gemini.ai_pro;
    return rec(
      'Gemini',
      'DOWNGRADE',
      `Google AI Pro ($${P.gemini.ai_pro}/mo)`,
      saving,
      `Google AI Ultra is designed for users running 100+ Deep Research sessions/day and Gemini Agent workflows; without hitting those limits, Google AI Pro at $${P.gemini.ai_pro}/mo delivers the same Gemini 3.1 Pro model at $${saving}/mo less.`
    );
  }

  // Pro for light use cases → Plus is sufficient
  if (planId === 'ai_pro' && (useCase === 'writing' || useCase === 'research') && !hitsRateLimits) {
    const saving = P.gemini.ai_pro - P.gemini.ai_plus;
    return rec(
      'Gemini',
      'DOWNGRADE',
      `Google AI Plus ($${P.gemini.ai_plus}/mo)`,
      saving,
      `Google AI Plus provides Gemini 3.1 Pro access with a 1M-token context window; the step to Pro adds Deep Research volume and priority processing that ${useCase} workflows rarely need, at $${saving}/mo more.`
    );
  }

  // Users in Google Workspace: Gemini is already bundled — separate subscription is redundant
  if (planId === 'ai_pro' && useCase === 'mixed' && seats > 1) {
    return rec(
      'Gemini',
      'SWITCH',
      `Google Workspace Business Starter ($${P.gemini.workspace_per_seat_monthly}/seat/mo — Gemini included)`,
      (P.gemini.ai_pro - P.gemini.workspace_per_seat_monthly) * seats,
      `Google Workspace Business Starter bundles Gemini 3.1 Pro access for all users at $${P.gemini.workspace_per_seat_monthly}/seat/mo — paying a separate Google AI Pro subscription on top of Workspace is double-billing for the same model.`
    );
  }

  // Volume trigger (Ultra at scale can be negotiated through enterprise or Credex)
  const arb = credexArbitrage('Gemini', monthlySpend, seats);
  if (arb) return arb;

  return keep('Gemini', planId);
}

function auditWindsurf(input: UserToolInput): AuditRecommendation {
  const { planId, seats, monthlySpend, useCase, hitsRateLimits } = input;

  // Non-coding use cases: Windsurf is an IDE, same logic as Cursor
  if (useCase === 'writing' || useCase === 'research') {
    return rec(
      'Windsurf',
      'SWITCH',
      'Claude Pro ($20/mo)',
      monthlySpend - P.claude.pro_monthly,
      'Windsurf is a code-generation IDE; writing and research workflows are better served by Claude Pro at the same or lower price point.'
    );
  }

  // Max plan without consistently hitting rate limits
  if (planId === 'max' && !hitsRateLimits) {
    const saving = P.windsurf.max - P.windsurf.pro;
    return rec(
      'Windsurf',
      'DOWNGRADE',
      `Pro ($${P.windsurf.pro}/mo)`,
      saving,
      `Windsurf Max is only justified when 500 monthly flow action credits are exhausted; without sustained rate-limit pressure, Pro at $${P.windsurf.pro}/mo covers typical engineering workloads at $${saving}/mo less.`
    );
  }

  // Teams without Credex threshold: check if individual Pro seats are cheaper
  if (planId === 'teams' && seats < 5 && !hitsRateLimits) {
    const proTotal = P.windsurf.pro * seats;
    const teamsTotal = P.windsurf.teams * seats;
    if (teamsTotal > proTotal) {
      return rec(
        'Windsurf',
        'DOWNGRADE',
        `Pro individual ($${P.windsurf.pro}/seat/mo)`,
        teamsTotal - proTotal,
        `For ${seats} seats, individual Pro subscriptions at $${proTotal}/mo cost less than the Teams plan at $${teamsTotal}/mo; Teams adds admin controls that small teams rarely need.`
      );
    }
  }

  // Volume trigger
  const arb = credexArbitrage('Windsurf', monthlySpend, seats);
  if (arb) return arb;

  return keep('Windsurf', planId);
}

// Enterprise fallback: any tool on an enterprise plan we can't price
function enterpriseFallback(toolDisplayName: string): AuditRecommendation {
  return rec(
    toolDisplayName,
    'CREDEX_ARBITRAGE',
    'Credex enterprise review',
    0,
    `Enterprise pricing is custom; Credex specialises in negotiating and sourcing discounted credits at this tier — book a free consultation to benchmark your contract against market rates.`
  );
}

// ---------------------------------------------------------------------------
// Cross-tool overlap detection (runs after per-tool pass)
// ---------------------------------------------------------------------------

function detectOverlaps(inputs: UserToolInput[]): OverlapWarning[] {
  const warnings: OverlapWarning[] = [];
  const toolIds = inputs.map((i) => i.toolId);

  // Redundant general-purpose AI assistants for the same use case
  const generalAI = inputs.filter(
    (i) =>
      ['claude', 'chatgpt'].includes(i.toolId) &&
      (i.useCase === 'writing' || i.useCase === 'research' || i.useCase === 'mixed')
  );
  if (generalAI.length >= 2) {
    const cheaperTool = generalAI.reduce((a, b) => (a.monthlySpend < b.monthlySpend ? a : b));
    const saveable = generalAI.reduce((sum, t) => sum + t.monthlySpend, 0) - cheaperTool.monthlySpend;
    warnings.push({
      tools: generalAI.map((t) => t.toolId),
      reason: `Paying for multiple general-purpose AI assistants (${generalAI.map((t) => t.toolId).join(' + ')}) for ${generalAI[0].useCase} use creates redundant spend — consolidating to the best-fit tool and cancelling the other saves $${saveable}/mo.`,
      estimatedMonthlySavings: saveable,
    });
  }

  // Redundant coding assistants: Cursor + Windsurf, or Cursor + GitHub Copilot
  const codingIDEs = inputs.filter((i) =>
    ['cursor', 'windsurf'].includes(i.toolId)
  );
  if (codingIDEs.length >= 2) {
    const cheaperIDE = codingIDEs.reduce((a, b) => (a.monthlySpend < b.monthlySpend ? a : b));
    const saveable = codingIDEs.reduce((sum, t) => sum + t.monthlySpend, 0) - cheaperIDE.monthlySpend;
    warnings.push({
      tools: codingIDEs.map((t) => t.toolId),
      reason: `Cursor and Windsurf are both AI-native coding IDEs with overlapping feature sets; most engineering teams use one or the other — eliminating the duplicate saves $${saveable}/mo.`,
      estimatedMonthlySavings: saveable,
    });
  }

  // OpenAI API + ChatGPT Business: API users with a ChatGPT Business subscription
  // often duplicate use cases that could be served by one billing relationship
  if (toolIds.includes('openai_api') && toolIds.includes('chatgpt')) {
    const apiInput = inputs.find((i) => i.toolId === 'openai_api')!;
    const chatInput = inputs.find((i) => i.toolId === 'chatgpt')!;
    if (chatInput.planId === 'business' || chatInput.planId === 'enterprise') {
      warnings.push({
        tools: ['openai_api', 'chatgpt'],
        reason: `Running both a ChatGPT Business subscription and direct OpenAI API access means you're paying for two overlapping OpenAI billing relationships — audit which product each team actually uses and consider consolidating to a single commercial agreement.`,
        estimatedMonthlySavings: Math.min(apiInput.monthlySpend, chatInput.monthlySpend) * 0.3,
      });
    }
  }

  return warnings;
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

export class AuditEngine {
  public static run(inputs: UserToolInput[]): FinalAudit {
    const recommendations: AuditRecommendation[] = inputs.map((input) =>
      AuditEngine.routeTool(input)
    );

    const overlapWarnings = detectOverlaps(inputs);

    const totalMonthlySavings =
      recommendations.reduce((sum, r) => sum + r.monthlySavings, 0) +
      overlapWarnings.reduce((sum, w) => sum + w.estimatedMonthlySavings, 0);

    return {
      totalMonthlySavings,
      totalAnnualSavings: totalMonthlySavings * 12,
      recommendations,
      overlapWarnings,
      isHonestOptimal: totalMonthlySavings < 100,
      credexHeroTrigger: totalMonthlySavings > 500,
    };
  }

  private static routeTool(input: UserToolInput): AuditRecommendation {
    const { toolId, planId } = input;

    switch (toolId) {
      case 'cursor':       return auditCursor(input);
      case 'copilot':      return auditGitHubCopilot(input);
      case 'claude':       return auditClaude(input);
      case 'claude_api':
      case 'anthropic_api': return auditClaudeAPI(input);
      case 'chatgpt':      return auditChatGPT(input);
      case 'openai_api':   return auditOpenAIAPI(input);
      case 'gemini':       return auditGemini(input);
      case 'windsurf':     return auditWindsurf(input);

      default:
        // Unknown tool or enterprise-only plan with no pricing data
        if (planId === 'enterprise' || planId === 'custom') {
          return enterpriseFallback(toolId);
        }
        return keep(toolId, planId);
    }
  }
}