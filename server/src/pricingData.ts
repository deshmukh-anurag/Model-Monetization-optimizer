// All prices in USD. Every number traces to the source URL below.
// Pull fresh on submission day and update verifiedDate + any changed figures.

export const PRICING_2026 = {
  verifiedDate: '2026-05-09',

  cursor: {
    hobby: 0,
    pro: 20,       // $20/mo, no annual option
    pro_plus: 60,  // $60/mo — 3× credit multiplier vs Pro
    ultra: 200,    // $200/mo — highest individual tier
    teams: 40,     // $40/seat/mo
    enterprise: null, // Custom — "Let's talk"
    source: 'https://cursor.com/pricing',
  },

  github_copilot: {
    free: 0,
    pro: 10,        // $10/mo individual
    pro_plus: 39,   // $39/mo — access to premium models (Claude Sonnet, GPT-4o)
    business: 19,   // $19/seat/mo — includes SSO, org-wide policy, usage audit
    enterprise: 39, // $39/seat/mo — SAML, private model fine-tuning, IP indemnity
    source: 'https://github.com/features/copilot/plans',
  },

  claude: {
    free: 0,
    pro_monthly: 20,
    pro_annual_per_seat_monthly: 17,   // $200/yr billed annually → $16.67/mo effective
    max_5x: 100,   // 5× usage vs Pro
    max_20x: 200,  // 20× usage vs Pro; cheapest subscription path for heavy API-style use
    // Team plans require a minimum of 2 seats
    team_standard_monthly: 25,                  // $25/seat/mo month-to-month
    team_standard_annual_per_seat_monthly: 20,  // $20/seat/mo billed annually
    team_premium_monthly: 125,
    team_premium_annual_per_seat_monthly: 100,
    enterprise: null, // Custom pricing
    source: 'https://claude.ai/pricing',
  },

  // ChatGPT pricing verified May 2026.
  // Business dropped from $25 to $20/seat/month (annual) on April 2, 2026.
  // Pro $100 tier launched April 9, 2026 — covers most use cases formerly requiring Pro $200.
  chatgpt: {
    free: 0,
    go: 8,          // $8/mo — ads included (US), limited features; rarely correct for teams
    plus: 20,       // $20/mo — full model suite, 10× Deep Research, Sora, Agent Mode
    pro_100: 100,   // $100/mo — GPT-5.5 Pro + 5× Plus limits; launched April 9, 2026
    pro_200: 200,   // $200/mo — 20× Plus limits, 1M token context; only for extreme power users
    business_monthly_per_seat: 25,          // Month-to-month; includes SSO, SOC 2, 60+ integrations
    business_annual_per_seat_monthly: 20,   // Annual billing, per-seat per month
    enterprise: null, // Custom — adds data residency, role-based access, dedicated advisor
    source: 'https://chatgpt.com/pricing',
  },

  // Gemini is now sold under Google AI brand names (rebranded 2025).
  // Ultra $249.99/mo — very high; rarely justified unless running agentic workflows at scale.
  gemini: {
    free: 0,
    ai_plus: 7.99,    // Formerly "Google One Basic AI" — Gemini 3.1 Pro access, 200 GB storage
    ai_pro: 19.99,    // Formerly "Google One AI Premium / Gemini Advanced" — 1M context, 20 Deep Research/day
    ai_ultra: 249.99, // Highest tier — 120 Deep Research/day, Veo video, Gemini Agent, 30 TB storage
    workspace_per_seat_monthly: 14, // Google Workspace Business Starter — Gemini now bundled since Jan 2025
    enterprise: null, // Custom via Google Cloud / Vertex AI
    source: 'https://one.google.com/explore-plan/gemini-advanced',
  },

  windsurf: {
    free: 0,
    pro: 20,        // $20/mo — 500 flow action credits + unlimited tab completions
    max: 200,       // $200/mo — 5000 flow credits, all models, no rate limits
    teams: 40,      // $40/seat/mo
    enterprise: null, // Custom
    source: 'https://windsurf.com/pricing',
  },

  // OpenAI API — pay-per-token, billed separately from ChatGPT subscriptions.
  // GPT-5.5 rates as of April 23, 2026. Mini rates are dramatically cheaper for routine tasks.
  openai_api: {
    gpt55_input_per_million: 5.00,
    gpt55_output_per_million: 30.00,
    gpt55_mini_input_per_million: 0.40,  // ~12.5× cheaper than GPT-5.5 for input
    gpt55_mini_output_per_million: 1.60, // ~18.75× cheaper for output
    // Routing takeaway: any task that doesn't need frontier reasoning should hit Mini.
    source: 'https://openai.com/api/pricing',
  },

  // Anthropic API — pay-per-token.
  // Claude Sonnet 4.6 rates as of May 2026. Use Max subscriptions above ~200M tokens/mo.
  anthropic_api: {
    sonnet_input_per_million: 3.00,
    sonnet_output_per_million: 15.00,
    haiku_input_per_million: 0.80,  // Haiku is the right default for high-volume, low-complexity tasks
    haiku_output_per_million: 4.00,
    // Breakeven vs Claude Max 20x ($200/mo):
    // $200 / $3 per M input ≈ 67M input tokens before subscription wins.
    // At mixed i/o the breakeven is roughly 30-50M tokens/mo depending on ratio.
    source: 'https://www.anthropic.com/pricing',
  },
} as const;

export type Pricing2026 = typeof PRICING_2026;