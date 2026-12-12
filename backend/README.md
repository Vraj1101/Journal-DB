# JournalDB Backend

FastAPI + PostgreSQL backend for JournalDB — search, rankings, comparison and
analytics over a real academic journal dataset built from ABDC, ABS/AJG,
FT50, RePEc and SCImago.

## Architecture

```
React (src/)
  |
  v
src/services/journalService.js  (fetch wrapper, src/services/api.js)
  |
  v  REST over HTTP
FastAPI (backend/app/main.py)
  |
  v
API routers (app/api/*.py)
  |
  v
Services (app/services/*.py)        <- thin orchestration
  |
  v
Repositories (app/repositories/*.py) <- all SQL lives here
  |
  v
SQLAlchemy (app/db/database.py, app/db/models.py)
  |
  v
PostgreSQL  ("journaldb" database)
```

`backend/journaldb.db` (SQLite) and `src/data/journals.js` are the original
prototype's mock data — the running application does not read from either.
`backend/scripts/seed_db.py` seeded that SQLite prototype and is likewise
obsolete now that `backend/scripts/import_journaldb.py` populates
PostgreSQL from the real source data.

## Technology stack

- FastAPI + Uvicorn
- SQLAlchemy 2.x (Core + ORM) + Alembic migrations
- PostgreSQL 18, with the `pg_trgm` extension for fuzzy title search
- psycopg 3 driver
- pytest + httpx for testing

## Database schema

Five normalized tables (see `app/db/models.py`):

| Table | Purpose |
|---|---|
| `journals` | One row per journal: title, normalized_title, issn, eissn, publisher, subject, description |
| `ranking_sources` | The 5 ranking systems: ABDC, ABS, FT50, SCImago, RePEc |
| `journal_rankings` | `(journal_id, source_id, year, rating)` — one row per journal/source/year. Multiple rows per journal/year are expected for SCImago (a journal can be classified under more than one subject area in the same year with different quartiles) — this is preserved, not collapsed. |
| `journal_metrics` | `(journal_id, year, sjr, h_index, total_documents, citations, cited_documents)` — SCImago-derived, one row per journal/year |
| `journal_relations` | Explicit journal-to-journal relations (currently empty — the source data has no such signal; the API falls back to same-subject matching) |

Indexes: btree on `title`, `normalized_title`, `issn`, `eissn`, `publisher`,
`subject` (journals); `journal_id`, `source_id`, `year`, `rating`
(journal_rankings); plus two GIN trigram indexes
(`ix_journals_title_trgm`, `ix_journals_normalized_title_trgm`) for fuzzy
search, and two composite indexes
(`ix_journal_rankings_journal_source_year`,
`ix_journal_metrics_journal_year`) that speed up "this journal's latest
year for source X" lookups, which happen on almost every request.

## Environment variables

Copy `.env.example` to `.env` and fill in real values — never commit `.env`.

```env
DATABASE_URL=postgresql+psycopg://user:password@localhost:5432/journaldb
SOURCE_DATABASE_URL=postgresql+psycopg://user:password@localhost:5432/journal_platform  # only needed by scripts/import_journaldb.py
FRONTEND_ORIGIN=http://localhost:3000,http://localhost:3001  # comma-separated; this project's vite.config.js pins port 3000
ENVIRONMENT=development
LOG_LEVEL=INFO
```

## PostgreSQL setup (Windows)

PostgreSQL 18 is installed at `E:\PostgreSQL18` (Windows service
`postgresql-x64-18`, port 5432). If it's ever stopped:

```powershell
# Check / start the service
Get-Service postgresql-x64-18
Start-Service postgresql-x64-18
```

Create the application database (one-time):

```powershell
& "E:\PostgreSQL18\bin\psql.exe" -h 127.0.0.1 -p 5432 -U postgres -c "CREATE DATABASE journaldb;"
```

`pg_trgm` is enabled automatically by the first Alembic migration.

## Restoring `journal_platform` (the real source dump)

The real, cleaned source dump lives at `C:\Users\Galaxy\Documents\journal_platform`
(a PostgreSQL custom-format `pg_dump` archive, ~39.5 MB). **Never modify or
delete this file** — restores always go into a database, never touch the
file itself.

```powershell
# 1. Create (or recreate) the target database
& "E:\PostgreSQL18\bin\psql.exe" -h 127.0.0.1 -p 5432 -U postgres -c "CREATE DATABASE journal_platform;"

# 2. Restore the dump into it
& "E:\PostgreSQL18\bin\pg_restore.exe" -h 127.0.0.1 -p 5432 -U postgres -d journal_platform --no-owner --no-privileges -j 4 "C:\Users\Galaxy\Documents\journal_platform"
```

If `journal_platform` already exists with data, don't blindly overwrite it —
compare row counts first (`SELECT relname, n_live_tup FROM pg_stat_user_tables;`)
against a scratch restore (`CREATE DATABASE journal_platform_verify; pg_restore -d journal_platform_verify ...`).
This is exactly what happened on 2026-09-17: the file's contents had moved on
from what was previously restored (11 non-journal conference-proceedings
entries removed, 3 real journals added — a genuine upstream curation update,
confirmed by diffing journal IDs between the two). The previous database was
kept, not dropped: `ALTER DATABASE journal_platform RENAME TO journal_platform_20260908_backup`,
then the freshly restored one was promoted with
`ALTER DATABASE journal_platform_verify RENAME TO journal_platform`.

