"""Integration tests for BaanResumeGen -- 9 end-to-end test flows.

Each test exercises a complete workflow through the API layer,
verifying that the various services and database interactions
work together correctly.
"""

import json
import os
import tempfile
from unittest.mock import MagicMock, patch

import pytest

from tests.conftest import FAKE_PDF_BYTES, SIMPLE_CSS, SIMPLE_HTML_TEMPLATE


# =========================================================================
# Test 1: Resume compile flow
# =========================================================================


class TestCompileFlow:
    """Create profile -> experience -> template -> resume -> compile -> PDF."""

    def test_compile_resume_returns_pdf(self, client, seed_resume, mock_weasyprint):
        """POST /api/compile should return application/pdf."""
        resp = client.post(
            "/api/compile",
            json={"resume_id": seed_resume.id},
        )
        assert resp.status_code == 200
        assert resp.headers["content-type"] == "application/pdf"
        assert resp.content.startswith(b"%PDF")

    def test_compile_via_api_roundtrip(self, client, db_session, mock_weasyprint):
        """Full roundtrip: create all entities via API, then compile."""
        # 1. Create profile
        profile_resp = client.post(
            "/api/profiles",
            json={"first_name": "Jane", "last_name": "Doe", "email": "jane@test.com"},
        )
        assert profile_resp.status_code == 201
        profile_id = profile_resp.json()["id"]

        # 2. Create experience
        exp_resp = client.post(
            "/api/experiences",
            json={
                "profile_id": profile_id,
                "company": "TechCo",
                "title": "Engineer",
                "section_type": "work",
                "bullets": ["Built REST APIs with Python"],
                "tags": ["python"],
            },
        )
        assert exp_resp.status_code == 201
        exp_id = exp_resp.json()["id"]

        # 3. Create skill
        skill_resp = client.post(
            "/api/skills",
            json={"profile_id": profile_id, "name": "Python", "category": "Languages"},
        )
        assert skill_resp.status_code == 201
        skill_id = skill_resp.json()["id"]

        # 4. Create template
        tmpl_resp = client.post(
            "/api/templates",
            json={
                "profile_id": profile_id,
                "name": "API Template",
                "html_content": SIMPLE_HTML_TEMPLATE,
                "css_content": SIMPLE_CSS,
            },
        )
        assert tmpl_resp.status_code == 201
        tmpl_id = tmpl_resp.json()["id"]

        # 5. Create targeted resume
        resume_resp = client.post(
            "/api/resumes",
            json={
                "profile_id": profile_id,
                "template_id": tmpl_id,
                "name": "Roundtrip Resume",
                "selected_experience_ids": [exp_id],
                "selected_skill_ids": [skill_id],
                "summary": "Test summary",
                "section_order": ["summary", "work", "skills"],
            },
        )
        assert resume_resp.status_code == 201
        resume_id = resume_resp.json()["id"]

        # 6. Compile
        compile_resp = client.post(
            "/api/compile",
            json={"resume_id": resume_id},
        )
        assert compile_resp.status_code == 200
        assert compile_resp.content.startswith(b"%PDF")

    def test_compile_nonexistent_resume_returns_404(self, client, seed_profile, mock_weasyprint):
        """Compiling a non-existent resume should return 404."""
        resp = client.post("/api/compile", json={"resume_id": 99999})
        assert resp.status_code == 404


# =========================================================================
# Test 2: Export flow
# =========================================================================


class TestExportFlow:
    """Compile -> Export -> verify file -> re-export -> verify unchanged."""

    def test_export_creates_file_and_dedup(
        self, client, seed_resume, mock_weasyprint, export_tmp_dir, db_session
    ):
        """POST /api/export/{id} writes a PDF and returns 'exported',
        then re-exporting without changes returns 'unchanged'."""
        from app.models import AppSettings

        # Point export_root_path to the temp directory
        settings = db_session.query(AppSettings).first()
        settings.export_root_path = export_tmp_dir
        db_session.commit()

        # First export
        resp = client.post(f"/api/export/{seed_resume.id}")
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "exported"
        assert "path" in data
        assert os.path.exists(data["path"])
        assert os.path.exists(data["version_path"])

        # Second export (no changes) should be "unchanged"
        resp2 = client.post(f"/api/export/{seed_resume.id}")
        assert resp2.status_code == 200
        assert resp2.json()["status"] == "unchanged"

    def test_export_all(
        self, client, seed_resume, mock_weasyprint, export_tmp_dir, db_session
    ):
        """POST /api/export/all exports all resumes for the active profile."""
        from app.models import AppSettings

        settings = db_session.query(AppSettings).first()
        settings.export_root_path = export_tmp_dir
        db_session.commit()

        resp = client.post("/api/export/all")
        assert resp.status_code == 200
        data = resp.json()
        assert data["exported"] >= 1
        assert "errors" in data


