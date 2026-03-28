"""skills revamp — skill_pool + skill_categories

Revision ID: 002
Revises: 001
Create Date: 2026-03-12

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "002"
down_revision: Union[str, None] = "001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # --- skill_pool (global, no profile_id) ---
    op.create_table(
        "skill_pool",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name"),
    )

    # --- skill_categories (profile-scoped) ---
    op.create_table(
        "skill_categories",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("profile_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("display_title", sa.String(), nullable=False),
        sa.Column("skill_ids", sa.JSON(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["profile_id"], ["profiles.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # --- Migrate existing skills data ---
    import json

    conn = op.get_bind()

    # 1. Copy unique skill names into skill_pool
    op.execute(
        "INSERT OR IGNORE INTO skill_pool (name) "
        "SELECT DISTINCT name FROM skills"
    )

    # 2. Create skill_categories from old category groupings
    old_categories = conn.execute(
        sa.text(
            "SELECT DISTINCT profile_id, category FROM skills ORDER BY profile_id, category"
        )
    ).fetchall()
    for profile_id, category in old_categories:
        skill_rows = conn.execute(
            sa.text(
                "SELECT sp.id FROM skills s "
                "JOIN skill_pool sp ON sp.name = s.name "
                "WHERE s.profile_id = :pid AND s.category = :cat "
                "ORDER BY s.id"
            ),
            {"pid": profile_id, "cat": category},
        ).fetchall()
        skill_ids_json = json.dumps([r[0] for r in skill_rows])
        conn.execute(
            sa.text(
                "INSERT INTO skill_categories (profile_id, name, display_title, skill_ids) "
                "VALUES (:pid, :name, :title, :sids)"
            ),
            {
                "pid": profile_id,
                "name": category.lower().replace(" ", "_").replace("&", "and"),
                "title": category,
                "sids": skill_ids_json,
            },
        )

    # 3. Migrate targeted_resume.selected_skill_ids from old skill IDs to category IDs
    # Build lookup: old skill id -> name
    all_old_skills = conn.execute(sa.text("SELECT id, name, profile_id, category FROM skills")).fetchall()
    old_skill_name_by_id = {row[0]: row[1] for row in all_old_skills}

    # Build lookup: (profile_id, category) -> new category id
    all_new_cats = conn.execute(sa.text("SELECT id, profile_id, display_title FROM skill_categories")).fetchall()
    cat_id_lookup = {(row[1], row[2]): row[0] for row in all_new_cats}

    # Build lookup: old skill id -> (profile_id, category)
    old_skill_context = {row[0]: (row[2], row[3]) for row in all_old_skills}

    resumes = conn.execute(
        sa.text("SELECT id, profile_id, selected_skill_ids FROM targeted_resumes WHERE selected_skill_ids IS NOT NULL")
    ).fetchall()
    for resume_id, profile_id, selected_json in resumes:
        old_ids = json.loads(selected_json) if isinstance(selected_json, str) else selected_json
        if not old_ids:
            continue
        # Find which new categories are referenced by the old skill IDs
        new_cat_ids: list[int] = []
        seen_cats: set[int] = set()
        for old_id in old_ids:
            ctx = old_skill_context.get(old_id)
            if ctx is None:
                continue
            new_cid = cat_id_lookup.get(ctx)
            if new_cid and new_cid not in seen_cats:
                seen_cats.add(new_cid)
                new_cat_ids.append(new_cid)
        conn.execute(
            sa.text("UPDATE targeted_resumes SET selected_skill_ids = :sids WHERE id = :rid"),
            {"sids": json.dumps(new_cat_ids), "rid": resume_id},
        )

    # 4. Drop old skills table
    op.drop_table("skills")


def downgrade() -> None:
    # Recreate old skills table
    op.create_table(
        "skills",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("profile_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("category", sa.String(), nullable=False),
        sa.ForeignKeyConstraint(["profile_id"], ["profiles.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.drop_table("skill_categories")
    op.drop_table("skill_pool")
