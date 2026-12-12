def test_exact_title_search(client):
    resp = client.get("/api/search", params={"q": "Academy of Management Review"})
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] >= 1
    assert any(j["title"] == "Academy of Management Review" for j in body["journals"])


def test_partial_title_search(client):
    resp = client.get("/api/search", params={"q": "Management Review"})
    assert resp.status_code == 200
    assert resp.json()["total"] >= 1


def test_case_insensitive_search(client):
    lower = client.get("/api/search", params={"q": "academy of management review"}).json()
    upper = client.get("/api/search", params={"q": "ACADEMY OF MANAGEMENT REVIEW"}).json()
    assert lower["total"] >= 1
    assert upper["total"] >= 1
    assert lower["total"] == upper["total"]


def test_issn_search_both_formats(client, known_journal):
    issn = known_journal["issn"]
    assert issn, "known_journal must have an ISSN for this test"
    hyphenated = client.get("/api/search", params={"q": issn}).json()
    unhyphenated = client.get("/api/search", params={"q": issn.replace("-", "")}).json()
    assert hyphenated["total"] == 1
    assert unhyphenated["total"] == 1
    assert hyphenated["journals"][0]["id"] == known_journal["id"]
    assert unhyphenated["journals"][0]["id"] == known_journal["id"]


def test_publisher_search(client, known_journal):
    publisher = known_journal["publisher"]
    assert publisher
    resp = client.get("/api/search", params={"q": publisher, "limit": 50})
    assert resp.status_code == 200
    assert resp.json()["total"] >= 1


def test_subject_search(client, known_journal):
    subject = known_journal["subject"]
    assert subject
    resp = client.get("/api/search", params={"q": subject, "limit": 5})
    assert resp.status_code == 200
    assert resp.json()["total"] >= 1


def test_misspelled_title_fuzzy_match(client):
    resp = client.get("/api/search", params={"q": "Academy Managment Reveiw"})
    assert resp.status_code == 200
    body = resp.json()
    titles = [j["title"] for j in body["journals"]]
    assert "Academy of Management Review" in titles


def test_unrelated_misspelling_does_not_match(client):
    """Fuzzy matching must not become so permissive that a nonsense query
    returns loosely related results."""
    resp = client.get("/api/search", params={"q": "xkcdqwertyzzz9999nonexistent"})
    assert resp.status_code == 200
    assert resp.json()["total"] == 0


def test_empty_search_returns_all(client):
    resp = client.get("/api/search", params={"q": "", "limit": 5})
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] > 1000  # the real dataset has 20k+ journals
    assert len(body["journals"]) == 5


def test_no_results_for_impossible_query(client):
    resp = client.get("/api/search", params={"q": "zzzzznonexistentjournalxyz123"})
    assert resp.status_code == 200
    assert resp.json()["total"] == 0
    assert resp.json()["journals"] == []


def test_pagination_is_consistent(client):
    page1 = client.get("/api/search", params={"q": "", "page": 1, "limit": 10}).json()
    page2 = client.get("/api/search", params={"q": "", "page": 2, "limit": 10}).json()
    ids_page1 = {j["id"] for j in page1["journals"]}
    ids_page2 = {j["id"] for j in page2["journals"]}
    assert ids_page1.isdisjoint(ids_page2)
    assert page1["total"] == page2["total"]


def test_filter_by_abdc_rating(client):
    resp = client.get("/api/search", params={"q": "", "abdc": "A*", "limit": 10})
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] > 0
    for j in body["journals"]:
        assert j["rankings"]["abdc"] == "A*"


def test_filter_by_ft50(client):
    resp = client.get("/api/search", params={"q": "", "ft50": True, "limit": 100})
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] == 50  # real FT50 list size
    for j in body["journals"]:
        assert j["rankings"]["ft50"] is True


def test_sort_by_name_is_alphabetical(client):
    # Scope to a letter-prefixed subset so DB collation for leading
    # punctuation/digits (which differs from Python's codepoint sort)
    # doesn't interfere with checking the actual ordering logic.
    resp = client.get("/api/search", params={"q": "Journal of", "sort": "name", "limit": 50})
    titles = [j["title"].lower() for j in resp.json()["journals"]]
    assert len(titles) > 5
    assert titles == sorted(titles)


def test_suggestions_returns_limited_results(client):
    resp = client.get("/api/search/suggestions", params={"q": "manag"})
    assert resp.status_code == 200
    body = resp.json()
    assert 0 < len(body) <= 5


def test_suggestions_requires_min_length(client):
    # The endpoint enforces min_length=2 at the validation layer.
    resp = client.get("/api/search/suggestions", params={"q": "m"})
    assert resp.status_code == 422


def test_page_and_limit_bounds_enforced(client):
    assert client.get("/api/search", params={"page": 0}).status_code == 422
    assert client.get("/api/search", params={"limit": 0}).status_code == 422
    assert client.get("/api/search", params={"limit": 101}).status_code == 422


def test_filter_by_scimago_rating_only_shows_selected_quartile(client):
    """When filtering by SCImago Q2, all returned journals must have their
    effective SCImago rating equal to Q2, never Q1, Q3 or Q4."""
    resp = client.get("/api/search", params={"q": "", "scimago": "Q2", "limit": 25})
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] > 0
    assert len(body["journals"]) > 0
    for j in body["journals"]:
        assert j["rankings"]["scimago"] == "Q2", (
            f"Expected journal {j['id']} ({j['title']}) to have scimago rating 'Q2', "
            f"got '{j['rankings']['scimago']}'"
        )


def test_filter_by_abs_rating(client):
    resp = client.get("/api/search", params={"q": "", "abs": "4*", "limit": 25})
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] > 0
    for j in body["journals"]:
        assert j["rankings"]["abs"] == "4*"


def test_filter_combined_scimago_and_abdc(client):
    resp = client.get("/api/search", params={"q": "", "scimago": "Q2", "abdc": "A*", "limit": 10})
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] > 0
    for j in body["journals"]:
        assert j["rankings"]["scimago"] == "Q2"
        assert j["rankings"]["abdc"] == "A*"
