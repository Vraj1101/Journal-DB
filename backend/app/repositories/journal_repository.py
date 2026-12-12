import re
from collections import defaultdict
from typing import List, Optional, Tuple, Dict, Any

from sqlalchemy.orm import Session
from sqlalchemy import text

from app.db.models import Journal, JournalRanking, RankingSource, JournalMetric, JournalRelation

# Sort keys the API accepts, mapped to safe SQL fragments. Never interpolate
# a raw client-supplied string into ORDER BY — always go through this map.
SORT_COLUMNS = {
    "relevance": None,  # handled specially (search score / id)
    "name": "j.title ASC",
    "title": "j.title ASC",
    "sjr": "latest_sjr DESC NULLS LAST",
    "hIndex": "latest_h_index DESC NULLS LAST",
    "citations": "latest_citations DESC NULLS LAST",
    "ranking": "abdc_weight DESC NULLS LAST, info_score DESC, latest_sjr DESC NULLS LAST, j.title ASC",
    "id": "j.id ASC",
}


def scimago_rank_score(rating: str) -> int:
    return {"Q1": 4, "Q2": 3, "Q3": 2, "Q4": 1}.get(str(rating).strip().upper(), 0)


def abdc_rank_score(rating: str) -> int:
    return {"A*": 4, "A": 3, "B": 2, "C": 1}.get(str(rating).strip().upper(), 0)


def abs_rank_score(rating: str) -> int:
    return {"4*": 5, "4": 4, "3": 3, "2": 2, "1": 1}.get(str(rating).strip().upper(), 0)


def normalize_issn(raw: str) -> Optional[str]:
    """Normalize an ISSN/eISSN-looking string to XXXX-XXXX for consistent
    lookups (e.g. '0363-7425' and '03637425' both normalize the same way).
    Returns None if the value doesn't look like an 8-character ISSN."""
    if not raw:
        return None
    cleaned = re.sub(r"[^0-9Xx]", "", raw).upper()
    if len(cleaned) == 8:
        return f"{cleaned[:4]}-{cleaned[4:]}"
    return None


