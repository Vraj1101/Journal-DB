from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.services.search_service import SearchService
from app.schemas.journal import JournalListResponseSchema
from app.schemas.search import SuggestionItemSchema
from typing import List, Optional

router = APIRouter()

@router.get("/search", response_model=JournalListResponseSchema, summary="Search & filter journals")
def search_journals(
    q: str = Query("", description="Search term"),
    subject: Optional[List[str]] = Query(None),
    abdc: Optional[List[str]] = Query(None),
    abs: Optional[List[str]] = Query(None),
    scimago: Optional[List[str]] = Query(None),
    publisher: Optional[List[str]] = Query(None),
    ft50: Optional[bool] = Query(None),
    sort: str = Query("relevance"),
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db)
):
    service = SearchService(db)
    result = service.search_journals(
        query=q,
        subjects=subject or [],
        abdc=abdc or [],
        abs=abs or [],
        scimago=scimago or [],
        publishers=publisher or [],
        ft50=ft50,
        sort=sort,
        page=page,
        limit=limit
    )
    return result

@router.get("/search/suggestions", response_model=List[SuggestionItemSchema], summary="Autocomplete suggestions")
def get_suggestions(q: str = Query("", min_length=2), db: Session = Depends(get_db)):
    service = SearchService(db)
    return service.get_suggestions(q)
