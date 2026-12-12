from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.services.analytics_service import AnalyticsService
from app.schemas.analytics import AnalyticsResponseSchema

router = APIRouter()


@router.get("/analytics", response_model=AnalyticsResponseSchema, summary="Aggregated journal analytics")
def get_analytics(db: Session = Depends(get_db)):
    service = AnalyticsService(db)
    return service.get_analytics_data()
