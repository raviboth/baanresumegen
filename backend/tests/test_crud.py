"""CRUD smoke tests for every BaanResumeGen entity.

For each entity type (profiles, experiences, skills, templates, resumes,
variants, snippets, snippet categories, settings) we verify:
  - Create (POST)
  - Read (GET by ID)
  - Update (PUT)
  - Delete (DELETE)
  - 404 on missing ID
"""

import pytest

from tests.conftest import SIMPLE_CSS, SIMPLE_HTML_TEMPLATE


# =========================================================================
# Profiles
# =========================================================================


class TestProfileCRUD:

    def test_create_profile(self, client):
        resp = client.post(
            "/api/profiles",
            json={"first_name": "Alice", "last_name": "Smith"},
        )
        assert resp.status_code == 201
        data = resp.json()
        assert data["first_name"] == "Alice"
        assert "id" in data

    def test_read_profile(self, client, seed_profile):
        resp = client.get(f"/api/profiles/{seed_profile.id}")
        assert resp.status_code == 200
        assert resp.json()["last_name"] == "User"

    def test_update_profile(self, client, seed_profile):
        resp = client.put(
            f"/api/profiles/{seed_profile.id}",
            json={"first_name": "Updated"},
        )
        assert resp.status_code == 200
        assert resp.json()["first_name"] == "Updated"

    def test_delete_profile_requires_two_profiles(self, client, seed_profile):
        """Cannot delete the last profile -- should return 400."""
        resp = client.delete(f"/api/profiles/{seed_profile.id}")
        assert resp.status_code == 400

    def test_delete_profile(self, client, seed_profile):
        """Create a second profile, then delete the first."""
        client.post(
            "/api/profiles",
            json={"first_name": "Bob", "last_name": "Jones"},
        )
        resp = client.delete(f"/api/profiles/{seed_profile.id}")
        assert resp.status_code == 204

    def test_list_profiles(self, client, seed_profile):
        resp = client.get("/api/profiles")
        assert resp.status_code == 200
        assert len(resp.json()) >= 1

    def test_read_missing_profile_returns_404(self, client, seed_profile):
        resp = client.get("/api/profiles/99999")
        assert resp.status_code == 404


# =========================================================================
# Experiences
# =========================================================================


class TestExperienceCRUD:

    def test_create_experience(self, client, seed_profile):
        resp = client.post(
            "/api/experiences",
            json={
                "profile_id": seed_profile.id,
                "company": "NewCo",
                "title": "Dev",
                "section_type": "work",
                "bullets": ["Did stuff"],
            },
        )
        assert resp.status_code == 201
        assert resp.json()["company"] == "NewCo"

    def test_read_experience(self, client, seed_experience):
        resp = client.get(f"/api/experiences/{seed_experience.id}")
        assert resp.status_code == 200
        assert resp.json()["company"] == "Acme Corp"

    def test_update_experience(self, client, seed_experience):
        resp = client.put(
            f"/api/experiences/{seed_experience.id}",
            json={"company": "Updated Corp"},
        )
        assert resp.status_code == 200
        assert resp.json()["company"] == "Updated Corp"

    def test_delete_experience(self, client, seed_experience):
        resp = client.delete(f"/api/experiences/{seed_experience.id}")
        assert resp.status_code == 204
        # Verify it is gone
        get_resp = client.get(f"/api/experiences/{seed_experience.id}")
        assert get_resp.status_code == 404

    def test_list_experiences(self, client, seed_experience):
        resp = client.get("/api/experiences")
        assert resp.status_code == 200
        data = resp.json()
        assert data["count"] >= 1
        assert len(data["items"]) >= 1

    def test_read_missing_experience_returns_404(self, client, seed_profile):
        resp = client.get("/api/experiences/99999")
        assert resp.status_code == 404


# =========================================================================
# Skills
# =========================================================================


