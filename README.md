<div align="center">

<img src="https://user-images.githubusercontent.com/74038190/212749447-bfb7e725-6987-49d9-ae85-2015e3e7cc41.gif" width="500"/>

# 💰 Model Monetization Optimizer

### Compare AI model pricing, optimize token usage, and minimize LLM costs

[![Wasp](https://img.shields.io/badge/Wasp_0.21-BF9B6F?style=for-the-badge&logoColor=white)](https://wasp-lang.dev)
[![React](https://img.shields.io/badge/React-20232a?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://postgresql.org)
[![Prisma](https://img.shields.io/badge/Prisma-3982CE?style=for-the-badge&logo=Prisma&logoColor=white)](https://prisma.io)

</div>

---

## 🎯 Overview

**Model Monetization Optimizer** is a full-stack tool that helps developers and teams decide *which AI model to use and at what price point*. It tracks real-world pricing across the major AI providers — OpenAI, Anthropic, Google, GitHub Copilot, Cursor, Windsurf — and lets you model your actual token usage to calculate true monthly costs.

Built for a world where LLM pricing changes weekly and choosing the wrong model can 10x your inference bill.

---

## 🔍 Problem It Solves

| Pain Point | Solution |
|:---|:---|
| AI pricing changes constantly | Live pricing data across all major providers |
| Hard to compare apples to apples | Unified token-cost calculator |
| Don't know actual usage until the bill hits | Input your expected usage, get projected costs |
| Team plans vs individual plans pricing confusion | Side-by-side comparison with seat-based pricing |

---

## 📊 Providers Tracked

| Provider | Plans Covered |
|:---|:---|
| **OpenAI** | GPT-4o, GPT-4o mini, o1, o3 — per-token pricing |
| **Anthropic** | Claude Opus, Sonnet, Haiku — per-token pricing |
| **Google** | Gemini 1.5 Pro, Flash — per-token + free tier |
| **GitHub Copilot** | Individual ($10/mo), Business ($19/seat), Enterprise ($39/seat) |
| **Cursor** | Hobby (free), Pro ($20/mo), Business ($40/seat) |
| **Windsurf** | Free, Pro ($15/mo), Teams |

---

## ✨ Features

- 📈 **Cost Calculator** — Input token counts, get projected monthly cost per model
- 🔄 **Side-by-side Comparison** — Compare any two providers head-to-head
- 💾 **Usage Tracking** — Save and manage your cost scenarios
- 🔐 **Auth** — Email-based authentication via Wasp
- 🏷️ **Tagged Scenarios** — Organize cost models by project or team

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│                   React Frontend                     │
│  Pricing Dashboard · Cost Calculator · Comparisons  │
└──────────────────────┬──────────────────────────────┘
                       │ Wasp Queries & Actions
┌──────────────────────▼──────────────────────────────┐
│                  Node.js Backend (Wasp)              │
│   getTasks · createTask · updateTaskStatus          │
│   getTags  · createTag                              │
└──────────────────────┬──────────────────────────────┘
                       │ Prisma ORM
┌──────────────────────▼──────────────────────────────┐
│                    PostgreSQL                        │
│        User · Task · Tag                            │
└─────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites
- [Wasp](https://wasp-lang.dev) installed: `curl -sSL https://get.wasp.sh/installer.sh | sh`
- Node.js 18+
- PostgreSQL running (or Docker)

### Setup

```bash
# Clone
git clone https://github.com/deshmukh-anurag/Model-Monetization-optimizer.git
cd Model-Monetization-optimizer

# Start DB with Docker
docker run --name postgres -e POSTGRES_PASSWORD=password -p 5432:5432 -d postgres

# Configure env
echo 'DATABASE_URL="postgresql://postgres:password@localhost:5432/tokenoptimizer"' > .env.server

# Migrate & run
wasp db migrate-dev
wasp start
```

App → `http://localhost:3000` · API → `http://localhost:3001`

---

## 🔑 Environment Variables

```env
# .env.server
DATABASE_URL=postgresql://user:pass@localhost:5432/tokenoptimizer
WASP_WEB_CLIENT_URL=http://localhost:3000
JWT_SECRET=your_jwt_secret
```

---

## 📁 Project Structure

```
Model-Monetization-optimizer/
├── src/
│   ├── auth/               # Login, signup, password reset pages
│   ├── tasks/              # Cost scenario CRUD
│   ├── tags/               # Tag management
│   └── App.tsx             # Root component
├── main.wasp               # App config, routes, queries, actions
├── schema.prisma           # DB schema (User, Task, Tag)
├── PRICING_DATA.md         # Competitor pricing benchmarks
├── DEVLOG.md               # Development journal
├── ARCHITECTURE.md         # System design notes
└── ECONOMICS.md            # Pricing model analysis
```

---

## 📚 Related Files

| File | Purpose |
|:---|:---|
| [`PRICING_DATA.md`](./PRICING_DATA.md) | Raw competitor pricing benchmarks (Cursor, Copilot, Claude, ChatGPT, Gemini, Windsurf) |
| [`DEVLOG.md`](./DEVLOG.md) | Day-by-day development journal |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | System design and component decisions |
| [`ECONOMICS.md`](./ECONOMICS.md) | Monetization model and pricing strategy |
| [`GTM.md`](./GTM.md) | Go-to-market strategy |

---

## 👨‍💻 Author

**Anurag Divakar Deshmukh** — AI Engineer & Full Stack Developer

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=flat-square&logo=linkedin&logoColor=white)](https://linkedin.com/in/anurag-deshmukh-aa23822a5)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/deshmukh-anurag)
[![Email](https://img.shields.io/badge/Email-D14836?style=flat-square&logo=gmail&logoColor=white)](mailto:anuragdeshmukh61@gmail.com)

---

<div align="center"><i>⭐ Star this repo if you find it useful!</i></div>
