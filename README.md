# CloudWise — Cloud Cost & Architecture Advisor

## 1. Project Overview

CloudWise helps developers and engineering teams compare cloud service models (**IaaS**, **PaaS**, **SaaS**) and deployment models (**Public**, **Private**, **Hybrid**, **Community**), estimate 720-hour monthly costs using a transparent rate card, inspect rule-based architecture recommendations, and simulate 24-hour autoscaling elasticity under a 1-hour scale-up delay.

## 2. Student & Problem Identification

- **Student Name:** Harshit Sharma
- **Roll Number:** `2500320100547`
- **Problem Number:** `2` (`Problem 2 — CloudWise`)
- **Subject:** Fundamental Cloud Computing (`25VA302`)

## 3. Links & Deployment

- **GitHub Repository:** https://github.com/Harshit-638/CloudWise
- **Live Deployment URL:** https://cloud-wise-gz7c.vercel.app
- **Health Endpoint URL:** https://cloud-wise-gz7c.vercel.app/health (local: `http://localhost:3000/health`)

## 4. Architecture Diagram

```mermaid
flowchart LR
  Browser["Browser (Next.js App Router UI)"] -->|"Interactive Forms & Charts"| Pages["/ , /advisor , /simulator , /scenarios , /scenario/[id] , /how-we-decide"]
  Pages -->|"POST /api/estimate"| EstAPI["Next.js Route Handler (/api/estimate)"]
  EstAPI --> Validation["Workload Validation (workload.ts)"]
  EstAPI --> Cost["720h Cost Engine (cost.ts)"]
  EstAPI --> Rec["Recommendation Engine (recommendation.ts)"]
  EstAPI --> Elas["24h Elasticity Simulator (elasticity.ts)"]
  Pages -->|"GET / POST / DELETE /api/scenarios"| ScenAPI["Next.js Route Handlers (/api/scenarios, /api/scenarios/[id])"]
  ScenAPI -->|"Parameterized SQL (@neondatabase/serverless)"| Neon[("Neon Serverless PostgreSQL")]
  Health["GET /health"] -->|"VERCEL_GIT_COMMIT_SHA or git rev-parse"| Commit["Live Short Git SHA"]
```

Flow: **Browser → Next.js frontend → Next.js API routes → Cost/Recommendation/Elasticity engines → Neon PostgreSQL** (hosted on **Vercel Hobby** + **Neon Free Tier**).

## 5. Cloud Services Used by Layer

| Layer | Technology / Service | Tier |
| --- | --- | --- |
| Presentation & Routing | Next.js App Router, React, TypeScript, Tailwind CSS | Open-source |
| Compute / Hosting | Vercel Serverless / Node.js Runtime | Free / Hobby |
| Database Persistence | Neon Serverless PostgreSQL (`@neondatabase/serverless`) | Free Tier |
| Version Control | Git & GitHub (`Harshit-638/CloudWise`) | Free |

## 6. Official Parameters & Rate-Card Modelling Rules

Defined in `src/config/cloudwise.ts`:

- **Target utilisation:** `70%` (`0.70`)
- **Minimum instances:** `1`
- **Scale-up delay:** `1 hour`
- **Month duration:** `720 hours` (`30 × 24`)

Instance sizing formula:

```text
max(1, ceil(requests_per_second / (instance_capacity * 0.70)))
```

| Model | Rate | Capacity |
| --- | --- | --- |
| IaaS Small | `₹4/hour` | `100 RPS` (`70 RPS @ 70%`) |
| IaaS Medium | `₹8/hour` | `200 RPS` (`140 RPS @ 70%`) |
| IaaS Large | `₹16/hour` | `400 RPS` (`280 RPS @ 70%`) |
| Reserved IaaS | `40% discount` | All `720 hours` charged |
| PaaS | `₹6/hour/instance` | `150 RPS` (`105 RPS @ 70%`) |
| SaaS | `₹150/user/month` | Unlimited |
| On-premise | `₹2,40,000 / 36 mos + ₹3,000/month` | `400 RPS` (`280 RPS @ 70%`) |
| Storage | `₹2/GB/month` | — |
| Data transfer out | `₹5/GB` | — |