class JournalRepository:
    def __init__(self, db: Session):
        self.db = db
        self._source_ids_cache = None

    def source_ids_by_code(self) -> Dict[str, int]:
        if self._source_ids_cache is None:
            rows = self.db.query(RankingSource.code, RankingSource.id).all()
            self._source_ids_cache = {code.upper(): sid for code, sid in rows}
        return self._source_ids_cache

    # ------------------------------------------------------------------
    # DTO assembly (bulk, no N+1)
    # ------------------------------------------------------------------
    def _assemble_dto(self, journal: Journal, ranking_rows, metric_rows, related_ids) -> Dict[str, Any]:
        rankings_dict = {"abdc": "N/A", "abs": "N/A", "ft50": False, "scimago": "N/A", "repec": "N/A"}
        ranking_sources = []
        history_map = {}
        latest_by_code: Dict[str, Tuple[int, str]] = {}

        seen_source_years = set()
        subject_set = set()
        if journal.subject and journal.subject.strip():
            subject_set.add(journal.subject.strip())

        for rk, src in ranking_rows:
            sa = getattr(rk, "subject_area", None)
            if sa and sa.strip():
                subject_set.add(sa.strip())

            code = src.code.lower()
            current = latest_by_code.get(code)
            if code == "scimago":
                if current is None or rk.year > current[0]:
                    latest_by_code[code] = (rk.year, rk.rating)
                elif rk.year == current[0]:
                    # Pick the best quartile among all available ranking from each subject domain
                    if scimago_rank_score(rk.rating) > scimago_rank_score(current[1]):
                        latest_by_code[code] = (rk.year, rk.rating)
            elif code == "abdc":
                if current is None or rk.year > current[0]:
                    latest_by_code[code] = (rk.year, rk.rating)
                elif rk.year == current[0]:
                    if abdc_rank_score(rk.rating) > abdc_rank_score(current[1]):
                        latest_by_code[code] = (rk.year, rk.rating)
            elif code == "abs":
                if current is None or rk.year > current[0]:
                    latest_by_code[code] = (rk.year, rk.rating)
                elif rk.year == current[0]:
                    if abs_rank_score(rk.rating) > abs_rank_score(current[1]):
                        latest_by_code[code] = (rk.year, rk.rating)
            else:
                if current is None or rk.year > current[0]:
                    latest_by_code[code] = (rk.year, rk.rating)

            source_name = src.name.split(" — ")[0] if " — " in src.name else src.name
            src_key = (code, rk.year)
            if code == "scimago":
                if src_key not in seen_source_years:
                    seen_source_years.add(src_key)
                    ranking_sources.append({
                        "source": source_name,
                        "year": str(rk.year),
                        "rating": rk.rating,
                    })
            else:
                ranking_sources.append({
                    "source": source_name,
                    "year": str(rk.year),
                    "rating": rk.rating,
                })

            if rk.year not in history_map:
                history_map[rk.year] = {"year": rk.year}
            if code in ("abdc", "abs", "scimago"):
                if code == "scimago":
                    existing = history_map[rk.year].get("scimago")
                    if existing is None:
                        history_map[rk.year]["scimago"] = rk.rating
                    elif getattr(rk, "subject_area", None) and rk.subject_area == journal.subject:
                        history_map[rk.year]["scimago"] = rk.rating
                else:
                    history_map[rk.year][code] = rk.rating
            elif code == "ft50":
                history_map[rk.year]["ft50"] = rk.rating

        # Each source's "current" rating is its own latest available year —
        # sources are not assumed to share a common edition year.
        for code, (_year, rating) in latest_by_code.items():
            if code == "ft50":
                rankings_dict["ft50"] = rating in ("Included", "True", "true")
            elif code in rankings_dict:
                rankings_dict[code] = rating

        history_list = [history_map[y] for y in sorted(history_map.keys())]

        latest_metric = max(metric_rows, key=lambda m: m.year, default=None)
        metrics_dict = {
            "sjr": latest_metric.sjr if latest_metric and latest_metric.sjr is not None else 0.0,
            "hIndex": latest_metric.h_index if latest_metric and latest_metric.h_index is not None else 0,
            "totalDocuments": latest_metric.total_documents if latest_metric and latest_metric.total_documents is not None else 0,
            "citations": latest_metric.citations if latest_metric and latest_metric.citations is not None else 0,
            "citedDocuments": latest_metric.cited_documents if latest_metric and latest_metric.cited_documents is not None else 0,
        }

        ranking_years = {code: year for code, (year, _rating) in latest_by_code.items()}

        return {
            "id": journal.id,
            "title": journal.title,
            "issn": journal.issn or "",
            "eissn": journal.eissn or "",
            "publisher": journal.publisher or "",
            "subject": journal.subject or "",
            "subjects": sorted(list(subject_set)),
            "rankingYears": ranking_years,
            "description": journal.description or "",
            "rankings": rankings_dict,
            "metrics": metrics_dict,
            "history": history_list,
            "rankingHistory": [
                {
                    "source": src.code,
                    "year": rk.year,
                    "rating": rk.rating,
                    "subjectArea": getattr(rk, "subject_area", None),
                }
                for rk, src in ranking_rows
            ],
            "rankingSources": ranking_sources,
            "relatedJournalIds": related_ids,
        }

    def bulk_get_dtos(self, journal_ids: List[int]) -> Dict[int, Dict[str, Any]]:
        """Fetch and assemble DTOs for many journals with a fixed number of
        queries (not one query per journal)."""
        if not journal_ids:
            return {}

        journals = self.db.query(Journal).filter(Journal.id.in_(journal_ids)).all()

        rankings = (
            self.db.query(JournalRanking, RankingSource)
            .join(RankingSource, JournalRanking.source_id == RankingSource.id)
            .filter(JournalRanking.journal_id.in_(journal_ids))
            .all()
        )
        metrics = self.db.query(JournalMetric).filter(JournalMetric.journal_id.in_(journal_ids)).all()
        relations = self.db.query(JournalRelation).filter(JournalRelation.journal_id.in_(journal_ids)).all()

        rankings_by_journal = defaultdict(list)
        for rk, src in rankings:
            rankings_by_journal[rk.journal_id].append((rk, src))

        metrics_by_journal = defaultdict(list)
        for m in metrics:
            metrics_by_journal[m.journal_id].append(m)

        relations_by_journal = defaultdict(list)
        for r in relations:
            relations_by_journal[r.journal_id].append(r.related_journal_id)

        return {
            j.id: self._assemble_dto(
                j,
                rankings_by_journal.get(j.id, []),
                metrics_by_journal.get(j.id, []),
                relations_by_journal.get(j.id, []),
            )
            for j in journals
        }

    def get_dtos_ordered(self, journal_ids: List[int]) -> List[Dict[str, Any]]:
        """Bulk-fetch DTOs and return them in the same order as journal_ids
        (silently drops ids that no longer exist)."""
        dtos = self.bulk_get_dtos(journal_ids)
        return [dtos[jid] for jid in journal_ids if jid in dtos]

    def get_by_id(self, journal_id: int) -> Optional[Dict[str, Any]]:
        dtos = self.bulk_get_dtos([journal_id])
        return dtos.get(journal_id)

    def exists_all(self, journal_ids: List[int]) -> Tuple[bool, List[int]]:
        """Returns (all_exist, missing_ids)."""
        if not journal_ids:
            return True, []
        found = {
            row[0] for row in self.db.query(Journal.id).filter(Journal.id.in_(journal_ids)).all()
        }
        missing = [jid for jid in journal_ids if jid not in found]
        return (len(missing) == 0), missing

    def get_related(self, journal_id: int, limit: int = 4) -> List[Dict[str, Any]]:
        target_dto = self.get_by_id(journal_id)
        if not target_dto:
            return []

        target_subjects = target_dto.get("subjects") or ([target_dto.get("subject")] if target_dto.get("subject") else [])
        if not target_subjects:
            target_subjects = ["Business, Management and Accounting"]

        abdc_val = target_dto.get("rankings", {}).get("abdc", "N/A")
        abdc_w = {"A*": 4, "A": 3, "B": 2, "C": 1}.get(abdc_val, 0)

        abs_val = target_dto.get("rankings", {}).get("abs", "N/A")
        abs_w = {"4*": 5, "4": 4, "3": 3, "2": 2, "1": 1}.get(abs_val, 0)

        scimago_val = target_dto.get("rankings", {}).get("scimago", "N/A")
        scimago_w = {"Q1": 4, "Q2": 3, "Q3": 2, "Q4": 1}.get(scimago_val, 0)

        ft50_val = target_dto.get("rankings", {}).get("ft50", False)
        ft50_w = 1 if ft50_val else 0

        sjr = float(target_dto.get("metrics", {}).get("sjr") or 0.0)
        h_index = float(target_dto.get("metrics", {}).get("hIndex") or 0.0)
        docs = float(target_dto.get("metrics", {}).get("totalDocuments") or 0.0)
        cits = float(target_dto.get("metrics", {}).get("citations") or 0.0)

        sql = """
            WITH target_val AS (
                SELECT :t_id AS id,
                       :sjr AS sjr,
                       :h_index AS h_index,
                       :docs AS docs,
                       :cits AS cits,
                       :abdc_w AS abdc_w,
                       :abs_w AS abs_w,
                       :scimago_w AS scimago_w,
                       :ft50_w AS ft50_w
            ),
            cand_metrics AS (
                SELECT jm.journal_id,
                       (ARRAY_AGG(jm.sjr ORDER BY jm.year DESC))[1] AS sjr,
                       (ARRAY_AGG(jm.h_index ORDER BY jm.year DESC))[1] AS h_index,
                       (ARRAY_AGG(jm.total_documents ORDER BY jm.year DESC))[1] AS docs,
                       (ARRAY_AGG(jm.citations ORDER BY jm.year DESC))[1] AS cits
                FROM journal_metrics jm
                GROUP BY jm.journal_id
            ),
            cand_rankings AS (
                SELECT jr.journal_id,
                       MAX(CASE WHEN rs.code = 'ABDC' THEN CASE jr.rating WHEN 'A*' THEN 4 WHEN 'A' THEN 3 WHEN 'B' THEN 2 WHEN 'C' THEN 1 ELSE 0 END END) AS abdc_w,
                       MAX(CASE WHEN rs.code = 'ABS' THEN CASE jr.rating WHEN '4*' THEN 5 WHEN '4' THEN 4 WHEN '3' THEN 3 WHEN '2' THEN 2 WHEN '1' THEN 1 ELSE 0 END END) AS abs_w,
                       MAX(CASE WHEN rs.code = 'SCIMAGO' THEN CASE jr.rating WHEN 'Q1' THEN 4 WHEN 'Q2' THEN 3 WHEN 'Q3' THEN 2 WHEN 'Q4' THEN 1 ELSE 0 END END) AS scimago_w,
                       MAX(CASE WHEN rs.code = 'FT50' THEN CASE WHEN jr.rating IN ('Included','True','true') THEN 1 ELSE 0 END END) AS ft50_w
                FROM journal_rankings jr
                JOIN ranking_sources rs ON rs.id = jr.source_id
                GROUP BY jr.journal_id
            )
            SELECT j.id,
                (
                    2.5 * ABS(COALESCE(cr.abdc_w, 0) - tv.abdc_w) +
                    2.5 * ABS(COALESCE(cr.abs_w, 0) - tv.abs_w) +
                    2.5 * ABS(COALESCE(cr.scimago_w, 0) - tv.scimago_w) +
                    2.0 * ABS(COALESCE(cr.ft50_w, 0) - tv.ft50_w) +
                    3.0 * ABS(COALESCE(cm.sjr, 0) - tv.sjr) / GREATEST(tv.sjr, 0.5) +
                    2.0 * ABS(COALESCE(cm.h_index, 0) - tv.h_index) / GREATEST(tv.h_index, 10.0) +
                    1.5 * ABS(COALESCE(cm.docs, 0) - tv.docs) / GREATEST(tv.docs, 20.0) +
                    2.0 * ABS(LN(1 + GREATEST(COALESCE(cm.cits, 0), 0)) - LN(1 + tv.cits)) / GREATEST(LN(1 + tv.cits), 1.0)
                ) AS distance
            FROM journals j
            CROSS JOIN target_val tv
            LEFT JOIN cand_metrics cm ON cm.journal_id = j.id
            LEFT JOIN cand_rankings cr ON cr.journal_id = j.id
            WHERE j.id != tv.id
              AND (j.subject = ANY(:subjects)
                   OR EXISTS (SELECT 1 FROM journal_rankings jr2 WHERE jr2.journal_id = j.id AND jr2.subject_area = ANY(:subjects)))
            ORDER BY distance ASC
            LIMIT :limit
        """
        params = {
            "t_id": journal_id,
            "sjr": sjr,
            "h_index": h_index,
            "docs": docs,
            "cits": cits,
            "abdc_w": abdc_w,
            "abs_w": abs_w,
            "scimago_w": scimago_w,
            "ft50_w": ft50_w,
            "subjects": target_subjects,
            "limit": limit,
        }
        try:
            rows = self.db.execute(text(sql), params).fetchall()
            candidate_ids = [row.id for row in rows]
        except Exception:
            # Fallback for sqlite test harness without postgres array functions
            candidate_ids = [
                row[0]
                for row in self.db.query(Journal.id)
                .filter(Journal.subject.in_(target_subjects), Journal.id != journal_id)
                .limit(limit)
                .all()
            ]
        return self.get_dtos_ordered(candidate_ids)

    # ------------------------------------------------------------------
    # Ranking history / metrics history (dedicated, granular endpoints)
    # ------------------------------------------------------------------
    def get_ranking_history(self, journal_id: int) -> List[Dict[str, Any]]:
        rows = (
            self.db.query(JournalRanking, RankingSource)
            .join(RankingSource, JournalRanking.source_id == RankingSource.id)
            .filter(JournalRanking.journal_id == journal_id)
            .order_by(RankingSource.code.asc(), JournalRanking.year.asc())
            .all()
        )
        return [
            {
                "source": src.code,
                "year": rk.year,
                "rating": rk.rating,
                "subjectArea": getattr(rk, "subject_area", None),
            }
            for rk, src in rows
        ]

    def get_current_rankings(self, journal_id: int) -> List[Dict[str, Any]]:
        """Latest available record per source (sources may have different
        latest years — never assume a shared edition year)."""
        rows = (
            self.db.query(JournalRanking, RankingSource)
            .join(RankingSource, JournalRanking.source_id == RankingSource.id)
            .filter(JournalRanking.journal_id == journal_id)
            .all()
        )
        latest: Dict[str, Tuple[int, str]] = {}
        for rk, src in rows:
            current = latest.get(src.code)
            if current is None or rk.year > current[0]:
                latest[src.code] = (rk.year, rk.rating)
        return [{"source": code, "year": year, "rating": rating} for code, (year, rating) in latest.items()]

    def get_metrics_history(self, journal_id: int) -> List[Dict[str, Any]]:
        rows = (
            self.db.query(JournalMetric)
            .filter(JournalMetric.journal_id == journal_id)
            .order_by(JournalMetric.year.asc())
            .all()
        )
        return [
            {
                "year": m.year,
                "sjr": m.sjr,
                "hIndex": m.h_index,
                "totalDocuments": m.total_documents,
                "citations": m.citations,
                "citedDocuments": m.cited_documents,
            }
            for m in rows
        ]

    # ------------------------------------------------------------------
    # Search — filtering, scoring, sorting and pagination all in SQL.
    # ------------------------------------------------------------------
    def search(
        self,
        query: str = "",
        subjects: Optional[List[str]] = None,
        abdc: Optional[List[str]] = None,
        abs: Optional[List[str]] = None,
        scimago: Optional[List[str]] = None,
        publishers: Optional[List[str]] = None,
        ft50: Optional[bool] = None,
        sort: str = "relevance",
        page: int = 1,
        limit: int = 10,
    ) -> Dict[str, Any]:
        subjects = subjects or []
        abdc = abdc or []
        abs = abs or []
        scimago = scimago or []
        publishers = publishers or []

        source_ids = self.source_ids_by_code()
        abdc_id = source_ids.get("ABDC")
        abs_id = source_ids.get("ABS")
        scimago_id = source_ids.get("SCIMAGO")
        ft50_id = source_ids.get("FT50")

        norm_query = (query or "").strip()
        issn_query = normalize_issn(norm_query)

        where_clauses = []
        params: Dict[str, Any] = {}

        if norm_query:
            params["q"] = norm_query
            params["q_like"] = f"%{norm_query}%"
            params["q_prefix"] = f"{norm_query}%"
            if issn_query:
                params["issn_q"] = issn_query
                where_clauses.append(
                    "(j.issn = :issn_q OR j.eissn = :issn_q OR j.title ILIKE :q_like "
                    "OR j.publisher ILIKE :q_like OR j.subject ILIKE :q_like "
                    "OR similarity(j.title, :q) > 0.35)"
                )
            else:
                where_clauses.append(
                    "(j.title ILIKE :q_like OR j.publisher ILIKE :q_like OR j.subject ILIKE :q_like "
                    "OR similarity(j.title, :q) > 0.35)"
                )

        if subjects:
            where_clauses.append(
                "(j.subject = ANY(:subjects) OR EXISTS ("
                "SELECT 1 FROM journal_rankings jr_sub WHERE jr_sub.journal_id = j.id "
                "AND jr_sub.subject_area = ANY(:subjects)))"
            )
            params["subjects"] = subjects
        if publishers:
            pub_clauses = []
            exact_publishers = [p for p in publishers if p != "Elsevier"]
            if exact_publishers:
                pub_clauses.append("j.publisher = ANY(:publishers)")
                params["publishers"] = exact_publishers
            if "Elsevier" in publishers:
                pub_clauses.append("(j.publisher ILIKE 'Elsevier%' OR j.publisher ILIKE '%Elsevier%')")
            where_clauses.append(f"({' OR '.join(pub_clauses)})")
        if abdc and abdc_id:
            where_clauses.append(
                """(
                    SELECT ar.rating
                    FROM journal_rankings ar
                    WHERE ar.journal_id = j.id AND ar.source_id = :abdc_id
                    ORDER BY ar.year DESC,
                             CASE ar.rating WHEN 'A*' THEN 4 WHEN 'A' THEN 3 WHEN 'B' THEN 2 WHEN 'C' THEN 1 ELSE 0 END DESC
                    LIMIT 1
                ) = ANY(:abdc_ratings)"""
            )
            params["abdc_id"] = abdc_id
            params["abdc_ratings"] = abdc
        if abs and abs_id:
            where_clauses.append(
                """(
                    SELECT abs_r.rating
                    FROM journal_rankings abs_r
                    WHERE abs_r.journal_id = j.id AND abs_r.source_id = :abs_id
                    ORDER BY abs_r.year DESC,
                             CASE abs_r.rating WHEN '4*' THEN 5 WHEN '4' THEN 4 WHEN '3' THEN 3 WHEN '2' THEN 2 WHEN '1' THEN 1 ELSE 0 END DESC
                    LIMIT 1
                ) = ANY(:abs_ratings)"""
            )
            params["abs_id"] = abs_id
            params["abs_ratings"] = abs
        if scimago and scimago_id:
            where_clauses.append(
                """(
                    SELECT sr.rating
                    FROM journal_rankings sr
                    WHERE sr.journal_id = j.id AND sr.source_id = :scimago_id
                    ORDER BY sr.year DESC,
                             CASE sr.rating WHEN 'Q1' THEN 4 WHEN 'Q2' THEN 3 WHEN 'Q3' THEN 2 WHEN 'Q4' THEN 1 ELSE 0 END DESC
                    LIMIT 1
                ) = ANY(:scimago_ratings)"""
            )
            params["scimago_id"] = scimago_id
            params["scimago_ratings"] = scimago
        if ft50 is True and ft50_id:
            where_clauses.append(
                """(
                    SELECT fr.rating
                    FROM journal_rankings fr
                    WHERE fr.journal_id = j.id AND fr.source_id = :ft50_id
                    ORDER BY fr.year DESC
                    LIMIT 1
                ) IN ('Included', 'True', 'true')"""
            )
            params["ft50_id"] = ft50_id
        elif ft50 is False and ft50_id:
            where_clauses.append(
                """((
                    SELECT fr.rating
                    FROM journal_rankings fr
                    WHERE fr.journal_id = j.id AND fr.source_id = :ft50_id
                    ORDER BY fr.year DESC
                    LIMIT 1
                ) IS NULL OR (
                    SELECT fr.rating
                    FROM journal_rankings fr
                    WHERE fr.journal_id = j.id AND fr.source_id = :ft50_id
                    ORDER BY fr.year DESC
                    LIMIT 1
                ) NOT IN ('Included', 'True', 'true'))"""
            )
            params["ft50_id"] = ft50_id

        where_sql = " AND ".join(where_clauses) if where_clauses else "TRUE"

        score_sql = "0"
        if norm_query:
            if issn_query:
                score_sql = """
                    CASE
                        WHEN j.issn = :issn_q OR j.eissn = :issn_q THEN 100
                        WHEN lower(j.title) = lower(:q) THEN 90
                        WHEN j.title ILIKE :q_prefix THEN 80
                        WHEN j.title ILIKE :q_like THEN 70
                        WHEN j.publisher ILIKE :q_like OR j.subject ILIKE :q_like THEN 50
                        ELSE similarity(j.title, :q) * 40
                    END
                """
            else:
                score_sql = """
                    CASE
                        WHEN lower(j.title) = lower(:q) THEN 90
                        WHEN j.title ILIKE :q_prefix THEN 80
                        WHEN j.title ILIKE :q_like THEN 70
                        WHEN j.publisher ILIKE :q_like OR j.subject ILIKE :q_like THEN 50
                        ELSE similarity(j.title, :q) * 40
                    END
                """

        order_sql = SORT_COLUMNS.get(sort)
        if order_sql is None:
            if norm_query:
                order_sql = "search_score DESC, j.title ASC"
            else:
                order_sql = "info_score DESC, abdc_weight DESC NULLS LAST, latest_sjr DESC NULLS LAST, j.title ASC"
        elif sort in ("name", "title") and not norm_query:
            order_sql = "info_score DESC, j.title ASC"

        params["limit"] = limit
        params["offset"] = (page - 1) * limit

        sql = f"""
            SELECT j.id, {score_sql} AS search_score,
                (SELECT sjr FROM journal_metrics jm WHERE jm.journal_id = j.id ORDER BY year DESC LIMIT 1) AS latest_sjr,
                (SELECT h_index FROM journal_metrics jm WHERE jm.journal_id = j.id ORDER BY year DESC LIMIT 1) AS latest_h_index,
                (SELECT citations FROM journal_metrics jm WHERE jm.journal_id = j.id ORDER BY year DESC LIMIT 1) AS latest_citations,
                (SELECT CASE ar.rating WHEN 'A*' THEN 4 WHEN 'A' THEN 3 WHEN 'B' THEN 2 WHEN 'C' THEN 1 ELSE 0 END
                 FROM journal_rankings ar WHERE ar.journal_id = j.id AND ar.source_id = :abdc_src_id
                 ORDER BY ar.year DESC, CASE ar.rating WHEN 'A*' THEN 4 WHEN 'A' THEN 3 WHEN 'B' THEN 2 WHEN 'C' THEN 1 ELSE 0 END DESC
                 LIMIT 1) AS abdc_weight,
                (
                    CASE WHEN upper(substr(trim(j.title), 1, 1)) BETWEEN 'A' AND 'Z' THEN 2 ELSE 0 END
                    + CASE WHEN (j.issn IS NOT NULL AND j.issn != '' AND j.issn != '-' AND j.issn != 'Not available')
                           OR (j.eissn IS NOT NULL AND j.eissn != '' AND j.eissn != '-' AND j.eissn != 'Not available') THEN 2 ELSE 0 END
                    + CASE WHEN j.publisher IS NOT NULL AND j.publisher != '' AND j.publisher != 'Not available' THEN 2 ELSE 0 END
                    + CASE WHEN j.subject IS NOT NULL AND j.subject != '' AND j.subject != 'Not available' THEN 2 ELSE 0 END
                    + CASE WHEN EXISTS (SELECT 1 FROM journal_rankings jr WHERE jr.journal_id = j.id) THEN 4 ELSE 0 END
                    + CASE WHEN EXISTS (SELECT 1 FROM journal_metrics jm WHERE jm.journal_id = j.id AND (jm.sjr IS NOT NULL OR jm.h_index IS NOT NULL)) THEN 2 ELSE 0 END
                ) AS info_score
            FROM journals j
            WHERE {where_sql}
            {"AND " + score_sql + " > 0" if norm_query else ""}
            ORDER BY {order_sql}
            LIMIT :limit OFFSET :offset
        """
        params["abdc_src_id"] = abdc_id or -1

        count_sql = f"""
            SELECT count(*) FROM journals j
            WHERE {where_sql}
            {"AND " + score_sql + " > 0" if norm_query else ""}
        """

        rows = self.db.execute(text(sql), params).fetchall()
        total = self.db.execute(text(count_sql), params).scalar() or 0
        ordered_ids = [row.id for row in rows]

        did_you_mean = None
        if norm_query and len(norm_query) >= 3 and total == 0:
            suggestion = self.db.execute(text("""
                SELECT id, title, similarity(title, :q) AS sim
                FROM journals
                ORDER BY sim DESC
                LIMIT 1
            """), {"q": norm_query}).fetchone()
            if suggestion and suggestion.sim and suggestion.sim >= 0.35:
                did_you_mean = {
                    "suggestedTitle": suggestion.title,
                    "suggestedId": suggestion.id,
                    "score": float(suggestion.sim),
                }

        return {
            "ids": ordered_ids,
            "total": total,
            "did_you_mean": did_you_mean,
        }

    def get_suggestions(self, query: str, limit: int = 5) -> List[Dict[str, Any]]:
        q = (query or "").strip()
        if len(q) < 2:
            return []
        rows = self.db.execute(text("""
            SELECT j.id, j.title, j.subject,
                (SELECT ar.rating FROM journal_rankings ar
                 WHERE ar.journal_id = j.id AND ar.source_id = :abdc_id
                 ORDER BY ar.year DESC LIMIT 1) AS abdc
            FROM journals j
            WHERE j.title ILIKE :q_like OR j.issn = :issn_q OR j.eissn = :issn_q OR j.publisher ILIKE :q_like
            ORDER BY (j.title ILIKE :q_prefix) DESC, j.title ASC
            LIMIT :limit
        """), {
            "q_like": f"%{q}%",
            "q_prefix": f"{q}%",
            "issn_q": normalize_issn(q) or "",
            "abdc_id": self.source_ids_by_code().get("ABDC", -1),
            "limit": limit,
        }).fetchall()
        return [
            {"id": r.id, "title": r.title, "subject": r.subject or "", "abdc": r.abdc or "N/A"}
            for r in rows
        ]

    # ------------------------------------------------------------------
    # Ranking explorer — filter by a specific source + year at the DB level.
    # ------------------------------------------------------------------
    def rankings_explorer(
        self,
        source: str = "ABDC",
        year: Optional[int] = None,
        subject: Optional[str] = None,
        publisher: Optional[str] = None,
        rating: Optional[str] = None,
        query: str = "",
        page: int = 1,
        limit: int = 15,
        sort: str = "rating",
        order: str = "desc",
    ) -> Dict[str, Any]:
        source_ids = self.source_ids_by_code()
        source_id = source_ids.get(source.upper())
        if not source_id:
            return {"ids": [], "total": 0, "year": year}

        where = ["jr.source_id = :source_id"]
        params: Dict[str, Any] = {"source_id": source_id}

        if year is not None:
            where.append("jr.year = :year")
            params["year"] = year
        else:
            # Default to each journal's latest year for this source.
            where.append(
                "jr.year = (SELECT MAX(year) FROM journal_rankings jr2 "
                "WHERE jr2.journal_id = jr.journal_id AND jr2.source_id = jr.source_id)"
            )

        rating_weight_template = """
            CASE {alias}.rating
                WHEN 'Top 1%' THEN 6 WHEN 'Top 5%' THEN 5
                WHEN 'A*' THEN 5 WHEN '4*' THEN 5 WHEN 'Q1' THEN 4
                WHEN 'Top 10%' THEN 4
                WHEN 'A' THEN 4 WHEN '4' THEN 4 WHEN 'Q2' THEN 3
                WHEN 'Top 25%' THEN 3
                WHEN 'B' THEN 3 WHEN '3' THEN 3 WHEN 'Q3' THEN 2
                WHEN 'Top 50%' THEN 2
                WHEN 'C' THEN 2 WHEN '2' THEN 2 WHEN 'Q4' THEN 1
                WHEN '1' THEN 1 WHEN 'Included' THEN 1
                WHEN 'Top 100%' THEN 1
                ELSE 0
            END
        """
        rating_weight_sql = rating_weight_template.format(alias="jr")
        rating_weight_sub = rating_weight_template.format(alias="jr_r")

        if rating:
            where.append(
                f"(SELECT (ARRAY_AGG(jr_r.rating ORDER BY ({rating_weight_sub}) DESC))[1] "
                "FROM journal_rankings jr_r "
                "WHERE jr_r.journal_id = j.id AND jr_r.source_id = :source_id AND jr_r.year = jr.year) = :rating"
            )
            params["rating"] = rating
        if subject and subject != "All":
            where.append("(j.subject = :subject OR jr.subject_area = :subject)")
            params["subject"] = subject
        if publisher:
            where.append("j.publisher = :publisher")
            params["publisher"] = publisher
        if query:
            where.append("(j.title ILIKE :q OR j.publisher ILIKE :q OR j.issn ILIKE :q OR j.eissn ILIKE :q)")
            params["q"] = f"%{query}%"

        where_sql = " AND ".join(where)

        rating_weight_agg = f"MAX({rating_weight_sql})"
        sort_map = {
            "rating": rating_weight_agg,
            "title": "j.title",
            "name": "j.title",
            "publisher": "j.publisher",
            "year": "MAX(jr.year)",
        }
        order_col = sort_map.get(sort, rating_weight_agg)
        order_dir = "ASC" if order.lower() == "asc" else "DESC"

        params["limit"] = limit
        params["offset"] = (page - 1) * limit

        sql = f"""
            SELECT j.id, MAX(jr.year) AS year,
                   (ARRAY_AGG(jr.rating ORDER BY ({rating_weight_sql}) DESC))[1] AS rating
            FROM journal_rankings jr
            JOIN journals j ON j.id = jr.journal_id
            WHERE {where_sql}
            GROUP BY j.id, j.title, j.publisher
            ORDER BY {order_col} {order_dir}, j.title ASC
            LIMIT :limit OFFSET :offset
        """
        count_sql = f"""
            SELECT count(DISTINCT j.id)
            FROM journal_rankings jr
            JOIN journals j ON j.id = jr.journal_id
            WHERE {where_sql}
        """

        rows = self.db.execute(text(sql), params).fetchall()
        total = self.db.execute(text(count_sql), params).scalar() or 0

        return {
            "ids": [r.id for r in rows],
            "years_by_id": {r.id: r.year for r in rows},
            "ratings_by_id": {r.id: r.rating for r in rows},
            "total": total,
        }

    def distinct_years_for_source(self, source: str) -> List[int]:
        source_id = self.source_ids_by_code().get(source.upper())
        if not source_id:
            return []
        rows = self.db.execute(text(
            "SELECT DISTINCT year FROM journal_rankings WHERE source_id = :sid ORDER BY year DESC"
        ), {"sid": source_id}).fetchall()
        return [r[0] for r in rows]