class TestSkillCRUD:

    def test_create_skill(self, client, seed_profile):
        resp = client.post(
            "/api/skills",
            json={"profile_id": seed_profile.id, "name": "Go", "category": "Languages"},
        )
        assert resp.status_code == 201
        assert resp.json()["name"] == "Go"

    def test_read_skill(self, client, seed_skill):
        resp = client.get(f"/api/skills/{seed_skill.id}")
        assert resp.status_code == 200
        assert resp.json()["name"] == "Python"

    def test_update_skill(self, client, seed_skill):
        resp = client.put(
            f"/api/skills/{seed_skill.id}",
            json={"name": "Python 3"},
        )
        assert resp.status_code == 200
        assert resp.json()["name"] == "Python 3"

    def test_delete_skill(self, client, seed_skill):
        resp = client.delete(f"/api/skills/{seed_skill.id}")
        assert resp.status_code == 204
        get_resp = client.get(f"/api/skills/{seed_skill.id}")
        assert get_resp.status_code == 404

    def test_list_skills(self, client, seed_skill):
        resp = client.get("/api/skills")
        assert resp.status_code == 200
        assert len(resp.json()) >= 1

    def test_list_skills_grouped(self, client, seed_skill):
        resp = client.get("/api/skills?grouped=true")
        assert resp.status_code == 200
        data = resp.json()
        assert "groups" in data
        assert len(data["groups"]) >= 1

    def test_read_missing_skill_returns_404(self, client, seed_profile):
        resp = client.get("/api/skills/99999")
        assert resp.status_code == 404


# =========================================================================
# Templates
# =========================================================================


class TestTemplateCRUD:

    def test_create_template(self, client, seed_profile):
        resp = client.post(
            "/api/templates",
            json={
                "profile_id": seed_profile.id,
                "name": "New Template",
                "html_content": "<h1>{{ name }}</h1>",
                "css_content": "body {}",
            },
        )
        assert resp.status_code == 201
        assert resp.json()["name"] == "New Template"

    def test_read_template(self, client, seed_template):
        resp = client.get(f"/api/templates/{seed_template.id}")
        assert resp.status_code == 200
        assert resp.json()["name"] == "Test Template"

    def test_update_template(self, client, seed_template):
        resp = client.put(
            f"/api/templates/{seed_template.id}",
            json={"name": "Updated Template"},
        )
        assert resp.status_code == 200
        assert resp.json()["name"] == "Updated Template"

    def test_delete_template(self, client, seed_template):
        resp = client.delete(f"/api/templates/{seed_template.id}")
        assert resp.status_code == 204

    def test_list_templates(self, client, seed_template):
        resp = client.get("/api/templates")
        assert resp.status_code == 200
        data = resp.json()
        assert data["count"] >= 1

    def test_list_templates_without_content(self, client, seed_template):
        resp = client.get("/api/templates?include_content=false")
        assert resp.status_code == 200
        data = resp.json()
        items = data["items"]
        assert len(items) >= 1
        # Summary response should not have html_content
        assert "html_content" not in items[0]

    def test_read_missing_template_returns_404(self, client, seed_profile):
        resp = client.get("/api/templates/99999")
        assert resp.status_code == 404


# =========================================================================
# Targeted Resumes
# =========================================================================


class TestResumeCRUD:

    def test_create_resume(self, client, seed_profile, seed_template):
        resp = client.post(
            "/api/resumes",
            json={
                "profile_id": seed_profile.id,
                "template_id": seed_template.id,
                "name": "New Resume",
            },
        )
        assert resp.status_code == 201
        assert resp.json()["name"] == "New Resume"

    def test_read_resume(self, client, seed_resume):
        resp = client.get(f"/api/resumes/{seed_resume.id}")
        assert resp.status_code == 200
        data = resp.json()
        assert data["name"] == "Test Resume"
        assert "warnings" in data

    def test_update_resume(self, client, seed_resume):
        resp = client.put(
            f"/api/resumes/{seed_resume.id}",
            json={"name": "Updated Resume"},
        )
        assert resp.status_code == 200
        assert resp.json()["name"] == "Updated Resume"

    def test_delete_resume(self, client, seed_resume):
        resp = client.delete(f"/api/resumes/{seed_resume.id}")
        assert resp.status_code == 204

    def test_list_resumes(self, client, seed_resume):
        resp = client.get("/api/resumes")
        assert resp.status_code == 200
        assert len(resp.json()) >= 1

    def test_read_missing_resume_returns_404(self, client, seed_profile):
        resp = client.get("/api/resumes/99999")
        assert resp.status_code == 404


# =========================================================================
# Variants
# =========================================================================


