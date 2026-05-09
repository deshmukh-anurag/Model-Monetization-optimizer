"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PRICING_2026 = void 0;
exports.PRICING_2026 = {
    verifiedDate: '2026-05-07',
    cursor: {
        hobby: 0,
        pro: 20,
        pro_plus: 60,
        ultra: 200,
        teams: 40,
        enterprise: null, // custom pricing
        source: 'https://cursor.com/pricing',
    },
    github_copilot: {
        free: 0,
        pro: 10,
        pro_plus: 39,
        business: 19,
        enterprise: 39,
        source: 'https://github.com/features/copilot/plans',
    },
    claude: {
        pro_monthly: 20,
        pro_annual_effective_monthly: 17, // $200 billed annually
        max_5x: 100,
        max_20x: 200,
        team_standard_monthly: 25,
        team_standard_annual_per_seat_monthly: 20,
        team_premium_monthly: 125,
        team_premium_annual_per_seat_monthly: 100,
        source: 'https://claude.com/pricing',
    },
    chatgpt: {
        // ChatGPT pricing is geo/currency localized; automated checks returned INR.
        // Keep these null until you decide which market/currency you want to model.
        go: null,
        plus: null,
        pro: null,
        business: null,
        enterprise: null, // custom
        source: 'https://chatgpt.com/pricing',
    },
    gemini: {
        // Unable to verify without authentication; do not assume.
        ai_plus: null,
        ai_pro: null,
        ai_ultra: null,
        source: 'https://one.google.com/explore-plan/gemini-advanced',
    },
    windsurf: {
        free: 0,
        pro: 20,
        max: 200,
        teams: 40,
        enterprise: null, // custom ("Let's talk")
        source: 'https://windsurf.com/pricing',
    },
};
