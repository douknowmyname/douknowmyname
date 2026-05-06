# WealthOS — Wealth Management System

## Original Problem Statement
Build a wealth management system per synopsis (RNSIT B9). A digital platform using Machine Learning to analyze user financial data (income, expenses, savings, age, goals) and provide personalized, diversified investment recommendations across Gold, Stocks, Mutual Funds, and Insurance. Includes risk profiling, portfolio allocation, predicted future returns, and visualizations (pie, bar, line, risk charts).

## Tech & Architecture
- **Backend**: FastAPI + MongoDB (motor async), Python 3.11
- **Frontend**: React 19, Tailwind CSS, shadcn/ui, Recharts, framer-motion-like CSS
- **Auth**: JWT (15m access + 7d refresh, httpOnly cookies + Bearer fallback), bcrypt, admin seed, brute-force lockout
- **ML**: Rule-based allocation engine (risk score 0–100, 3 tiers) + Claude Sonnet 4.5 narrative via `emergentintegrations`
- **Market data**: Alpha Vantage (stocks — quote, search, daily series), CoinGecko (gold via PAX Gold)

## User Personas
1. **Students / first-time investors** — need guidance with zero experience.
2. **Salaried professionals** — want to automate diversification and track goals.
3. **Retail investors** — want live prices + a second-opinion AI advisor.

## Core Requirements (from synopsis)
- Analyze income/expenses/savings.
- Classify users by risk appetite via ML.
- Recommend optimal allocation in Gold/Stocks/MF/Insurance.
- Predict future returns & risk.
- User-friendly, data-driven UI.

## Implemented (2026-05-06 — v0.1)
### Backend
- Auth: `/api/auth/register|login|logout|me` with httpOnly cookies, brute-force lockout, admin seed.
- Profile: `/api/profile` POST/GET — stores questionnaire and computes risk score + category.
- Transactions: `/api/transactions` CRUD + `/summary` (monthly + category totals).
- Goals: `/api/goals` with compound-growth simulation and on-track flag.
- Recommendations: `/api/recommendations/generate` runs rule-based allocation + Claude Sonnet 4.5 narrative, `/api/recommendations` returns latest.
- Market: `/api/market/stock/quote|search|daily`, `/api/market/gold` (60s TTL cache).
- Watchlist: `/api/watchlist` CRUD (unique per-user).
- Analytics: `/api/analytics/overview` (profile + reco + totals).

### Frontend Pages
- `/` Landing (hero + features)
- `/login`, `/register` (split-screen auth)
- `/onboarding` (9-step typeform-style risk questionnaire)
- `/dashboard` (bento KPI grid + risk card + allocation pie + cash-flow chart + AI advisor + gold + recent tx)
- `/portfolio` (allocation pie + breakdown table + projection line chart + Claude narrative + Regenerate)
- `/transactions` (add/delete with categories, running totals)
- `/goals` (create goals → compound-growth simulation chart, on-track status)
- `/markets` (stock search + watchlist with live quotes + gold widget)
- `/analytics` (pie + bar + radar + line + category-bar charts)
- `/profile` (edit risk-profile fields → auto-regenerate allocation)

### Design
- Dark theme per `/app/design_guidelines.json` (Archetype 4 — Swiss & High-Contrast).
- Palette: `#050505` background, `#111` surfaces, `#CCFF00` growth accent, `#FF3B30` decline, `#0055FF` neutral accent.
- Fonts: **Outfit** for text + **JetBrains Mono** for all numeric values.
- Flat cards with 1px zinc borders, no drop shadows.
- All interactive elements have kebab-case `data-testid`.

## Backlog (not yet implemented)
- P1: In-app transaction editing (only add/delete today).
- P1: Portfolio rebalancing alerts.
- P1: Detailed per-stock drilldown page with daily time-series chart (backend endpoint exists).
- P1: Export portfolio PDF / CSV.
- P2: Password reset + email verification flow.
- P2: Multi-currency support (currently INR + USD).
- P2: Admin analytics (aggregate user behaviour) on an admin dashboard.
- P2: Mobile-optimized sidebar (currently desktop-first).
- P2: Share read-only portfolio snapshot (conversion lever — brings friends as signups).

## Next Tasks
1. Add per-stock detail page hitting `/api/market/stock/daily` for a 30-day chart.
2. Add PDF export of the portfolio (client-side with html2pdf or server-side with reportlab).
3. Wire real SMS/email notifications for goal milestones.

## Test Credentials
See `/app/memory/test_credentials.md`.

## Keys / Env
- `EMERGENT_LLM_KEY` — universal Emergent key for Claude Sonnet 4.5
- `ALPHA_VANTAGE_KEY` — user-provided free key
- CoinGecko — no key
