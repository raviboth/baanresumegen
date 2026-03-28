"""Verify that all 9 tables exist and seed data is present.

Run from backend/:
    .venv/bin/python -m scripts.verify_schema
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy import inspect

from app.database import engine, SessionLocal
from app.models import AppSettings, Profile


def verify() -> None:
    inspector = inspect(engine)
    table_names = inspector.get_table_names()

    expected_tables = [
        "profiles",
        "experiences",
        "skills",
        "templates",
        "targeted_resumes",
        "variants",
        "snippet_categories",
        "snippets",
        "app_settings",
        "alembic_version",
    ]

    print("=== Table Verification ===")
    all_ok = True
    for table in expected_tables:
        found = table in table_names
        status = "OK" if found else "MISSING"
        if not found:
            all_ok = False
        print(f"  {table}: {status}")

    extra = set(table_names) - set(expected_tables)
    if extra:
        print(f"  Unexpected tables: {extra}")

    print()
    print("=== Column Verification ===")
    for table in expected_tables:
        if table in table_names:
            columns = inspector.get_columns(table)
            col_names = [c["name"] for c in columns]
            print(f"  {table}: {', '.join(col_names)}")

    print()
    print("=== Seed Data Verification ===")
    db = SessionLocal()
    try:
        profile = db.query(Profile).filter(Profile.id == 1).first()
        if profile and profile.first_name == "Default" and profile.last_name == "User":
            print("  Default profile: OK")
        else:
            print("  Default profile: MISSING or incorrect")
            all_ok = False

        settings = db.query(AppSettings).filter(AppSettings.id == 1).first()
        if settings and settings.active_profile_id == 1:
            print(f"  App settings: OK (export_root={settings.export_root_path}, "
                  f"theme={settings.theme}, name_format={settings.name_format})")
        else:
            print("  App settings: MISSING or incorrect")
            all_ok = False
    finally:
        db.close()

    print()
    if all_ok:
        print("All checks passed.")
    else:
        print("Some checks FAILED — see above.")
        sys.exit(1)


if __name__ == "__main__":
    verify()
