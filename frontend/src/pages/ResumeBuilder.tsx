import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Download,
  GripVertical,
  Loader2,
  Save,
  FileText,
  Search,
  Check,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useResume, useUpdateResume } from "@/hooks/useResumes";
import { useExperiences } from "@/hooks/useExperiences";
import { useSkillCategories, useSkillPool } from "@/hooks/useSkills";
import { useTemplates } from "@/hooks/useTemplates";
import { useCompileResume } from "@/hooks/useCompile";
import type { Experience, SectionType } from "@/types/experience";
import type { SkillCategory } from "@/types/skill";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const DEFAULT_SECTION_ORDER = [
  "summary",
  "work",
  "education",
  "project",
  "certification",
  "skills",
];

const SECTION_LABELS: Record<string, string> = {
  summary: "Summary",
  work: "Work Experience",
  education: "Education",
  project: "Projects",
  certification: "Certifications",
  skills: "Skills",
};

const SECTION_TYPE_OPTIONS: { value: SectionType | "all"; label: string }[] = [
  { value: "all", label: "All types" },
  { value: "summary", label: "Summary" },
  { value: "work", label: "Work" },
  { value: "education", label: "Education" },
  { value: "project", label: "Project" },
  { value: "certification", label: "Certification" },
];

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function ResumeBuilder() {
  const { id } = useParams<{ id: string }>();
  const resumeId = id ? Number(id) : null;

  // ---- Data fetching ----
  const {
    data: resume,
    isLoading: resumeLoading,
    error: resumeError,
  } = useResume(resumeId);

  const { data: allExperiences = [] } = useExperiences();
  const { data: skillCategories = [] } = useSkillCategories();
  const { data: poolSkills = [] } = useSkillPool();
  const { data: templates = [] } = useTemplates();
  // ---- Mutations ----
  const updateResume = useUpdateResume();
  const compileMutation = useCompileResume();

  // ---- Local state ----
  const [resumeName, setResumeName] = useState("");
  const [templateId, setTemplateId] = useState<number | null>(null);
  const [selectedExperienceIds, setSelectedExperienceIds] = useState<number[]>(
    []
  );
  const [selectedSkillIds, setSelectedSkillIds] = useState<number[]>([]);
  const [sectionOrder, setSectionOrder] = useState<string[]>(
    DEFAULT_SECTION_ORDER
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<SectionType | "all">("all");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<"pdf" | "html" | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<"pdf" | "html">("pdf");

  // Drag state (section reorder)
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Section collapse state
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
  const toggleSectionCollapse = useCallback((sectionKey: string) => {
    setCollapsedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionKey)) next.delete(sectionKey);
      else next.add(sectionKey);
      return next;
    });
  }, []);

  // Column resize state
  const MIN_COL_WIDTH = 200;
  const [leftWidth, setLeftWidth] = useState(320);
  const [centerWidth, setCenterWidth] = useState(320);
  const [isResizing, setIsResizing] = useState(false);
  const resizingRef = useRef<"left" | "right" | null>(null);
  const resizeStartXRef = useRef(0);
  const resizeStartWidthRef = useRef(0);

  // Preview panel scaling
  const PAGE_WIDTH = 816; // 8.5in at 96dpi
  const PAGE_HEIGHT = 1056; // 11in at 96dpi
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(0.45);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);

  // Debounce timer for auto-compile
  const compileTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevPdfUrlRef = useRef<string | null>(null);

  // ---- Remember last opened resume for sidebar link ----
  useEffect(() => {
    if (resumeId) {
      localStorage.setItem("lastResumeId", String(resumeId));
    }
  }, [resumeId]);

  // ---- Initialize from resume data ----
  useEffect(() => {
    if (resume) {
      setResumeName(resume.name);
      setTemplateId(resume.template_id);
      setSelectedExperienceIds(resume.selected_experience_ids ?? []);
      setSelectedSkillIds(resume.selected_skill_ids ?? []);
      // Merge saved section order with defaults so new section types
      // (e.g. "summary") appear even for older resumes.
      const saved = resume.section_order?.length
        ? resume.section_order
        : DEFAULT_SECTION_ORDER;
      const missing = DEFAULT_SECTION_ORDER.filter((s) => !saved.includes(s));
      setSectionOrder([...saved, ...missing]);
    }
  }, [resume]);

  // ---- Cleanup blob URLs ----
  useEffect(() => {
    return () => {
      if (prevPdfUrlRef.current) {
        URL.revokeObjectURL(prevPdfUrlRef.current);
      }
    };
  }, []);

  // ---- Preview scale: measure container and compute fit ----
  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const padding = 24; // 12px each side
        setPreviewScale(Math.min(1, (w - padding) / PAGE_WIDTH));
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // ---- Read HTML blob into string for inline rendering ----
  useEffect(() => {
    if (!previewUrl || previewType !== "html") {
      setPreviewHtml(null);
      return;
    }
    fetch(previewUrl)
      .then((r) => r.text())
      .then(setPreviewHtml)
      .catch(() => setPreviewHtml(null));
  }, [previewUrl, previewType]);

  // ---- Column resize handlers ----
  const onResizeStart = useCallback(
    (side: "left" | "right", e: React.MouseEvent) => {
      e.preventDefault();
      resizingRef.current = side;
      resizeStartXRef.current = e.clientX;
      resizeStartWidthRef.current = side === "left" ? leftWidth : centerWidth;
      setIsResizing(true);

      const onMouseMove = (ev: MouseEvent) => {
        const delta = ev.clientX - resizeStartXRef.current;
        const dir = resizingRef.current;
        if (!dir) return;
        if (dir === "left") {
          setLeftWidth(Math.max(MIN_COL_WIDTH, resizeStartWidthRef.current + delta));
        } else if (dir === "right") {
          setCenterWidth(Math.max(MIN_COL_WIDTH, resizeStartWidthRef.current + delta));
        }
      };

      const onMouseUp = () => {
        resizingRef.current = null;
        setIsResizing(false);
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      };

      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
    },
    [leftWidth, centerWidth]
  );

  // ---- Compile (immediate) ----
  const doCompile = useCallback(() => {
    if (!resumeId) return;
    compileMutation.mutate(
      { resume_id: resumeId },
      {
        onSuccess: (result) => {
          if (prevPdfUrlRef.current) {
            URL.revokeObjectURL(prevPdfUrlRef.current);
          }
          const url = URL.createObjectURL(result.blob);
          prevPdfUrlRef.current = url;
          setPreviewUrl(url);
          setPreviewType(result.type);
        },
      }
    );
  }, [resumeId, compileMutation]);

  // ---- Auto-compile once resume data loads ----
  const hasCompiledRef = useRef(false);
  useEffect(() => {
    hasCompiledRef.current = false;
  }, [resumeId]);

  useEffect(() => {
    if (resume && resumeId && !hasCompiledRef.current && !compileMutation.isPending) {
      hasCompiledRef.current = true;
      doCompile();
    }
  }, [resume, resumeId, doCompile]);

  // ---- Save handler ----
  const handleSave = useCallback(async () => {
    if (!resumeId || !templateId) return;
    setIsSaving(true);
    try {
      await updateResume.mutateAsync({
        id: resumeId,
        data: {
          name: resumeName,
          template_id: templateId,
          selected_experience_ids: selectedExperienceIds,
          selected_skill_ids: selectedSkillIds,
          section_order: sectionOrder,
        },
      });
      doCompile();
    } finally {
      setIsSaving(false);
    }
  }, [
    resumeId,
    templateId,
    resumeName,
    selectedExperienceIds,
    selectedSkillIds,
    sectionOrder,
    updateResume,
    doCompile,
  ]);

  // ---- Compile handler ----
  const handleCompile = useCallback(() => {
    if (!resumeId) return;
    compileMutation.mutate(
      { resume_id: resumeId },
      {
        onSuccess: (result) => {
          if (prevPdfUrlRef.current) {
            URL.revokeObjectURL(prevPdfUrlRef.current);
          }
          const url = URL.createObjectURL(result.blob);
          prevPdfUrlRef.current = url;
          setPreviewUrl(url);
          setPreviewType(result.type);
        },
      }
    );
  }, [resumeId, compileMutation]);

  // ---- Download (PDF or HTML based on selected format) ----
  const handleExport = useCallback(async () => {
    if (!resumeId) return;
    setIsExporting(true);
    const endpoint = exportFormat === "pdf"
      ? "http://localhost:8000/api/compile"
      : "http://localhost:8000/api/compile/html";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ resume_id: resumeId, variant_id: null }),
      });
      if (!response.ok) {
        let message = `Export failed (${response.status})`;
        try {
          const body = await response.json();
          if (body.detail) message = String(body.detail);
        } catch { /* ignore */ }
        throw new Error(message);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${resumeName || "resume"}.${exportFormat}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Export failed");
    } finally {
      setIsExporting(false);
    }
  }, [resumeId, resumeName, exportFormat]);

  // ---- Save then compile (chained) ----
  const saveAndCompile = useCallback(
    (data: Record<string, unknown>) => {
      if (!resumeId) return;
      if (compileTimerRef.current) {
        clearTimeout(compileTimerRef.current);
      }
      updateResume.mutate(
        { id: resumeId, data },
        { onSuccess: () => doCompile() }
      );
    },
    [resumeId, updateResume, doCompile]
  );

  // ---- Experience toggle ----
  const toggleExperience = useCallback(
    (expId: number) => {
      setSelectedExperienceIds((prev) => {
        const next = prev.includes(expId)
          ? prev.filter((id) => id !== expId)
          : [...prev, expId];
        saveAndCompile({ selected_experience_ids: next });
        return next;
      });
    },
    [saveAndCompile]
  );

  // ---- Skill category toggle ----
  const toggleSkillCategory = useCallback(
    (catId: number) => {
      setSelectedSkillIds((prev) => {
        const next = prev.includes(catId)
          ? prev.filter((id) => id !== catId)
          : [...prev, catId];
        saveAndCompile({ selected_skill_ids: next });
        return next;
      });
    },
    [saveAndCompile]
  );

  // ---- Reorder experiences within a section ----
  const reorderExperience = useCallback(
    (fromId: number, toId: number) => {
      if (fromId === toId) return;
      setSelectedExperienceIds((prev) => {
        const next = [...prev];
        const fromIdx = next.indexOf(fromId);
        const toIdx = next.indexOf(toId);
        if (fromIdx === -1 || toIdx === -1) return prev;
        next.splice(fromIdx, 1);
        next.splice(toIdx, 0, fromId);
        saveAndCompile({ selected_experience_ids: next });
        return next;
      });
    },
    [saveAndCompile]
  );

  // ---- Drag and drop for sections ----
  const handleDragStart = useCallback(
    (e: React.DragEvent, index: number) => {
      setDragIndex(index);
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", String(index));
    },
    []
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent, index: number) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      setDragOverIndex(index);
    },
    []
  );

  const handleDragLeave = useCallback(() => {
    setDragOverIndex(null);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent, dropIndex: number) => {
      e.preventDefault();
      setDragOverIndex(null);
      if (dragIndex === null || dragIndex === dropIndex) {
        setDragIndex(null);
        return;
      }

      setSectionOrder((prev) => {
        const next = [...prev];
        const [moved] = next.splice(dragIndex, 1);
        next.splice(dropIndex, 0, moved);

        // Persist reorder then recompile
        saveAndCompile({ section_order: next });

        return next;
      });
      setDragIndex(null);
    },
    [dragIndex, saveAndCompile]
  );

  const handleDragEnd = useCallback(() => {
    setDragIndex(null);
    setDragOverIndex(null);
  }, []);

  // ---- Filtered experiences ----
  const filteredExperiences = useMemo(() => {
    let result = allExperiences;
    if (typeFilter !== "all") {
      result = result.filter((e: Experience) => e.section_type === typeFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (e: Experience) =>
          e.company.toLowerCase().includes(q) ||
          e.title.toLowerCase().includes(q) ||
          (e.tags ?? []).some((t) => t.toLowerCase().includes(q))
      );
    }
    return result;
  }, [allExperiences, typeFilter, searchQuery]);

  // ---- Group selected experiences by section_type (preserving selection order) ----
  const selectedExperiencesByType = useMemo(() => {
    const byId = new Map(allExperiences.map((e: Experience) => [e.id, e]));
    const grouped: Record<string, Experience[]> = {};
    for (const id of selectedExperienceIds) {
      const exp = byId.get(id);
      if (!exp) continue;
      const key = exp.section_type;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(exp);
    }
    return grouped;
  }, [allExperiences, selectedExperienceIds]);

  // ---- Selected skill categories with resolved names ----
  const poolById = useMemo(
    () => new Map(poolSkills.map((s) => [s.id, s])),
    [poolSkills],
  );
  const selectedSkillCats = useMemo(() => {
    const catById = new Map(skillCategories.map((c) => [c.id, c]));
    const result: { category: string; skillNames: string[] }[] = [];
    for (const catId of selectedSkillIds) {
      const cat = catById.get(catId);
      if (!cat) continue;
      const names = (cat.skill_ids ?? [])
        .map((id) => poolById.get(id)?.name)
        .filter((n): n is string => !!n);
      if (names.length > 0) {
        result.push({ category: cat.display_title, skillNames: names });
      }
    }
    return result;
  }, [skillCategories, poolSkills, selectedSkillIds, poolById]);

  // ---- Loading / Error states ----
  if (resumeLoading) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Loading resume...</p>
        </div>
      </div>
    );
  }

  if (resumeError || !resume) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <FileText className="size-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Resume not found</h2>
          <p className="text-sm text-muted-foreground">
            The resume you are looking for does not exist or could not be loaded.
          </p>
          <Button variant="outline" asChild>
            <Link to="/resumes">Back to Resumes</Link>
          </Button>
        </div>
      </div>
    );
  }

  // ---- Render ----
  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Top header bar */}
      <header className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-2">
        <Button variant="ghost" size="icon-sm" asChild>
          <Link to="/resumes" aria-label="Back to resume list">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>

        <div className="flex flex-1 items-center gap-3">
          <Input
            value={resumeName}
            onChange={(e) => setResumeName(e.target.value)}
            className="h-8 max-w-xs text-sm font-semibold"
            aria-label="Resume title"
          />

          {templates.length > 0 && templateId !== null && (
            <Select
              value={String(templateId)}
              onValueChange={(val) => setTemplateId(Number(val))}
            >
              <SelectTrigger size="sm" className="w-[180px]">
                <SelectValue placeholder="Select template" />
              </SelectTrigger>
              <SelectContent>
                {templates.map((t) => (
                  <SelectItem key={t.id} value={String(t.id)}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {resume.warnings && resume.warnings.length > 0 && (
          <Badge
            variant="outline"
            className="cursor-help border-orange-400 text-orange-600"
            title={resume.warnings.join("\n")}
          >
            {resume.warnings.length} warning{resume.warnings.length > 1 ? "s" : ""}
          </Badge>
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={handleSave}
          disabled={isSaving}
        >
          {isSaving ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Save className="size-3.5" />
          )}
          Save
        </Button>

        <div className="flex items-center">
          <Button
            size="sm"
            className="rounded-r-none"
            onClick={handleExport}
            disabled={isExporting}
          >
            {isExporting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Download className="size-3.5" />
            )}
            {isExporting ? "Exporting..." : `Download ${exportFormat.toUpperCase()}`}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                className="rounded-l-none border-l border-l-primary-foreground/30 px-1.5"
                disabled={isExporting}
              >
                <ChevronDown className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setExportFormat("pdf")}>
                {exportFormat === "pdf" && <Check className="size-3.5" />}
                PDF
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setExportFormat("html")}>
                {exportFormat === "html" && <Check className="size-3.5" />}
                HTML
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Three-panel layout */}
      <div className="relative flex flex-1 overflow-hidden">
        {/* Transparent overlay during resize — prevents iframe from stealing mouse events */}
        {isResizing && <div className="absolute inset-0 z-50" />}

        {/* ============================================================ */}
        {/* LEFT PANEL */}
        {/* ============================================================ */}
        <aside
          className="flex shrink-0 flex-col overflow-y-auto border-r border-border"
          style={{ width: leftWidth }}
        >
          {/* Experiences section */}
          <div className="border-b border-border p-3">
            <h3 className="mb-2 text-sm font-semibold">Experiences</h3>

            <div className="mb-2 flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-7 pl-7 text-xs"
                  aria-label="Search experiences"
                />
              </div>
              <Select
                value={typeFilter}
                onValueChange={(val) =>
                  setTypeFilter(val as SectionType | "all")
                }
              >
                <SelectTrigger size="sm" className="h-7 w-[100px] text-xs">
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                  {SECTION_TYPE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex max-h-[45vh] flex-col gap-1 overflow-y-auto">
              {filteredExperiences.length === 0 && (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  No experiences found
                </p>
              )}
              {filteredExperiences.map((exp: Experience) => {
                const expTags = exp.tags ?? [];
                return (
                <label
                  key={exp.id}
                  className="flex cursor-pointer items-center gap-2 rounded-md border border-border p-2 hover:bg-accent/50"
                >
                  <Checkbox
                    checked={selectedExperienceIds.includes(exp.id)}
                    onCheckedChange={() => toggleExperience(exp.id)}
                    aria-label={`Select ${exp.title} at ${exp.company}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{exp.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {exp.section_type === "summary"
                        ? (exp.bullets ?? []).join(" ").slice(0, 80) + ((exp.bullets ?? []).join(" ").length > 80 ? "..." : "")
                        : exp.company}
                    </p>
                    {expTags.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {expTags.slice(0, 3).map((tag) => (
                          <Badge
                            key={tag}
                            variant="secondary"
                            className="h-4 px-1 text-[10px]"
                          >
                            {tag}
                          </Badge>
                        ))}
                        {expTags.length > 3 && (
                          <span className="text-[10px] text-muted-foreground">
                            +{expTags.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <Badge
                    variant="outline"
                    className="mt-0.5 h-4 shrink-0 px-1 text-[10px]"
                  >
                    {exp.section_type}
                  </Badge>
                </label>
                );
              })}
            </div>
          </div>

          {/* Skill Categories section */}
          <div className="p-3">
            <h3 className="mb-2 text-sm font-semibold">Skill Categories</h3>
            <div className="flex max-h-[35vh] flex-col gap-1 overflow-y-auto">
              {skillCategories.map((cat: SkillCategory) => {
                const skillNames = (cat.skill_ids ?? [])
                  .map((id) => poolById.get(id)?.name)
                  .filter(Boolean);
                return (
                  <label
                    key={cat.id}
                    className="flex cursor-pointer items-start gap-2 rounded-md border border-border p-2 hover:bg-accent/50"
                  >
                    <Checkbox
                      checked={selectedSkillIds.includes(cat.id)}
                      onCheckedChange={() => toggleSkillCategory(cat.id)}
                      className="mt-0.5"
                      aria-label={`Select category ${cat.display_title}`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium">{cat.display_title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {skillNames.join(", ") || "No skills"}
                      </p>
                    </div>
                  </label>
                );
              })}
              {skillCategories.length === 0 && (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  No skill categories found. Create them on the Skills page.
                </p>
              )}
            </div>
          </div>
        </aside>

        {/* Left resize handle — overlaps the border */}
        <div
          className="-ml-1 w-2 shrink-0 cursor-col-resize z-10"
          onMouseDown={(e) => onResizeStart("left", e)}
        />

        {/* ============================================================ */}
        {/* CENTER PANEL */}
        {/* ============================================================ */}
        <main className="flex shrink-0 flex-col overflow-y-auto p-4" style={{ width: centerWidth }}>
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
            {sectionOrder.map((sectionKey, index) => {
              const isCollapsed = collapsedSections.has(sectionKey);
              return (
              <div
                key={sectionKey}
                draggable
                onDragStart={(e) => handleDragStart(e, index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, index)}
                onDragEnd={handleDragEnd}
                className={`rounded-lg border border-[var(--color-border-app)] transition-colors ${
                  dragIndex === index
                    ? "opacity-50"
                    : dragOverIndex === index
                      ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/20"
                      : "bg-card"
                }`}
              >
                {/* Section header */}
                <div
                  className="flex cursor-pointer items-center gap-2 border-b border-[var(--color-border-app)] px-3 py-2"
                  onClick={() => toggleSectionCollapse(sectionKey)}
                >
                  <GripVertical
                    className="size-4 shrink-0 cursor-grab text-muted-foreground active:cursor-grabbing"
                    onClick={(e) => e.stopPropagation()}
                  />
                  <span className="flex-1 text-sm font-medium">
                    {SECTION_LABELS[sectionKey] || sectionKey}
                  </span>
                  {isCollapsed ? (
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                  )}
                </div>

                {/* Section content */}
                {!isCollapsed && <div className="p-3">
                  {sectionKey === "summary" && (
                    <SummaryDisplaySection
                      experiences={selectedExperiencesByType["summary"] ?? []}
                      onReorder={reorderExperience}
                    />
                  )}

                  {sectionKey === "skills" && (
                    <SkillsDisplaySection categories={selectedSkillCats} />
                  )}

                  {["work", "education", "project", "certification"].includes(
                    sectionKey
                  ) && (
                    <ExperienceDisplaySection
                      experiences={selectedExperiencesByType[sectionKey] ?? []}
                      sectionType={sectionKey}
                      onReorder={reorderExperience}
                    />
                  )}
                </div>}
              </div>
              );
            })}
          </div>
        </main>

        {/* Right resize handle — overlaps the border */}
        <div
          className="-mr-1 w-2 shrink-0 cursor-col-resize z-10"
          onMouseDown={(e) => onResizeStart("right", e)}
        />

        {/* ============================================================ */}
        {/* RIGHT PANEL */}
        {/* ============================================================ */}
        <aside
          className="flex min-w-[200px] flex-1 flex-col overflow-hidden border-l border-border"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-2">
            <h3 className="text-sm font-semibold">PDF Preview</h3>
            <Button
              variant="outline"
              size="xs"
              onClick={handleCompile}
              disabled={compileMutation.isPending}
            >
              {compileMutation.isPending ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <FileText className="size-3" />
              )}
              Manual Compile
            </Button>
          </div>

          <div
            ref={previewContainerRef}
            className="flex flex-1 items-start justify-center overflow-y-auto bg-[#F4F4F5] dark:bg-muted p-3"
          >
            {compileMutation.isPending ? (
              <div className="flex flex-col items-center gap-2 pt-20">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Compiling preview...</p>
              </div>
            ) : previewHtml ? (
              <div
                className="shrink-0"
                style={{
                  width: PAGE_WIDTH * previewScale,
                  height: PAGE_HEIGHT * previewScale,
                }}
              >
                <div
                  className="origin-top-left bg-white shadow-md"
                  style={{
                    width: PAGE_WIDTH,
                    height: PAGE_HEIGHT,
                    transform: `scale(${previewScale})`,
                  }}
                >
                  <iframe
                    srcDoc={previewHtml}
                    className="h-full w-full border-0"
                    title="Resume preview"
                    sandbox="allow-same-origin"
                    style={{ pointerEvents: "none" }}
                  />
                </div>
              </div>
            ) : previewUrl && previewType === "pdf" ? (
              <embed
                src={previewUrl}
                type="application/pdf"
                className="h-full w-full"
                title="Resume PDF preview"
              />
            ) : compileMutation.isError ? (
              <div className="flex flex-col items-center gap-2 px-4 pt-20 text-center">
                <FileText className="size-8 text-destructive/60" />
                <p className="text-xs text-destructive">
                  {compileMutation.error?.message || "Compilation failed"}
                </p>
                <Button variant="outline" size="xs" onClick={handleCompile}>
                  Retry
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 px-4 pt-20 text-center">
                <FileText className="size-8 text-muted-foreground/40" />
                <p className="text-xs text-muted-foreground">
                  Preview will appear shortly...
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function SummaryDisplaySection({
  experiences,
  onReorder,
}: {
  experiences: Experience[];
  onReorder: (fromId: number, toId: number) => void;
}) {
  const [dragItemId, setDragItemId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);

  if (experiences.length === 0) {
    return (
      <p className="py-3 text-center text-xs text-muted-foreground">
        No summary selected. Create summaries on the Experiences page (type: Summary),
        then select one from the left panel.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      {experiences.map((exp) => (
        <div
          key={exp.id}
          draggable
          onDragStart={(e) => {
            setDragItemId(exp.id);
            e.dataTransfer.effectAllowed = "move";
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOverId(exp.id);
          }}
          onDragLeave={() => setDragOverId(null)}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (dragItemId !== null) onReorder(dragItemId, exp.id);
            setDragItemId(null);
            setDragOverId(null);
          }}
          onDragEnd={() => { setDragItemId(null); setDragOverId(null); }}
          className={`rounded border border-border p-2 transition-colors ${
            dragItemId === exp.id
              ? "opacity-50"
              : dragOverId === exp.id
                ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/20"
                : ""
          }`}
        >
          <div className="mb-1 flex items-center gap-2">
            <GripVertical className="size-3.5 shrink-0 cursor-grab text-muted-foreground/50 active:cursor-grabbing" />
            <p className="text-xs font-medium text-muted-foreground">
              {exp.title}
            </p>
            {exp.company && (
              <Badge variant="outline" className="h-4 px-1 text-[10px]">
                {exp.company}
              </Badge>
            )}
          </div>
          <p className="text-sm text-foreground/80">
            {(exp.bullets ?? []).join(" ")}
          </p>
        </div>
      ))}
    </div>
  );
}

function ExperienceDisplaySection({
  experiences,
  sectionType,
  onReorder,
}: {
  experiences: Experience[];
  sectionType: string;
  onReorder: (fromId: number, toId: number) => void;
}) {
  const [dragItemId, setDragItemId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);

  if (experiences.length === 0) {
    return (
      <p className="py-3 text-center text-xs text-muted-foreground">
        No {SECTION_LABELS[sectionType]?.toLowerCase() || sectionType} items
        selected. Use the left panel to add them.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      {experiences.map((exp) => {
        const expBullets = exp.bullets ?? [];
        return (
        <div
          key={exp.id}
          draggable
          onDragStart={(e) => {
            setDragItemId(exp.id);
            e.dataTransfer.effectAllowed = "move";
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOverId(exp.id);
          }}
          onDragLeave={() => setDragOverId(null)}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (dragItemId !== null) onReorder(dragItemId, exp.id);
            setDragItemId(null);
            setDragOverId(null);
          }}
          onDragEnd={() => { setDragItemId(null); setDragOverId(null); }}
          className={`rounded border border-border p-2 transition-colors ${
            dragItemId === exp.id
              ? "opacity-50"
              : dragOverId === exp.id
                ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/20"
                : ""
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-1.5">
              <GripVertical className="mt-0.5 size-3.5 shrink-0 cursor-grab text-muted-foreground/50 active:cursor-grabbing" />
              <div>
                <p className="text-sm font-medium">{exp.title}</p>
                <p className="text-xs text-muted-foreground">{exp.company}</p>
              </div>
            </div>
            <div className="text-right text-xs text-muted-foreground">
              {exp.start_date && (
                <span>
                  {exp.start_date}
                  {exp.end_date ? ` - ${exp.end_date}` : " - Present"}
                </span>
              )}
            </div>
          </div>
          {expBullets.length > 0 && (
            <ul className="mt-1.5 ml-4 list-disc space-y-0.5">
              {expBullets.map((bullet, i) => (
                <li key={i} className="text-xs text-foreground/80">
                  {bullet}
                </li>
              ))}
            </ul>
          )}
        </div>
        );
      })}
    </div>
  );
}

function SkillsDisplaySection({
  categories,
}: {
  categories: { category: string; skillNames: string[] }[];
}) {
  if (categories.length === 0) {
    return (
      <p className="py-3 text-center text-xs text-muted-foreground">
        No skill categories selected. Use the left panel to add them.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {categories.map((cat) => (
        <div key={cat.category}>
          <span className="text-xs font-medium text-muted-foreground">
            {cat.category}:
          </span>{" "}
          <span className="text-xs">{cat.skillNames.join(", ")}</span>
        </div>
      ))}
    </div>
  );
}
