def _two_ids(client):
    body = client.get("/api/search", params={"q": "", "limit": 5}).json()
    return [j["id"] for j in body["journals"]]


def test_compare_two_journals(client):
    ids = _two_ids(client)[:2]
    resp = client.post("/api/compare", json={"journal_ids": ids})
    assert resp.status_code == 200
    assert len(resp.json()["journals"]) == 2


def test_compare_three_journals(client):
    ids = _two_ids(client)[:3]
    resp = client.post("/api/compare", json={"journal_ids": ids})
    assert resp.status_code == 200
    assert len(resp.json()["journals"]) == 3


def test_compare_four_journals(client):
    ids = _two_ids(client)[:4]
    resp = client.post("/api/compare", json={"journal_ids": ids})
    assert resp.status_code == 200
    assert len(resp.json()["journals"]) == 4


def test_compare_one_journal_rejected(client):
    ids = _two_ids(client)[:1]
    resp = client.post("/api/compare", json={"journal_ids": ids})
    assert resp.status_code == 422


def test_compare_five_journals_rejected(client):
    ids = client.get("/api/search", params={"q": "", "limit": 5}).json()
    ids = [j["id"] for j in ids["journals"]]
    resp = client.post("/api/compare", json={"journal_ids": ids})
    assert resp.status_code == 422


def test_compare_duplicate_ids_rejected(client):
    ids = _two_ids(client)[:1]
    resp = client.post("/api/compare", json={"journal_ids": [ids[0], ids[0]]})
    assert resp.status_code == 422


def test_compare_nonexistent_id_rejected(client):
    ids = _two_ids(client)[:1]
    resp = client.post("/api/compare", json={"journal_ids": [ids[0], 999999999]})
    assert resp.status_code == 422


def test_compare_empty_list_rejected(client):
    resp = client.post("/api/compare", json={"journal_ids": []})
    assert resp.status_code == 422
