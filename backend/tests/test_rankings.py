def test_rankings_explorer_default_source(client):
    resp = client.get("/api/rankings", params={"source": "ABDC", "limit": 5})
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] > 0
    for j in body["journals"]:
        assert j["rankings"]["abdc"] != "N/A"


def test_rankings_explorer_historical_year_differs_from_current(client):
    current = client.get("/api/rankings", params={"source": "ABDC", "year": 2025, "limit": 5}).json()
    historical = client.get("/api/rankings", params={"source": "ABDC", "year": 2019, "limit": 5}).json()
    # Real ABDC 2019 and 2025 lists have different sizes / membership —
    # this must hit the actual year's records, not just "current" overview.
    assert current["total"] != historical["total"]


def test_rankings_explorer_rating_filter(client):
    resp = client.get("/api/rankings", params={"source": "ABDC", "year": 2025, "rating": "A*", "limit": 50})
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] > 0
    for j in body["journals"]:
        assert j["rankings"]["abdc"] == "A*"


def test_rankings_available_years_are_source_specific(client):
    abdc_years = client.get("/api/rankings/years", params={"source": "ABDC"}).json()["years"]
    scimago_years = client.get("/api/rankings/years", params={"source": "SCIMAGO"}).json()["years"]
    ft50_years = client.get("/api/rankings/years", params={"source": "FT50"}).json()["years"]
    assert set(abdc_years) != set(scimago_years)
    assert len(ft50_years) >= 1


def test_rankings_pagination(client):
    page1 = client.get("/api/rankings", params={"source": "SCIMAGO", "year": 2025, "rating": "Q1", "page": 1, "limit": 10}).json()
    page2 = client.get("/api/rankings", params={"source": "SCIMAGO", "year": 2025, "rating": "Q1", "page": 2, "limit": 10}).json()
    ids1 = {j["id"] for j in page1["journals"]}
    ids2 = {j["id"] for j in page2["journals"]}
    assert ids1.isdisjoint(ids2)


def test_rankings_explorer_scimago_q2_filter(client):
    resp = client.get("/api/rankings", params={"source": "SCIMAGO", "year": 2025, "rating": "Q2", "limit": 25})
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] > 0
    for j in body["journals"]:
        assert j["rankings"]["scimago"] == "Q2", (
            f"Expected journal {j['id']} ({j['title']}) to have scimago rating 'Q2', "
            f"got '{j['rankings']['scimago']}'"
        )