**Rate-Card-Based Modelling Assumption:** Because the official rate card does not state that SaaS includes free storage or outbound bandwidth, CloudWise applies the official storage (`₹2/GB/month`) and outbound data transfer (`₹5/GB`) rates once across all five comparable models (`On-demand IaaS`, `Reserved IaaS`, `PaaS`, `SaaS`, and `On-premise`).

## 7. Setup Instructions

```bash
git clone https://github.com/Harshit-638/CloudWise.git
cd CloudWise
npm install
cp .env.example .env.local
# Add your Neon PostgreSQL DATABASE_URL in .env.local
npm run dev
```

## 8. Environment Variables

Defined in `.env.example` (no secrets committed):

- `DATABASE_URL` — Neon PostgreSQL connection string (e.g. `postgresql://user:password@ep-example.region.aws.neon.tech/neondb?sslmode=require`)
- `NEXT_PUBLIC_APP_URL` — Optional canonical URL (resolved automatically on Vercel)

## 9. Database Configuration

CloudWise connects to Neon PostgreSQL via `@neondatabase/serverless` (`src/lib/db.ts` & `src/lib/scenarios.ts`) and initializes the `scenarios` table automatically on first request (`CREATE TABLE IF NOT EXISTS scenarios ...`) using parameterized SQL queries and strict UUID validation. When `DATABASE_URL` is absent, `/scenarios` and `/api/scenarios` report missing configuration gracefully without fake persistence.

## 10. API Endpoints

- `GET /health` — Returns `{ "roll_no": "2500320100547", "problem": 2, "commit": "<7-char-sha|null>" }` using `VERCEL_GIT_COMMIT_SHA` in deployment or `git rev-parse --short=7 HEAD` locally.
- `POST /api/estimate` — Validates workload JSON and returns 5-model cost breakdown, recommendation, and 24-hour elasticity timeline (`400` on invalid payload).
- `GET /api/scenarios` — Lists saved scenarios from Neon PostgreSQL (or reports `{ configured: false }`).
- `POST /api/scenarios` — Validates workload, recomputes estimate server-side, persists to Neon, and returns `{ id, sharePath, scenario }` (`503` if unconfigured).
- `GET /api/scenarios/[id]`, `DELETE /api/scenarios/[id]` — Validates UUID (`400`), retrieves or deletes scenario (`404` if missing).

## 11. Synthetic Data Disclaimer

All built-in workload templates (`Internal Portal`, `E-commerce App`), Traffic Shapes (`Steady`, `Business Hours`, `Evening Peak`), simulator presets (`Business Hours (Office App)`, `E-commerce App`, `High-Spike Burst`), and read-only sample scenarios (`Internal Portal (Sample)`, `E-commerce App (Sample)`, and `Partner API Gateway (Sample)` in `src/lib/sample-scenarios.ts`) use **illustrative synthetic sample RPS curves** and do not represent real production or institutional telemetry.

## 12. Proof of Zero Cost

CloudWise operates strictly on zero-cost / free-tier infrastructure with no payment methods or paid add-ons enabled:

- **Vercel Hobby Plan (₹0 / $0):** Serverless Next.js hosting and preview/production deployments within free Hobby quotas.
- **Neon Free Tier (₹0 / $0):** Serverless PostgreSQL database (`@neondatabase/serverless`) within free compute/storage limits; application also handles unconfigured databases gracefully without paid fallbacks.
- **Open-Source Stack (₹0 / $0):** Built exclusively with Next.js, React, TypeScript, Tailwind CSS, and browser native `window.print()` PDF generation — zero paid third-party SaaS APIs, chart licenses, or AI token billing.

## 13. Scaling to 800 Users

### A. Workload Sizing Model — 800 Active Application Users

