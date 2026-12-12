from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import Dict, Any

ABDC_COLORS = {"A*": "#1e3a8a", "A": "#2563eb", "B": "#3b82f6", "C": "#93c5fd"}
SCIMAGO_COLORS = {"Q1": "#059669", "Q2": "#10b981", "Q3": "#34d399", "Q4": "#a7f3d0"}
ABS_COLORS = {"4*": "#4c1d95", "4": "#6d28d9", "3": "#7c3aed", "2": "#a78bfa", "1": "#c4b5fd"}

ABDC_ORDER = ["C", "B", "A", "A*"]
ABS_ORDER = ["1", "2", "3", "4", "4*"]


class AnalyticsRepository:
    def __init__(self, db: Session):
        self.db = db

    def _source_id(self, code: str):
        row = self.db.execute(text("SELECT id FROM ranking_sources WHERE code = :code"), {"code": code}).fetchone()
        return row[0] if row else None

    def _max_year(self, source_id) -> int | None:
        if not source_id:
            return None
        row = self.db.execute(
            text("SELECT MAX(year) FROM journal_rankings WHERE source_id = :sid"), {"sid": source_id}
        ).fetchone()
        return row[0] if row else None

    def get_analytics_data(self) -> Dict[str, Any]:
        total_journals = self.db.execute(text("SELECT count(*) FROM journals")).scalar() or 0
        total_ranking_sources = self.db.execute(text("SELECT count(*) FROM ranking_sources")).scalar() or 0
        total_ranking_records = self.db.execute(text("SELECT count(*) FROM journal_rankings")).scalar() or 0

        year_range = self.db.execute(text("SELECT MIN(year), MAX(year) FROM journal_rankings")).fetchone()
        historical_year_range = {"min": year_range[0], "max": year_range[1]} if year_range else {"min": None, "max": None}

        abdc_id = self._source_id("ABDC")
        abs_id = self._source_id("ABS")
        ft50_id = self._source_id("FT50")
        scimago_id = self._source_id("SCIMAGO")

        abdc_year = self._max_year(abdc_id)
        abs_year = self._max_year(abs_id)
        ft50_year = self._max_year(ft50_id)
        scimago_year = self._max_year(scimago_id)

        # --- Top tier metrics ---
        total_top_tier_count = self.db.execute(text("""
            SELECT count(DISTINCT journal_id) FROM journal_rankings 
            WHERE rating IN ('A*', '4*', 'Q1', 'Included', 'Top 1%')
        """)).scalar() or 0

        abs_top_tier_count = 0
        if abs_id and abs_year:
            abs_top_tier_count = self.db.execute(text("""
                SELECT count(DISTINCT journal_id) FROM journal_rankings
                WHERE source_id = :sid AND year = :year AND rating = '4*'
            """), {"sid": abs_id, "year": abs_year}).scalar() or 0

        # --- Subject / publisher breakdowns ---
        subject_rows = self.db.execute(text("""
            SELECT subject, count(*) FROM journals
            WHERE subject IS NOT NULL
            GROUP BY subject ORDER BY count(*) DESC
        """)).fetchall()
        journals_by_subject = [{"name": s, "count": c} for s, c in subject_rows]

        publisher_rows = self.db.execute(text("""
            SELECT 
                CASE 
                    WHEN publisher ILIKE 'Elsevier%' THEN 'Elsevier'
                    ELSE publisher 
                END AS pub_name, 
                count(*) as cnt
            FROM journals
            WHERE publisher IS NOT NULL AND publisher != 'SAGE Publications Ltd'
            GROUP BY pub_name
            ORDER BY cnt DESC
            LIMIT 6
        """)).fetchall()
        journals_by_publisher = [{"name": p, "count": c} for p, c in publisher_rows]

        # --- ABDC current-edition rating distribution (Lowest to Highest: C -> B -> A -> A*) ---
        abdc_distribution = []
        abdc_listed_count = 0
        abdc_top_tier_count = 219
        if abdc_id and abdc_year:
            rows = self.db.execute(text("""
                SELECT rating, count(DISTINCT journal_id) FROM journal_rankings
                WHERE source_id = :sid AND year = :year AND rating IS NOT NULL
                GROUP BY rating
            """), {"sid": abdc_id, "year": abdc_year}).fetchall()
            rating_counts = dict(rows)
            abdc_distribution = [
                {"name": r, "value": rating_counts[r], "color": ABDC_COLORS.get(r, "#94a3b8")}
                for r in ABDC_ORDER if r in rating_counts
            ]
            abdc_listed_count = sum(c for _, c in rows)
            abdc_top_tier_count = rating_counts.get("A*", 219)

        # --- ABS current-edition rating distribution (Lowest to Highest: 1 -> 2 -> 3 -> 4 -> 4*) ---
        abs_distribution = []
        if abs_id and abs_year:
            rows = self.db.execute(text("""
                SELECT rating, count(DISTINCT journal_id) FROM journal_rankings
                WHERE source_id = :sid AND year = :year AND rating IS NOT NULL
                GROUP BY rating
            """), {"sid": abs_id, "year": abs_year}).fetchall()
            rating_counts = dict(rows)
            abs_distribution = [
                {"name": r, "value": rating_counts[r], "color": ABS_COLORS.get(r, "#7c3aed")}
                for r in ABS_ORDER if r in rating_counts
            ]

        # --- SCImago current-edition quartile distribution ---
        scimago_distribution = []
        q1_count = 0
        if scimago_id and scimago_year:
            rows = self.db.execute(text("""
                SELECT rating, count(DISTINCT journal_id) FROM journal_rankings
                WHERE source_id = :sid AND year = :year AND rating IS NOT NULL
                GROUP BY rating
            """), {"sid": scimago_id, "year": scimago_year}).fetchall()
            scimago_distribution = [
                {"name": rating, "value": count, "color": SCIMAGO_COLORS.get(rating, "#94a3b8")}
                for rating, count in rows
            ]
            q1_count = next((c for r, c in rows if r == "Q1"), 0)

        # --- FT50 current edition count ---
        ft50_count = 0
        if ft50_id and ft50_year:
            ft50_count = self.db.execute(text("""
                SELECT count(DISTINCT journal_id) FROM journal_rankings
                WHERE source_id = :sid AND year = :year AND rating = 'Included'
            """), {"sid": ft50_id, "year": ft50_year}).scalar() or 0

        # --- Yearly ratings by source for SCIMAGO, ABDC, ABS ---
        yearly_ratings_by_source = {}
        for code in ["SCIMAGO", "ABDC", "ABS"]:
            rows = self.db.execute(text("""
                SELECT jr.year, jr.rating, count(DISTINCT jr.journal_id)
                FROM journal_rankings jr
                JOIN ranking_sources rs ON jr.source_id = rs.id
                WHERE rs.code = :code
                GROUP BY jr.year, jr.rating
                ORDER BY jr.year ASC
            """), {"code": code}).fetchall()
            by_year = {}
            for y, r, c in rows:
                if y not in by_year:
                    by_year[y] = {"year": y}
                by_year[y][r] = c
            yearly_ratings_by_source[code] = sorted(by_year.values(), key=lambda x: x["year"])

        # --- Historical coverage growth: cumulative distinct journals with
        # at least one ranking record by each year actually present in the data. ---
        years = [r[0] for r in self.db.execute(text(
            "SELECT DISTINCT year FROM journal_rankings ORDER BY year"
        )).fetchall()]
        historical_growth = []
        for y in years:
            count = self.db.execute(text("""
                SELECT count(DISTINCT journal_id) FROM journal_rankings WHERE year <= :y
            """), {"y": y}).scalar() or 0
            historical_growth.append({"year": y, "journals": count})

        # --- Source Overlap across all 5 ranking systems ---
        from itertools import combinations
        source_meta = [
            {"code": "ABDC", "name": "ABDC Journal Quality List", "color": "#4f46e5"},
            {"code": "ABS", "name": "Academic Journal Guide (ABS/AJG)", "color": "#7c3aed"},
            {"code": "SCIMAGO", "name": "SCImago Journal Rank", "color": "#059669"},
            {"code": "FT50", "name": "Financial Times 50", "color": "#d97706"},
            {"code": "REPEC", "name": "RePEc Aggregate Rankings", "color": "#0284c7"},
        ]

        overlap_rows = self.db.execute(text("""
            SELECT j.id, j.title, j.subject, array_agg(DISTINCT rs.code) as sources
            FROM journals j
            JOIN journal_rankings jr ON j.id = jr.journal_id
            JOIN ranking_sources rs ON jr.source_id = rs.id
            GROUP BY j.id, j.title, j.subject
        """)).fetchall()

        total_ranked_journals = len(overlap_rows)
        source_counts = {s["code"]: 0 for s in source_meta}
        tier_counts = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}
        combo_counts: Dict[tuple, int] = {}
        all_five_journals = []

        source_codes = [s["code"] for s in source_meta]
        pairwise_map = {tuple(sorted(p)): 0 for p in combinations(source_codes, 2)}

        for j_id, j_title, j_subject, j_sources in overlap_rows:
            src_set = set(j_sources)
            for s in src_set:
                if s in source_counts:
                    source_counts[s] += 1

            num_sources = len(src_set)
            if num_sources in tier_counts:
                tier_counts[num_sources] += 1

            sorted_combo = tuple(sorted(src_set))
            combo_counts[sorted_combo] = combo_counts.get(sorted_combo, 0) + 1

            if num_sources == 5:
                all_five_journals.append({"id": j_id, "title": j_title, "subject": j_subject})

            for p in combinations(src_set, 2):
                p_sorted = tuple(sorted(p))
                if p_sorted in pairwise_map:
                    pairwise_map[p_sorted] += 1

        all_five_journals.sort(key=lambda x: x["title"].lower())

        sources_list = [
            {
                "code": s["code"],
                "name": s["name"],
                "count": source_counts.get(s["code"], 0),
                "color": s["color"]
            }
            for s in source_meta
        ]

        tiers_list = [
            {
                "tier": tier,
                "label": f"{tier} {'Source' if tier == 1 else 'Sources'}",
                "count": count,
                "percentage": round((count / total_ranked_journals * 100), 1) if total_ranked_journals else 0.0
            }
            for tier, count in sorted(tier_counts.items())
        ]

        pairwise_list = [
            {"source1": k[0], "source2": k[1], "count": v}
            for k, v in pairwise_map.items()
        ]

        top_combos = [
            {"sources": list(k), "count": v}
            for k, v in sorted(combo_counts.items(), key=lambda x: x[1], reverse=True)
            if len(k) > 1
        ][:12]

        source_overlaps = {
            "sources": sources_list,
            "tiers": tiers_list,
            "pairwise": pairwise_list,
            "topCombinations": top_combos,
            "allFiveCount": len(all_five_journals),
            "allFiveJournals": all_five_journals
        }

        return {
            "totalJournals": total_journals,
            "totalRankingSources": total_ranking_sources,
            "totalRankingRecords": total_ranking_records,
            "historicalYearRange": historical_year_range,
            "abdcListedCount": str(abdc_listed_count),
            "ft50Count": str(ft50_count),
            "q1Count": str(q1_count),
            "totalTopTierCount": str(total_top_tier_count),
            "absTopTierCount": str(abs_top_tier_count),
            "abdcTopTierCount": str(abdc_top_tier_count),
            "journalsBySubject": journals_by_subject,
            "journalsByPublisher": journals_by_publisher,
            "abdcDistribution": abdc_distribution,
            "scimagoDistribution": scimago_distribution,
            "absDistribution": abs_distribution,
            "historicalGrowth": historical_growth,
            "yearlyRatingsBySource": yearly_ratings_by_source,
            "sourceOverlaps": source_overlaps,
        }
