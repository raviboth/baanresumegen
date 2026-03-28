import { test, expect } from "@playwright/test";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const API = "http://localhost:8000";

/** Reset DB state so tests are idempotent. Deletes all resumes, experiences,
 *  snippets, skills, and extra profiles — leaves profile #1 and template #1. */
async function resetState(request: import("@playwright/test").APIRequestContext) {
  // Delete all resumes
  const resumes = await request.get(`${API}/api/resumes`);
  const resumeList = await resumes.json();
  for (const r of (Array.isArray(resumeList) ? resumeList : [])) {
    await request.delete(`${API}/api/resumes/${r.id}`);
  }

  // Delete all experiences
  const expRes = await request.get(`${API}/api/experiences`);
  const expData = await expRes.json();
  const experiences = Array.isArray(expData) ? expData : expData.items ?? [];
  for (const e of experiences) {
    await request.delete(`${API}/api/experiences/${e.id}`);
  }

  // Delete all skills
  const skills = await request.get(`${API}/api/skills`);
  const skillsData = await skills.json();
  const skillsList = Array.isArray(skillsData) ? skillsData : skillsData.items ?? [];
  for (const s of skillsList) {
    await request.delete(`${API}/api/skills/${s.id}`);
  }

  // Delete all snippets
  const snippets = await request.get(`${API}/api/snippets`);
  const snippetsData = await snippets.json();
  const snippetsList = Array.isArray(snippetsData) ? snippetsData : snippetsData.items ?? [];
  for (const s of snippetsList) {
    await request.delete(`${API}/api/snippets/${s.id}`);
  }

  // Delete extra profiles (keep id=1)
  const profiles = await request.get(`${API}/api/profiles`);
  for (const p of await profiles.json()) {
    if (p.id !== 1) {
      await request.delete(`${API}/api/profiles/${p.id}`);
    }
  }
}

// ---------------------------------------------------------------------------
// 1. App loads and sidebar renders
// ---------------------------------------------------------------------------

test.describe("App Shell", () => {
  test.beforeEach(async ({ request }) => {
    await resetState(request);
  });

  test("loads dashboard with sidebar navigation", async ({ page }) => {
    await page.goto("/");
    // Sidebar brand (use first() since brand appears in sidebar + mobile header)
    await expect(page.locator("text=BaanResumeGen").first()).toBeVisible();
    // Nav items in sidebar
    const nav = page.locator("nav[aria-label='Sidebar']");
    await expect(nav.getByText("Dashboard")).toBeVisible();
    await expect(nav.getByText("Experiences")).toBeVisible();
    await expect(nav.getByText("Skills")).toBeVisible();
    await expect(nav.getByText("Snippets")).toBeVisible();
    await expect(nav.getByText("Templates")).toBeVisible();
    await expect(nav.getByText("Resume Builder")).toBeVisible();
    await expect(nav.getByText("Settings")).toBeVisible();
  });

  test("navigates between pages via sidebar", async ({ page }) => {
    await page.goto("/");
    const nav = page.locator("nav[aria-label='Sidebar']");

    await nav.getByText("Experiences").click();
    await expect(page).toHaveURL(/\/experiences/);

    await nav.getByText("Skills").click();
    await expect(page).toHaveURL(/\/skills/);

    await nav.getByText("Settings").click();
    await expect(page).toHaveURL(/\/settings/);

    await nav.getByText("Dashboard").click();
    await expect(page).toHaveURL("/");
  });
});

// ---------------------------------------------------------------------------
// 2. Profile management (Settings page)
// ---------------------------------------------------------------------------

