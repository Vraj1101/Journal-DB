from sqlalchemy import Column, Integer, String, Float, Text, ForeignKey, DateTime, func
from sqlalchemy.orm import relationship
from app.db.database import Base

class Journal(Base):
    __tablename__ = "journals"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False, index=True)
    normalized_title = Column(String(500), nullable=False, index=True)
    issn = Column(String(50), nullable=True, index=True)
    eissn = Column(String(50), nullable=True, index=True)
    publisher = Column(String(500), nullable=True, index=True)
    subject = Column(String(255), nullable=True, index=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    rankings = relationship("JournalRanking", back_populates="journal", cascade="all, delete-orphan")
    metrics = relationship("JournalMetric", back_populates="journal", cascade="all, delete-orphan")
    related_to = relationship(
        "JournalRelation",
        foreign_keys="JournalRelation.journal_id",
        back_populates="journal",
        cascade="all, delete-orphan"
    )

class RankingSource(Base):
    __tablename__ = "ranking_sources"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, nullable=False, index=True)  # ABDC, ABS, FT50, SCImago, RePEc
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)

    rankings = relationship("JournalRanking", back_populates="source")

class JournalRanking(Base):
    __tablename__ = "journal_rankings"

    id = Column(Integer, primary_key=True, index=True)
    journal_id = Column(Integer, ForeignKey("journals.id", ondelete="CASCADE"), nullable=False, index=True)
    source_id = Column(Integer, ForeignKey("ranking_sources.id", ondelete="CASCADE"), nullable=False, index=True)
    year = Column(Integer, nullable=False, index=True)
    rating = Column(String(100), nullable=False, index=True)
    subject_area = Column(String(255), nullable=True)

    journal = relationship("Journal", back_populates="rankings")
    source = relationship("RankingSource", back_populates="rankings")

class JournalMetric(Base):
    __tablename__ = "journal_metrics"

    id = Column(Integer, primary_key=True, index=True)
    journal_id = Column(Integer, ForeignKey("journals.id", ondelete="CASCADE"), nullable=False, index=True)
    year = Column(Integer, nullable=False, index=True)
    sjr = Column(Float, nullable=True)
    h_index = Column(Integer, nullable=True)
    total_documents = Column(Integer, nullable=True)
    citations = Column(Integer, nullable=True)
    cited_documents = Column(Integer, nullable=True)

    journal = relationship("Journal", back_populates="metrics")

class JournalRelation(Base):
    __tablename__ = "journal_relations"

    id = Column(Integer, primary_key=True, index=True)
    journal_id = Column(Integer, ForeignKey("journals.id", ondelete="CASCADE"), nullable=False, index=True)
    related_journal_id = Column(Integer, ForeignKey("journals.id", ondelete="CASCADE"), nullable=False, index=True)

    journal = relationship("Journal", foreign_keys=[journal_id], back_populates="related_to")
    related_journal = relationship("Journal", foreign_keys=[related_journal_id])
