import { useState } from "react";
import {
  Plus,
  Search,
  Trash2,
  X,
  GripVertical,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useExperiences,
  useCreateExperience,
  useUpdateExperience,
  useDeleteExperience,
} from "@/hooks/useExperiences";
import type {
  Experience,
  ExperienceFilters,
  ExperienceCreateInput,
  SectionType,
} from "@/types/experience";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TagInput } from "@/components/ui/tag-input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const SECTION_TYPES: SectionType[] = [
  "work",
  "education",
  "project",
  "certification",
  "summary",
];

const SECTION_TYPE_COLORS: Record<SectionType, string> = {
  work: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  education:
    "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  project:
    "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
  certification:
    "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
  summary:
    "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300",
};

function sectionLabel(type: SectionType): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

// ---------------------------------------------------------------------------
// Empty form state
// ---------------------------------------------------------------------------

interface FormState {
  company: string;
  title: string;
  section_type: SectionType;
  start_date: string;
  end_date: string;
  status: string;
  gpa: string;
  bullets: string[];
  tags: string[];
}

const EMPTY_FORM: FormState = {
  company: "",
  title: "",
  section_type: "work",
  start_date: "",
  end_date: "",
  status: "",
  gpa: "",
  bullets: [""],
  tags: [],
};

function experienceToForm(exp: Experience): FormState {
  return {
    company: exp.company,
    title: exp.title,
    section_type: exp.section_type,
    start_date: exp.start_date ?? "",
    end_date: exp.end_date ?? "",
    status: exp.status ?? "",
    gpa: exp.gpa ?? "",
    bullets: (exp.bullets ?? []).length > 0 ? (exp.bullets ?? []) : [""],
    tags: exp.tags ?? [],
  };
}

function formToPayload(form: FormState): ExperienceCreateInput {
  return {
    company: form.company,
    title: form.title,
    section_type: form.section_type,
    start_date: form.start_date || null,
    end_date: form.end_date || null,
    status: form.status || null,
    gpa: form.gpa || null,
    bullets: form.bullets.filter((b) => b.trim() !== ""),
    tags: form.tags,
  };
}

// ---------------------------------------------------------------------------
// ExperienceManager page
// ---------------------------------------------------------------------------

