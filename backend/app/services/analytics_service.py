from sqlalchemy.orm import Session
from app.repositories.analytics_repository import AnalyticsRepository
from typing import Dict, Any


class AnalyticsService:
    def __init__(self, db: Session):
        self.db = db
        self.analytics_repo = AnalyticsRepository(db)

    def get_analytics_data(self) -> Dict[str, Any]:
        return self.analytics_repo.get_analytics_data()
