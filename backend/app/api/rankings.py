from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.services.ranking_service import RankingService
from app.schemas.journal import JournalListResponseSchema
from typing import Optional

router = APIRouter()

VALID_SOURCES = {"ABDC", "ABS", "FT50", "SCIMAGO", "REPEC"}


@router.get("/rankings", response_model=JournalListResponseSchema, summary="Ranking explorer (server-side filter/sort/paginate)")
def get_rankings(
    source: str = Query("ABDC", description="ABDC, ABS, FT50, SCIMAGO, or REPEC"),
    year: Optional[int] = Query(None, description="Ranking edition year; defaults to each journal's latest available year for this source"),
    subject: Optional[str] = Query(None),
    publisher: Optional[str] = Query(None),
    rating: Optional[str] = Query(None, description="Exact rating filter, e.g. A*, Q1, Included"),
    q: str = Query("", description="Search within the filtered list"),
    sort: str = Query("rating"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    limit: int = Query(15, ge=1, le=100),
    db: Session = Depends(get_db),
):
    source = source.upper() if source.upper() in VALID_SOURCES else "ABDC"
    service = RankingService(db)
    return service.get_rankings_explorer(
        source=source,
        year=year,
        subject=subject,
        publisher=publisher,
        rating=rating,
        query=q,
        page=page,
        limit=limit,
        sort=sort,
        order=order,
    )


@router.get("/rankings/years", summary="Distinct edition years actually available for a ranking source")
def get_ranking_years(source: str = Query("ABDC"), db: Session = Depends(get_db)):
    source = source.upper() if source.upper() in VALID_SOURCES else "ABDC"
    service = RankingService(db)
    return {"source": source, "years": service.get_available_years(source)}
