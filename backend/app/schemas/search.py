from pydantic import BaseModel
from typing import List, Optional

class SuggestionItemSchema(BaseModel):
    id: int
    title: str
    subject: Optional[str] = ""
    abdc: Optional[str] = ""

class SuggestionResponseSchema(BaseModel):
    suggestions: List[SuggestionItemSchema]
