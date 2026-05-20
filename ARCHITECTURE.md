# 🏗️ Architecture — Model Monetization Optimizer

## Overview

This app follows Wasp's full-stack architecture where the framework auto-generates the glue between React frontend, Node.js backend, and PostgreSQL database. Business logic lives in typed `queries` (reads) and `actions` (writes).

---

## System Design

```
Client (React + Vite)
    │
    │  Wasp RPC (type-safe queries & actions)
    │
Server (Node.js + Express — managed by Wasp)
    │
    │  Prisma ORM
    │
PostgreSQL Database
```

---

## Data Models

```prisma
User
  id        Int       @id @default(autoincrement())
  email     String    @unique
  tasks     Task[]

Task  (= a Cost Scenario)
  id        Int       @id @default(autoincrement())
  title     String
  isDone    Boolean   @default(false)
  user      User
  tags      Tag[]

Tag
  id        Int       @id @default(autoincrement())
  name      String
  tasks     Task[]
```

---

## Key Architectural Decisions

### Why Wasp?
- Auto-generates auth, routing, DB migrations, and RPC layer
- Type-safe queries/actions eliminate entire categories of bugs
- Rapid prototyping without sacrificing production quality

### Why PostgreSQL over MongoDB?
- Relational data (users → scenarios → tags) fits SQL naturally
- Prisma ORM gives type-safe DB access matching Wasp's philosophy
- Better for aggregation queries (cost comparisons across models)

### Frontend State
- Wasp queries use React Query under the hood — automatic caching and refetching
- No Redux or Zustand needed for this scale

---

## Future Architecture Considerations

- [ ] Add a pricing sync service (cron job to pull latest model pricing from provider APIs)
- [ ] Add Redis caching for pricing data (changes infrequently, read heavily)
- [ ] Separate `PricingModel` entity from `Task` once calculator logic grows
- [ ] WebSocket support for real-time cost updates when pricing changes