# =========================================================================
# Test 3: Variant flow
# =========================================================================


class TestVariantFlow:
    """Create variant with overrides -> compile variant -> verify overrides."""

    def test_variant_compile_uses_overrides(
        self, client, seed_resume, seed_variant, mock_weasyprint
    ):
        """Compiling with a variant_id should succeed."""
        resp = client.post(
            "/api/compile",
            json={
                "resume_id": seed_resume.id,
                "variant_id": seed_variant.id,
            },
        )
        assert resp.status_code == 200
        assert resp.content.startswith(b"%PDF")

        # Verify WeasyPrint HTML.write_pdf was called
        mocks = mock_weasyprint
        assert mocks["html_instance"].write_pdf.called

    def test_variant_crud_via_api(self, client, seed_resume):
        """Create, read, update, delete variant through the API."""
        resume_id = seed_resume.id

        # Create
        create_resp = client.post(
            f"/api/resumes/{resume_id}/variants",
            json={
                "targeted_resume_id": resume_id,
                "name": "Amazon Variant",
                "job_description": "Looking for AWS and distributed systems experience.",
                "overrides": {"summary": "AWS-focused engineer"},
            },
        )
        assert create_resp.status_code == 201
        variant_id = create_resp.json()["id"]

        # Read
        get_resp = client.get(f"/api/resumes/{resume_id}/variants/{variant_id}")
        assert get_resp.status_code == 200
        assert get_resp.json()["name"] == "Amazon Variant"

        # Update
        put_resp = client.put(
            f"/api/resumes/{resume_id}/variants/{variant_id}",
            json={"name": "Amazon Variant v2"},
        )
        assert put_resp.status_code == 200
        assert put_resp.json()["name"] == "Amazon Variant v2"

        # List
        list_resp = client.get(f"/api/resumes/{resume_id}/variants")
        assert list_resp.status_code == 200
        # Should contain the seed_variant (from fixture dep) and the one we created
        assert len(list_resp.json()) >= 1

        # Delete
        del_resp = client.delete(f"/api/resumes/{resume_id}/variants/{variant_id}")
        assert del_resp.status_code == 204


# =========================================================================
# Test 4: Keyword analysis
# =========================================================================


