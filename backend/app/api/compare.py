from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.services.comparison_service import ComparisonService, ComparisonValidationError
from app.schemas.comparison import ComparisonRequestSchema, ComparisonResponseSchema

router = APIRouter()


@router.post("/compare", response_model=ComparisonResponseSchema, summary="Compare 2-4 journals side-by-side")
def compare_journals(payload: ComparisonRequestSchema, db: Session = Depends(get_db)):
    service = ComparisonService(db)
    try:
        return service.compare_journals(payload.journal_ids)
    except ComparisonValidationError as e:
        raise HTTPException(status_code=422, detail=str(e))
