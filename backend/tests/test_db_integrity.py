from sqlalchemy import text


def test_no_orphan_rankings(db_session):
    count = db_session.execute(text("""
        SELECT count(*) FROM journal_rankings jr
        LEFT JOIN journals j ON j.id = jr.journal_id
        WHERE j.id IS NULL
    """)).scalar()
    assert count == 0


def test_no_orphan_metrics(db_session):
    count = db_session.execute(text("""
        SELECT count(*) FROM journal_metrics jm
        LEFT JOIN journals j ON j.id = jm.journal_id
        WHERE j.id IS NULL
    """)).scalar()
    assert count == 0


def test_no_orphan_relations(db_session):
    count = db_session.execute(text("""
        SELECT count(*) FROM journal_relations jr
        LEFT JOIN journals j1 ON j1.id = jr.journal_id
        LEFT JOIN journals j2 ON j2.id = jr.related_journal_id
        WHERE j1.id IS NULL OR j2.id IS NULL
    """)).scalar()
    assert count == 0


def test_no_invalid_ranking_sources(db_session):
    count = db_session.execute(text("""
        SELECT count(*) FROM journal_rankings jr
        LEFT JOIN ranking_sources rs ON rs.id = jr.source_id
        WHERE rs.id IS NULL
    """)).scalar()
    assert count == 0


def test_no_duplicate_journal_records_by_normalized_title_and_issn(db_session):
    """Not zero-tolerance (the real ETL pipeline has a handful of known
    entity-resolution edge cases — see the Phase 2 report) but must not
    regress beyond the documented baseline."""
    dup_titles = db_session.execute(text("""
        SELECT count(*) FROM (
            SELECT normalized_title FROM journals GROUP BY normalized_title HAVING count(*) > 1
        ) x
    """)).scalar()
    assert dup_titles <= 25

    dup_issn = db_session.execute(text("""
        SELECT count(*) FROM (
            SELECT issn FROM journals WHERE issn IS NOT NULL GROUP BY issn HAVING count(*) > 1
        ) x
    """)).scalar()
    assert dup_issn <= 15


def test_no_null_titles(db_session):
    count = db_session.execute(text("SELECT count(*) FROM journals WHERE title IS NULL OR title = ''")).scalar()
    assert count == 0


def test_pg_trgm_extension_enabled(db_session):
    count = db_session.execute(text("SELECT count(*) FROM pg_extension WHERE extname = 'pg_trgm'")).scalar()
    assert count == 1


def test_subject_never_inferred_from_repec_alone(db_session, source_db_session):
    """Regression test for a real bug found in manual audit: RePEc (despite
    its name) also indexes some non-economics journals (e.g. a chemistry
    journal), so 'appears in RePEc' is not a valid subject signal on its
    own. Checks against the raw source tables (not journaldb's derived
    journal_rankings, which omits rows with no quartile/rating and would
    otherwise produce false positives for journals legitimately classified
    by SCImago subject_area alone)."""
    journals_with_subject = db_session.execute(
        text("SELECT id FROM journals WHERE subject IS NOT NULL")
    ).fetchall()
    subject_ids = {row[0] for row in journals_with_subject}

    repec_only_ids = source_db_session.execute(text("""
        SELECT j.id FROM journals j
        WHERE EXISTS (SELECT 1 FROM repec_records r WHERE r.journal_id = j.id)
        AND NOT EXISTS (SELECT 1 FROM scimago_records r WHERE r.journal_id = j.id)
        AND NOT EXISTS (SELECT 1 FROM abdc_records r WHERE r.journal_id = j.id)
        AND NOT EXISTS (SELECT 1 FROM abs_records r WHERE r.journal_id = j.id)
        AND NOT EXISTS (SELECT 1 FROM ft50_records r WHERE r.journal_id = j.id)
    """)).fetchall()
    repec_only_ids = {row[0] for row in repec_only_ids}

    violations = subject_ids & repec_only_ids
    assert violations == set()


def test_trigram_index_exists(db_session):
    count = db_session.execute(text("""
        SELECT count(*) FROM pg_indexes WHERE indexname = 'ix_journals_title_trgm'
    """)).scalar()
    assert count == 1