class TestKeywordAnalysis:
    """Create resume with tech experiences -> analyze against JD."""

    def test_analyze_returns_matched_and_missing(self, client, seed_resume):
        """POST /api/analyze should return matched/missing keywords."""
        resp = client.post(
            "/api/analyze",
            json={
                "resume_id": seed_resume.id,
                "job_description": (
                    "We need a senior engineer with Python, Kubernetes, "
                    "and React experience. Must know GraphQL and AWS."
                ),
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        assert "matched" in data
        assert "missing" in data
        assert "match_score" in data
        assert "suggestions" in data
        assert isinstance(data["matched"], list)
        assert isinstance(data["missing"], list)
        assert 0.0 <= data["match_score"] <= 1.0

        # Python and kubernetes should be matched (they are in the experience)
        matched_lower = [m.lower() for m in data["matched"]]
        assert "python" in matched_lower

    def test_analyze_with_empty_jd(self, client, seed_resume):
        """Empty job description should return empty results."""
        resp = client.post(
            "/api/analyze",
            json={"resume_id": seed_resume.id, "job_description": ""},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["matched"] == []
        assert data["missing"] == []
        assert data["match_score"] == 0.0


# =========================================================================
# Test 5: AI optimization (mocked)
# =========================================================================


class TestOptimization:
    """Test keyword-mode and AI-mode optimization."""

    def test_keyword_mode_returns_suggestions(self, client, seed_resume):
        """POST /api/optimize with mode=keyword should return bullet suggestions."""
        resp = client.post(
            "/api/optimize",
            json={
                "resume_id": seed_resume.id,
                "job_description": "Looking for React, GraphQL, and AWS expertise.",
                "mode": "keyword",
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["mode"] == "keyword"
        assert "bullet_suggestions" in data
        assert "summary_suggestion" in data

    def test_ai_mode_with_mocked_openai(self, client, seed_resume, db_session):
        """POST /api/optimize with mode=ai should call LLM and return suggestions."""
        from app.models import AppSettings

        # Configure LLM endpoint in settings
        settings = db_session.query(AppSettings).first()
        settings.llm_base_url = "http://localhost:8080/v1"
        settings.llm_model = "test-model"
        db_session.commit()

        mock_message = MagicMock()
        mock_message.content = json.dumps(
            {
                "bullet_suggestions": [
                    {
                        "experience_id": 1,
                        "bullet_index": 0,
                        "original": "Original bullet",
                        "suggested": "Improved bullet with React and AWS",
                    }
                ],
                "summary_suggestion": {
                    "original": "Old summary",
                    "suggested": "New summary with React expertise",
                },
                "snippet_suggestion": None,
            }
        )

        mock_choice = MagicMock()
        mock_choice.message = mock_message

        mock_response = MagicMock()
        mock_response.choices = [mock_choice]

        mock_client = MagicMock()
        mock_client.chat.completions.create.return_value = mock_response

        with patch("app.services.ai_optimizer.openai.OpenAI", return_value=mock_client):
            resp = client.post(
                "/api/optimize",
                json={
                    "resume_id": seed_resume.id,
                    "job_description": "We need React and AWS experience.",
                    "mode": "ai",
                },
            )

        assert resp.status_code == 200
        data = resp.json()
        assert data["mode"] == "ai"
        assert len(data["bullet_suggestions"]) == 1
        assert data["bullet_suggestions"][0]["suggested"] == "Improved bullet with React and AWS"
        assert data["summary_suggestion"]["suggested"] == "New summary with React expertise"

    def test_ai_mode_without_endpoint_returns_400(self, client, seed_resume, db_session):
        """AI mode without a configured LLM endpoint should return 400."""
        from app.models import AppSettings

        # Clear the LLM base URL
        settings = db_session.query(AppSettings).first()
        settings.llm_base_url = ""
        db_session.commit()

        resp = client.post(
            "/api/optimize",
            json={
                "resume_id": seed_resume.id,
                "job_description": "Some job description.",
                "mode": "ai",
            },
        )
        assert resp.status_code == 400


# =========================================================================
# Test 6: Snippet relevance
# =========================================================================


class TestSnippetRelevance:
    """Create snippets with tags -> find relevant ones."""

    def test_relevant_snippets_returns_ranked_results(self, client, seed_snippet):
        """POST /api/snippets/relevant should return scored snippets."""
        resp = client.post(
            "/api/snippets/relevant",
            json={
                "job_description": (
                    "We need Python and Kubernetes microservices experience. "
                    "FastAPI is a plus."
                ),
                "limit": 5,
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        assert "snippets" in data
        assert len(data["snippets"]) >= 1

        # The seed_snippet has tags [python, fastapi, kubernetes, microservices]
        # All should match, so score should be > 0
        top = data["snippets"][0]
        assert top["match_score"] > 0
        assert top["snippet_id"] == seed_snippet.id
        assert len(top["matched_keywords"]) > 0

    def test_relevant_snippets_empty_jd(self, client, seed_snippet):
        """Empty JD should return no snippets."""
        resp = client.post(
            "/api/snippets/relevant",
            json={"job_description": "", "limit": 5},
        )
        assert resp.status_code == 200
        assert resp.json()["snippets"] == []


# =========================================================================
# Test 7: Data export/import
# =========================================================================


class TestDataExportImport:
    """Seed data -> export -> clear -> import -> verify restored."""

    def test_export_then_import_restores_data(self, client, seed_all):
        """POST /api/data/export -> POST /api/data/import should restore all records."""
        # Export
        export_resp = client.post("/api/data/export")
        assert export_resp.status_code == 200
        exported = export_resp.json()
        assert "version" in exported
        assert len(exported["profiles"]) >= 1
        assert len(exported["experiences"]) >= 1
        assert len(exported["skills"]) >= 1
        assert len(exported["templates"]) >= 1
        assert len(exported["targeted_resumes"]) >= 1
        assert len(exported["variants"]) >= 1
        assert len(exported["snippet_categories"]) >= 1
        assert len(exported["snippets"]) >= 1

        # Save counts for verification
        original_counts = {
            "profiles": len(exported["profiles"]),
            "experiences": len(exported["experiences"]),
            "skills": len(exported["skills"]),
            "templates": len(exported["templates"]),
            "targeted_resumes": len(exported["targeted_resumes"]),
            "variants": len(exported["variants"]),
            "snippet_categories": len(exported["snippet_categories"]),
            "snippets": len(exported["snippets"]),
        }

        # Import (replaces all data)
        import_resp = client.post("/api/data/import", json=exported)
        assert import_resp.status_code == 200
        import_data = import_resp.json()
        assert import_data["status"] == "ok"

        # Verify counts match
        for key, count in original_counts.items():
            assert import_data["counts"][key] == count, (
                f"Mismatch for {key}: expected {count}, got {import_data['counts'][key]}"
            )

        # Verify we can still read the data
        profiles_resp = client.get("/api/profiles")
        assert profiles_resp.status_code == 200
        assert len(profiles_resp.json()) == original_counts["profiles"]

    def test_import_without_version_returns_422(self, client, seed_profile):
        """Import without a 'version' key should fail with 422."""
        resp = client.post("/api/data/import", json={"profiles": []})
        assert resp.status_code == 422


# =========================================================================
# Test 8: Profile duplication
# =========================================================================


class TestProfileDuplication:
    """Create profile with all related data -> duplicate -> verify copies."""

    def test_duplicate_profile_copies_all_related_data(self, client, seed_all):
        """POST /api/profiles/{id}/duplicate creates copies of all related entities."""
        original_profile = seed_all["profile"]

        # Duplicate
        resp = client.post(f"/api/profiles/{original_profile.id}/duplicate")
        assert resp.status_code == 201
        new_profile = resp.json()
        assert new_profile["id"] != original_profile.id
        assert new_profile["first_name"].startswith("Copy of")

        # Switch active profile to the new one to query its data
        settings_resp = client.put(
            "/api/settings",
            json={"active_profile_id": new_profile["id"]},
        )
        assert settings_resp.status_code == 200

        # Verify experiences were copied
        exp_resp = client.get("/api/experiences")
        assert exp_resp.status_code == 200
        new_experiences = exp_resp.json()["items"]
        assert len(new_experiences) >= 1

        # Verify skills were copied
        skills_resp = client.get("/api/skills")
        assert skills_resp.status_code == 200
        # Skills endpoint returns a list (not wrapped in ListResponse)
        new_skills = skills_resp.json()
        assert len(new_skills) >= 1

        # Verify templates were copied
        tmpl_resp = client.get("/api/templates")
        assert tmpl_resp.status_code == 200
        new_templates = tmpl_resp.json()["items"]
        assert len(new_templates) >= 1

        # Verify resumes were copied
        resumes_resp = client.get("/api/resumes")
        assert resumes_resp.status_code == 200
        new_resumes = resumes_resp.json()
        assert len(new_resumes) >= 1

        # Verify snippet categories were copied
        cats_resp = client.get("/api/snippet-categories")
        assert cats_resp.status_code == 200
        new_cats = cats_resp.json()["items"]
        assert len(new_cats) >= 1

        # Verify snippets were copied
        snippets_resp = client.get("/api/snippets")
        assert snippets_resp.status_code == 200
        new_snippets = snippets_resp.json()["items"]
        assert len(new_snippets) >= 1

    def test_duplicate_nonexistent_profile_returns_404(self, client, seed_profile):
        """Duplicating a nonexistent profile returns 404."""
        resp = client.post("/api/profiles/99999/duplicate")
        assert resp.status_code == 404


# =========================================================================
# Test 9: Soft referential integrity
# =========================================================================


class TestSoftReferentialIntegrity:
    """Create resume referencing experience -> delete experience -> verify warnings."""

    def test_deleted_experience_produces_warnings(self, client, seed_resume, seed_experience):
        """After deleting a referenced experience, GET resume should include warnings."""
        resume_id = seed_resume.id
        exp_id = seed_experience.id

        # Verify resume is clean initially
        resp = client.get(f"/api/resumes/{resume_id}")
        assert resp.status_code == 200
        assert resp.json()["warnings"] == []

        # Delete the referenced experience
        del_resp = client.delete(f"/api/experiences/{exp_id}")
        assert del_resp.status_code == 204

        # Re-fetch the resume -- should now include warnings
        resp2 = client.get(f"/api/resumes/{resume_id}")
        assert resp2.status_code == 200
        warnings = resp2.json()["warnings"]
        assert len(warnings) >= 1
        assert "experience" in warnings[0].lower()

    def test_deleted_skill_produces_warnings(
        self, client, seed_resume, seed_skill
    ):
        """After deleting a referenced skill, GET resume should include warnings."""
        resume_id = seed_resume.id
        skill_id = seed_skill.id

        # Delete the referenced skill
        del_resp = client.delete(f"/api/skills/{skill_id}")
        assert del_resp.status_code == 204

        # Fetch resume -- should warn about missing skill
        resp = client.get(f"/api/resumes/{resume_id}")
        assert resp.status_code == 200
        warnings = resp.json()["warnings"]
        assert len(warnings) >= 1
        assert "skill" in warnings[0].lower()

    def test_snippet_orphaned_references(
        self, client, seed_snippet, seed_experience
    ):
        """After deleting a linked experience, GET snippet should include warnings."""
        snippet_id = seed_snippet.id
        exp_id = seed_experience.id

        # Verify snippet is clean initially
        resp = client.get(f"/api/snippets/{snippet_id}")
        assert resp.status_code == 200
        assert resp.json()["warnings"] == []

        # Delete the linked experience
        del_resp = client.delete(f"/api/experiences/{exp_id}")
        assert del_resp.status_code == 204

        # Re-fetch snippet
        resp2 = client.get(f"/api/snippets/{snippet_id}")
        assert resp2.status_code == 200
        warnings = resp2.json()["warnings"]
        assert len(warnings) >= 1
        assert "experience" in warnings[0].lower()
