from pydantic import BaseModel, Field
from typing import List
from app.schemas.journal import JournalSchema

class ComparisonRequestSchema(BaseModel):
    journal_ids: List[int] = Field(..., min_length=2, max_length=4, description="2-4 unique journal IDs to compare")

class ComparisonResponseSchema(BaseModel):
    journals: List[JournalSchema]
