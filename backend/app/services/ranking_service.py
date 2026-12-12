from sqlalchemy.orm import Session
from app.repositories.ranking_repository import RankingRepository
from typing import Dict, Any, Optional, List


class RankingService:
    def __init__(self, db: Session):
        self.db = db
        self.ranking_repo = RankingRepository(db)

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
        result = self.ranking_repo.get_rankings_explorer(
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
        total = result["total"]
        total_pages = (total + limit - 1) // limit if total > 0 else 1

        return {
            "journals": result["journals"],
            "total": total,
            "page": page,
            "totalPages": total_pages,
        }

    def get_available_years(self, source: str) -> List[int]:
        return self.ranking_repo.distinct_years(source)
