from sqlalchemy.orm import Session
from app.repositories.journal_repository import JournalRepository
from typing import Dict, Any, List


class ComparisonValidationError(Exception):
    def __init__(self, message: str):
        self.message = message
        super().__init__(message)


class ComparisonService:
    def __init__(self, db: Session):
        self.db = db
        self.journal_repo = JournalRepository(db)

    def compare_journals(self, journal_ids: List[int]) -> Dict[str, Any]:
        if len(journal_ids) != len(set(journal_ids)):
            raise ComparisonValidationError("Duplicate journal_ids are not allowed.")

        all_exist, missing = self.journal_repo.exists_all(journal_ids)
        if not all_exist:
            raise ComparisonValidationError(f"Journal(s) not found: {missing}")

        journals = self.journal_repo.get_dtos_ordered(journal_ids)
        return {"journals": journals}
