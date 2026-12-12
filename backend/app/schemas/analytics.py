from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class NameCountSchema(BaseModel):
    name: str
    count: int

class NameValueColorSchema(BaseModel):
    name: str
    value: int
    color: str

class YearJournalsSchema(BaseModel):
    year: int
    journals: int

class YearRangeSchema(BaseModel):
    min: Optional[int] = None
    max: Optional[int] = None

class SourceCountSchema(BaseModel):
    code: str
    name: str
    count: int
    color: str

class PairwiseOverlapSchema(BaseModel):
    source1: str
    source2: str
    count: int

class OverlapTierSchema(BaseModel):
    tier: int
    label: str
    count: int
    percentage: float

class CombinationOverlapSchema(BaseModel):
    sources: List[str]
    count: int

class AllFiveJournalSchema(BaseModel):
    id: int
    title: str
    subject: Optional[str] = None

class SourceOverlapsSchema(BaseModel):
    sources: List[SourceCountSchema]
    tiers: List[OverlapTierSchema]
    pairwise: List[PairwiseOverlapSchema]
    topCombinations: List[CombinationOverlapSchema]
    allFiveCount: int
    allFiveJournals: List[AllFiveJournalSchema]

class AnalyticsResponseSchema(BaseModel):
    totalJournals: int
    totalRankingSources: int
    totalRankingRecords: int
    historicalYearRange: YearRangeSchema
    abdcListedCount: str
    ft50Count: str
    q1Count: str
    totalTopTierCount: Optional[str] = None
    absTopTierCount: Optional[str] = None
    abdcTopTierCount: Optional[str] = None
    journalsBySubject: List[NameCountSchema]
    journalsByPublisher: List[NameCountSchema]
    abdcDistribution: List[NameValueColorSchema]
    scimagoDistribution: List[NameValueColorSchema]
    absDistribution: Optional[List[NameValueColorSchema]] = None
    historicalGrowth: List[YearJournalsSchema]
    yearlyRatingsBySource: Optional[Dict[str, Any]] = None
    sourceOverlaps: Optional[SourceOverlapsSchema] = None

