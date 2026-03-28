import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Upload,
  Loader2,
  FileText,
  Briefcase,
  GraduationCap,
  Code,
  Award,
  Trash2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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

import {
  useParseResume,
  useCommitImport,
  type ParseResponse,
  type ImportEntry,
  type ImportSkillGroup,
} from "@/hooks/useImportResume";
import { useTemplates } from "@/hooks/useTemplates";

// ---------------------------------------------------------------------------
// Section icon helper
// ---------------------------------------------------------------------------

function sectionIcon(type: string) {
  switch (type) {
    case "work":
      return <Briefcase className="size-3.5" />;
    case "education":
      return <GraduationCap className="size-3.5" />;
    case "project":
      return <Code className="size-3.5" />;
    case "certification":
      return <Award className="size-3.5" />;
    default:
      return <FileText className="size-3.5" />;
  }
}

function sectionLabel(type: string) {
  const labels: Record<string, string> = {
    work: "Work Experience",
    education: "Education",
    project: "Projects",
    certification: "Certifications",
  };
  return labels[type] ?? type;
}

// ---------------------------------------------------------------------------
// Step 1: Upload
// ---------------------------------------------------------------------------

function UploadStep({
  onParsed,
  isParsing,
  onFileSelect,
}: {
  onParsed: (data: ParseResponse) => void;
  isParsing: boolean;
  onFileSelect: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  function handleFile(file: File) {
    onFileSelect(file);
  }

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer.files[0];
          if (file) handleFile(file);
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center gap-3 rounded-lg border-2 border-dashed px-6 py-12 text-center transition-colors ${
          dragOver
            ? "border-blue-400 bg-blue-50 dark:bg-blue-950/20"
            : "border-border hover:border-muted-foreground/50"
        }`}
      >
        {isParsing ? (
          <>
            <Loader2 className="size-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Parsing resume...</p>
          </>
        ) : (
          <>
            <Upload className="size-8 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">
                Drop a PDF here or click to browse
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Supports .pdf files
              </p>
            </div>
          </>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          // Reset so the same file can be re-selected
          e.target.value = "";
        }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 2: Review
// ---------------------------------------------------------------------------

function ReviewStep({
  data,
  onUpdate,
}: {
  data: ParseResponse;
  onUpdate: (data: ParseResponse) => void;
}) {
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(
    new Set()
  );
  const [showRaw, setShowRaw] = useState(false);

  function toggleSection(key: string) {
    setCollapsedSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function removeEntry(index: number) {
    onUpdate({
      ...data,
      entries: data.entries.filter((_, i) => i !== index),
    });
  }

  function updateEntry(index: number, patch: Partial<ImportEntry>) {
    onUpdate({
      ...data,
      entries: data.entries.map((e, i) => (i === index ? { ...e, ...patch } : e)),
    });
  }

  function updateBullet(entryIndex: number, bulletIndex: number, value: string) {
    const entry = data.entries[entryIndex];
    const newBullets = entry.bullets.map((b, i) => (i === bulletIndex ? value : b));
    updateEntry(entryIndex, { bullets: newBullets });
  }

  function removeBullet(entryIndex: number, bulletIndex: number) {
    const entry = data.entries[entryIndex];
    updateEntry(entryIndex, { bullets: entry.bullets.filter((_, i) => i !== bulletIndex) });
  }

  function removeSkillGroup(index: number) {
    onUpdate({
      ...data,
      skill_groups: data.skill_groups.filter((_, i) => i !== index),
    });
  }

  // Group entries by section_type
  const grouped: Record<string, { entry: ImportEntry; originalIndex: number }[]> = {};
  data.entries.forEach((entry, i) => {
    const key = entry.section_type;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push({ entry, originalIndex: i });
  });

  return (
    <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
      {/* Summary */}
      {data.summary && (
        <div className="space-y-2">
          <Label>Summary</Label>
          <Textarea
            value={data.summary}
            onChange={(e) => onUpdate({ ...data, summary: e.target.value })}
            rows={3}
            className="text-sm"
          />
        </div>
      )}

      {/* Experience sections */}
      {Object.entries(grouped).map(([sectionType, items]) => {
        const isCollapsed = collapsedSections.has(sectionType);
        return (
          <div key={sectionType} className="space-y-2">
            <button
              type="button"
              onClick={() => toggleSection(sectionType)}
              className="flex w-full items-center gap-2 text-left"
            >
              {isCollapsed ? (
                <ChevronRight className="size-3.5" />
              ) : (
                <ChevronDown className="size-3.5" />
              )}
              {sectionIcon(sectionType)}
              <span className="text-sm font-semibold">
                {sectionLabel(sectionType)}
              </span>
              <Badge variant="secondary" className="ml-auto">
                {items.length}
              </Badge>
            </button>
            {!isCollapsed && (
              <div className="space-y-2 pl-6">
                {items.map(({ entry, originalIndex }) => (
                  <div
                    key={originalIndex}
                    className="rounded-md border border-border p-3 text-sm space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex gap-2">
                          <Input
                            value={entry.title}
                            onChange={(e) => updateEntry(originalIndex, { title: e.target.value })}
                            placeholder="Title"
                            className="h-7 text-xs font-medium"
                          />
                          <Input
                            value={entry.company}
                            onChange={(e) => updateEntry(originalIndex, { company: e.target.value })}
                            placeholder="Company"
                            className="h-7 text-xs"
                          />
                        </div>
                        <div className="flex gap-2">
                          <Input
                            value={entry.start_date ?? ""}
                            onChange={(e) => updateEntry(originalIndex, { start_date: e.target.value || null })}
                            placeholder="Start (YYYY-MM)"
                            className="h-6 w-28 text-xs text-muted-foreground"
                          />
                          <span className="text-xs text-muted-foreground leading-6">—</span>
                          <Input
                            value={entry.status ?? entry.end_date ?? ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val.toLowerCase() === "present" || val.toLowerCase() === "current") {
                                updateEntry(originalIndex, { status: val, end_date: null });
                              } else {
                                updateEntry(originalIndex, { end_date: val || null, status: null });
                              }
                            }}
                            placeholder="End or Present"
                            className="h-6 w-28 text-xs text-muted-foreground"
                          />
                          {sectionType === "education" && (
                            <Input
                              value={entry.gpa ?? ""}
                              onChange={(e) => updateEntry(originalIndex, { gpa: e.target.value || null })}
                              placeholder="GPA"
                              className="h-6 w-16 text-xs text-muted-foreground"
                            />
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => removeEntry(originalIndex)}
                        aria-label="Remove entry"
                      >
                        <Trash2 className="size-3.5 text-muted-foreground" />
                      </Button>
                    </div>
                    {entry.bullets.length > 0 && (
                      <div className="space-y-1">
                        {entry.bullets.map((bullet, bi) => (
                          <div key={bi} className="flex items-start gap-1">
                            <span className="mt-1.5 text-xs text-muted-foreground">•</span>
                            <Textarea
                              value={bullet}
                              onChange={(e) => updateBullet(originalIndex, bi, e.target.value)}
                              rows={1}
                              className="min-h-0 flex-1 resize-none border-0 bg-transparent p-0 text-xs text-muted-foreground shadow-none focus-visible:ring-0"
                              onInput={(e) => {
                                const el = e.target as HTMLTextAreaElement;
                                el.style.height = "auto";
                                el.style.height = el.scrollHeight + "px";
                              }}
                            />
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => removeBullet(originalIndex, bi)}
                              aria-label="Remove bullet"
                              className="mt-0.5 shrink-0 opacity-0 hover:opacity-100 focus:opacity-100 [div:hover>&]:opacity-50"
                            >
                              <Trash2 className="size-2.5" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {/* Skills */}
      {data.skill_groups.length > 0 && (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => toggleSection("skills")}
            className="flex w-full items-center gap-2 text-left"
          >
            {collapsedSections.has("skills") ? (
              <ChevronRight className="size-3.5" />
            ) : (
              <ChevronDown className="size-3.5" />
            )}
            <Code className="size-3.5" />
            <span className="text-sm font-semibold">Skills</span>
            <Badge variant="secondary" className="ml-auto">
              {data.skill_groups.reduce((n, g) => n + g.items.length, 0)}
            </Badge>
          </button>
          {!collapsedSections.has("skills") && (
            <div className="space-y-2 pl-6">
              {data.skill_groups.map((group, gi) => (
                <div key={gi} className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium">{group.category}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {group.items.map((item, ii) => (
                        <Badge key={ii} variant="outline" className="text-xs">
                          {item}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => removeSkillGroup(gi)}
                    aria-label="Remove skill group"
                  >
                    <Trash2 className="size-3.5 text-muted-foreground" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Raw text toggle */}
      <div>
        <button
          type="button"
          onClick={() => setShowRaw(!showRaw)}
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          {showRaw ? "Hide" : "Show"} raw extracted text
        </button>
        {showRaw && (
          <pre className="mt-2 max-h-48 overflow-auto rounded bg-muted p-3 text-xs whitespace-pre-wrap">
            {data.raw_text}
          </pre>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main dialog
// ---------------------------------------------------------------------------

export default function ImportResumeDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const { data: templates } = useTemplates();
  const parseMutation = useParseResume();
  const commitMutation = useCommitImport();

  const [step, setStep] = useState<"upload" | "review">("upload");
  const [parsedData, setParsedData] = useState<ParseResponse | null>(null);
  const [resumeName, setResumeName] = useState("");
  const [templateId, setTemplateId] = useState<string>("");

  function reset() {
    setStep("upload");
    setParsedData(null);
    setResumeName("");
    setTemplateId("");
    parseMutation.reset();
    commitMutation.reset();
  }

  function handleFileSelect(file: File) {
    parseMutation.mutate(file, {
      onSuccess: (data) => {
        setParsedData(data);
        // Pre-fill resume name from first work entry or file name
        const firstWork = data.entries.find((e) => e.section_type === "work");
        setResumeName(
          firstWork
            ? `${firstWork.title}${firstWork.company ? ` — ${firstWork.company}` : ""}`
            : file.name.replace(/\.pdf$/i, "")
        );
        // Default to first template
        if (templates?.length && !templateId) {
          setTemplateId(String(templates[0].id));
        }
        setStep("review");
      },
      onError: (err) => {
        toast.error(err.message);
      },
    });
  }

  function handleCommit() {
    if (!parsedData || !templateId) return;

    commitMutation.mutate(
      {
        resume_name: resumeName.trim() || "Imported Resume",
        template_id: Number(templateId),
        summary: parsedData.summary,
        entries: parsedData.entries,
        skill_groups: parsedData.skill_groups,
      },
      {
        onSuccess: (result) => {
          toast.success(
            `Imported ${result.experiences_created} experiences and ${result.skills_created} new skills`
          );
          onOpenChange(false);
          reset();
          navigate(`/resumes/${result.resume_id}`);
        },
        onError: () => {
          toast.error("Failed to import resume");
        },
      }
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) reset();
      }}
    >
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {step === "upload" ? "Import Resume" : "Review Import"}
          </DialogTitle>
          <DialogDescription>
            {step === "upload"
              ? "Upload a PDF resume to parse and import into your experience bank."
              : "Review the parsed data below. Remove anything you don't want to import."}
          </DialogDescription>
        </DialogHeader>

        {step === "upload" && (
          <UploadStep
            onParsed={setParsedData}
            isParsing={parseMutation.isPending}
            onFileSelect={handleFileSelect}
          />
        )}

        {step === "review" && parsedData && (
          <>
            <ReviewStep data={parsedData} onUpdate={setParsedData} />

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="import-name" className="text-xs">
                  Resume name
                </Label>
                <Input
                  id="import-name"
                  value={resumeName}
                  onChange={(e) => setResumeName(e.target.value)}
                  placeholder="e.g. Senior Engineer — Company"
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="import-template" className="text-xs">
                  Template
                </Label>
                <Select value={templateId} onValueChange={setTemplateId}>
                  <SelectTrigger id="import-template" className="h-8 text-sm">
                    <SelectValue placeholder="Select template" />
                  </SelectTrigger>
                  <SelectContent>
                    {templates?.map((t) => (
                      <SelectItem key={t.id} value={String(t.id)}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </>
        )}

        {parseMutation.isError && step === "upload" && (
          <p className="text-sm text-destructive">
            {parseMutation.error.message}
          </p>
        )}

        <DialogFooter>
          {step === "review" && (
            <Button variant="outline" onClick={() => setStep("upload")}>
              Back
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {step === "review" && (
            <Button
              onClick={handleCommit}
              disabled={
                !resumeName.trim() ||
                !templateId ||
                commitMutation.isPending
              }
            >
              {commitMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Importing...
                </>
              ) : (
                "Import"
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
