import { describe, it, expect } from 'vitest';
import { AuditEngine } from '../src/auditEngine';
import { UserToolInput } from '../src/types';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function singleTool(overrides: Partial<UserToolInput> & Pick<UserToolInput, 'toolId' | 'planId' | 'monthlySpend' | 'useCase'>): UserToolInput {
  return { seats: 1, ...overrides };
}

// ---------------------------------------------------------------------------
// Audit engine tests (minimum 5 required by assignment spec)
// Run: npx vitest run
// ---------------------------------------------------------------------------

describe('AuditEngine', () => {

  // 1 ── Anthropic API heavy usage → flat subscription is cheaper
  it('recommends Claude Max 20x subscription over per-token billing at high volume', () => {
    const input = singleTool({
      toolId: 'claude_api',
      planId: 'api_direct',
      monthlySpend: 3600,
      useCase: 'coding',
      tokenUsageMillions: 250,
    });
    const result = AuditEngine.run([input]);
    const rec = result.recommendations[0];
    // Moving from pay-per-token to a subscription is a SWITCH, not an UPGRADE.
    // An UPGRADE would mean staying on the same vendor's plan hierarchy (e.g. Pro → Max).
    expect(rec.action).toBe('SWITCH');
    expect(rec.suggestedPlan).toContain('Max 20x');
    // $3600 API bill - $200 subscription = $3400/mo saved
    expect(rec.monthlySavings).toBe(3400);
    expect(rec.annualSavings).toBe(3400 * 12);
  });

  // 2 ── Cursor (coding IDE) for writing → wrong tool entirely
  it('flags Cursor as a mismatch for writing use cases and suggests Claude Pro', () => {
    const input = singleTool({
      toolId: 'cursor',
      planId: 'pro',
      monthlySpend: 20,
      useCase: 'writing',
    });
    const result = AuditEngine.run([input]);
    const rec = result.recommendations[0];
    expect(rec.action).toBe('SWITCH');
    // Use toContain so the assertion survives minor wording changes in the plan string
    expect(rec.suggestedPlan).toContain('Claude Pro');
    // Cursor Pro ($20) → Claude Pro ($20): net savings = 0 after guard
    // (switching for capability fit, not cost savings)
    expect(rec.monthlySavings).toBeGreaterThanOrEqual(0);
  });

  // 3 ── Credex arbitrage triggers at 20+ seats
  it('triggers Credex arbitrage at the 20-seat volume threshold', () => {
    const input = singleTool({
      toolId: 'cursor',
      planId: 'teams',
      seats: 25,
      monthlySpend: 1000,
      useCase: 'coding',
    });
    const result = AuditEngine.run([input]);
    const rec = result.recommendations[0];
    expect(rec.action).toBe('CREDEX_ARBITRAGE');
    // 50% conservative floor on secondary-market credit discount
    expect(rec.monthlySavings).toBe(500);
  });

  // 4 ── ChatGPT Pro $200 → Pro $100 (launched April 2026)
  // This replaces the original multimodal test: 'multimodal' is not a valid UseCase
  // in this codebase (spec lists: coding / writing / data / research / mixed).
  it('recommends ChatGPT Pro $100 over Pro $200 when rate limits are not a blocker', () => {
    const input = singleTool({
      toolId: 'chatgpt',
      planId: 'pro_200',
      monthlySpend: 200,
      useCase: 'research',
      hitsRateLimits: false,
    });
    const result = AuditEngine.run([input]);
    const rec = result.recommendations[0];
    expect(rec.action).toBe('DOWNGRADE');
    expect(rec.suggestedPlan).toContain('Pro $100');
    // $200 Pro → $100 Pro = $100/mo saved
    expect(rec.monthlySavings).toBe(100);
  });

  // 5 ── Honesty check: no savings manufactured for an already-optimal plan
  it('returns zero savings and sets isHonestOptimal for a well-matched plan', () => {
    const input = singleTool({
      toolId: 'copilot',
      planId: 'pro',
      monthlySpend: 10,
      useCase: 'coding',
    });
    const result = AuditEngine.run([input]);
    expect(result.totalMonthlySavings).toBe(0);
    expect(result.isHonestOptimal).toBe(true);
    expect(result.recommendations[0].action).toBe('KEEP');
  });

  // 6 ── Gemini Ultra → Pro downgrade (biggest single-tool saving in the engine)
  it('recommends Gemini Pro over Ultra when rate limits are not a blocker', () => {
    const input = singleTool({
      toolId: 'gemini',
      planId: 'ai_ultra',
      monthlySpend: 249.99,
      useCase: 'writing',
      hitsRateLimits: false,
    });
    const result = AuditEngine.run([input]);
    const rec = result.recommendations[0];
    expect(rec.action).toBe('DOWNGRADE');
    expect(rec.suggestedPlan).toContain('AI Pro');
    // $249.99 - $19.99 = $230/mo saved
    expect(rec.monthlySavings).toBeCloseTo(230, 0);
  });

  // 7 ── Annual billing opportunity is surfaced
  it('flags monthly billing on Claude Team Standard and recommends annual switch', () => {
    const input = singleTool({
      toolId: 'claude',
      planId: 'team_standard',
      seats: 10,
      monthlySpend: 250, // 10 seats × $25/mo
      useCase: 'mixed',
      billingCycle: 'monthly',
    });
    const result = AuditEngine.run([input]);
    const rec = result.recommendations[0];
    expect(rec.action).toBe('DOWNGRADE');
    expect(rec.suggestedPlan).toContain('annual');
    // ($25 - $20) × 10 seats = $50/mo saved
    expect(rec.monthlySavings).toBe(50);
  });

  // 8 ── Cross-tool overlap: two general-purpose AI assistants for the same use case
  it('detects redundant spend when Claude and ChatGPT are both used for writing', () => {
    const inputs: UserToolInput[] = [
      singleTool({ toolId: 'claude',   planId: 'pro', monthlySpend: 20,  useCase: 'writing' }),
      singleTool({ toolId: 'chatgpt',  planId: 'plus', monthlySpend: 20, useCase: 'writing' }),
    ];
    const result = AuditEngine.run(inputs);
    expect(result.overlapWarnings.length).toBeGreaterThan(0);
    const warning = result.overlapWarnings[0];
    expect(warning.tools).toContain('claude');
    expect(warning.tools).toContain('chatgpt');
    // Should surface the cheaper tool as the one to keep; the other is the saving
    expect(warning.estimatedMonthlySavings).toBeGreaterThan(0);
    // Total savings reflects the overlap finding
    expect(result.totalMonthlySavings).toBeGreaterThan(0);
  });

});