`journal_platform` is the raw ETL/entity-resolution source (`sources`,
`datasets`, `journals`, `journal_identifiers`, `abdc_records`, `abs_records`,
`ft50_records`, `repec_records`, `scimago_records`, `entity_match_decisions`,
etc. — one row per per-source record, not yet in the app's shape). The
application's own `journaldb` database (normalized, see schema above) is
built from it by `scripts/import_journaldb.py` — see below.

## Alembic

```bash
cd backend
python -m alembic upgrade head    # apply all migrations
python -m alembic revision --autogenerate -m "description"  # create a new one
```

Migrations never drop data. Adding a new one is the only sanctioned way to
change the schema going forward.

## Data import

`backend/scripts/import_journaldb.py` reads the real, cleaned source
database (`SOURCE_DATABASE_URL`, database `journal_platform` — an
entity-resolution/ETL pipeline database with one row per per-source record:
`abdc_records`, `abs_records`, `ft50_records`, `repec_records`,
`scimago_records`, all linked to a deduplicated `journals` master table)
and transforms it into the normalized schema above.

```bash
cd backend
python scripts/import_journaldb.py           # aborts if journaldb.journals already has rows
python scripts/import_journaldb.py --reset    # wipes journals/rankings/metrics/relations/sources first, then reimports
```

It never silently drops a record — anything that can't be imported (e.g. a
source row with no resolved `journal_id`) is counted and reported under
"Skipped records" with a reason. It prints real import statistics and runs
integrity checks (duplicate ISSN/eISSN, orphan rankings/metrics/relations,
invalid foreign keys, NULL checks, source-vs-target count comparison)
against the actual imported data — see the Phase 2 report in the
conversation history for the last run's numbers and the specific data
quality issues found in the source (a handful of entity-resolution
false-merges, a few double-UTF8-encoded publisher names, RePEc having no
native per-year edition).

## Running the backend

```bash
cd backend
python -m uvicorn app.main:app --reload
```

- API: http://localhost:8000/api
- Docs: http://localhost:8000/docs
- Health: http://localhost:8000/api/health

## Running the frontend

```bash
npm install
npm run dev
```

Set `VITE_API_BASE_URL` in the project root `.env` (defaults to
`http://localhost:8000/api`).

## API endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Liveness + DB connectivity |
| GET | `/api/journals` | Server-side filter/sort/paginate listing (`search`, `subject`, `publisher`, `abdc`, `abs`, `scimago`, `ft50`) |
| GET | `/api/journals/{id}` | Full journal detail (current rankings, metrics, history, ranking sources, related IDs) |
| GET | `/api/journals/{id}/rankings` | Current (latest-per-source) ranking overview |
| GET | `/api/journals/{id}/history` | Full chronological ranking history, all sources/years |
| GET | `/api/journals/{id}/metrics` | Metrics history by year |
| GET | `/api/journals/{id}/related` | Related journals (explicit relation, falling back to same-subject) |
| GET | `/api/search` | Full search: text, ISSN/eISSN, facet filters, sort, pagination, "did you mean" |
| GET | `/api/search/suggestions` | Lightweight autocomplete (min 2 chars) |
| GET | `/api/rankings` | Ranking Explorer: filter by source + specific edition year + rating + subject + publisher |
| GET | `/api/rankings/years` | Real distinct edition years available for a source |
| POST | `/api/compare` | Compare 2-4 journals by ID (rejects duplicates / missing journals) |
| GET | `/api/analytics` | Real SQL aggregates: totals, subject/publisher breakdowns, ABDC/SCImago distributions, historical growth |

All query/body validation happens through FastAPI/Pydantic (bounded
`page`/`limit`, whitelisted `sort` values, typed filters) — invalid input
gets a 422, not a stack trace.

## Search architecture

All filtering, scoring, sorting and pagination happen in PostgreSQL — the
backend never loads the full journal table into Python and filters there
(see `app/repositories/journal_repository.py::search`).

Relevance priority (highest first):
1. Exact ISSN/eISSN match
2. Exact title match (case-insensitive)
3. Title prefix match
4. Title substring match
5. Publisher/subject substring match
6. Fuzzy title similarity (pg_trgm), only when nothing above matched

ISSNs are normalized (`0363-7425` and `03637425` are treated identically)
before comparison — ISSNs are never fuzzy-matched, only exact/normalized.

## Fuzzy matching

Uses PostgreSQL's `pg_trgm` `similarity()` function against
`journals.title`, backed by a GIN trigram index. A similarity threshold
(0.35) keeps it from becoming too permissive — verified by
`tests/test_search.py::test_unrelated_misspelling_does_not_match`, which
asserts a nonsense query returns zero results, alongside
`test_misspelled_title_fuzzy_match`, which asserts a realistic typo
("Academy Managment Reveiw") still finds "Academy of Management Review".

## Testing

```bash
cd backend
python -m pytest tests/ -v
```

57 tests across `tests/test_health.py`, `test_search.py`, `test_journals.py`,
`test_rankings.py`, `test_compare.py`, `test_analytics.py`, and
`test_db_integrity.py`. These are integration tests against the real
`journaldb` database (read-only — `/api/compare` and all GET endpoints
never write), not a mocked/seeded test fixture, since the whole point of
this phase was to prove the API works against real data.

## Known limitations / future phases

- ML/NLP-based related-journal recommendations are not implemented (explicitly deferred).
- Journal-to-journal relations (`journal_relations`) are empty — the source data has no such signal.
- A handful of source-data quality issues (documented in the Phase 2 report) were preserved rather than silently "fixed": a few entity-resolution false-merges (e.g. two distinct journals sharing one `journal_id`), one publisher name with unrecoverable multi-layer encoding corruption, and RePEc rankings using the ingestion year as their "edition year" since RePEc itself has no per-year editions.
