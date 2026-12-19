# CloudWise — Intelligent Cloud Service Model & Cost Advisor

Individual hackathon project for **Fundamental Cloud Computing (25VA302)**.

- **Problem Statement:** Problem 2 — CloudWise
- **Student:** Harshit Sharma
- **Roll Number:** `2500320100547`
- **Repository:** https://github.com/Harshit-638/CloudWise
- **Current Milestone:** Step 2 — GitHub Integration & Dashboard Foundation

## Official Parameters

Defined in `src/config/cloudwise.ts` (`CLOUDWISE_CONFIG`) as the single source of truth shared by all students:

| Key | Value |
| --- | --- |
| `rollNo` | `"2500320100547"` |
| `problem` | `2` |
| `targetUtilisation` | `0.70` (70%) |
| `minimumInstances` | `1` |
| `scaleUpDelayHours` | `1` hour |
| `monthHours` | `720` hours |

## Stack

- Next.js App Router (TypeScript)
- Tailwind CSS v4
- Next.js Route Handlers (`GET /health`)
- Neon PostgreSQL (planned future step — not connected yet)
- Vercel deployment (planned)

## Routes

- `/` — Responsive CloudWise dashboard (overview, official parameters, quick actions, IaaS/PaaS/SaaS cards, Public/Private/Hybrid/Community Cloud cards)
- `/advisor` — Placeholder for Cost Advisor (next step)
- `/simulator` — Placeholder for Elasticity Simulator (planned)
- `/scenarios` — Empty state until Neon PostgreSQL persistence is added (planned)
- `/how-we-decide` — Placeholder for transparent methodology & formulas (planned)
- `/health` — Dynamic JSON health endpoint

## Health Endpoint (`GET /health`)

Returns:

```json
{
  "roll_no": "2500320100547",
  "problem": 2,
  "commit": "<7-char-git-sha-or-null>"
}
```

### Commit hash resolution & development fallback

Implemented in `src/lib/git.ts` and evaluated per request (`await connection()` in Next.js 16 Cache Components):

1. Checks deployment environment variables in order: `VERCEL_GIT_COMMIT_SHA`, `NEXT_PUBLIC_COMMIT_SHA`, `GIT_COMMIT_SHA`, `GITHUB_SHA`.
2. **Development fallback:** If none are set, runs `git rev-parse --short=7 HEAD` locally.
3. If neither source provides a valid hex SHA, returns `null` — never invents a commit hash.

## Commands

```bash
npm run dev
npm run lint
npm run build
npm run start
```
