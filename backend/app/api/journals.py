from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.repositories.journal_repository import JournalRepository
from app.services.search_service import SearchService
from app.schemas.journal import JournalSchema, JournalListResponseSchema
from typing import List, Optional

router = APIRouter()


@router.get("/journals", response_model=JournalListResponseSchema, summary="List/search/filter journals (server-side)")
def list_journals(
    search: str = Query("", alias="search", description="Free-text search term"),
    subject: Optional[List[str]] = Query(None),
    publisher: Optional[List[str]] = Query(None),
    abdc: Optional[List[str]] = Query(None),
    abs: Optional[List[str]] = Query(None),
    scimago: Optional[List[str]] = Query(None),
    ft50: Optional[bool] = Query(None),
    sort: str = Query("relevance"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    service = SearchService(db)
    result = service.search_journals(
        query=search,
        subjects=subject or [],
        abdc=abdc or [],
        abs=abs or [],
        scimago=scimago or [],
        publishers=publisher or [],
        ft50=ft50,
        sort=sort,
        page=page,
        limit=limit,
    )
    return result


@router.get("/journals/{journal_id}", response_model=JournalSchema, summary="Get single journal by ID")
def get_journal(journal_id: int, db: Session = Depends(get_db)):
    repo = JournalRepository(db)
    journal = repo.get_by_id(journal_id)
    if not journal:
        raise HTTPException(status_code=404, detail="Journal not found")
    return journal


@router.get("/journals/{journal_id}/rankings", summary="Current ranking overview (latest year per source)")
def get_journal_rankings(journal_id: int, db: Session = Depends(get_db)):
    repo = JournalRepository(db)
    if not repo.get_by_id(journal_id):
        raise HTTPException(status_code=404, detail="Journal not found")
    return {"journal_id": journal_id, "rankings": repo.get_current_rankings(journal_id)}


@router.get("/journals/{journal_id}/history", summary="Chronological ranking history across all sources/years")
def get_journal_history(journal_id: int, db: Session = Depends(get_db)):
    repo = JournalRepository(db)
    if not repo.get_by_id(journal_id):
        raise HTTPException(status_code=404, detail="Journal not found")
    return {"journal_id": journal_id, "history": repo.get_ranking_history(journal_id)}


@router.get("/journals/{journal_id}/metrics", summary="Metrics history (SJR, h-index, documents, citations by year)")
def get_journal_metrics(journal_id: int, db: Session = Depends(get_db)):
    repo = JournalRepository(db)
    if not repo.get_by_id(journal_id):
        raise HTTPException(status_code=404, detail="Journal not found")
    return {"journal_id": journal_id, "metrics": repo.get_metrics_history(journal_id)}


@router.get("/journals/{journal_id}/related", response_model=List[JournalSchema], summary="Get related journals")
def get_related_journals(journal_id: int, limit: int = Query(4, ge=1, le=10), db: Session = Depends(get_db)):
    repo = JournalRepository(db)
    related = repo.get_related(journal_id, limit=limit)
    return related
