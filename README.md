# CloudWise — Intelligent Cloud Service Model & Cost Advisor

Individual hackathon project for **Fundamental Cloud Computing (25VA302)**.

## 1. Project Overview

CloudWise helps developers, students, and IT teams compare cloud service models (**IaaS**, **PaaS**, **SaaS**) and deployment models (**Public**, **Private**, **Hybrid**, **Community**), estimate 720-hour monthly costs using a standardized rate card, understand why a specific model is recommended, and simulate 24-hour autoscaling elasticity under a 1-hour scale-up delay.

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

All built-in traffic templates (`College ERP`, `Food Delivery`, and the simulator `High-Spike Burst` preset in `src/lib/workload-templates.ts`) use **illustrative synthetic sample RPS curves** created solely for classroom demonstration. They do not represent real ABES Engineering College or external production telemetry.

## 12. Test Results

Run locally:

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

- Automated unit tests (`npm test`): **36 tests** covering workload validation (15 cases), cost engine & SaaS rate-card assumptions (10 cases), recommendation & elasticity logic (7 cases), and database config & transient retry/redaction handling (4 cases).

## 13. Demo Walkthrough Checklist

1. **Dashboard (`/`):** Verify IaaS/PaaS/SaaS, deployment models, official parameters (`70%`, `1`, `1h`, `720h`), and live recent scenarios.
2. **Cost Advisor (`/advisor`):** Load `College ERP` (`Private IaaS / On-Premise`, `Private Cloud`, `₹13,166.67`) and `Food Delivery` (`IaaS (Reserved)`, `Public Cloud`, `₹13,256`), edit an hour, inspect 5-model costs, Mixed Plan (`₹12,248`), and Break-Even (`526.32 months`).
3. **Elasticity Simulator (`/simulator`):** Switch presets (`aria-pressed`) and VM tiers to inspect the 1-hour scale-up delay shortfall (`[12, 18]` on Food Delivery) and idle waste savings (`₹2,400/mo`).
4. **Neon Persistence & Comparison (`/scenarios`, `/scenario/[id]`):** Save two scenarios, compare side-by-side, share/copy `/scenario/[id]`, and export PDF via `Export PDF / Print`.
5. **Health & Methodology (`/health`, `/how-we-decide`):** Verify `GET /health` JSON (`roll_no`, `problem`, live `commit`) and rate-card rules.

## 14. AI Tools and Usage Declaration

AI coding assistance was used as a pair-programming tool during implementation of UI components, TypeScript scaffolding, and unit test generation. All official CloudWise formulas, rate-card values, architectural choices, and verification checks were reviewed, tested, and validated directly in this repository.

## 15. Own-Work Declaration

I declare that this CloudWise project submission (`Problem 2 — CloudWise`, Roll Number `2500320100547`) represents my own academic work for Fundamental Cloud Computing (`25VA302`), using only the official course parameters and permitted free-tier technologies.
