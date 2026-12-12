"""add composite indexes for latest-per-journal lookups

Revision ID: 5a0f948d26de
Revises: 8f79cf438dfc
Create Date: 2026-09-17 19:49:14.445092

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '5a0f948d26de'
down_revision: Union[str, Sequence[str], None] = '8f79cf438dfc'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute(
        "CREATE INDEX ix_journal_rankings_journal_source_year "
        "ON journal_rankings (journal_id, source_id, year DESC)"
    )
    op.execute(
        "CREATE INDEX ix_journal_metrics_journal_year "
        "ON journal_metrics (journal_id, year DESC)"
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.execute("DROP INDEX IF EXISTS ix_journal_rankings_journal_source_year")
    op.execute("DROP INDEX IF EXISTS ix_journal_metrics_journal_year")
