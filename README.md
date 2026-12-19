# CloudWise — Intelligent Cloud Service Model & Cost Advisor

Individual hackathon project for **Fundamental Cloud Computing (25VA302)**.

- **Problem Statement:** Problem 2 — CloudWise
- **Student:** Harshit Sharma
- **Roll Number:** `2500320100547`
- **Repository:** https://github.com/Harshit-638/CloudWise

## Architecture Overview

```mermaid
flowchart LR
  User["Browser UI (App Router)"] --> Form["/advisor Workload Form"]
  User --> Sim["/simulator 24h Elasticity"]
  User --> Saved["/scenarios & /scenario/[id]"]
  Form -->|"POST /api/estimate"| EstAPI["Estimate API Route"]
  EstAPI --> Val["Validation (workload.ts)"]
  EstAPI --> Cost["Cost Engine (720h)"]
  EstAPI --> Rec["Recommendation Engine"]
  EstAPI --> Elas["Elasticity Simulator (1h delay)"]
  Form -->|"POST /api/scenarios"| ScenAPI["Scenarios API Route"]
  Saved -->|"GET /api/scenarios/[id]"| ScenAPI
  ScenAPI --> Neon[("Neon PostgreSQL")]
  Health["GET /health"] --> Git["Env SHA / git rev-parse"]
```

## Official Parameters (`src/config/cloudwise.ts`)

| Parameter | Value |
| --- | --- |
| Target Utilisation | `70%` (`0.70`) |
| Minimum Instances | `1` |
| Scale-Up Delay | `1 hour` |
| Month Duration | `720 hours` (`30 × 24`) |

Instance sizing formula:

```text
max(1, ceil(requests_per_second / (instance_capacity * 0.70)))
```

## Official Rate Card

| Model | Price | Capacity |
| --- | --- | --- |
| IaaS Small | `₹4/hour` | `100 RPS` (`70 RPS @ 70%`) |
| IaaS Medium | `₹8/hour` | `200 RPS` (`140 RPS @ 70%`) |
| IaaS Large | `₹16/hour` | `400 RPS` (`280 RPS @ 70%`) |
| Reserved IaaS | `40% discount` | All `720 hours` charged |
| PaaS | `₹6/hour/instance` | `150 RPS` (`105 RPS @ 70%`) |
| SaaS | `₹150/user/month` | Unlimited |
| On-premise | `₹2,40,000` over `36` mos + `₹3,000/month` | `400 RPS` (`280 RPS @ 70%`) |
| Storage | `₹2/GB/month` | — |
| Data transfer out | `₹5/GB` | — |

## Routes & API Endpoints

- `/` — CloudWise dashboard (service models, deployment models, official parameters, quick actions)
- `/advisor` — Workload input form, validation, 5-model cost comparison, recommendations, mixed Reserved+On-Demand plan, On-premise break-even analysis, save to Neon, and Print/PDF report export
- `/simulator` — Interactive 24-hour elasticity simulator with 1-hour scale-up delay detection, waste %, and savings
- `/scenarios` — Saved scenario list from Neon PostgreSQL with side-by-side 2-scenario comparison
- `/scenario/[id]` — Shareable scenario report page (validates UUID and handles missing scenarios)
- `/how-we-decide` — Transparent formulas, rate card, and recommendation decision tree
- `POST /api/estimate` — Validates JSON workload and returns cost breakdown, recommendation, and elasticity timeline
- `GET /api/scenarios`, `POST /api/scenarios` — List and persist scenarios in Neon PostgreSQL
- `GET /api/scenarios/[id]`, `DELETE /api/scenarios/[id]` — Fetch or delete scenario by UUID
- `GET /health` — Returns `{ "roll_no": "2500320100547", "problem": 2, "commit": "<short-sha|null>" }`

## Environment & Neon Setup

Copy `.env.example` to `.env.local` (never commit `.env*`):

```bash
DATABASE_URL="postgresql://user:password@ep-example.region.aws.neon.tech/neondb?sslmode=require"
```

The `scenarios` table is created automatically on first database request (`CREATE TABLE IF NOT EXISTS scenarios ...`). If `DATABASE_URL` is not set, CloudWise reports the missing configuration honestly without fake persistence.

## Commands

```bash
npm run dev
npm run lint
npx tsc --noEmit
npm run build
npm start
```
