"""Seed the database with default profile and app_settings.

Run from backend/:
    .venv/bin/python -m scripts.seed_db

This is idempotent — it skips seeding if records already exist.
The initial migration (001) also seeds these records, so this script
is only needed if you create tables without running migrations.
"""

import sys
from pathlib import Path

# Ensure the backend package is on sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.database import SessionLocal
from app.models import AppSettings, Profile


def seed() -> None:
    db = SessionLocal()
    try:
        existing_profile = db.query(Profile).filter(Profile.id == 1).first()
        if existing_profile is None:
            profile = Profile(id=1, first_name="Default", last_name="User")
            db.add(profile)
            db.flush()
            print("Created default profile (id=1)")
        else:
            print("Default profile already exists, skipping")

        existing_settings = db.query(AppSettings).filter(AppSettings.id == 1).first()
        if existing_settings is None:
            settings = AppSettings(
                id=1,
                active_profile_id=1,
                export_root_path="~/Resumes/",
                auto_export_on_compile=True,
                name_format="last_first",
                theme="system",
            )
            db.add(settings)
            print("Created default app_settings (id=1)")
        else:
            print("Default app_settings already exists, skipping")

        db.commit()
        print("Seed complete.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
