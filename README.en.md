# RotaMoto (English Documentation)

> **Language:** English | [Türkçe & Bilingual Overview (README.md)](README.md)

**RotaMoto** is a full-stack motorcycle route discovery, GPX export, multi-bike garage, maintenance tracking, rider gear management, riding crew, and administration platform built with Vanilla JS, Node.js, PostgreSQL, and MapLibre GL JS + OpenFreeMap.

---

## Developer & Ownership Record

- **Developer / Author:** `0zguray` (`0zguray1`)
- **GitHub Repository:** [https://github.com/0zguray1/rotamoto](https://github.com/0zguray1/rotamoto)
- **Git Author Identity:** `0zguray1 <0zguray1@users.noreply.github.com>`
- **Copyright:** © 2026 **0zguray** — RotaMoto. All rights reserved.

This project's UI/UX architecture, frontend implementation, REST API backend, PostgreSQL schema, and security controls are authored by **0zguray (`0zguray1`)** and recorded in the repository's continuous Git commit history as well as source file headers (`HTML`, `CSS`, `JS`).

---

## Core Capabilities

1. **Interactive Route Exploration & Builder**
   - Built on **MapLibre GL JS + OpenFreeMap (`Liberty`)** with clean Dark and Light theme compatibility.
   - Category filtering (`Mountain`, `Coastal`, `Nature`, `Historical`, `Discovery`) and motorcycle style filtering (`All`, `Naked`, `Racing`, `Enduro`, `Touring`, `Adventure`).
   - OSRM road-snapping route builder with standard-compliant `.gpx` export (`application/gpx+xml`).
2. **Multi-Bike Garage & Maintenance Logbook**
   - Add and manage multiple motorcycles per account with instant switching across vehicle photo, specs, mileage, oil change history, and major service tracking.
3. **Rider Gear Inventory**
   - Manage helmet, jacket, gloves, boots, and intercom entries with brand, model, purchase date, and photo uploads.
4. **Rider Community, XP & Crews**
   - Track ride history, earn XP, level up, unlock badges, rate/review routes, join or manage riding crews, and submit support tickets.
5. **Targeted Sponsor & Ad Platform**
   - 5-second Hero showcase slider plus Category, Route Inline, and Map Pin sponsor placements.
   - Strict separation between public campaign description (`public_description` -> `description`) and internal admin-only management notes (`notes`).
6. **Administration Dashboard**
   - Member management, pending user route approval/rejection workflow, report & ticket moderation, sponsor CRUD, and live `/api/health` PostgreSQL diagnostics.

---

## Repository Structure

```text
ROTOMOTO/
├── server.js               # HTTP server, static file hosting, API routing
├── package.json            # Dependencies, npm scripts, and author metadata
├── docker-compose.yml      # Local PostgreSQL container definition
├── .env.example            # Environment variable template (no real secrets)
├── .gitignore              # Excludes .env, backups/, node_modules/, *.zip
├── db/migrations/          # Versioned PostgreSQL SQL migrations (001–005)
├── backend/
│   ├── api.js              # REST API handlers, RBAC, sponsor privacy, validation
│   ├── crypto.js           # scrypt password hashing & HMAC/session utilities
│   ├── db.js               # pg Pool setup & /api/health query helper
│   ├── migrate.js          # Idempotent SQL migration runner
│   ├── seed.js             # Initial seed data
│   └── test_backend.js     # Automated backend, security & migration tests
├── public/                 # Static frontend application (HTML, CSS, JS, assets)
├── README.md               # Primary bilingual (TR + EN) documentation
├── README.en.md            # Standalone English documentation
└── KURULUM-REHBERI.md      # Extended Turkish PostgreSQL setup guide
```

---

## Environment Setup & Running Locally

### 1. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Configure either a cloud PostgreSQL connection string (`DATABASE_URL` + `PGSSL=true`) or local PostgreSQL variables (`PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`), plus a strong random `SESSION_SECRET`.

### 2. Start PostgreSQL (Optional Docker)
```bash
docker compose up -d
```

### 3. Install Dependencies, Migrate & Seed
```bash
npm install
npm run db:migrate
npm run db:seed
```

### 4. Start Server & Verify
```bash
npm start
```
- Web app: `http://localhost:8080`
- Health check: `http://localhost:8080/api/health`

### 5. Run Automated Tests
```bash
npm run test:backend
```

---

## Security Practices

- **Password Storage:** Salted `scrypt` hashing (`backend/crypto.js`).
- **Sessions & Authorization:** Server-side `HttpOnly` sessions; users can only mutate their own garage bikes, gear, maintenance logs, tickets, and routes.
- **Production Safety:** Local admin fallback is disabled when `NODE_ENV=production` if PostgreSQL is offline.
- **Sponsor Data Privacy:** Admin-only `notes`, contact phone/email, and budget fields are stripped from public `/api/sponsors` responses.

---

## Attribution

- **HTML files:** `<!-- Built by 0zguray | RotaMoto -->`
- **JavaScript files:** `// Developed by 0zguray`
- **CSS files:** `/* RotaMoto Design & Development – 0zguray */`

© 2026 **0zguray** (`0zguray1`). All rights reserved.