export default function ExperienceManager() {
  // Filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<SectionType | "all">("all");
  const [tagFilter, setTagFilter] = useState<string[]>([]);

  const filters: ExperienceFilters = {
    search: search || undefined,
    section_type: typeFilter === "all" ? undefined : typeFilter,
    tags: tagFilter.length > 0 ? tagFilter : undefined,
  };

  const { data: experiences, isLoading, isError } = useExperiences(filters);
  const createMutation = useCreateExperience();
  const updateMutation = useUpdateExperience();
  const deleteMutation = useDeleteExperience();
  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<Experience | null>(null);

  // -------------------------------------------------------------------------
  // Handlers
  // -------------------------------------------------------------------------

  function openAdd() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  }

  function openEdit(exp: Experience) {
    setEditingId(exp.id);
    setForm(experienceToForm(exp));
    setDialogOpen(true);
  }

  function handleSave() {
    const payload = formToPayload(form);
    if (editingId !== null) {
      updateMutation.mutate(
        { id: editingId, data: payload },
        { onSuccess: () => setDialogOpen(false) }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => setDialogOpen(false),
      });
    }
  }

  function handleDelete() {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => setDeleteTarget(null),
    });
  }

  // Form field updaters
  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateBullet(index: number, value: string) {
    setForm((prev) => {
      const bullets = [...prev.bullets];
      bullets[index] = value;
      return { ...prev, bullets };
    });
  }

  function addBullet() {
    setForm((prev) => ({ ...prev, bullets: [...prev.bullets, ""] }));
  }

  function removeBullet(index: number) {
    setForm((prev) => ({
      ...prev,
      bullets: prev.bullets.filter((_, i) => i !== index),
    }));
  }

  const isEducation = form.section_type === "education";
  const isSummary = form.section_type === "summary";
  const isSaving = createMutation.isPending || updateMutation.isPending;

  // Collect all unique tags from experiences for the filter dropdown
  const allTags = Array.from(
    new Set((experiences ?? []).flatMap((e) => e.tags ?? []))
  ).sort();

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)] md:text-3xl">
            Experiences
          </h1>
          {experiences && (
            <Badge variant="secondary" className="text-xs">
              {experiences.length}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={openAdd}>
            <Plus className="mr-1.5 size-4" />
            Add Experience
          </Button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search experiences..."
            className="pl-9"
          />
        </div>
        <Select
          value={typeFilter}
          onValueChange={(v) => setTypeFilter(v as SectionType | "all")}
        >
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {SECTION_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {sectionLabel(t)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {allTags.length > 0 && (
          <Select
            value={tagFilter.length === 1 ? tagFilter[0] : "all"}
            onValueChange={(v) => setTagFilter(v === "all" ? [] : [v])}
          >
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="All Tags" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tags</SelectItem>
              {allTags.map((tag) => (
                <SelectItem key={tag} value={tag}>
                  {tag}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Table */}
      {isLoading && (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          Loading experiences...
        </div>
      )}

      {isError && (
        <div className="flex items-center justify-center py-16 text-[var(--color-red-error)]">
          Failed to load experiences. Please try again.
        </div>
      )}

      {!isLoading && !isError && experiences && experiences.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
          <p>No experiences found.</p>
          <Button variant="outline" size="sm" onClick={openAdd}>
            <Plus className="mr-1.5 size-4" />
            Add your first experience
          </Button>
        </div>
      )}

      {!isLoading && !isError && experiences && experiences.length > 0 && (
        <div className="overflow-x-auto rounded-md border border-[var(--color-border-app)]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[160px]">Company</TableHead>
                <TableHead className="min-w-[160px]">Title</TableHead>
                <TableHead className="w-[120px]">Type</TableHead>
                <TableHead className="w-[180px]">Dates</TableHead>
                <TableHead className="min-w-[140px]">Tags</TableHead>
                <TableHead className="w-[60px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {experiences.map((exp) => (
                <TableRow
                  key={exp.id}
                  className="cursor-pointer hover:bg-[var(--color-surface)]"
                  onClick={() => openEdit(exp)}
                >
                  <TableCell className="font-medium">
                    {exp.section_type === "summary"
                      ? (exp.bullets ?? []).join(" ").slice(0, 60) + ((exp.bullets ?? []).join(" ").length > 60 ? "..." : "")
                      : exp.company}
                  </TableCell>
                  <TableCell>{exp.title}</TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={cn(
                        "text-xs",
                        SECTION_TYPE_COLORS[exp.section_type]
                      )}
                    >
                      {sectionLabel(exp.section_type)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {exp.section_type === "education"
                      ? exp.status ?? ""
                      : [formatDate(exp.start_date), formatDate(exp.end_date)]
                          .filter(Boolean)
                          .join(" - ") || "N/A"}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {(exp.tags ?? []).slice(0, 3).map((tag) => (
                        <Badge
                          key={tag}
                          variant="outline"
                          className="text-xs"
                        >
                          {tag}
                        </Badge>
                      ))}
                      {(exp.tags ?? []).length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{(exp.tags ?? []).length - 3}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(exp);
                      }}
                      aria-label={`Delete ${exp.company}`}
                    >
                      <Trash2 className="size-4 text-muted-foreground hover:text-[var(--color-red-error)]" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>
              {editingId !== null ? "Edit Experience" : "Add Experience"}
            </DialogTitle>
            <DialogDescription>
              {editingId !== null
                ? "Update the details of this experience."
                : "Fill in the details to add a new experience."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* Section Type */}
            <div className="grid gap-2">
              <Label htmlFor="section_type">Section Type</Label>
              <Select
                value={form.section_type}
                onValueChange={(v) =>
                  updateField("section_type", v as SectionType)
                }
              >
                <SelectTrigger id="section_type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SECTION_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {sectionLabel(t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Company (hidden for summary) */}
            {!isSummary && (
              <div className="grid gap-2">
                <Label htmlFor="company">Company / Organization</Label>
                <Input
                  id="company"
                  value={form.company}
                  onChange={(e) => updateField("company", e.target.value)}
                  placeholder="e.g. Google, MIT"
                />
              </div>
            )}

            {/* Title */}
            <div className="grid gap-2">
              <Label htmlFor="title">
                {isSummary ? "Summary Name" : "Title / Role"}
              </Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder={
                  isSummary
                    ? "e.g. Backend Engineer Summary, General Objective"
                    : "e.g. Software Engineer, B.S. Computer Science"
                }
              />
            </div>

            {/* Dates (hidden for education and summary) */}
            {!isEducation && !isSummary && (
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="start_date">Start Date</Label>
                  <Input
                    id="start_date"
                    type="date"
                    value={form.start_date}
                    onChange={(e) => updateField("start_date", e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="end_date">End Date</Label>
                  <Input
                    id="end_date"
                    type="date"
                    value={form.end_date}
                    onChange={(e) => updateField("end_date", e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Education-specific: Status and GPA */}
            {isEducation && (
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="status">Status</Label>
                  <Input
                    id="status"
                    value={form.status}
                    onChange={(e) => updateField("status", e.target.value)}
                    placeholder="e.g. Graduated, In Progress"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="gpa">GPA</Label>
                  <Input
                    id="gpa"
                    value={form.gpa}
                    onChange={(e) => updateField("gpa", e.target.value)}
                    placeholder="e.g. 3.8/4.0"
                  />
                </div>
              </div>
            )}

            {/* Non-education, non-summary status (optional) */}
            {!isEducation && !isSummary && (
              <div className="grid gap-2">
                <Label htmlFor="status_ne">Status</Label>
                <Input
                  id="status_ne"
                  value={form.status}
                  onChange={(e) => updateField("status", e.target.value)}
                  placeholder="e.g. Current, Completed"
                />
              </div>
            )}

            {/* Summary section title (stored in company field) */}
            {isSummary && (
              <div className="grid gap-2">
                <Label htmlFor="section_title">Section Title</Label>
                <Input
                  id="section_title"
                  value={form.company}
                  onChange={(e) => updateField("company", e.target.value)}
                  placeholder='e.g. Summary, Objective (leave empty to hide)'
                />
                <p className="text-xs text-muted-foreground">
                  Displayed as the section header on the resume. Leave blank to hide.
                </p>
              </div>
            )}

            {/* Summary content (single textarea) */}
            {isSummary && (
              <div className="grid gap-2">
                <Label>Summary Content</Label>
                <Textarea
                  value={form.bullets[0] ?? ""}
                  onChange={(e) => updateBullet(0, e.target.value)}
                  placeholder="Write your professional summary or objective statement..."
                  rows={6}
                  className="resize-y"
                />
              </div>
            )}

            {/* Bullets (hidden for summary) */}
            {!isSummary && (
              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <Label>Bullet Points</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={addBullet}
                  >
                    <Plus className="mr-1 size-3" />
                    Add Bullet
                  </Button>
                </div>
                <div className="flex flex-col gap-2">
                  {form.bullets.map((bullet, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <GripVertical className="mt-2.5 size-4 shrink-0 text-muted-foreground" />
                      <Textarea
                        value={bullet}
                        onChange={(e) => updateBullet(index, e.target.value)}
                        placeholder="Describe an accomplishment or responsibility..."
                        rows={2}
                        className="flex-1 resize-none"
                      />
                      {form.bullets.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => removeBullet(index)}
                          className="mt-1 shrink-0"
                          aria-label="Remove bullet"
                        >
                          <X className="size-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tags */}
            <div className="grid gap-2">
              <Label>Tags</Label>
              <TagInput
                value={form.tags}
                onChange={(tags) => updateField("tags", tags)}
                placeholder="Type a tag and press Enter..."
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={(!isSummary && !form.company.trim()) || !form.title.trim() || isSaving}
            >
              {isSaving
                ? "Saving..."
                : editingId !== null
                  ? "Update"
                  : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Delete Experience</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-semibold">{deleteTarget?.company}</span> -{" "}
              {deleteTarget?.title}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
