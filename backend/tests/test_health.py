def test_health_ok(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["database"] == "connected"


def test_docs_available(client):
    resp = client.get("/docs")
    assert resp.status_code == 200


def test_openapi_lists_expected_routes(client):
    resp = client.get("/openapi.json")
    assert resp.status_code == 200
    paths = resp.json()["paths"]
    for expected in ["/api/health", "/api/journals", "/api/journals/{journal_id}",
                      "/api/search", "/api/search/suggestions", "/api/rankings",
                      "/api/compare", "/api/analytics"]:
        assert expected in paths
