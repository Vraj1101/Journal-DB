from sqlalchemy.orm import Session
from app.repositories.journal_repository import JournalRepository
from typing import List, Dict, Any, Optional


class RankingRepository:
    def __init__(self, db: Session):
        self.db = db
        self.journal_repo = JournalRepository(db)

    def get_rankings_explorer(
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
        result = self.journal_repo.rankings_explorer(
            source=source,
            year=year,
            subject=subject,
            publisher=publisher,
            rating=rating,
            query=query,
            page=page,
            limit=limit,
            sort=sort,
            order=order,
        )
        journals = self.journal_repo.get_dtos_ordered(result["ids"])
        source_key = source.lower()
        ratings_by_id = result.get("ratings_by_id", {})
        years_by_id = result.get("years_by_id", {})
        for j in journals:
            jid = j.get("id")
            if jid in ratings_by_id:
                j["rankings"][source_key] = ratings_by_id[jid]
            if jid in years_by_id:
                j["rankingYears"][source_key] = years_by_id[jid]
        return {"journals": journals, "total": result["total"]}

    def distinct_years(self, source: str) -> List[int]:
        return self.journal_repo.distinct_years_for_source(source)
