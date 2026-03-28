import { useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Search,
  Sparkles,
  Check,
  X,
  Copy,
  Wand2,
  Save,
  ArrowRight,
  Loader2,
  FileText,
  Lightbulb,
  TextCursorInput,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { useResumes } from "@/hooks/useResumes";
import {
  useAnalyzeKeywords,
  useOptimize,
  useRelevantSnippets,
  useCreateVariant,
} from "@/hooks/useOptimizer";
import type { AnalyzeResponse, OptimizeResponse, RelevantSnippet, BulletSuggestion } from "@/types/optimizer";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function scoreColor(score: number): string {
  if (score >= 70) return "text-[var(--color-green-success)]";
  if (score >= 50) return "text-[var(--color-orange-warning)]";
  return "text-[var(--color-red-error)]";
}

function scoreBgColor(score: number): string {
  if (score >= 70) return "bg-emerald-100 dark:bg-emerald-900/30";
  if (score >= 50) return "bg-orange-100 dark:bg-orange-900/30";
  return "bg-red-100 dark:bg-red-900/30";
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function KeywordPills({
  keywords,
  variant,
}: {
  keywords: string[];
  variant: "matched" | "missing";
}) {
  if (keywords.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {keywords.map((kw) => (
        <Badge
          key={kw}
          className={
            variant === "matched"
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
              : "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border-red-200 dark:border-red-800"
          }
          variant="outline"
        >
          {kw}
        </Badge>
      ))}
    </div>
  );
}

function SuggestionCard({
  original,
  suggested,
  accepted,
  onAccept,
  onReject,
}: {
  original: string;
  suggested: string;
  accepted: boolean | null;
  onAccept: () => void;
  onReject: () => void;
}) {
  return (
    <div
      className={`rounded-lg border p-4 space-y-3 transition-colors ${
        accepted === true
          ? "border-emerald-300 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-900/10"
          : accepted === false
            ? "border-red-300 bg-red-50/50 opacity-60 dark:border-red-800 dark:bg-red-900/10"
            : "border-border"
      }`}
    >
      <div className="space-y-2 text-sm">
        <p className="line-through text-muted-foreground">{original}</p>
        <div className="flex items-start gap-2">
          <ArrowRight className="mt-0.5 size-4 shrink-0 text-[var(--color-blue-primary)]" />
          <p className="font-medium">{suggested}</p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button
          size="xs"
          variant={accepted === true ? "default" : "outline"}
          onClick={onAccept}
          aria-label="Accept suggestion"
        >
          <Check className="size-3" />
          Accept
        </Button>
        <Button
          size="xs"
          variant={accepted === false ? "destructive" : "outline"}
          onClick={onReject}
          aria-label="Reject suggestion"
        >
          <X className="size-3" />
          Reject
        </Button>
      </div>
    </div>
  );
}

function SnippetCard({
  snippet,
  onCopy,
  onTailor,
  isTailoring,
}: {
  snippet: RelevantSnippet;
  onCopy: () => void;
  onTailor: () => void;
  isTailoring: boolean;
}) {
  const scorePercent = Math.round(snippet.match_score * 100);
  return (
    <Card className="gap-4 py-4">
      <CardHeader className="pb-0">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <CardTitle className="text-sm truncate">{snippet.title}</CardTitle>
            <CardDescription className="text-xs">
              {snippet.category_name}
            </CardDescription>
          </div>
          <Badge className={scoreBgColor(scorePercent)} variant="outline">
            <span className={scoreColor(scorePercent)}>{scorePercent}%</span>
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground line-clamp-3">
          {snippet.content}
        </p>
        {snippet.matched_keywords.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {snippet.matched_keywords.map((kw) => (
              <Badge key={kw} variant="secondary" className="text-xs">
                {kw}
              </Badge>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <Button size="xs" variant="outline" onClick={onCopy}>
            <Copy className="size-3" />
            Copy
          </Button>
          <Button
            size="xs"
            variant="outline"
            onClick={onTailor}
            disabled={isTailoring}
          >
            {isTailoring ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Wand2 className="size-3" />
            )}
            AI Tailor
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function JobOptimizer() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const resumeId = id ? Number(id) : null;

  // ---- Data fetching ----
  const { data: resumes, isLoading: resumesLoading } = useResumes();
  const analyzeMutation = useAnalyzeKeywords();
  const optimizeMutation = useOptimize();
  const snippetsMutation = useRelevantSnippets();
  const createVariantMutation = useCreateVariant(resumeId ?? 0);

  // ---- Local state ----
  const [selectedResumeId, setSelectedResumeId] = useState<string>(
    resumeId?.toString() ?? ""
  );
  const [jobDescription, setJobDescription] = useState("");
  const [aiMode, setAiMode] = useState(false);

  // Results
  const [analysisResult, setAnalysisResult] = useState<AnalyzeResponse | null>(
    null
  );
  const [optimizeResult, setOptimizeResult] =
    useState<OptimizeResponse | null>(null);
  const [snippetsResult, setSnippetsResult] = useState<RelevantSnippet[]>([]);

  // Accepted / rejected state: key is "bullet-{idx}" or "summary", value is true (accepted) or false (rejected)
  const [decisions, setDecisions] = useState<Record<string, boolean>>({});

  // Variant dialog
  const [variantDialogOpen, setVariantDialogOpen] = useState(false);
  const [variantName, setVariantName] = useState("");

  // Tailoring state for snippets
  const [tailoringSnippetId, setTailoringSnippetId] = useState<number | null>(
    null
  );

  const currentResumeId = selectedResumeId ? Number(selectedResumeId) : null;
  const jdTrimmed = jobDescription.trim();
  const canAnalyze = currentResumeId !== null && jdTrimmed.length > 0;

  // ---- Handlers ----

  const handleAnalyze = useCallback(() => {
    if (!canAnalyze) return;
    analyzeMutation.mutate(
      { resume_id: currentResumeId!, job_description: jdTrimmed },
      {
        onSuccess: (data) => {
          setAnalysisResult(data);
          toast.success("Keyword analysis complete");
        },
        onError: () => {
          toast.error("Failed to analyze keywords");
        },
      }
    );
    // Also fetch relevant snippets
    snippetsMutation.mutate(
      { resume_id: currentResumeId!, job_description: jdTrimmed },
      {
        onSuccess: (data) => setSnippetsResult(data),
        onError: () => {
          toast.error("Failed to fetch relevant snippets");
        },
      }
    );
  }, [canAnalyze, currentResumeId, jdTrimmed, analyzeMutation, snippetsMutation]);

  const handleOptimize = useCallback(() => {
    if (!canAnalyze) return;
    setDecisions({});
    optimizeMutation.mutate(
      {
        resume_id: currentResumeId!,
        job_description: jdTrimmed,
        mode: aiMode ? "ai" : "keyword",
      },
      {
        onSuccess: (data) => {
          setOptimizeResult(data);
          toast.success("Optimization suggestions ready");
        },
        onError: () => {
          toast.error("Failed to generate suggestions");
        },
      }
    );
  }, [canAnalyze, currentResumeId, jdTrimmed, aiMode, optimizeMutation]);

  const handleTailorSnippet = useCallback(
    (snippetId: number) => {
      if (!canAnalyze) return;
      setTailoringSnippetId(snippetId);
      optimizeMutation.mutate(
        {
          resume_id: currentResumeId!,
          job_description: jdTrimmed,
          mode: "ai",
          snippet_id: snippetId,
        },
        {
          onSuccess: (data) => {
            setOptimizeResult(data);
            setTailoringSnippetId(null);
            toast.success("Snippet tailoring complete");
          },
          onError: () => {
            setTailoringSnippetId(null);
            toast.error("Failed to tailor snippet");
          },
        }
      );
    },
    [canAnalyze, currentResumeId, jdTrimmed, optimizeMutation]
  );

  const handleCopySnippet = useCallback((content: string) => {
    navigator.clipboard.writeText(content).then(
      () => toast.success("Copied to clipboard"),
      () => toast.error("Failed to copy")
    );
  }, []);

  const setDecision = useCallback((key: string, value: boolean) => {
    setDecisions((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleSaveVariant = useCallback(() => {
    if (!currentResumeId || !variantName.trim()) return;

    // Build overrides from accepted suggestions
    const overrides: Record<string, unknown> = {};
    const acceptedBullets: BulletSuggestion[] = [];

    if (optimizeResult) {
      optimizeResult.bullet_suggestions.forEach((bs, idx) => {
        if (decisions[`bullet-${idx}`] === true) {
          acceptedBullets.push(bs);
        }
      });
      if (acceptedBullets.length > 0) {
        overrides.bullet_suggestions = acceptedBullets;
      }

      if (
        decisions["summary"] === true &&
        optimizeResult.summary_suggestion
      ) {
        overrides.summary = optimizeResult.summary_suggestion.suggested;
      }

      if (
        decisions["snippet"] === true &&
        optimizeResult.snippet_suggestion
      ) {
        overrides.snippet = optimizeResult.snippet_suggestion.suggested;
      }
    }

    createVariantMutation.mutate(
      {
        name: variantName.trim(),
        job_description: jdTrimmed,
        overrides,
        keyword_analysis: analysisResult
          ? {
              matched: analysisResult.matched,
              missing: analysisResult.missing,
              match_score: analysisResult.match_score,
            }
          : undefined,
      },
      {
        onSuccess: (variant) => {
          toast.success(`Variant "${variant.name}" created`);
          setVariantDialogOpen(false);
          setVariantName("");
          navigate(`/resumes/${currentResumeId}/compare`);
        },
        onError: () => {
          toast.error("Failed to create variant");
        },
      }
    );
  }, [
    currentResumeId,
    variantName,
    optimizeResult,
    decisions,
    jdTrimmed,
    analysisResult,
    createVariantMutation,
    navigate,
  ]);

  const hasAcceptedChanges = Object.values(decisions).some(
    (v) => v === true
  );
  const matchScorePercent = analysisResult
    ? Math.round(analysisResult.match_score * 100)
    : 0;

  // ---- Render ----

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Job Optimizer</h1>
        <p className="mt-1 text-muted-foreground">
          Analyze and optimize your resume for a specific job posting
        </p>
      </div>

      {/* Two-column layout */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* ========== LEFT COLUMN ========== */}
        <div className="space-y-6">
          {/* Resume selector */}
          <div className="space-y-2">
            <Label htmlFor="resume-select">Resume</Label>
            <Select
              value={selectedResumeId}
              onValueChange={setSelectedResumeId}
            >
              <SelectTrigger id="resume-select" className="w-full">
                <SelectValue
                  placeholder={
                    resumesLoading ? "Loading resumes..." : "Select a resume"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {resumes?.map((r) => (
                  <SelectItem key={r.id} value={String(r.id)}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Job description */}
          <div className="space-y-2">
            <Label htmlFor="job-description">Job Description</Label>
            <Textarea
              id="job-description"
              placeholder="Paste the full job description here..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              className="min-h-[280px] resize-y"
            />
          </div>

          {/* Step 1 — Find gaps */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Step 1 — Find gaps
            </p>
            <Button
              className="w-full"
              onClick={handleAnalyze}
              disabled={!canAnalyze || analyzeMutation.isPending}
            >
              {analyzeMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Search className="size-4" />
              )}
              Analyze Keywords
            </Button>
            <p className="text-xs text-muted-foreground">
              Extracts keywords from the JD and shows matched vs. missing
            </p>
          </div>

          <hr className="border-border" />

          {/* Step 2 — Get suggestions */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Step 2 — Get suggestions
            </p>

            {/* Segmented control */}
            <div
              role="radiogroup"
              aria-label="Suggestion mode"
              className="flex gap-1 rounded-lg bg-muted p-1"
            >
              <button
                type="button"
                role="radio"
                aria-checked={!aiMode}
                onClick={() => setAiMode(false)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  !aiMode
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <TextCursorInput className="size-3.5" />
                Keyword Fill
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={aiMode}
                onClick={() => setAiMode(true)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  aiMode
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Sparkles className={`size-3.5 ${aiMode ? "text-blue-500" : ""}`} />
                AI Rewrite
              </button>
            </div>

            <Button
              className="w-full bg-blue-600 hover:bg-blue-700"
              onClick={handleOptimize}
              disabled={!canAnalyze || optimizeMutation.isPending}
            >
              {optimizeMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Lightbulb className="size-4" />
              )}
              Get Suggestions
            </Button>
            <p className="text-xs text-muted-foreground">
              {aiMode
                ? "Claude rewrites your bullets and summary to match the JD"
                : "Appends missing keywords to your bullets and summary"}
            </p>
          </div>
        </div>

        {/* ========== RIGHT COLUMN ========== */}
        <div className="space-y-6">
          {/* Keyword Analysis */}
          {analysisResult && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Search className="size-5" />
                  Keyword Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Score */}
                <div
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 ${scoreBgColor(matchScorePercent)}`}
                >
                  <span
                    className={`text-2xl font-bold ${scoreColor(matchScorePercent)}`}
                  >
                    {matchScorePercent}%
                  </span>
                  <span className="text-sm text-muted-foreground">
                    match score
                  </span>
                </div>

                {/* Summary badges */}
                <div className="flex gap-2">
                  <Badge
                    variant="outline"
                    className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                  >
                    {analysisResult.matched.length} matched
                  </Badge>
                  <Badge
                    variant="outline"
                    className="bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border-red-200 dark:border-red-800"
                  >
                    {analysisResult.missing.length} missing
                  </Badge>
                </div>

                {/* Matched keywords */}
                {analysisResult.matched.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Matched Keywords</p>
                    <KeywordPills
                      keywords={analysisResult.matched}
                      variant="matched"
                    />
                  </div>
                )}

                {/* Missing keywords */}
                {analysisResult.missing.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Missing Keywords</p>
                    <KeywordPills
                      keywords={analysisResult.missing}
                      variant="missing"
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Suggested Edits */}
          {optimizeResult &&
            optimizeResult.bullet_suggestions.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-3">
                    <Sparkles className="size-5" />
                    Suggested Edits
                  </CardTitle>
                  <CardDescription>
                    Review each suggestion and accept or reject it
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {optimizeResult.bullet_suggestions.map((bs, idx) => (
                    <SuggestionCard
                      key={`bullet-${idx}`}
                      original={bs.original}
                      suggested={bs.suggested}
                      accepted={decisions[`bullet-${idx}`] ?? null}
                      onAccept={() => setDecision(`bullet-${idx}`, true)}
                      onReject={() => setDecision(`bullet-${idx}`, false)}
                    />
                  ))}
                </CardContent>
              </Card>
            )}

          {/* Suggested Summary */}
          {optimizeResult?.summary_suggestion && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <FileText className="size-5" />
                  Suggested Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <SuggestionCard
                  original={
                    optimizeResult.summary_suggestion.original ??
                    "(no current summary)"
                  }
                  suggested={optimizeResult.summary_suggestion.suggested}
                  accepted={decisions["summary"] ?? null}
                  onAccept={() => setDecision("summary", true)}
                  onReject={() => setDecision("summary", false)}
                />
              </CardContent>
            </Card>
          )}

          {/* Suggested Snippet */}
          {optimizeResult?.snippet_suggestion && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Wand2 className="size-5" />
                  Tailored Snippet
                </CardTitle>
              </CardHeader>
              <CardContent>
                <SuggestionCard
                  original={
                    optimizeResult.snippet_suggestion.original ??
                    "(no original)"
                  }
                  suggested={optimizeResult.snippet_suggestion.suggested}
                  accepted={decisions["snippet"] ?? null}
                  onAccept={() => setDecision("snippet", true)}
                  onReject={() => setDecision("snippet", false)}
                />
              </CardContent>
            </Card>
          )}

          {/* Save as Variant */}
          {optimizeResult && (
            <Button
              className="w-full"
              disabled={!hasAcceptedChanges}
              onClick={() => setVariantDialogOpen(true)}
            >
              <Save className="size-4" />
              Save as Variant
            </Button>
          )}
        </div>
      </div>

      {/* ========== FULL-WIDTH: Relevant Snippets ========== */}
      {snippetsResult.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Relevant Snippets</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {snippetsResult.map((snippet) => (
              <SnippetCard
                key={snippet.snippet_id}
                snippet={snippet}
                onCopy={() => handleCopySnippet(snippet.content)}
                onTailor={() => handleTailorSnippet(snippet.snippet_id)}
                isTailoring={tailoringSnippetId === snippet.snippet_id}
              />
            ))}
          </div>
        </div>
      )}

      {/* ========== Variant Name Dialog ========== */}
      <Dialog open={variantDialogOpen} onOpenChange={setVariantDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save as Variant</DialogTitle>
            <DialogDescription>
              Give this optimized variant a name. The accepted changes will be
              saved as overrides.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="variant-name">Variant Name</Label>
            <Input
              id="variant-name"
              placeholder='e.g. "Google SWE Application"'
              value={variantName}
              onChange={(e) => setVariantName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSaveVariant();
              }}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setVariantDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveVariant}
              disabled={
                !variantName.trim() || createVariantMutation.isPending
              }
            >
              {createVariantMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Save Variant
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