- CloudWise can calculate cost and architecture estimates for a customer workload containing **800 users**, well within the workload input validation range of `1–1,000,000` users.
- Under the SaaS pricing model, compute cost scales by user count using the official `₹150/user/month` rate (`800 × ₹150 = ₹1,20,000/month`), plus applicable storage (`₹2/GB/month`) and outbound data transfer (`₹5/GB`) charges.
- Under IaaS and PaaS models, required instances depend on the 24-hour request rate profile (RPS), instance capacity, and the `70%` target utilization rule (`max(1, ceil(RPS / (capacity × 0.70)))`), rather than active user count alone.
- These figures are **deterministic cost-model calculations** derived from the official rate card and formulas—not measured runtime performance benchmarks.

### B. Application Architecture Readiness — Not Load-Tested

- CloudWise uses stateless Next.js App Router pages and API route handlers (`POST /api/estimate`, `GET /api/scenarios`, `/api/scenarios/[id]`) with in-memory cost, recommendation, and elasticity evaluation.
- Database persistence uses `@neondatabase/serverless` (`neon(url)`), which issues HTTP-based PostgreSQL queries rather than relying on long-lived traditional TCP connection pools, with parameterized SQL and transient error retries.
- **Load-testing disclaimer:** An actual **800-concurrent-visitor load test has not been performed** against this deployment.
- Free-tier limits apply: **Vercel Hobby** and **Neon Free Tier** quotas, rate limits, cold starts, and resource constraints govern production traffic, so 800 simultaneous visitors, response latencies, throughput, uptime, and database capacity are **not guaranteed**.

## 14. Test Results

Run locally:

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

- Automated unit tests (`npm test`): **41 tests** covering workload validation (15 cases), cost engine & SaaS/mixed/break-even assumptions (12 cases), recommendation & elasticity logic (9 cases), and database config, UUID checks & transient retry/redaction handling (5 cases).

## 15. Demo Walkthrough Checklist

1. **Dashboard (`/`):** Verify hero (`Cloud costs, under control.`), compact default assumptions (`70%`, `1`, `1 hr`, `720 hrs`), workflows, read-only `Sample` cards, and your saved estimates section.
2. **Cost Advisor (`/advisor`):** Test traffic presets (`Steady`, `Business Hours`, `Evening Peak`, `Custom 24-hour traffic` / `Fine-tune hourly traffic`), templates `Internal Portal` (`Private IaaS / On-Premise`, `Private Cloud`, `₹13,166.67`) and `E-commerce App` (`IaaS (Reserved)`, `Public Cloud`, `₹13,256`), sticky live preview, 5-model table, Mixed Plan (`₹12,248`), and Break-Even (`526.32 months`).
3. **Elasticity Simulator (`/simulator`):** Switch presets (`Business Hours (Office App)`, `E-commerce App`, `High-Spike Burst`) and instance types to inspect the 1-hour scale-up lag (`[12, 18]` on `E-commerce App`), hourly shortfall table, and monthly savings (`₹2,400/mo`).
4. **Saved Estimates & Comparison (`/scenarios`, `/scenario/[id]`):** Compare read-only sample scenarios side by side or save custom estimates to Neon, share/copy `/scenario/[id]`, and export PDF via `Export PDF / Print` or `Export PDF / Print report`.
5. **How We Decide & Health (`/how-we-decide`, `/health`):** Review core assumptions, sizing/delay formulas, 9-row rate card, service/deployment models, important limitations, and verify `GET /health` JSON (`roll_no`, `problem`, live `commit`).

## 16. AI Tools and Usage Declaration

AI coding assistance was used as a pair-programming tool during implementation of UI components, TypeScript scaffolding, and unit test generation. All official CloudWise formulas, rate-card values, architectural choices, and verification checks were reviewed, tested, and validated directly in this repository.

## 17. Own-Work Declaration

I declare that this CloudWise project submission (`Problem 2 — CloudWise`, Roll Number `2500320100547`) represents my own academic work for Fundamental Cloud Computing (`25VA302`), using only the official course parameters and permitted free-tier technologies.
