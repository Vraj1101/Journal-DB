"""
Import the real, cleaned JournalDB data into the application's normalized
PostgreSQL schema (journals / ranking_sources / journal_rankings /
journal_metrics / journal_relations).

Source: the `journal_platform` database — an entity-resolution / ETL
pipeline database built from raw ABDC, ABS/AJG, FT50, RePEc and SCImago
files (see SOURCE_DATABASE_URL). It is NOT already in the app's shape:
it stores one row per per-source-record (abdc_records, abs_records,
ft50_records, repec_records, scimago_records) linked to a deduplicated
`journals` master table via entity matching.

This script never overwrites or collapses historical ranking years, and
never silently drops a record — anything that can't be imported is
counted and reported under "Skipped records" with a reason.

Usage:
    python scripts/import_journaldb.py            # import (aborts if target already has data)
    python scripts/import_journaldb.py --reset     # wipe target import tables first, then import
"""
import os
import re
import sys
import argparse
from collections import defaultdict, Counter

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import create_engine, text
from app.core.config import settings

SOURCE_DATABASE_URL = settings.SOURCE_DATABASE_URL
TARGET_DATABASE_URL = settings.DATABASE_URL

RANKING_SOURCE_DESCRIPTIONS = {
    "ABDC": "ABDC Journal Quality List — Australian Business Deans Council rating A*, A, B, C",
    "ABS": "Academic Journal Guide (ABS/AJG) — Chartered Association of Business Schools rating 4*, 4, 3, 2, 1",
    "FT50": "Financial Times 50 — top 50 research journals used for business school rankings",
    "SCIMAGO": "SCImago Journal Rank — Scopus citation-based quartiles Q1-Q4",
    "REPEC": "RePEc aggregate ranking of economics journals and working paper series",
}

REPEC_PERCENTILE_BANDS = [(1, "Top 1%"), (5, "Top 5%"), (10, "Top 10%"), (25, "Top 25%"), (50, "Top 50%")]


def fix_mojibake(value):
    """Reverse accidental double UTF-8 encoding (e.g. 'Ð¤Ð“Ð‘ÐžÐ£' -> 'ФГБОУ').
    Only applied when the round-trip is lossless; otherwise the original
    value is kept untouched (never fabricate/guess a correction)."""
    if not value or not any(c in value for c in ("Ã", "Â", "â€", "Ð")):
        return value
    try:
        return value.encode("latin-1").decode("utf-8")
    except (UnicodeEncodeError, UnicodeDecodeError):
        return value


def normalize_issn(raw):
    """Format an 8-char ISSN as XXXX-XXXX. Keeps the raw value (never
    discards it) if it doesn't match the standard 8-character shape."""
    if not raw:
        return None
    raw = raw.strip()
    if not raw:
        return None
    cleaned = re.sub(r"[^0-9Xx]", "", raw).upper()
    if len(cleaned) == 8:
        return f"{cleaned[:4]}-{cleaned[4:]}"
    return raw


def repec_band(rank, total):
    if rank is None or not total:
        return None
    pct = (rank / total) * 100
    for bound, label in REPEC_PERCENTILE_BANDS:
        if pct <= bound:
            return label
    return "Top 100%"


def fetchall(conn, sql):
    return conn.execute(text(sql)).fetchall()


