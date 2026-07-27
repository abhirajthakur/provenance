# Provenance

**Check if your invention is genuinely novel, with every claim verified against real patents.**

Provenance is an AI agent that searches real patent databases for prior art, then independently fact-checks its own citations before showing them to you. Built for the [SigNoz "Agents of SigNoz" hackathon](https://www.wemakedevs.org/hackathons/signoz), Track 01: AI & Agent Observability.

> Built during a 1-week solo hackathon. See [Known Limitations](#known-limitations) for an honest list of what's rough around the edges.

---

## The problem

Before filing a patent, you need a real prior-art search. Skipping it, or trusting a quick Google search or a chatbot's confident-sounding "this looks novel," is how people end up with rejected applications months later. Professional patent searches cost hundreds to thousands of dollars, out of reach for most solo inventors, students, and early-stage founders.

## What it does

1. You describe your invention in plain English.
2. An agent plans 2–4 targeted search queries and runs them against **Google Patents** (via BigQuery) and the **European Patent Office's Open Patent Services**, in parallel.
3. An LLM synthesizes a novelty assessment from the results.
4. **Every claim in that assessment gets independently re-checked** against the actual patent abstract it cites. If a claim doesn't hold up, or if the model cites a patent ID that doesn't even exist in the search results, it's flagged or dropped, not shown to you as if it were real.
5. You get a report with verified/unverified stamps on each result, links to the real patents, and an honest list of candidates that were considered and ruled out.

The verification step is the actual product. The search is just there to feed it something to check.

## Why SigNoz

Every step above (query planning, each patent-source search, synthesis, and citation verification) is a traced OpenTelemetry span, nested under one trace per request. On top of that, custom metrics track the things that actually matter for trusting an AI agent in production:

| Metric | What it tracks |
|---|---|
| `citation_verification_total` | Verified vs. unverified claims, the hero metric |
| `hallucinated_citation_total` | Times the model cited a patent ID that didn't exist in the results |
| `llm_fallback_trigger_total` | How often the backup LLM providers had to step in |
| `patent_source_cache_hit_total` | Cache hits, avoiding redundant external API calls |
| `patent_source_failure_total` | Patent source (BigQuery/Espacenet) outages |
| `llm_all_providers_failed_total` | Every LLM provider in the fallback chain failing at once |

A full dashboard and four alert rules (citation verification spikes, all-providers-failed, source outages, high pipeline latency) are built on top of these. See [`signoz/dashboards/`](./signoz/dashboards) for the exported dashboard JSON.

**Read the full write-up:** [Blog Post](https://medium.com/@abhirajthakur21/i-built-a-tool-that-fact-checks-ai-patent-searches-because-my-classmates-got-burned-by-not-doing-01ee3b8281e1) — covers the build, the SigNoz setup, and three real debugging stories from the week (including a Rate-vs-Increase metrics gotcha that cost an entire evening).

---
 
## Screenshots

<img width="1920" height="1864" alt="screencapture-localhost-8080-dashboard-019f97b1-c770-7405-b2b9-da4cbada341e-2026-07-25-23_00_47" src="https://github.com/user-attachments/assets/014e32e3-096c-4ca3-bb13-cf1a2be94ed9" />

<br><br>

<img width="1920" height="2524" alt="screencapture-webhook-site-2026-07-25-16_15_54" src="https://github.com/user-attachments/assets/db0ffe4d-5e2a-4051-90b7-dad4e2e5e2af" />

<br><br>

<img width="1920" height="3238" alt="screencapture-localhost-4173-2026-07-26-01_41_06" src="https://github.com/user-attachments/assets/362b1550-923f-4a10-b4a6-16775caf002d" />

---

## Architecture

```
provenance/
├── apps/
│   ├── backend/          Express API (MVC: routers → controllers → services → repositories)
│   └── web/                React + Vite frontend
├── packages/
│   ├── shared/              Zod schemas shared between backend and frontend
│   ├── ai/                   LLM providers, fallback logic, search planning, synthesis
│   ├── verification/         Independent citation-verification logic (the safety net)
│   ├── patent-sources/       BigQuery (Google Patents) and Espacenet API clients
│   └── observability/        OpenTelemetry SDK setup, span helper, metric definitions
├── signoz/
│   ├── casting.yaml           Foundry deployment config (reproducible SigNoz setup)
│   ├── casting.yaml.lock
│   └── dashboards/           Exported dashboard JSON
```

**Request flow for one search:**

```
User invention description
          │
          ▼
Plan search queries (LLM)               → span: ai.plan_search_queries
          │
          ▼
Search Google Patents + Espacenet       → span: patent_sources.*_search (parallel)
          │  (results cached in Postgres to avoid re-hitting rate-limited free-tier APIs)
          ▼
Synthesize novelty report (LLM)         → span: ai.synthesize_report
          │
          ▼
Verify each cited claim independently   → span: verification.check_claim
          │  (re-fetches the real patent text, checks the claim actually holds up)
          ▼
Response: verified/unverified prior art + honestly-labeled "considered but ruled out" list
```

**LLM resilience:** every generation call routes through a three-provider fallback chain (Gemini → Groq → OpenRouter), all free-tier. If one fails or hits a rate limit, the next one steps in automatically, and it's traced which provider actually answered.

---

## Tech stack

| Layer | Choice |
|---|---|
| Monorepo | Turborepo + pnpm workspaces |
| Backend | Node.js, Express 5, TypeScript |
| Frontend | React + Vite |
| Database | PostgreSQL (via [Neon](https://neon.tech)), Drizzle ORM |
| LLM | Vercel AI SDK — Gemini 2.5 Flash, Groq (GPT OSS 120B), OpenRouter, all free-tier |
| Patent data | Google Patents Public Data (BigQuery), EPO Open Patent Services |
| Observability | Self-hosted [SigNoz](https://signoz.io) via [Foundry](https://github.com/SigNoz/foundry), OpenTelemetry |
| Validation | Zod |

---

## Running it locally

### Prerequisites

- Node.js 22+, pnpm, Docker
- A [Neon](https://neon.tech) (or any Postgres) database
- Free API keys: [Google AI Studio](https://aistudio.google.com) (Gemini), [Groq Console](https://console.groq.com), [OpenRouter](https://openrouter.ai)
- Free credentials: [Google Cloud](https://console.cloud.google.com) project with BigQuery enabled, [EPO OPS](https://developers.epo.org) consumer key/secret

### 1. Set up SigNoz

```bash
curl -fsSL https://signoz.io/foundry.sh | bash
cd signoz
foundryctl cast -f casting.yaml
```

SigNoz UI: `http://localhost:8080`. OTLP endpoint: `http://localhost:4318`.

### 2. Install and configure

```bash
pnpm install
```

Copy `.env.example` → `.env` in both `apps/backend` and `apps/web`, and fill in your keys.

### 3. Set up the database

```bash
cd apps/backend
pnpm db:push
```

### 4. Run

```bash
# from repo root
pnpm --filter backend dev
pnpm --filter web dev
```

Backend: `http://localhost:3000`. Frontend: Vite's default dev URL (`http://localhost:5173`).

---

## Known limitations

Honest notes, since this was a 1-week solo build:

- **Free-tier API quotas are the main operational constraint.** BigQuery's free query-scan quota and Gemini's free daily request limit are both easy to exhaust during heavy testing. The app degrades gracefully (falls back to remaining LLM providers, marks unavailable patent sources as `degraded` in the response) rather than failing outright, but a fresh demo run may need fresh credentials.
- **Google Patents-sourced patent IDs use Google's own maintained URL field** (`google_patents_research.publications.url`) rather than a manually constructed link, after an earlier version's manually-built URLs were silently broken by inconsistent ID padding.
- **Keyword-based search matching** (AND across a capped set of the most specific terms per query) is a pragmatic middle ground between too-loose (matches anything) and too-strict (misses real matches with different wording), not a fully solved search-relevance problem.
- **Groq's structured-output compliance is occasionally flaky** under `generateObject`; the fallback chain handles this, but it's the least reliable of the three LLM providers in practice.
