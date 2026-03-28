import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useResumes, useVariants, useComparison } from "@/hooks/useComparison";
import type { BulletDiff } from "@/types/comparison";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function VariantComparison() {
  const { id } = useParams<{ id: string }>();

  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(
    id ? Number(id) : null
  );
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    null
  );
  const [compareTriggered, setCompareTriggered] = useState(false);

  const { data: resumes, isLoading: resumesLoading } = useResumes();
  const { data: variants, isLoading: variantsLoading } =
    useVariants(selectedResumeId);
  const {
    data: comparison,
    isLoading: comparisonLoading,
    isError: comparisonError,
  } = useComparison(
    compareTriggered ? selectedResumeId : null,
    compareTriggered ? selectedVariantId : null
  );

  // Reset variant when resume changes
  useEffect(() => {
    setSelectedVariantId(null);
    setCompareTriggered(false);
  }, [selectedResumeId]);

  function handleCompare() {
    if (selectedResumeId !== null && selectedVariantId !== null) {
      setCompareTriggered(true);
    }
  }

  const canCompare =
    selectedResumeId !== null && selectedVariantId !== null;

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Variant Comparison</h1>
        <p className="mt-1 text-muted-foreground">
          Compare your base resume against a variant to see what changed
        </p>
      </div>

      {/* Controls */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            {/* Base Resume Select */}
            <div className="flex-1 space-y-1.5">
              <label className="text-sm font-medium" htmlFor="base-resume">
                Base Resume
              </label>
              <Select
                value={
                  selectedResumeId !== null
                    ? String(selectedResumeId)
                    : undefined
                }
                onValueChange={(val) => setSelectedResumeId(Number(val))}
              >
                <SelectTrigger id="base-resume" className="w-full">
                  <SelectValue
                    placeholder={
                      resumesLoading ? "Loading..." : "Select a resume"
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

            {/* Variant Select */}
            <div className="flex-1 space-y-1.5">
              <label className="text-sm font-medium" htmlFor="variant">
                Variant
              </label>
              <Select
                value={
                  selectedVariantId !== null
                    ? String(selectedVariantId)
                    : undefined
                }
                onValueChange={(val) => {
                  setSelectedVariantId(Number(val));
                  setCompareTriggered(false);
                }}
                disabled={selectedResumeId === null}
              >
                <SelectTrigger id="variant" className="w-full">
                  <SelectValue
                    placeholder={
                      variantsLoading
                        ? "Loading..."
                        : selectedResumeId === null
                          ? "Select a resume first"
                          : "Select a variant"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {variants?.map((v) => (
                    <SelectItem key={v.id} value={String(v.id)}>
                      {v.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Compare Button */}
            <Button
              onClick={handleCompare}
              disabled={!canCompare || comparisonLoading}
              className="sm:self-end"
            >
              {comparisonLoading ? "Comparing..." : "Compare"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Empty State */}
      {!compareTriggered && !comparison && (
        <div className="flex items-center justify-center rounded-lg border border-dashed py-20">
          <p className="text-muted-foreground">
            Select a resume and variant to compare
          </p>
        </div>
      )}

      {/* Error State */}
      {comparisonError && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 dark:border-red-800 dark:bg-red-950">
          <p className="text-sm text-red-700 dark:text-red-300">
            Failed to load comparison. Please try again.
          </p>
        </div>
      )}

      {/* Loading State */}
      {comparisonLoading && (
        <div className="flex items-center justify-center py-20">
          <p className="text-muted-foreground">Loading comparison...</p>
        </div>
      )}

      {/* Comparison Results */}
      {comparison && !comparisonLoading && (
        <div className="space-y-6">
          {/* Summary Diff */}
          <SummaryDiff
            baseSummary={comparison.base_summary}
            variantSummary={comparison.variant_summary}
          />

          {/* Section Order Diff */}
          <SectionOrderDiff
            baseOrder={comparison.base_section_order}
            variantOrder={comparison.variant_section_order}
          />

          {/* Skills Diff */}
          <SkillsDiff
            addedIds={comparison.added_skill_ids}
            removedIds={comparison.removed_skill_ids}
          />

          {/* Side-by-side Panels */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Base Panel */}
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Base Resume</h2>
              {comparison.changed_bullets.map((diff) => (
                <BulletCard
                  key={diff.experience_id}
                  diff={diff}
                  side="base"
                  isRemoved={comparison.removed_experience_ids.includes(
                    diff.experience_id
                  )}
                />
              ))}
              {/* Removed experiences that are not in changed_bullets */}
              {comparison.removed_experience_ids.length > 0 &&
                comparison.changed_bullets.filter((d) =>
                  comparison.removed_experience_ids.includes(d.experience_id)
                ).length === 0 && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-950">
                    <p className="text-sm text-red-700 dark:text-red-300">
                      {comparison.removed_experience_ids.length} experience(s)
                      removed in variant
                    </p>
                  </div>
                )}
            </div>

            {/* Variant Panel */}
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Variant</h2>
              {comparison.changed_bullets.map((diff) => (
                <BulletCard
                  key={diff.experience_id}
                  diff={diff}
                  side="variant"
                  isAdded={comparison.added_experience_ids.includes(
                    diff.experience_id
                  )}
                />
              ))}
              {/* Added experiences that are not in changed_bullets */}
              {comparison.added_experience_ids.length > 0 &&
                comparison.changed_bullets.filter((d) =>
                  comparison.added_experience_ids.includes(d.experience_id)
                ).length === 0 && (
                  <div className="rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950">
                    <p className="text-sm text-green-700 dark:text-green-300">
                      {comparison.added_experience_ids.length} experience(s)
                      added in variant
                    </p>
                  </div>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sub-components                                                      */
/* ------------------------------------------------------------------ */

function SummaryDiff({
  baseSummary,
  variantSummary,
}: {
  baseSummary: string | null;
  variantSummary: string | null;
}) {
  if (baseSummary === variantSummary) return null;
  if (!baseSummary && !variantSummary) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Summary</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 lg:grid-cols-2">
          <div
            className="rounded-md border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-950"
            aria-label="Base summary"
          >
            <p className="mb-1 text-xs font-medium text-red-600 dark:text-red-400">
              Base
            </p>
            <p className="text-sm">{baseSummary ?? "(none)"}</p>
          </div>
          <div
            className="rounded-md border border-green-200 bg-green-50 p-3 dark:border-green-800 dark:bg-green-950"
            aria-label="Variant summary"
          >
            <p className="mb-1 text-xs font-medium text-green-600 dark:text-green-400">
              Variant
            </p>
            <p className="text-sm">{variantSummary ?? "(none)"}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SectionOrderDiff({
  baseOrder,
  variantOrder,
}: {
  baseOrder: string[];
  variantOrder: string[];
}) {
  const orderChanged =
    JSON.stringify(baseOrder) !== JSON.stringify(variantOrder);
  if (!orderChanged) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Section Order</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Base
            </p>
            <div className="flex flex-wrap gap-1.5">
              {baseOrder.map((section, i) => (
                <Badge key={i} variant="secondary">
                  {i + 1}. {section}
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Variant
            </p>
            <div className="flex flex-wrap gap-1.5">
              {variantOrder.map((section, i) => (
                <Badge key={i} variant="secondary">
                  {i + 1}. {section}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SkillsDiff({
  addedIds,
  removedIds,
}: {
  addedIds: number[];
  removedIds: number[];
}) {
  if (addedIds.length === 0 && removedIds.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Skills Changes</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2">
          {removedIds.map((id) => (
            <Badge
              key={`removed-${id}`}
              className="border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300"
            >
              - Skill #{id}
            </Badge>
          ))}
          {addedIds.map((id) => (
            <Badge
              key={`added-${id}`}
              className="border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-300"
            >
              + Skill #{id}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function BulletCard({
  diff,
  side,
  isAdded = false,
  isRemoved = false,
}: {
  diff: BulletDiff;
  side: "base" | "variant";
  isAdded?: boolean;
  isRemoved?: boolean;
}) {
  const bullets =
    side === "base" ? diff.base_bullets : diff.variant_bullets;
  const hasChanges =
    JSON.stringify(diff.base_bullets) !==
    JSON.stringify(diff.variant_bullets);

  let cardClass = "";
  if (isAdded) {
    cardClass =
      "border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950";
  } else if (isRemoved) {
    cardClass =
      "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950";
  }

  return (
    <Card className={cardClass}>
      <CardHeader>
        <CardTitle className="text-sm">
          {diff.company}
          {isAdded && (
            <Badge className="ml-2 border-green-200 bg-green-100 text-green-700 dark:border-green-800 dark:bg-green-900 dark:text-green-300">
              Added
            </Badge>
          )}
          {isRemoved && (
            <Badge className="ml-2 border-red-200 bg-red-100 text-red-700 dark:border-red-800 dark:bg-red-900 dark:text-red-300">
              Removed
            </Badge>
          )}
        </CardTitle>
        <p className="text-xs text-muted-foreground">{diff.title}</p>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {bullets.map((bullet, i) => {
            const otherBullets =
              side === "base"
                ? diff.variant_bullets
                : diff.base_bullets;
            const isChanged =
              hasChanges &&
              (i >= otherBullets.length || bullet !== otherBullets[i]);

            let bulletClass = "rounded px-2 py-1 text-sm";
            if (isChanged && side === "base") {
              bulletClass +=
                " border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950";
            } else if (isChanged && side === "variant") {
              bulletClass +=
                " border border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950";
            }

            return (
              <li key={i} className={bulletClass}>
                {bullet}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
