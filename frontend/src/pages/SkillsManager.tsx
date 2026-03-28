import { useState, useMemo, useEffect, useRef } from "react";
import {
  Plus,
  Search,
  X,
  Loader2,
  Pencil,
  Trash2,
  GripVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  useSkillPool,
  useCreatePoolSkill,
  useDeletePoolSkill,
  useSkillCategories,
  useCreateSkillCategory,
  useUpdateSkillCategory,
  useDeleteSkillCategory,
} from "@/hooks/useSkills";
import type { SkillCategory, PoolSkill } from "@/types/skill";

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function SkillsManager() {
  const {
    data: categories = [],
    isLoading: catsLoading,
    isError: catsError,
  } = useSkillCategories();
  const { data: poolSkills = [], isLoading: poolLoading } = useSkillPool();
  const deleteCategory = useDeleteSkillCategory();
  const deletePoolSkill = useDeletePoolSkill();
  const createPoolSkill = useCreatePoolSkill();

  // Pool search + add
  const [poolSearch, setPoolSearch] = useState("");
  const [newPoolSkillName, setNewPoolSkillName] = useState("");

  // Delete confirmation state
  const [deleteSkillId, setDeleteSkillId] = useState<number | null>(null);
  const deleteSkillName = poolSkills.find((s) => s.id === deleteSkillId)?.name ?? "";

  // Category modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<SkillCategory | null>(
    null,
  );

  const poolById = useMemo(
    () => new Map(poolSkills.map((s) => [s.id, s])),
    [poolSkills],
  );

  const filteredPool = useMemo(() => {
    if (!poolSearch.trim()) return poolSkills;
    const q = poolSearch.toLowerCase();
    return poolSkills.filter((s) => s.name.toLowerCase().includes(q));
  }, [poolSkills, poolSearch]);

  function openCreateModal() {
    setEditingCategory(null);
    setModalOpen(true);
  }

  function openEditModal(cat: SkillCategory) {
    setEditingCategory(cat);
    setModalOpen(true);
  }

  function handleAddPoolSkill() {
    const name = newPoolSkillName.trim();
    if (!name) return;
    createPoolSkill.mutate(
      { name },
      { onSuccess: () => setNewPoolSkillName("") },
    );
  }

  const isLoading = catsLoading || poolLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-16">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading skills...</span>
      </div>
    );
  }

  if (catsError) {
    return (
      <div className="p-8">
        <h1 className="text-3xl font-bold">Skills</h1>
        <p className="mt-4 text-red-600">
          Failed to load skills. Please try again later.
        </p>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Skills</h1>
          <p className="mt-1 text-muted-foreground">
            Manage skill categories and the global skill pool
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus />
          New Category
        </Button>
      </div>

      {/* ================================================================ */}
      {/* Categories Table */}
      {/* ================================================================ */}
      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">Skill Categories</h2>

        {categories.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-12 text-center">
            <Plus className="mb-2 size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              No categories yet. Create one to organize your skills.
            </p>
            <Button className="mt-3" size="sm" onClick={openCreateModal}>
              <Plus className="size-4" />
              Create Category
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-2 text-left font-medium">
                    Display Title
                  </th>
                  <th className="px-4 py-2 text-left font-medium">Name</th>
                  <th className="px-4 py-2 text-left font-medium">Skills</th>
                  <th className="px-4 py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => {
                  const skillNames = (cat.skill_ids ?? [])
                    .map((id) => poolById.get(id)?.name)
                    .filter(Boolean);
                  return (
                    <tr
                      key={cat.id}
                      className="border-b border-border last:border-b-0 hover:bg-accent/30"
                    >
                      <td className="px-4 py-2 font-medium">
                        {cat.display_title}
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">
                        {cat.name}
                      </td>
                      <td className="max-w-xs truncate px-4 py-2 text-muted-foreground">
                        {skillNames.join(", ") || "--"}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <div className="inline-flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openEditModal(cat)}
                            aria-label={`Edit ${cat.display_title}`}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => deleteCategory.mutate(cat.id)}
                            disabled={deleteCategory.isPending}
                            aria-label={`Delete ${cat.display_title}`}
                          >
                            <Trash2 className="size-3.5 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ================================================================ */}
      {/* Skill Pool */}
      {/* ================================================================ */}
      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">Skill Pool</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          All available skills. Add new ones or remove unused skills.
        </p>

        {/* Add + Search */}
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex flex-1 gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search pool..."
                value={poolSearch}
                onChange={(e) => setPoolSearch(e.target.value)}
                className="pl-9"
                aria-label="Search skill pool"
              />
              {poolSearch && (
                <button
                  onClick={() => setPoolSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="New skill name..."
              value={newPoolSkillName}
              onChange={(e) => setNewPoolSkillName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAddPoolSkill();
              }}
              className="w-48"
            />
            <Button
              size="sm"
              onClick={handleAddPoolSkill}
              disabled={
                !newPoolSkillName.trim() || createPoolSkill.isPending
              }
            >
              {createPoolSkill.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Plus className="size-4" />
              )}
              Add
            </Button>
          </div>
        </div>

        {/* Pool chips */}
        <div className="flex flex-wrap gap-2">
          {filteredPool.map((skill) => (
            <span
              key={skill.id}
              className="group inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm text-foreground transition-colors hover:bg-muted/80"
            >
              {skill.name}
              <button
                onClick={() => setDeleteSkillId(skill.id)}
                className="ml-0.5 inline-flex items-center justify-center rounded-full p-0.5 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus:opacity-100"
                aria-label={`Remove ${skill.name}`}
                disabled={deletePoolSkill.isPending}
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
          {filteredPool.length === 0 && poolSearch.trim() && (
            <p className="py-4 text-sm text-muted-foreground">
              No skills matching &ldquo;{poolSearch}&rdquo;
            </p>
          )}
        </div>
      </section>

      {/* ================================================================ */}
      {/* Delete Skill Confirmation */}
      {/* ================================================================ */}
      <Dialog
        open={deleteSkillId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteSkillId(null);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Remove Skill</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove <strong>{deleteSkillName}</strong>{" "}
              from the skill pool? This may affect categories that use it.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteSkillId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteSkillId !== null) {
                  deletePoolSkill.mutate(deleteSkillId, {
                    onSuccess: () => setDeleteSkillId(null),
                  });
                }
              }}
              disabled={deletePoolSkill.isPending}
            >
              {deletePoolSkill.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================================================================ */}
      {/* Category Modal */}
      {/* ================================================================ */}
      <CategoryModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        editing={editingCategory}
        poolSkills={poolSkills}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Category Create / Edit Modal
// ---------------------------------------------------------------------------

function CategoryModal({
  open,
  onOpenChange,
  editing,
  poolSkills,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: SkillCategory | null;
  poolSkills: PoolSkill[];
}) {
  const [name, setName] = useState("");
  const [displayTitle, setDisplayTitle] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [search, setSearch] = useState("");

  const createCategory = useCreateSkillCategory();
  const updateCategory = useUpdateSkillCategory();

  // Reset form when modal opens
  const prevOpenRef = useRef(false);
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      if (editing) {
        setName(editing.name);
        setDisplayTitle(editing.display_title);
        setSelectedIds(editing.skill_ids ?? []);
      } else {
        setName("");
        setDisplayTitle("");
        setSelectedIds([]);
      }
      setSearch("");
    }
    prevOpenRef.current = open;
  }, [open, editing]);

  const poolById = useMemo(
    () => new Map(poolSkills.map((s) => [s.id, s])),
    [poolSkills],
  );

  const filteredPool = useMemo(() => {
    if (!search.trim()) return poolSkills;
    const q = search.toLowerCase();
    return poolSkills.filter((s) => s.name.toLowerCase().includes(q));
  }, [poolSkills, search]);

  function toggleSkill(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function removeSkill(id: number) {
    setSelectedIds((prev) => prev.filter((x) => x !== id));
  }

  // Drag state for reordering selected skills
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  function handleReorderDrop(toIdx: number) {
    if (dragIdx === null || dragIdx === toIdx) {
      setDragIdx(null);
      setDragOverIdx(null);
      return;
    }
    setSelectedIds((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    setDragIdx(null);
    setDragOverIdx(null);
  }

  function handleSubmit() {
    const payload = {
      name: name.trim(),
      display_title: displayTitle.trim(),
      skill_ids: selectedIds,
    };
    if (!payload.name || !payload.display_title) return;

    if (editing) {
      updateCategory.mutate(
        { id: editing.id, data: payload },
        { onSuccess: () => onOpenChange(false) },
      );
    } else {
      createCategory.mutate(payload, {
        onSuccess: () => onOpenChange(false),
      });
    }
  }

  const isPending = createCategory.isPending || updateCategory.isPending;
  const canSubmit = name.trim().length > 0 && displayTitle.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit Category" : "New Category"}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? "Update the category details and skill selection."
              : "Create a new skill category for your resume."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          {/* Name */}
          <div className="grid gap-1.5">
            <label htmlFor="cat-name" className="text-sm font-medium">
              Name <span className="text-muted-foreground">(identifier)</span>
            </label>
            <Input
              id="cat-name"
              placeholder="e.g. languages_frameworks"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>

          {/* Display Title */}
          <div className="grid gap-1.5">
            <label htmlFor="cat-title" className="text-sm font-medium">
              Display Title{" "}
              <span className="text-muted-foreground">(shown on resume)</span>
            </label>
            <Input
              id="cat-title"
              placeholder="e.g. Languages & Frameworks"
              value={displayTitle}
              onChange={(e) => setDisplayTitle(e.target.value)}
            />
          </div>

          {/* Selected skills as draggable chips */}
          {selectedIds.length > 0 && (
            <div className="grid gap-1.5">
              <label className="text-sm font-medium">
                Selected Skills ({selectedIds.length})
              </label>
              <div className="flex flex-wrap gap-1.5">
                {selectedIds.map((id, idx) => {
                  const skill = poolById.get(id);
                  if (!skill) return null;
                  return (
                    <span
                      key={id}
                      draggable
                      onDragStart={() => setDragIdx(idx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverIdx(idx);
                      }}
                      onDragLeave={() => setDragOverIdx(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleReorderDrop(idx);
                      }}
                      onDragEnd={() => {
                        setDragIdx(null);
                        setDragOverIdx(null);
                      }}
                      className={`inline-flex cursor-grab items-center gap-1 rounded-full border border-border px-2.5 py-0.5 text-xs font-medium transition-colors active:cursor-grabbing ${
                        dragIdx === idx
                          ? "opacity-50"
                          : dragOverIdx === idx
                            ? "border-blue-400 bg-blue-50 dark:bg-blue-950/30"
                            : "bg-primary/10"
                      }`}
                    >
                      <GripVertical className="size-3 text-muted-foreground" />
                      {skill.name}
                      <button
                        onClick={() => removeSkill(id)}
                        className="ml-0.5 rounded-full p-0.5 hover:text-destructive"
                        aria-label={`Remove ${skill.name}`}
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Skill search + checkbox list */}
          <div className="grid gap-1.5">
            <label htmlFor="skill-search" className="text-sm font-medium">
              Add Skills
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="skill-search"
                placeholder="Search skills..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
            <div className="max-h-48 overflow-y-auto rounded-md border border-border p-1">
              {filteredPool.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  {search.trim()
                    ? `No skills matching "${search}"`
                    : "No skills in pool"}
                </p>
              ) : (
                filteredPool.map((skill) => (
                  <label
                    key={skill.id}
                    className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 hover:bg-accent/50"
                  >
                    <Checkbox
                      checked={selectedIds.includes(skill.id)}
                      onCheckedChange={() => toggleSkill(skill.id)}
                    />
                    <span className="text-sm">{skill.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit || isPending}>
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving...
              </>
            ) : editing ? (
              "Update"
            ) : (
              "Create"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
