# JournalDB

**JournalDB** is a full-stack academic journal discovery, ranking aggregation, comparison, and analytics platform. It unifies journal quality lists and bibliometric indicators from **ABDC**, **ABS / AJG**, **FT50**, **SCImago**, and **RePEc** into a single searchable web application backed by **FastAPI** and **PostgreSQL**.

---

## Table of Contents

- [Supported Ranking Systems](#supported-ranking-systems)
- [Features & Pages](#features--pages)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [1. Clone & Configure Environment](#1-clone--configure-environment)
  - [2. Database Setup & Migrations](#2-database-setup--migrations)
  - [3. Data Import](#3-data-import)
  - [4. Run Backend & Frontend](#4-run-backend--frontend)
- [API Endpoints](#api-endpoints)
- [Testing & Scripts](#testing--scripts)
- [Notes & Known Limitations](#notes--known-limitations)

---

## Supported Ranking Systems

| Source | Full Name | Rating Scale / Tiers |
|---|---|---|
| **ABDC** | Australian Business Deans Council Journal Quality List | `A*`, `A`, `B`, `C` |
| **ABS / AJG** | Academic Journal Guide (Chartered ABS) | `4*`, `4`, `3`, `2`, `1` |
| **FT50** | Financial Times 50 | `Included` (50 elite business/economics journals) |
| **SCImago** | SCImago Journal Rank (Scopus / SJR) | `Q1`, `Q2`, `Q3`, `Q4` |
| **RePEc** | Research Papers in Economics (IDEAS / RePEc) | `Top 1%`, `Top 5%`, `Top 10%`, `Top 25%`, `Top 50%`, `Top 100%` |

> Each source maintains independent latest edition years (e.g., ABS 2024, ABDC 2025, SCImago 2025) rather than assuming a shared calendar year across all lists. For journals categorized across multiple SCImago subject areas in the same year, JournalDB preserves every category row in the database and surfaces the journal's highest effective quartile.

---

## Features & Pages

- **Home (`/`)**: Hero search bar with live autocomplete, quick-search examples, top journals across 7 subject domains sorted by SJR, and ranking source overview cards.
- **Explore / Search (`/search`)**:
  - Server-side full-text search across journal title, normalized ISSN/eISSN (`0363-7425` and `03637425` treated identically), publisher, and subject.
  - Typo-tolerant fuzzy matching powered by PostgreSQL `pg_trgm` (`similarity() > 0.35`) and **"Did you mean"** recommendations.
  - Multi-facet sidebar filtering (`FilterSidebar`) for **Subject Area**, **ABDC Rating**, **SCImago Quartile** (evaluated on each journal's latest effective quartile), **ABS / AJG Rating**, **FT50 Elite List**, and **Publisher** (including Elsevier variant grouping).
  - Active filter chips, URL-synchronized filter/sort/pagination state, and sorting by `Relevance`, `Journal Name`, `ABDC Rating`, `SJR Metric`, `H-Index`, and `Citations`.
- **Ranking Explorer (`/rankings`)**: Browse and filter specific ranking sources by edition year, subject domain, rating sort order, page size (`10`, `20`, `25`, `30`), and inline text search.
- **Journal Details (`/journal/:id`)**: Detailed view with clickable subject domain tags, current ratings with edition years, SJR/H-Index/Documents/Citations metric cards, interactive Recharts ranking & metric history charts, full ranking source breakdown, and related journals.
- **Compare (`/compare`)**: Side-by-side matrix comparing **2–4 journals** across ratings, metrics, subjects, and metadata, persisted in `localStorage` via `ComparisonContext`.
- **Analytics Dashboard (`/analytics`)**: Macro statistics computed in SQL—indexed totals, top-tier counts, a **5-source overlap Venn diagram** (`VennDiagram`), subject and publisher breakdowns, ABDC/ABS/SCImago distributions, and historical yearly tier evolution charts.
- **About (`/about`)**: Documentation of ranking sources, live edition years fetched from `/api/rankings/years`, and technology overview.

---

## Architecture

```
React SPA (src/)
  │
  ├── src/services/api.js & journalService.js  (HTTP / query builder)
  ▼
FastAPI (backend/app/main.py)
  │
  ├── API Routers (backend/app/api/*.py)       <- Request validation & OpenAPI schemas
  ├── Services (backend/app/services/*.py)     <- Orchestration & input normalization
  ├── Repositories (backend/app/repositories/) <- All SQL, filtering, scoring & sorting
  └── SQLAlchemy 2.x + Alembic                 <- ORM models & schema migrations
  ▼
PostgreSQL (journaldb + pg_trgm)
```

All search filtering, relevance scoring, ranking-tier weighting, sorting, and pagination execute directly in PostgreSQL rather than loading datasets into application memory.

---

## Tech Stack

### Frontend
- **React 18** & **React Router 6**
- **Vite 5** (dev server pinned to port `3000`)
- **Tailwind CSS 3** & **Lucide React**
- **Recharts** (historical ranking, metric, and analytics charts)
- **Vitest**, **Testing Library**, & **ESLint**

### Backend & Database
- **FastAPI** & **Uvicorn**
- **SQLAlchemy 2.0**, **Pydantic v2**, & **Alembic**
- **PostgreSQL 18** with `pg_trgm` extension & **psycopg 3**
- **Pytest** & **httpx**

---

## Project Structure

```
journaldb/
├── .env.example                 # Frontend environment variable template
├── index.html                   # HTML entry point
├── package.json                 # Frontend scripts & dependencies
├── vite.config.js               # Vite & Vitest configuration (port 3000)
├── tailwind.config.js           # Tailwind CSS configuration
├── src/
│   ├── App.jsx                  # Route definitions & layout shell
│   ├── components/              # Navbar, SearchBar, FilterSidebar, JournalCard,
│   │                            # RankingBadge, ComparisonBar/Table, Charts, VennDiagram, Pagination
│   ├── context/                 # ComparisonContext (2-4 journal selection state)
│   ├── pages/                   # Home, SearchResults, RankingsExplorer, JournalDetails,
│   │                            # Comparison, Analytics, About, NotFound
│   ├── services/                # api.js, journalService.js
│   └── utils/                   # format.js, fuzzySearch.js
└── backend/
    ├── .env.example             # Backend environment variable template
    ├── alembic.ini              # Alembic configuration
    ├── requirements.txt         # Python dependencies
    ├── README.md                # Backend-specific documentation
    ├── alembic/versions/        # Schema & index migrations
    ├── app/
    │   ├── main.py              # FastAPI app, CORS, exception handler, router registration
    │   ├── api/                 # health.py, journals.py, search.py, rankings.py, compare.py, analytics.py
    │   ├── core/config.py       # Settings loaded from .env
    │   ├── db/                  # database.py, models.py
    │   ├── repositories/        # journal_repository.py, ranking_repository.py, analytics_repository.py
    │   ├── schemas/             # Pydantic response/request models
    │   └── services/            # search_service.py, ranking_service.py, comparison_service.py, analytics_service.py
    ├── scripts/
    │   ├── import_journaldb.py  # ETL script importing from source journal_platform DB
    │   └── seed_db.py           # Legacy SQLite prototype seeder (unused by runtime)
    └── tests/                   # 57 pytest integration tests
```

---

## Database Schema

Defined in `backend/app/db/models.py` and managed via Alembic migrations (`backend/alembic/versions/`):

| Table | Purpose |
|---|---|
| `journals` | Core journal metadata (`title`, `normalized_title`, `issn`, `eissn`, `publisher`, `subject`, `description`) |
| `ranking_sources` | The 5 ranking systems (`ABDC`, `ABS`, `FT50`, `SCIMAGO`, `REPEC`) |
| `journal_rankings` | `(journal_id, source_id, year, rating, subject_area)` — preserves multi-category SCImago rows per year |
| `journal_metrics` | `(journal_id, year, sjr, h_index, total_documents, citations, cited_documents)` |
| `journal_relations` | Explicit journal-to-journal relations (fallback uses weighted subject/rating/metric similarity) |

Indexes include B-tree indexes on lookup columns, GIN trigram indexes (`ix_journals_title_trgm`, `ix_journals_normalized_title_trgm`), and composite indexes (`ix_journal_rankings_journal_source_year`, `ix_journal_metrics_journal_year`) for fast latest-year queries.

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **Python** (3.11+ recommended) and **pip**
- **PostgreSQL 18** (with `pg_trgm` extension support)

### 1. Clone & Configure Environment

Create the root `.env` from `.env.example`:

```bash
cp .env.example .env
```

Root `.env`:
```env
VITE_API_BASE_URL=http://localhost:8000/api
```

Create `backend/.env` from `backend/.env.example`:

```bash
cp backend/.env.example backend/.env
```

`backend/.env`:
```env
DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/journaldb
SOURCE_DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/journal_platform
FRONTEND_ORIGIN=http://localhost:3000,http://localhost:3001
ENVIRONMENT=development
LOG_LEVEL=INFO
```

### 2. Database Setup & Migrations

Create the `journaldb` database in PostgreSQL, install Python dependencies, and run Alembic migrations (which also enables `pg_trgm` and creates all indexes):

```bash
cd backend
pip install -r requirements.txt
python -m alembic upgrade head
```

### 3. Data Import

If restoring from the cleaned `journal_platform` source dump and importing into `journaldb` (see [backend/README.md](backend/README.md) for Windows `pg_restore` instructions):

```bash
cd backend
python scripts/import_journaldb.py           # initial import (aborts if journals table is non-empty)
python scripts/import_journaldb.py --reset   # wipe target tables and re-import
```

### 4. Run Backend & Frontend

Start the FastAPI backend:

```bash
cd backend
python -m uvicorn app.main:app --reload
```

- **API Base**: `http://localhost:8000/api`
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

In a second terminal, start the React frontend:

```bash
npm install
npm run dev
```

- **Frontend App**: `http://localhost:3000`

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Liveness and PostgreSQL connectivity check |
| `GET` | `/api/journals` | List, search, and filter journals (`search`, `subject`, `publisher`, `abdc`, `abs`, `scimago`, `ft50`, `sort`, `page`, `limit`) |
| `GET` | `/api/journals/{id}` | Full journal detail including current ratings, ranking years, metrics, history, and sources |
| `GET` | `/api/journals/{id}/rankings` | Latest available rating per ranking source |
| `GET` | `/api/journals/{id}/history` | Chronological ranking history across all sources and years |
| `GET` | `/api/journals/{id}/metrics` | Yearly SJR, H-Index, document, and citation metrics |
| `GET` | `/api/journals/{id}/related` | Related journals by subject, rating tier, and metric proximity |
| `GET` | `/api/search` | Full search with text/ISSN matching, multi-facet filters, sorting, pagination, and `didYouMean` |
| `GET` | `/api/search/suggestions` | Autocomplete suggestions (requires `q` with min length 2) |
| `GET` | `/api/rankings` | Ranking Explorer endpoint filtered by `source`, `year`, `subject`, `publisher`, `rating`, and `q` |
| `GET` | `/api/rankings/years` | Distinct edition years available for a given `source` |
| `POST` | `/api/compare` | Side-by-side comparison payload for `2–4` unique journal IDs |
| `GET` | `/api/analytics` | SQL-computed catalog totals, 5-source Venn overlaps, distributions, and yearly evolution |

---

## Testing & Scripts

### Frontend

```bash
npm test          # Run Vitest unit/component test suite (8 test files, 36 tests)
npm run lint      # Run ESLint across JS/JSX files
npm run build     # Build production bundle into dist/
```

### Backend

Run pytest from inside `backend/` so `backend/.env` is loaded:

```bash
cd backend
python -m pytest tests/ -v
```

Includes **57 integration tests** across `test_health.py`, `test_search.py`, `test_journals.py`, `test_rankings.py`, `test_compare.py`, `test_analytics.py`, and `test_db_integrity.py`.

---

## Notes & Known Limitations

- Legacy prototype artifacts (`src/data/journals.js`, `backend/journaldb.db`, `backend/scripts/seed_db.py`) remain in the repository for historical reference; the running application uses PostgreSQL exclusively.
- `journal_relations` is empty because the upstream dataset has no explicit relation edges; `/api/journals/{id}/related` computes similar journals dynamically using subject overlap and weighted rating/metric distance.
- RePEc does not publish per-year historical editions in the source dataset, so its records use the ingestion year as the edition year.
