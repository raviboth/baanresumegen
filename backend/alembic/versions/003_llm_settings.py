"""Replace claude_api_key with llm_base_url, llm_api_key, llm_model

Revision ID: 003
Revises: 002
Create Date: 2026-03-30

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "003"
down_revision: Union[str, None] = "002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("app_settings") as batch_op:
        batch_op.drop_column("claude_api_key")
        batch_op.add_column(
            sa.Column("llm_base_url", sa.Text(), nullable=False, server_default="http://localhost:8080/v1")
        )
        batch_op.add_column(
            sa.Column("llm_api_key", sa.Text(), nullable=True)
        )
        batch_op.add_column(
            sa.Column("llm_model", sa.String(), nullable=False, server_default="local-model")
        )


def downgrade() -> None:
    with op.batch_alter_table("app_settings") as batch_op:
        batch_op.drop_column("llm_model")
        batch_op.drop_column("llm_api_key")
        batch_op.drop_column("llm_base_url")
        batch_op.add_column(
            sa.Column("claude_api_key", sa.Text(), nullable=True)
        )