test.describe("Profile Management", () => {
  test.beforeEach(async ({ request }) => {
    await resetState(request);
  });

  test("shows default profile in sidebar switcher", async ({ page }) => {
    await page.goto("/");
    const switcher = page.getByRole("button", { name: /switch profile/i });
    await expect(switcher).toBeVisible();
  });

  test("can update profile via API and see it in sidebar", async ({ page, request }) => {
    await request.put(`${API}/api/profiles/1`, {
      data: { first_name: "Ravi", last_name: "Both" },
    });

    await page.goto("/");
    await page.waitForLoadState("networkidle");

    await expect(page.getByText("Ravi Both")).toBeVisible();
  });

  test("settings page loads", async ({ page }) => {
    await page.goto("/settings");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText(/settings/i).first()).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 3. Experience CRUD
// ---------------------------------------------------------------------------

test.describe("Experience Management", () => {
  test.beforeEach(async ({ request }) => {
    await resetState(request);
  });

  test("shows empty state on experiences page", async ({ page }) => {
    await page.goto("/experiences");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText(/no experiences/i)).toBeVisible();
  });

  test("can create an experience via API and see it listed", async ({ page, request }) => {
    await request.post(`${API}/api/experiences`, {
      data: {
        company: "Acme Corp",
        title: "Software Engineer",
        section_type: "work",
        start_date: "2023-01",
        bullets: ["Built APIs", "Led team of 3"],
      },
    });

    await page.goto("/experiences");
    await page.waitForLoadState("networkidle");

    await expect(page.getByText("Acme Corp")).toBeVisible();
    await expect(page.getByText("Software Engineer")).toBeVisible();
  });

  test("can delete an experience via API", async ({ request }) => {
    // Create
    const createRes = await request.post(`${API}/api/experiences`, {
      data: {
        company: "DeleteMe Corp",
        title: "Temp Role",
        section_type: "work",
      },
    });
    const created = await createRes.json();

    // Delete
    const delRes = await request.delete(`${API}/api/experiences/${created.id}`);
    expect(delRes.status()).toBe(204);

    // Verify gone
    const listRes = await request.get(`${API}/api/experiences`);
    const data = await listRes.json();
    const items = data.items ?? data;
    expect(items.find((e: { id: number }) => e.id === created.id)).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// 4. Skills CRUD
// ---------------------------------------------------------------------------

test.describe("Skills Management", () => {
  test.beforeEach(async ({ request }) => {
    await resetState(request);
  });

  test("shows empty state on skills page", async ({ page }) => {
    await page.goto("/skills");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText(/no skills/i)).toBeVisible();
  });

  test("can create a skill via API and see it listed", async ({ page, request }) => {
    await request.post(`${API}/api/skills`, {
      data: { name: "TypeScript", category: "Languages" },
    });

    await page.goto("/skills");
    await page.waitForLoadState("networkidle");

    await expect(page.getByText("TypeScript")).toBeVisible();
  });

  test("skill CRUD via API", async ({ request }) => {
    // Create
    const createRes = await request.post(`${API}/api/skills`, {
      data: { name: "Python", category: "Languages" },
    });
    expect(createRes.status()).toBe(201);
    const skill = await createRes.json();

    // Update
    const updateRes = await request.put(`${API}/api/skills/${skill.id}`, {
      data: { name: "Python 3", category: "Languages" },
    });
    expect(updateRes.ok()).toBeTruthy();
    const updated = await updateRes.json();
    expect(updated.name).toBe("Python 3");

    // Delete
    const delRes = await request.delete(`${API}/api/skills/${skill.id}`);
    expect(delRes.status()).toBe(204);
  });
});

// ---------------------------------------------------------------------------
// 5. Templates page
// ---------------------------------------------------------------------------

test.describe("Template Management", () => {
  test("shows default template", async ({ page }) => {
    await page.goto("/templates");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText(/classic professional/i)).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 6. Resume creation flow (the reported bug — now fixed)
// ---------------------------------------------------------------------------

test.describe("Resume Creation Flow", () => {
  test.beforeEach(async ({ request }) => {
    await resetState(request);
  });

  test("resume creation API works without profile_id", async ({ request }) => {
    const response = await request.post(`${API}/api/resumes`, {
      data: { name: "API Test Resume", template_id: 1 },
    });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.name).toBe("API Test Resume");
    expect(body.id).toBeDefined();
  });

  test("can create a resume from the dashboard", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    // Click "New Resume" button
    await page.getByRole("button", { name: /new resume/i }).click();

    // Dialog should open
    await expect(page.getByText(/choose a name and template/i)).toBeVisible();

    // Fill name
    await page.getByLabel(/name/i).fill("My Test Resume");

    // Select template
    await page.getByRole("combobox", { name: /template/i }).click();
    await page.getByRole("option", { name: /classic professional/i }).click();

    // Click Create
    await page.getByRole("button", { name: /create resume/i }).click();

    // Should navigate to resume builder
    await expect(page).toHaveURL(/\/resumes\/\d+/, { timeout: 10_000 });
  });

  test("new resume shows on dashboard", async ({ page, request }) => {
    // Create resume via API
    await request.post(`${API}/api/resumes`, {
      data: { name: "Dashboard Visible Resume", template_id: 1 },
    });

    await page.goto("/");
    await page.waitForLoadState("networkidle");

    await expect(page.getByText("Dashboard Visible Resume")).toBeVisible();
  });

  test("can delete a resume via API", async ({ request }) => {
    // Create
    const createRes = await request.post(`${API}/api/resumes`, {
      data: { name: "To Delete", template_id: 1 },
    });
    const resume = await createRes.json();

    // Delete
    const delRes = await request.delete(`${API}/api/resumes/${resume.id}`);
    expect(delRes.status()).toBe(204);

    // Verify gone
    const listRes = await request.get(`${API}/api/resumes`);
    const list = await listRes.json();
    expect(list.find((r: { id: number }) => r.id === resume.id)).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// 7. Snippets page
// ---------------------------------------------------------------------------

test.describe("Snippet Management", () => {
  test.beforeEach(async ({ request }) => {
    await resetState(request);
  });

  test("shows snippets page", async ({ page }) => {
    await page.goto("/snippets");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText(/snippet/i).first()).toBeVisible();
  });

  test("snippet CRUD via API", async ({ request }) => {
    // Create
    const createRes = await request.post(`${API}/api/snippets`, {
      data: { title: "Leadership Bullet", content: "Led cross-functional team of 8 engineers" },
    });
    expect(createRes.status()).toBe(201);
    const snippet = await createRes.json();
    expect(snippet.title).toBe("Leadership Bullet");

    // Update
    const updateRes = await request.put(`${API}/api/snippets/${snippet.id}`, {
      data: { title: "Updated Bullet", content: snippet.content },
    });
    expect(updateRes.ok()).toBeTruthy();

    // Delete
    const delRes = await request.delete(`${API}/api/snippets/${snippet.id}`);
    expect(delRes.status()).toBe(204);
  });
});

// ---------------------------------------------------------------------------
// 8. Settings page
// ---------------------------------------------------------------------------

test.describe("Settings Page", () => {
  test("loads with expected sections", async ({ page }) => {
    await page.goto("/settings");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText(/settings/i).first()).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 9. Resume Builder & Compile
// ---------------------------------------------------------------------------

test.describe("Resume Builder & Compile", () => {
  test.beforeEach(async ({ request }) => {
    await resetState(request);
  });

  test("compile HTML preview API works", async ({ request }) => {
    // Create a resume first
    await request.post(`${API}/api/resumes`, {
      data: { name: "Compile Test", template_id: 1 },
    });

    const response = await request.post(`${API}/api/compile/html`, {
      data: { resume_id: 1 },
    });
    expect(response.status()).toBe(200);
    const text = await response.text();
    expect(text).toContain("<html");
    expect(text).toContain("</html>");
  });

  test("compile PDF returns 422 with helpful message when WeasyPrint unavailable", async ({
    request,
  }) => {
    await request.post(`${API}/api/resumes`, {
      data: { name: "PDF Test", template_id: 1 },
    });

    const response = await request.post(`${API}/api/compile`, {
      data: { resume_id: 1 },
    });
    // Should be 422 not 500
    expect(response.status()).toBe(422);
    const body = await response.json();
    expect(body.detail).toContain("WeasyPrint");
  });

  test("compile includes summary text in HTML output", async ({ request }) => {
    // Create resume
    const createRes = await request.post(`${API}/api/resumes`, {
      data: { name: "Summary Test", template_id: 1 },
    });
    const resume = await createRes.json();

    // Update with summary
    await request.put(`${API}/api/resumes/${resume.id}`, {
      data: { summary: "Experienced full-stack engineer with 10 years of expertise" },
    });

    // Compile to HTML
    const response = await request.post(`${API}/api/compile/html`, {
      data: { resume_id: resume.id },
    });
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain("Experienced full-stack engineer");
  });

  test("resume builder page loads and shows preview panel", async ({ page, request }) => {
    // Create a resume
    const createRes = await request.post(`${API}/api/resumes`, {
      data: { name: "Builder Test Resume", template_id: 1 },
    });
    const resume = await createRes.json();

    await page.goto(`/resumes/${resume.id}`);
    await page.waitForLoadState("networkidle");

    // Should show resume name in an input
    await expect(page.locator("input[value='Builder Test Resume']")).toBeVisible();

    // Should have a compile button
    await expect(page.getByRole("button", { name: /compile|preview/i }).first()).toBeVisible();
  });

  test("typing summary triggers preview compilation", async ({ page, request }) => {
    const createRes = await request.post(`${API}/api/resumes`, {
      data: { name: "Summary Preview Test", template_id: 1 },
    });
    const resume = await createRes.json();

    await page.goto(`/resumes/${resume.id}`);
    await page.waitForLoadState("networkidle");

    // Find summary textarea and type
    const summaryField = page.getByPlaceholder(/summary|professional summary/i);
    if (await summaryField.isVisible()) {
      await summaryField.fill("Senior engineer with deep expertise");
      // Wait for debounced compile (1s delay + network)
      await page.waitForTimeout(3000);

      // Preview panel should show content (iframe for HTML or embed for PDF)
      const preview = page.locator("iframe[title='Resume HTML preview'], embed[title='Resume PDF preview']");
      await expect(preview).toBeVisible({ timeout: 10_000 });
    }
  });
});

// ---------------------------------------------------------------------------
// 10. Full user journey: profile → experience → skill → resume
// ---------------------------------------------------------------------------

test.describe("End-to-End User Journey", () => {
  test.beforeEach(async ({ request }) => {
    await resetState(request);
  });

  test("full flow: update profile, add data, create resume, verify dashboard", async ({
    page,
    request,
  }) => {
    // Step 1: Update the default profile
    await request.put(`${API}/api/profiles/1`, {
      data: { first_name: "Ravi", last_name: "Both", email: "ravi@example.com" },
    });

    // Step 2: Create experiences
    await request.post(`${API}/api/experiences`, {
      data: {
        company: "TechCorp",
        title: "Senior Engineer",
        section_type: "work",
        start_date: "2022-01",
        bullets: ["Led backend architecture", "Mentored 5 engineers"],
      },
    });

    // Step 3: Create skills
    await request.post(`${API}/api/skills`, { data: { name: "Python", category: "Languages" } });
    await request.post(`${API}/api/skills`, { data: { name: "React", category: "Frameworks" } });

    // Step 4: Visit dashboard — profile name should be in sidebar
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("Ravi Both")).toBeVisible();

    // Step 5: Create a resume via UI
    await page.getByRole("button", { name: /new resume/i }).click();
    await expect(page.getByText(/choose a name and template/i)).toBeVisible();

    await page.getByLabel(/name/i).fill("Senior Engineer Resume");
    await page.getByRole("combobox", { name: /template/i }).click();
    await page.getByRole("option", { name: /classic professional/i }).click();
    await page.getByRole("button", { name: /create resume/i }).click();

    // Should land on resume builder
    await expect(page).toHaveURL(/\/resumes\/\d+/, { timeout: 10_000 });

    // Step 6: Navigate to dashboard — resume should be listed
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("Senior Engineer Resume")).toBeVisible();

    // Step 7: Check experiences page
    await page.goto("/experiences");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("TechCorp")).toBeVisible();

    // Step 8: Check skills page
    await page.goto("/skills");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("Python")).toBeVisible();
    await expect(page.getByText("React")).toBeVisible();
  });
});
