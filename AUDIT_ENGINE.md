# Audit Engine Overview

This document explains the audit logic, input/output types, and pricing assumptions for the engine in `server/src/auditEngine.ts` and related types in `server/src/types.ts`.

## Purpose

The audit engine reviews AI tool usage and returns:

- A single recommendation per tool (keep, downgrade, upgrade, switch, or Credex arbitrage).
- Cross-tool overlap warnings where redundant tools create waste.
- Aggregate monthly and annual savings used by the UI.

## Core Types (from `server/src/types.ts`)

### UseCase

Allowed use cases are strict and match the input form:

- `coding`
- `writing`
- `data`
- `research`
- `mixed`

### ActionType

- `KEEP`: Current plan is already well-matched.
- `DOWNGRADE`: Cheaper plan from the same vendor still fits.
- `UPGRADE`: Current plan is too constrained; higher tier is recommended.
- `SWITCH`: A different vendor is materially cheaper or better-fit.
- `CONSOLIDATE`: Only used by overlap detection (not per-tool logic).
- `CREDEX_ARBITRAGE`: Large spend/seat count triggers secondary-market credits.

### UserToolInput

Required fields:

- `toolId`: Identifier like `cursor`, `copilot`, `claude`, `chatgpt`, `openai_api`.
- `planId`: Plan slug like `pro`, `enterprise`, `team_standard`.
- `seats`: Number of users.
- `monthlySpend`: Current spend in USD.
- `useCase`: One of the `UseCase` values.

Optional enrichment fields:

- `tokenUsageMillions`: Monthly API token volume (for API tools).
- `monthlyOverages`: Monthly overage charges on top of base plan.
- `requiresSSO`: Whether SSO/SAML is required.
- `requiresCompliance`: Whether SOC 2 / data residency / audit logs are required.
- `hitsRateLimits`: Whether rate limits are a real blocker.
- `billingCycle`: `monthly` or `annual` for billing optimizations.

### AuditRecommendation

- `tool`: Display name for the tool.
- `action`: One of `ActionType`.
- `suggestedPlan`: Human-readable recommendation.
- `monthlySavings`: Non-negative savings value (never negative).
- `annualSavings`: Always `monthlySavings * 12`.
- `reason`: Single-sentence justification.

### OverlapWarning

- `tools`: Tool IDs involved in redundancy.
- `reason`: Human explanation of overlap.
- `estimatedMonthlySavings`: Savings from consolidation.

### FinalAudit

- `totalMonthlySavings`: Sum of per-tool savings and overlap savings.
- `totalAnnualSavings`: `totalMonthlySavings * 12`.
- `recommendations`: One per input tool.
- `overlapWarnings`: Cross-tool redundancy findings.
- `isHonestOptimal`: `true` when savings are below $100/mo.
- `credexHeroTrigger`: `true` when savings exceed $500/mo.

## Pricing Assumptions (from `server/src/pricingData.ts`)

- All prices are USD and versioned under `PRICING_2026`.
- Each vendor section includes a `source` URL.
- `verifiedDate` is `2026-05-09`.

## Engine Flow (from `server/src/auditEngine.ts`)

1. `AuditEngine.run(inputs)` routes each input to `routeTool`.
2. Each per-tool function returns exactly one `AuditRecommendation`.
3. `detectOverlaps` scans the entire input list for redundant tools.
4. Savings are aggregated into `totalMonthlySavings` and `totalAnnualSavings`.
5. UI flags (`isHonestOptimal`, `credexHeroTrigger`) are derived from totals.

### Savings Guardrail

`rec(...)` clamps `monthlySavings` to a minimum of 0. If a recommendation costs more, it is treated as an `UPGRADE` with $0 savings.

### Credex Arbitrage Trigger

`credexArbitrage(...)` recommends Credex credits when:

- `seats >= 20`, or
- `monthlySpend * 12 >= 10,000`.

Savings are modeled at 50% (the conservative floor of a 40–65% discount range).

## Per-Tool Logic Summary

### Cursor (`auditCursor`)

- Writing/research use case: switch to Claude Pro.
- Seat/spend threshold: Credex arbitrage.
- Pro with large overages: upgrade to Pro+.
- Teams without rate-limit pressure and < 10 seats: downgrade to Pro.
- Otherwise: keep.

### GitHub Copilot (`auditGitHubCopilot`)

- Enterprise without compliance: downgrade to Business.
- Business without SSO/compliance: downgrade to Individual Pro.
- Pro with rate limits: upgrade to Pro+ (quality rec, $0 savings).
- Seat/spend threshold: Credex arbitrage.
- Otherwise: keep.

### Claude (`auditClaude`)

- Max 20x without rate limits: downgrade to Max 5x.
- Team plans with < 3 seats: downgrade to individual Pro if cheaper.
- Team Standard on monthly billing: switch to annual.
- Pro on monthly billing: switch to annual.
- Seat/spend threshold: Credex arbitrage.
- Otherwise: keep.

### Anthropic API (`auditClaudeAPI`)

- Token usage > 50M: switch to Claude Max 20x subscription.
- Moderate spend with low token usage: suggest Haiku routing.
- Seat/spend threshold: Credex arbitrage.
- Otherwise: keep.

### ChatGPT (`auditChatGPT`)

- Enterprise without compliance: downgrade to Business annual.
- Pro $200 without rate limits: downgrade to Pro $100.
- Business on monthly billing: switch to annual.
- Business without SSO/compliance and < 5 seats: downgrade to Plus.
- Plus for coding: switch to Cursor Pro + Claude Pro if cheaper.
- Go plan for professional use: upgrade to Plus (capability rec).
- Seat/spend threshold: Credex arbitrage.
- Otherwise: keep.

### OpenAI API (`auditOpenAIAPI`)

- Monthly spend > $100: route routine tasks to GPT-5.5 Mini.
- Seat/spend threshold: Credex arbitrage.
- Otherwise: keep.

### Gemini (`auditGemini`)

- AI Ultra without rate limits: downgrade to AI Pro.
- AI Pro for writing/research: downgrade to AI Plus.
- AI Pro with mixed use and > 1 seat: switch to Workspace Business Starter.
- Seat/spend threshold: Credex arbitrage.
- Otherwise: keep.

### Windsurf (`auditWindsurf`)

- Writing/research use case: switch to Claude Pro.
- Max without rate limits: downgrade to Pro.
- Teams < 5 seats without rate limits: downgrade to individual Pro.
- Seat/spend threshold: Credex arbitrage.
- Otherwise: keep.

### Enterprise Fallback

If a tool is unknown or on `enterprise`/`custom` plans, recommend a Credex enterprise review.

## Cross-Tool Overlap Detection

`detectOverlaps(...)` creates warnings for:

- Multiple general-purpose assistants (`claude` + `chatgpt`) for the same use case.
- Multiple coding IDEs (`cursor` + `windsurf`).
- ChatGPT Business/Enterprise + OpenAI API coexistence (duplicate billing).

These overlaps add to total savings and are surfaced as `overlapWarnings`.