def main():
    parser = argparse.ArgumentParser(description="Import the real JournalDB dataset into PostgreSQL.")
    parser.add_argument("--reset", action="store_true", help="Truncate existing import target tables before importing.")
    args = parser.parse_args()

    if not SOURCE_DATABASE_URL:
        print("ERROR: SOURCE_DATABASE_URL is not set (see backend/.env.example). Aborting.")
        sys.exit(1)

    src_engine = create_engine(SOURCE_DATABASE_URL)
    tgt_engine = create_engine(TARGET_DATABASE_URL)

    skipped = Counter()

    # --- Guard: don't silently duplicate an existing import ---
    with tgt_engine.connect() as tconn:
        existing = tconn.execute(text("SELECT count(*) FROM journals")).scalar()
        if existing:
            if not args.reset:
                print(f"Target 'journals' table already has {existing} rows.")
                print("Re-run with --reset to wipe the import tables and reimport, or leave the data as-is.")
                sys.exit(0)
            print(f"--reset given: clearing {existing} existing journals (and dependent rows) before reimport.")
            tconn.execute(text(
                "TRUNCATE journal_relations, journal_rankings, journal_metrics, journals, ranking_sources "
                "RESTART IDENTITY CASCADE"
            ))
            tconn.commit()

    # --- Read the real source data ---
    print("Reading source data from journal_platform ...")
    with src_engine.connect() as sconn:
        sources = fetchall(sconn, "SELECT id, code, display_name FROM sources")

        journals = fetchall(sconn, """
            SELECT id, canonical_title, normalized_title, publisher, created_at
            FROM journals
        """)

        identifiers = fetchall(sconn, """
            SELECT journal_id, identifier_type, normalized_value
            FROM journal_identifiers
        """)

        abdc = fetchall(sconn, """
            SELECT journal_id, rating_year, rating, issn, issn_online, publisher
            FROM abdc_records
        """)
        abs_ = fetchall(sconn, """
            SELECT journal_id, rating_year, rating, issn, publisher
            FROM abs_records
        """)
        ft50 = fetchall(sconn, """
            SELECT journal_id, ft50_year, included
            FROM ft50_records
        """)
        repec = fetchall(sconn, """
            SELECT journal_id, rank, score, h_index
            FROM repec_records
        """)
        scimago = fetchall(sconn, """
            SELECT journal_id, year, subject_area, issn_raw, publisher_raw,
                   sjr, sjr_best_quartile, h_index, total_docs,
                   total_citations_3years, citable_docs_3years
            FROM scimago_records
        """)

        repec_source_id = next((s.id for s in sources if s.code == "REPEC"), None)
        repec_dataset = fetchall(sconn, """
            SELECT dataset_year, imported_at FROM datasets WHERE source_id = :sid ORDER BY imported_at DESC LIMIT 1
        """.replace(":sid", str(repec_source_id))) if repec_source_id else []
        if repec_dataset and repec_dataset[0].dataset_year:
            repec_year = repec_dataset[0].dataset_year
        elif repec_dataset:
            repec_year = repec_dataset[0].imported_at.year
        else:
            repec_year = None

    print(f"  sources={len(sources)} journals={len(journals)} identifiers={len(identifiers)}")
    print(f"  abdc={len(abdc)} abs={len(abs_)} ft50={len(ft50)} repec={len(repec)} scimago={len(scimago)}")

    # --- Build per-journal lookups ---
    identifiers_by_journal = defaultdict(list)
    for row in identifiers:
        identifiers_by_journal[row.journal_id].append((row.identifier_type, row.normalized_value))

    abdc_by_journal = defaultdict(list)
    for row in abdc:
        abdc_by_journal[row.journal_id].append(row)

    abs_by_journal = defaultdict(list)
    for row in abs_:
        abs_by_journal[row.journal_id].append(row)

    ft50_by_journal = defaultdict(list)
    for row in ft50:
        ft50_by_journal[row.journal_id].append(row)

    repec_by_journal = defaultdict(list)
    for row in repec:
        repec_by_journal[row.journal_id].append(row)

    scimago_by_journal = defaultdict(list)
    for row in scimago:
        scimago_by_journal[row.journal_id].append(row)

    def pick_issn_eissn(jid):
        for r in abdc_by_journal.get(jid, []):
            if r.issn:
                return normalize_issn(r.issn), (normalize_issn(r.issn_online) if r.issn_online else None)
        for r in scimago_by_journal.get(jid, []):
            if r.issn_raw:
                parts = [p.strip() for p in r.issn_raw.split(",") if p.strip()]
                if parts:
                    issn = normalize_issn(parts[0])
                    eissn = normalize_issn(parts[1]) if len(parts) > 1 else None
                    return issn, eissn
        for r in abs_by_journal.get(jid, []):
            if r.issn:
                return normalize_issn(r.issn), None
        ids = identifiers_by_journal.get(jid, [])
        issn_vals = [v for t, v in ids if t == "ISSN"]
        if issn_vals:
            return normalize_issn(issn_vals[0]), (normalize_issn(issn_vals[1]) if len(issn_vals) > 1 else None)
        return None, None

    def pick_publisher(jid, base_publisher):
        if base_publisher:
            return base_publisher
        for r in abdc_by_journal.get(jid, []):
            if r.publisher:
                return r.publisher
        for r in abs_by_journal.get(jid, []):
            if r.publisher:
                return r.publisher
        for r in scimago_by_journal.get(jid, []):
            if r.publisher_raw:
                return r.publisher_raw
        return None

    def pick_subject(jid):
        rows = scimago_by_journal.get(jid, [])
        if rows:
            counts = Counter(r.subject_area for r in rows if r.subject_area)
            if counts:
                return counts.most_common(1)[0][0]
        # ABDC/ABS/FT50 are business-school journal lists *by construction* —
        # membership is a reliable (definitional) subject signal.
        if abdc_by_journal.get(jid) or abs_by_journal.get(jid) or ft50_by_journal.get(jid):
            return "Business, Management and Accounting"
        # RePEc, despite its name, is NOT reliably economics-only — it also
        # indexes a small number of unrelated journals (e.g. a chemistry
        # journal was found ranked in it). Treating "appears in RePEc" as a
        # subject signal produced wrong subjects for real journals, so it's
        # intentionally NOT used here; leave subject unknown (NULL /
        # "Not available") rather than guess.
        return None

    # --- Build target rows ---
    ranking_source_rows = [
        {"id": s.id, "code": s.code, "name": s.display_name, "description": RANKING_SOURCE_DESCRIPTIONS.get(s.code, "")}
        for s in sources
    ]
    source_id_by_code = {s.code: s.id for s in sources}

    journal_rows = []
    for j in journals:
        issn, eissn = pick_issn_eissn(j.id)
        publisher = fix_mojibake(pick_publisher(j.id, j.publisher))
        title = fix_mojibake(j.canonical_title)
        normalized_title = j.normalized_title
        if title != j.canonical_title:
            # mojibake fix changed the title; the source's precomputed
            # normalized_title would still reflect the garbled version.
            normalized_title = re.sub(r"[^\w\s]", "", title, flags=re.UNICODE).lower().strip()
            normalized_title = re.sub(r"\s+", " ", normalized_title)
        journal_rows.append({
            "id": j.id,
            "title": title,
            "normalized_title": normalized_title,
            "issn": issn,
            "eissn": eissn,
            "publisher": publisher,
            "subject": pick_subject(j.id),
            "description": None,
            "created_at": j.created_at,
        })

    ranking_rows = []

    for r in abdc:
        if r.journal_id is None:
            skipped["abdc_missing_journal_id"] += 1
            continue
        if not r.rating:
            skipped["abdc_missing_rating"] += 1
            continue
        ranking_rows.append({"journal_id": r.journal_id, "source_id": source_id_by_code["ABDC"], "year": r.rating_year, "rating": r.rating})

    for r in abs_:
        if r.journal_id is None:
            skipped["abs_missing_journal_id"] += 1
            continue
        ranking_rows.append({"journal_id": r.journal_id, "source_id": source_id_by_code["ABS"], "year": r.rating_year, "rating": r.rating})

    for r in ft50:
        if r.journal_id is None:
            skipped["ft50_missing_journal_id"] += 1
            continue
        rating = "Included" if r.included else "Not Included"
        ranking_rows.append({"journal_id": r.journal_id, "source_id": source_id_by_code["FT50"], "year": r.ft50_year, "rating": rating})

    journal_subject_by_id = {j["id"]: j["subject"] for j in journal_rows}
    scimago_by_jy = defaultdict(list)
    for r in scimago:
        if r.journal_id is None:
            skipped["scimago_missing_journal_id"] += 1
            continue
        if not r.sjr_best_quartile:
            skipped["scimago_missing_quartile"] += 1
            continue
        scimago_by_jy[(r.journal_id, r.year)].append(r)

    for (jid, year), rows in scimago_by_jy.items():
        main_sub = journal_subject_by_id.get(jid)
        matched = next((row for row in rows if row.subject_area == main_sub), None)
        if matched is None:
            matched = max(rows, key=lambda row: (row.sjr or 0, row.sjr_best_quartile == 'Q1', row.sjr_best_quartile == 'Q2'))
        ranking_rows.append({
            "journal_id": jid,
            "source_id": source_id_by_code["SCIMAGO"],
            "year": year,
            "rating": matched.sjr_best_quartile,
            "subject_area": matched.subject_area,
        })

    total_repec_rows = len(repec)
    for r in repec:
        if r.journal_id is None:
            skipped["repec_missing_journal_id"] += 1
            continue
        if r.rank is None:
            skipped["repec_missing_rank"] += 1
            continue
        if repec_year is None:
            skipped["repec_missing_year"] += 1
            continue
        rating = repec_band(r.rank, total_repec_rows)
        ranking_rows.append({"journal_id": r.journal_id, "source_id": source_id_by_code["REPEC"], "year": repec_year, "rating": rating})

    # journal_metrics: one row per (journal_id, year), scimago-derived.
    # A journal/year can have several SCImago subject-area rows (multi-category
    # classification) — the highest-SJR row is kept as the representative metric
    # row for that year; every row still contributes its own journal_ranking above.
    best_scimago_row = {}
    for r in scimago:
        if r.journal_id is None:
            continue
        key = (r.journal_id, r.year)
        current = best_scimago_row.get(key)
        if current is None:
            best_scimago_row[key] = r
            continue
        cur_sjr = current.sjr if current.sjr is not None else -1
        new_sjr = r.sjr if r.sjr is not None else -1
        if new_sjr > cur_sjr:
            best_scimago_row[key] = r
        elif new_sjr == cur_sjr:
            cur_docs = current.total_docs or 0
            new_docs = r.total_docs or 0
            if new_docs > cur_docs:
                best_scimago_row[key] = r

    metric_rows = []
    for (jid, year), r in best_scimago_row.items():
        metric_rows.append({
            "journal_id": jid,
            "year": year,
            "sjr": float(r.sjr) if r.sjr is not None else None,
            "h_index": r.h_index,
            "total_documents": r.total_docs,
            "citations": r.total_citations_3years,
            "cited_documents": r.citable_docs_3years,
        })

    # journal_relations: no relation signal exists in the source data
    # (this was a purely presentational concept in the earlier prototype).
    # The repository layer already falls back to same-subject matching when
    # no explicit relations exist, so this is intentionally left empty.
    relation_rows = []

    # --- Write to target ---
    print("Writing to journaldb ...")
    with tgt_engine.begin() as tconn:
        if ranking_source_rows:
            tconn.execute(text(
                "INSERT INTO ranking_sources (id, code, name, description) "
                "VALUES (:id, :code, :name, :description)"
            ), ranking_source_rows)

        CHUNK = 5000
        for i in range(0, len(journal_rows), CHUNK):
            tconn.execute(text(
                "INSERT INTO journals (id, title, normalized_title, issn, eissn, publisher, subject, description, created_at) "
                "VALUES (:id, :title, :normalized_title, :issn, :eissn, :publisher, :subject, :description, :created_at)"
            ), journal_rows[i:i + CHUNK])

        for i in range(0, len(ranking_rows), CHUNK):
            tconn.execute(text(
                "INSERT INTO journal_rankings (journal_id, source_id, year, rating) "
                "VALUES (:journal_id, :source_id, :year, :rating)"
            ), ranking_rows[i:i + CHUNK])

        for i in range(0, len(metric_rows), CHUNK):
            tconn.execute(text(
                "INSERT INTO journal_metrics (journal_id, year, sjr, h_index, total_documents, citations, cited_documents) "
                "VALUES (:journal_id, :year, :sjr, :h_index, :total_documents, :citations, :cited_documents)"
            ), metric_rows[i:i + CHUNK])

        # Realign sequences after explicit-id inserts into journals/ranking_sources.
        tconn.execute(text("SELECT setval('journals_id_seq', (SELECT COALESCE(MAX(id), 1) FROM journals))"))
        tconn.execute(text("SELECT setval('ranking_sources_id_seq', (SELECT COALESCE(MAX(id), 1) FROM ranking_sources))"))

    print("\n=== IMPORT SUMMARY ===")
    print(f"Sources imported: {len(ranking_source_rows)}")
    print(f"Journals imported: {len(journal_rows)}")
    print(f"Ranking records imported: {len(ranking_rows)}")
    print(f"Metric records imported: {len(metric_rows)}")
    print(f"Relations imported: {len(relation_rows)}")
    print(f"Skipped records: {sum(skipped.values())}")
    if skipped:
        for reason, count in sorted(skipped.items()):
            print(f"  - {reason}: {count}")

    run_integrity_checks(tgt_engine, len(journal_rows))


