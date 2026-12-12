def test_get_journal_by_id(client, known_journal):
    resp = client.get(f"/api/journals/{known_journal['id']}")
    assert resp.status_code == 200
    body = resp.json()
    assert body["id"] == known_journal["id"]
    assert body["title"] == "Academy of Management Review"
    # These are called with .toLocaleString() unconditionally in the frontend —
    # they must never be null.
    for key in ["sjr", "hIndex", "totalDocuments", "citations", "citedDocuments"]:
        assert body["metrics"][key] is not None


def test_get_journal_404(client):
    resp = client.get("/api/journals/999999999")
    assert resp.status_code == 404


def test_journal_rankings_use_independent_latest_years(client, known_journal):
    resp = client.get(f"/api/journals/{known_journal['id']}/rankings")
    assert resp.status_code == 200
    rankings = resp.json()["rankings"]
    years_by_source = {r["source"]: r["year"] for r in rankings}
    # Real data: ABDC's latest edition (2025) and FT50's latest (2026) are
    # genuinely different years — the API must not force a shared "current" year.
    assert "ABDC" in years_by_source
    assert "FT50" in years_by_source
    assert years_by_source["ABDC"] != years_by_source["FT50"]


def test_journal_history_not_fabricated(client, known_journal):
    resp = client.get(f"/api/journals/{known_journal['id']}/history")
    assert resp.status_code == 200
    history = resp.json()["history"]
    assert len(history) > 0
    for row in history:
        assert "source" in row and "year" in row and "rating" in row


def test_journal_metrics_history(client, known_journal):
    resp = client.get(f"/api/journals/{known_journal['id']}/metrics")
    assert resp.status_code == 200
    metrics = resp.json()["metrics"]
    assert len(metrics) > 0
    years = [m["year"] for m in metrics]
    assert years == sorted(years)


def test_related_journals_limited_and_excludes_self(client, known_journal):
    resp = client.get(f"/api/journals/{known_journal['id']}/related", params={"limit": 4})
    assert resp.status_code == 200
    related = resp.json()
    assert len(related) <= 4
    assert all(j["id"] != known_journal["id"] for j in related)


def test_journals_listing_endpoint(client):
    resp = client.get("/api/journals", params={"limit": 5})
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] > 1000
    assert len(body["journals"]) == 5