class TestVariantCRUD:

    def test_create_variant(self, client, seed_resume):
        resp = client.post(
            f"/api/resumes/{seed_resume.id}/variants",
            json={
                "targeted_resume_id": seed_resume.id,
                "name": "V1",
                "job_description": "Some JD",
            },
        )
        assert resp.status_code == 201
        assert resp.json()["name"] == "V1"

    def test_read_variant(self, client, seed_resume, seed_variant):
        resp = client.get(
            f"/api/resumes/{seed_resume.id}/variants/{seed_variant.id}"
        )
        assert resp.status_code == 200
        assert resp.json()["name"] == "Google Variant"

    def test_update_variant(self, client, seed_resume, seed_variant):
        resp = client.put(
            f"/api/resumes/{seed_resume.id}/variants/{seed_variant.id}",
            json={"name": "Updated Variant"},
        )
        assert resp.status_code == 200
        assert resp.json()["name"] == "Updated Variant"

    def test_delete_variant(self, client, seed_resume, seed_variant):
        resp = client.delete(
            f"/api/resumes/{seed_resume.id}/variants/{seed_variant.id}"
        )
        assert resp.status_code == 204

    def test_list_variants(self, client, seed_resume, seed_variant):
        resp = client.get(f"/api/resumes/{seed_resume.id}/variants")
        assert resp.status_code == 200
        assert len(resp.json()) >= 1

    def test_read_missing_variant_returns_404(self, client, seed_resume):
        resp = client.get(f"/api/resumes/{seed_resume.id}/variants/99999")
        assert resp.status_code == 404


# =========================================================================
# Snippet Categories
# =========================================================================


class TestSnippetCategoryCRUD:

    def test_create_category(self, client, seed_profile):
        resp = client.post(
            "/api/snippet-categories",
            json={
                "profile_id": seed_profile.id,
                "name": "New Category",
                "description": "A new category",
            },
        )
        assert resp.status_code == 201
        assert resp.json()["name"] == "New Category"

    def test_update_category(self, client, seed_category):
        resp = client.put(
            f"/api/snippet-categories/{seed_category.id}",
            json={"name": "Renamed Category"},
        )
        assert resp.status_code == 200
        assert resp.json()["name"] == "Renamed Category"

    def test_delete_category(self, client, seed_category):
        resp = client.delete(f"/api/snippet-categories/{seed_category.id}")
        assert resp.status_code == 204

    def test_list_categories(self, client, seed_category):
        resp = client.get("/api/snippet-categories")
        assert resp.status_code == 200
        data = resp.json()
        assert data["count"] >= 1


# =========================================================================
# Snippets
# =========================================================================


class TestSnippetCRUD:

    def test_create_snippet(self, client, seed_profile, seed_category):
        resp = client.post(
            "/api/snippets",
            json={
                "profile_id": seed_profile.id,
                "category_id": seed_category.id,
                "title": "New Snippet",
                "content": "Some reusable content",
                "tags": ["test"],
            },
        )
        assert resp.status_code == 201
        assert resp.json()["title"] == "New Snippet"

    def test_read_snippet(self, client, seed_snippet):
        resp = client.get(f"/api/snippets/{seed_snippet.id}")
        assert resp.status_code == 200
        data = resp.json()
        assert data["title"] == "Microservices Expertise"
        assert "warnings" in data

    def test_update_snippet(self, client, seed_snippet):
        resp = client.put(
            f"/api/snippets/{seed_snippet.id}",
            json={"title": "Updated Snippet"},
        )
        assert resp.status_code == 200
        assert resp.json()["title"] == "Updated Snippet"

    def test_delete_snippet(self, client, seed_snippet):
        resp = client.delete(f"/api/snippets/{seed_snippet.id}")
        assert resp.status_code == 204
        get_resp = client.get(f"/api/snippets/{seed_snippet.id}")
        assert get_resp.status_code == 404

    def test_list_snippets(self, client, seed_snippet):
        resp = client.get("/api/snippets")
        assert resp.status_code == 200
        data = resp.json()
        assert data["count"] >= 1

    def test_read_missing_snippet_returns_404(self, client, seed_profile):
        resp = client.get("/api/snippets/99999")
        assert resp.status_code == 404


# =========================================================================
# App Settings
# =========================================================================


class TestSettingsCRUD:

    def test_read_settings(self, client, seed_profile):
        resp = client.get("/api/settings")
        assert resp.status_code == 200
        data = resp.json()
        assert data["active_profile_id"] == seed_profile.id

    def test_update_settings(self, client, seed_profile):
        resp = client.put(
            "/api/settings",
            json={"theme": "dark"},
        )
        assert resp.status_code == 200
        assert resp.json()["theme"] == "dark"

    def test_read_settings_without_profile_returns_404(self, client):
        """Reading settings before any profile exists returns 404."""
        resp = client.get("/api/settings")
        assert resp.status_code == 404


# =========================================================================
# Health check
# =========================================================================


class TestHealth:

    def test_health_check(self, client):
        resp = client.get("/api/health")
        assert resp.status_code == 200
        assert resp.json() == {"status": "ok"}