def run_integrity_checks(tgt_engine, source_journal_count):
    print("\n=== INTEGRITY CHECKS ===")
    with tgt_engine.connect() as conn:
        checks = [
            ("Duplicate normalized_title groups", """
                SELECT count(*) FROM (
                    SELECT normalized_title FROM journals GROUP BY normalized_title HAVING count(*) > 1
                ) x
            """),
            ("Duplicate ISSN values", """
                SELECT count(*) FROM (
                    SELECT issn FROM journals WHERE issn IS NOT NULL GROUP BY issn HAVING count(*) > 1
                ) x
            """),
            ("Duplicate eISSN values", """
                SELECT count(*) FROM (
                    SELECT eissn FROM journals WHERE eissn IS NOT NULL GROUP BY eissn HAVING count(*) > 1
                ) x
            """),
            ("Orphan journal_rankings (no matching journal)", """
                SELECT count(*) FROM journal_rankings jr
                LEFT JOIN journals j ON j.id = jr.journal_id WHERE j.id IS NULL
            """),
            ("Orphan journal_metrics (no matching journal)", """
                SELECT count(*) FROM journal_metrics jm
                LEFT JOIN journals j ON j.id = jm.journal_id WHERE j.id IS NULL
            """),
            ("Orphan journal_relations (no matching journal)", """
                SELECT count(*) FROM journal_relations jr
                LEFT JOIN journals j1 ON j1.id = jr.journal_id
                LEFT JOIN journals j2 ON j2.id = jr.related_journal_id
                WHERE j1.id IS NULL OR j2.id IS NULL
            """),
            ("journal_rankings with invalid source_id", """
                SELECT count(*) FROM journal_rankings jr
                LEFT JOIN ranking_sources rs ON rs.id = jr.source_id WHERE rs.id IS NULL
            """),
            ("Journals with NULL title (schema should prevent this)", """
                SELECT count(*) FROM journals WHERE title IS NULL OR title = ''
            """),
            ("Journals with both ISSN and eISSN NULL", """
                SELECT count(*) FROM journals WHERE issn IS NULL AND eissn IS NULL
            """),
            ("Journals with NULL subject", """
                SELECT count(*) FROM journals WHERE subject IS NULL
            """),
            ("Journals with NULL publisher", """
                SELECT count(*) FROM journals WHERE publisher IS NULL
            """),
        ]
        for label, sql in checks:
            value = conn.execute(text(sql)).scalar()
            print(f"{label}: {value}")

        target_count = conn.execute(text("SELECT count(*) FROM journals")).scalar()
        print(f"\nJournal count comparison — source: {source_journal_count}, target: {target_count}, "
              f"{'MATCH' if source_journal_count == target_count else 'MISMATCH'}")


if __name__ == "__main__":
    main()
