import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Plus,
  Search,
  FileText,
  Pencil,
  Download,
  Trash2,
  Sparkles,
  ChevronRight,
  ArrowUpDown,
  Upload,
  FolderOpen,
  TriangleAlert,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

import {
  useResumes,
  useCreateResume,
  useDeleteResume,
  useExportResume,
  useExportAll,
} from "@/hooks/useResumes";
import { useTemplates } from "@/hooks/useTemplates";
import type { ResumeWithMeta } from "@/types/resume";
import ImportResumeDialog from "@/components/ImportResumeDialog";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type SortOption = "updated" | "name" | "created";

function formatRelativeDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 60) return "just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

function sortResumes(
  resumes: ResumeWithMeta[],
  sort: SortOption,
): ResumeWithMeta[] {
  const sorted = [...resumes];
  switch (sort) {
    case "name":
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case "created":
      sorted.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
      break;
    case "updated":
    default:
      sorted.sort(
        (a, b) =>
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
      );
      break;
  }
  return sorted;
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function ExportStatusDot({ exported }: { exported: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span
        className={`inline-block size-2 rounded-full ${
          exported ? "bg-green-500" : "bg-gray-400"
        }`}
        aria-hidden="true"
      />
      <span className={exported ? "text-green-700 dark:text-green-400" : "text-muted-foreground"}>
        {exported ? "Exported" : "Not exported"}
      </span>
    </span>
  );
}

// ---------------------------------------------------------------------------
// Resume Card
// ---------------------------------------------------------------------------

function ResumeCard({
  resume,
  onEdit,
  onExport,
  onDelete,
  onOptimize,
  isExporting,
  isDeleting,
}: {
  resume: ResumeWithMeta;
  onEdit: () => void;
  onExport: () => void;
  onDelete: () => void;
  onOptimize: () => void;
  isExporting: boolean;
  isDeleting: boolean;
}) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  return (
    <>
      <Card className="flex flex-col border-[var(--color-border-app)] transition-shadow hover:shadow-md">
        {/* Header: title + delete button */}
        <CardHeader className="flex-row items-start justify-between gap-2 space-y-0 pb-2">
          <div className="min-w-0 flex-1">
            <CardTitle className="truncate text-base font-bold leading-tight">
              {resume.name}
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Updated {formatRelativeDate(resume.updated_at)}
            </p>
          </div>
          <Button
            variant="outline"
            size="icon-xs"
            className="shrink-0"
            aria-label={`Delete ${resume.name}`}
            disabled={isDeleting}
            onClick={() => setDeleteDialogOpen(true)}
          >
            <Trash2 className="size-3.5 text-muted-foreground" />
          </Button>
        </CardHeader>

        {/* Badges */}
        <CardContent className="flex flex-1 flex-col gap-2 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="gap-1">
              <FileText className="size-3" />
              {resume.variant_count ?? 0}{" "}
              {(resume.variant_count ?? 0) === 1 ? "variant" : "variants"}
            </Badge>
            <Badge variant="outline" className="gap-1">
              {(resume.selected_experience_ids ?? []).length}{" "}
              {(resume.selected_experience_ids ?? []).length === 1
                ? "experience"
                : "experiences"}
            </Badge>
            <ExportStatusDot exported={resume.last_export_hash !== null} />
          </div>
        </CardContent>

        {/* Optimize banner */}
        <button
          type="button"
          onClick={onOptimize}
          className="flex items-center gap-2.5 border-t border-b border-border bg-blue-50 px-4 py-3 text-left transition-colors hover:bg-blue-100 dark:bg-blue-950/30 dark:hover:bg-blue-950/50"
        >
          <Sparkles className="size-4.5 shrink-0 text-blue-600 dark:text-blue-400" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-blue-600 dark:text-blue-400">
              Optimize for a Job
            </p>
            <p className="text-xs text-muted-foreground">
              Paste a JD to tailor this resume
            </p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-blue-600 dark:text-blue-400" />
        </button>

        {/* Footer: Edit + Export */}
        <CardFooter className="gap-2 pt-3">
          <Button variant="outline" size="sm" className="flex-1" onClick={onEdit}>
            <Pencil />
            Edit
          </Button>
          <Button
            size="sm"
            className="flex-1"
            onClick={onExport}
            disabled={isExporting}
          >
            <Download />
            {isExporting ? "Exporting..." : "Export PDF"}
          </Button>
        </CardFooter>
      </Card>

      {/* Delete confirmation dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-red-100 dark:bg-red-950">
              <TriangleAlert className="size-5 text-red-500" />
            </div>
            <DialogTitle>Delete resume?</DialogTitle>
            <DialogDescription>
              This will permanently delete &ldquo;{resume.name}&rdquo; and all
              its variants. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={isDeleting}
              onClick={() => {
                setDeleteDialogOpen(false);
                onDelete();
              }}
            >
              <Trash2 />
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function ResumeCardSkeleton() {
  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-2">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="mt-1 h-3 w-1/3" />
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-2 pb-3">
        <div className="flex gap-2">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
        <Skeleton className="h-4 w-24" />
      </CardContent>
      <CardFooter className="gap-2 border-t border-border pt-3">
        <Skeleton className="h-8 flex-1" />
        <Skeleton className="h-8 flex-1" />
      </CardFooter>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

function EmptyState({ onCreateClick }: { onCreateClick: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-16 text-center">
      <div className="mb-4 rounded-full bg-muted p-4">
        <FolderOpen className="size-8 text-muted-foreground" />
      </div>
      <h2 className="text-lg font-semibold">No resumes yet</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Create your first targeted resume to start building and exporting
        professional PDFs.
      </p>
      <Button className="mt-6" onClick={onCreateClick}>
        <Plus />
        Create your first resume
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// New Resume Dialog
// ---------------------------------------------------------------------------

function NewResumeDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const { data: templates, isLoading: templatesLoading } = useTemplates();
  const createResume = useCreateResume();

  const [name, setName] = useState("");
  const [templateId, setTemplateId] = useState<string>("");

  function handleCreate() {
    if (!name.trim() || !templateId) return;

    createResume.mutate(
      { name: name.trim(), template_id: Number(templateId) },
      {
        onSuccess: (resume) => {
          toast.success(`Resume "${resume.name}" created`);
          onOpenChange(false);
          setName("");
          setTemplateId("");
          navigate(`/resumes/${resume.id}`);
        },
        onError: () => {
          toast.error("Failed to create resume");
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New Resume</DialogTitle>
          <DialogDescription>
            Choose a name and template to get started.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="resume-name">Name</Label>
            <Input
              id="resume-name"
              placeholder="e.g. Senior Frontend Engineer"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreate();
              }}
              autoFocus
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="resume-template">Template</Label>
            <Select value={templateId} onValueChange={setTemplateId}>
              <SelectTrigger id="resume-template" className="w-full">
                <SelectValue
                  placeholder={
                    templatesLoading ? "Loading templates..." : "Select a template"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {templates?.map((t) => (
                  <SelectItem key={t.id} value={String(t.id)}>
                    {t.name}
                  </SelectItem>
                ))}
                {templates?.length === 0 && (
                  <SelectItem value="__none" disabled>
                    No templates available
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={createResume.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            disabled={
              !name.trim() || !templateId || createResume.isPending
            }
          >
            {createResume.isPending ? "Creating..." : "Create Resume"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Main Dashboard
// ---------------------------------------------------------------------------

export default function Dashboard() {
  const navigate = useNavigate();
  const { data: resumes, isLoading, isError, error } = useResumes();
  const deleteResume = useDeleteResume();
  const exportResume = useExportResume();
  const exportAll = useExportAll();

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("updated");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [exportingId, setExportingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const filteredResumes = useMemo(() => {
    if (!resumes) return [];
    const query = search.toLowerCase().trim();
    const filtered = query
      ? resumes.filter((r) => r.name.toLowerCase().includes(query))
      : resumes;
    return sortResumes(filtered, sort);
  }, [resumes, search, sort]);

  function handleExport(id: number) {
    setExportingId(id);
    exportResume.mutate(id, {
      onSuccess: (result) => {
        toast.success(
          `Exported ${result.exported} file${result.exported !== 1 ? "s" : ""}`,
        );
        setExportingId(null);
      },
      onError: () => {
        toast.error("Export failed");
        setExportingId(null);
      },
    });
  }

  function handleDelete(id: number, name: string) {
    setDeletingId(id);
    deleteResume.mutate(id, {
      onSuccess: () => {
        toast.success(`"${name}" deleted`);
        setDeletingId(null);
      },
      onError: () => {
        toast.error("Failed to delete resume");
        setDeletingId(null);
      },
    });
  }

  function handleExportAll() {
    exportAll.mutate(undefined, {
      onSuccess: (result) => {
        const parts: string[] = [];
        if (result.exported > 0) parts.push(`${result.exported} exported`);
        if (result.skipped > 0) parts.push(`${result.skipped} skipped`);
        if (result.errors.length > 0)
          parts.push(`${result.errors.length} errors`);
        toast.success(`Export all: ${parts.join(", ")}`);
      },
      onError: () => {
        toast.error("Export all failed");
      },
    });
  }

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6 lg:p-8">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage and export your targeted resumes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportAll}
            disabled={
              exportAll.isPending || !resumes || resumes.length === 0
            }
          >
            <Download />
            {exportAll.isPending ? "Exporting..." : "Export All"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setImportOpen(true)}
          >
            <Upload />
            Import PDF
          </Button>
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <Plus />
            New Resume
          </Button>
        </div>
      </div>

      {/* Search and sort bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search resumes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            aria-label="Search resumes"
          />
        </div>
        <Select
          value={sort}
          onValueChange={(v) => setSort(v as SortOption)}
        >
          <SelectTrigger className="w-auto sm:w-44" aria-label="Sort resumes">
            <ArrowUpDown className="size-4" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="updated">Last modified</SelectItem>
            <SelectItem value="name">Name (A-Z)</SelectItem>
            <SelectItem value="created">Date created</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Error state */}
      {isError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
          Failed to load resumes.{" "}
          {error instanceof Error ? error.message : "Unknown error."}
        </div>
      )}

      {/* Loading state */}
      {isLoading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <ResumeCardSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && !isError && resumes && resumes.length === 0 && (
        <EmptyState onCreateClick={() => setDialogOpen(true)} />
      )}

      {/* Filtered empty state */}
      {!isLoading &&
        !isError &&
        resumes &&
        resumes.length > 0 &&
        filteredResumes.length === 0 && (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No resumes match &ldquo;{search}&rdquo;
          </div>
        )}

      {/* Resume cards grid */}
      {!isLoading && filteredResumes.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredResumes.map((resume) => (
            <ResumeCard
              key={resume.id}
              resume={resume}
              onEdit={() => navigate(`/resumes/${resume.id}`)}
              onExport={() => handleExport(resume.id)}
              onDelete={() => handleDelete(resume.id, resume.name)}
              onOptimize={() => navigate(`/resumes/${resume.id}/optimize`)}
              isExporting={exportingId === resume.id}
              isDeleting={deletingId === resume.id}
            />
          ))}
        </div>
      )}

      {/* New Resume dialog */}
      <NewResumeDialog open={dialogOpen} onOpenChange={setDialogOpen} />

      {/* Import Resume dialog */}
      <ImportResumeDialog open={importOpen} onOpenChange={setImportOpen} />
    </div>
  );
}
