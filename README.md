# CloudWise — Intelligent Cloud Service Model & Cost Advisor

Individual hackathon project for **Fundamental Cloud Computing (25VA302)**.

- **Problem Statement:** Problem 2 — CloudWise
- **Student:** Harshit Sharma
- **Roll Number:** `2500320100547`
- **Current Milestone:** Stage 1 — Foundation

## Official Parameters

Defined in `src/config/cloudwise.ts` and shared identically by all students:

| Parameter | Value |
| --- | --- |
| Target Utilisation | `70%` |
| Minimum Instances | `1` |
| Scale-Up Delay | `1 hour` |
| Month Duration | `720 hours` |

## Stack

- Next.js App Router (TypeScript)
- Tailwind CSS v4
- Next.js Route Handlers (`GET /health`)
- Neon PostgreSQL (planned for Stage 6)
- Vercel deployment (planned)

## Routes (Stage 1)

- `/` — Responsive CloudWise dashboard (service models, deployment models, official parameters, quick access)
- `/advisor` — Stage 1 placeholder (planned Stages 2–4)
- `/simulator` — Stage 1 placeholder (planned Stage 5)
- `/scenarios` — Stage 1 placeholder (planned Stages 6–7)
- `/how-we-decide` — Stage 1 placeholder (planned Stages 4 & 9)
- `/health` — Returns JSON `{ "roll_no": "2500320100547", "problem": 2, "commit": "<short-sha|null>" }`

## Commands

```bash
npm run dev
npm run lint
npm run build
npm run start
```
