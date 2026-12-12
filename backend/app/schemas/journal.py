from pydantic import BaseModel
from typing import List, Optional, Any, Dict

class RankingsOverviewSchema(BaseModel):
    abdc: Optional[str] = "N/A"
    abs: Optional[str] = "N/A"
    ft50: bool = False
    scimago: Optional[str] = "N/A"
    repec: Optional[str] = "N/A"

class JournalMetricsSchema(BaseModel):
    sjr: Optional[float] = 0.0
    hIndex: Optional[int] = 0
    totalDocuments: Optional[int] = 0
    citations: Optional[int] = 0
    citedDocuments: Optional[int] = 0

class HistoryItemSchema(BaseModel):
    year: int
    abdc: Optional[str] = None
    abs: Optional[str] = None
    scimago: Optional[str] = None
    ft50: Optional[str] = None

class RankingHistoryItemSchema(BaseModel):
    source: str
    year: int
    rating: str
    subjectArea: Optional[str] = None

class RankingSourceItemSchema(BaseModel):
    source: str
    year: str
    rating: str
    subjectArea: Optional[str] = None

class JournalSchema(BaseModel):
    id: int
    title: str
    issn: Optional[str] = ""
    eissn: Optional[str] = ""
    publisher: Optional[str] = ""
    subject: Optional[str] = ""
    subjects: List[str] = []
    rankingYears: Dict[str, int] = {}
    description: Optional[str] = ""
    rankings: RankingsOverviewSchema
    metrics: JournalMetricsSchema
    history: List[HistoryItemSchema] = []
    rankingHistory: List[RankingHistoryItemSchema] = []
    rankingSources: List[RankingSourceItemSchema] = []
    relatedJournalIds: List[int] = []

    class Config:
        from_attributes = True

class PaginationSchema(BaseModel):
    page: int
    limit: int
    total: int
    totalPages: int

class JournalListResponseSchema(BaseModel):
    journals: List[JournalSchema]
    total: int
    page: int
    totalPages: int
    didYouMean: Optional[Dict[str, Any]] = None
