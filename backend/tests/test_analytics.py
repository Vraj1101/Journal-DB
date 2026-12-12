def test_analytics_returns_real_totals(client):
    resp = client.get("/api/analytics")
    assert resp.status_code == 200
    body = resp.json()
    assert body["totalJournals"] == 20345
    assert body["totalRankingSources"] == 5
    assert body["totalRankingRecords"] > 100000
    assert body["ft50Count"] == "50"


def test_analytics_subject_breakdown_sums_reasonably(client, db_session):
    from sqlalchemy import text
    body = client.get("/api/analytics").json()
    total_from_subjects = sum(s["count"] for s in body["journalsBySubject"])
    # Journals with no SCImago classification and no business-list
    # membership genuinely have no reliable subject (see the "Academic
    # Journal of Chemistry" fix in import_journaldb.py) — the breakdown
    # excludes them, so it must equal total minus that NULL count exactly.
    null_subject_count = db_session.execute(
        text("SELECT count(*) FROM journals WHERE subject IS NULL")
    ).scalar()
    assert total_from_subjects + null_subject_count == body["totalJournals"]


def test_analytics_abdc_distribution_uses_real_categories(client):
    body = client.get("/api/analytics").json()
    names = {d["name"] for d in body["abdcDistribution"]}
    assert names.issubset({"A*", "A", "B", "C"})


def test_analytics_historical_growth_is_monotonic(client):
    body = client.get("/api/analytics").json()
    counts = [row["journals"] for row in body["historicalGrowth"]]
    assert counts == sorted(counts)  # cumulative counts must never decrease
