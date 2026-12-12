from sqlalchemy.orm import Session
from app.repositories.journal_repository import JournalRepository
from typing import List, Dict, Any, Optional


def _clean_ratings(items: Optional[List[str]]) -> List[str]:
    if not items:
        return []
    cleaned = []
    for item in items:
        if not item:
            continue
        for part in str(item).split(","):
            p = part.strip()
            if p:
                cleaned.append(p)
    return cleaned


class SearchService:
    def __init__(self, db: Session):
        self.db = db
        self.journal_repo = JournalRepository(db)

    def get_suggestions(self, query: str) -> List[Dict[str, Any]]:
        return self.journal_repo.get_suggestions(query)

    def search_journals(
        self,
        query: str = "",
        subjects: List[str] = None,
        abdc: List[str] = None,
        abs: List[str] = None,
        scimago: List[str] = None,
        publishers: List[str] = None,
        ft50: Optional[bool] = None,
        sort: str = "relevance",
        page: int = 1,
        limit: int = 10,
    ) -> Dict[str, Any]:
        result = self.journal_repo.search(
            query=query,
            subjects=[s.strip() for s in (subjects or []) if s and s.strip()],
            abdc=_clean_ratings(abdc),
            abs=_clean_ratings(abs),
            scimago=_clean_ratings(scimago),
            publishers=[p.strip() for p in (publishers or []) if p and p.strip()],
            ft50=ft50,
            sort=sort,
            page=page,
            limit=limit,
        )

        journals = self.journal_repo.get_dtos_ordered(result["ids"])
        total = result["total"]
        total_pages = (total + limit - 1) // limit if total > 0 else 1

        return {
            "journals": journals,
            "total": total,
            "page": page,
            "totalPages": total_pages,
            "didYouMean": result["did_you_mean"],
        }
