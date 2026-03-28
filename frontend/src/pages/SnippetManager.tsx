import { useState, useMemo, useCallback } from "react";
import {
  Plus,
  Search,
  Copy,
  Save,
  Trash2,
  Pencil,
  X,
  Check,
  ChevronsUpDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { TagInput } from "@/components/ui/tag-input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import {
  useSnippets,
  useCreateSnippet,
  useUpdateSnippet,
  useDeleteSnippet,
  useSnippetCategories,
  useCreateSnippetCategory,
  useUpdateSnippetCategory,
  useDeleteSnippetCategory,
} from "@/hooks/useSnippets";
import { useExperiences } from "@/hooks/useExperiences";
import { useSkillPool } from "@/hooks/useSkills";
import type { Snippet, SnippetCategory } from "@/types/snippet";
import type { Experience } from "@/types/experience";
import type { PoolSkill } from "@/types/skill";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const TAG_COLORS = [
  "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
  "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
  "bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-300",
] as const;

function tagColor(tag: string): string {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  }
  return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  return trimmed.split(/\s+/).length;
}

// ---------------------------------------------------------------------------
// Empty form helper
// ---------------------------------------------------------------------------

interface SnippetForm {
  title: string;
  content: string;
  category_id: number | null;
  tags: string[];
  linked_experience_ids: number[];
  linked_skill_ids: number[];
}

function emptyForm(): SnippetForm {
  return {
    title: "",
    content: "",
    category_id: null,
    tags: [],
    linked_experience_ids: [],
    linked_skill_ids: [],
  };
}

function snippetToForm(s: Snippet): SnippetForm {
  return {
    title: s.title,
    content: s.content,
    category_id: s.category_id,
    tags: [...(s.tags ?? [])],
    linked_experience_ids: [...(s.linked_experience_ids ?? [])],
    linked_skill_ids: [...(s.linked_skill_ids ?? [])],
  };
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function CategoryPillBar({
  categories,
  activeCategoryId,
  onSelect,
  onEdit,
  onDelete,
}: {
  categories: SnippetCategory[];
  activeCategoryId: number | null;
  onSelect: (id: number | null) => void;
  onEdit: (cat: SnippetCategory) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <button
        type="button"
        onClick={() => onSelect(null)}
        className={cn(
          "rounded-full px-3 py-1 text-xs font-medium transition-colors",
          activeCategoryId === null
            ? "bg-blue-600 text-white"
            : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
        )}
      >
        All
      </button>
      {categories.map((cat) => (
        <CategoryPill
          key={cat.id}
          category={cat}
          isActive={activeCategoryId === cat.id}
          onSelect={() => onSelect(cat.id)}
          onEdit={() => onEdit(cat)}
          onDelete={() => onDelete(cat.id)}
        />
      ))}
    </div>
  );
}

function CategoryPill({
  category,
  isActive,
  onSelect,
  onEdit,
  onDelete,
}: {
  category: SnippetCategory;
  isActive: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(e) => {
            // Left click selects, right-click or long-press opens popover
            if (!open) {
              onSelect();
            }
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            setOpen(true);
          }}
          className={cn(
            "rounded-full px-3 py-1 text-xs font-medium transition-colors",
            isActive
              ? "bg-blue-600 text-white"
              : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
          )}
        >
          {category.name}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-40 p-1" align="start">
        <button
          type="button"
          className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent"
          onClick={() => {
            setOpen(false);
            onEdit();
          }}
        >
          <Pencil className="size-3.5" />
          Edit
        </button>
        <button
          type="button"
          className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-destructive hover:bg-accent"
          onClick={() => {
            setOpen(false);
            onDelete();
          }}
        >
          <Trash2 className="size-3.5" />
          Delete
        </button>
      </PopoverContent>
    </Popover>
  );
}

function SnippetCard({
  snippet,
  isSelected,
  onSelect,
  categories,
}: {
  snippet: Snippet;
  isSelected: boolean;
  onSelect: () => void;
  categories: SnippetCategory[];
}) {
  const categoryName = categories.find(
    (c) => c.id === snippet.category_id
  )?.name;

  const tags = snippet.tags ?? [];

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "w-full rounded-lg border border-border p-3 text-left transition-colors hover:bg-accent/50",
        isSelected
          ? "border-l-4 border-l-blue-500 border-t-border border-r-border border-b-border bg-accent/30"
          : "border-border"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-medium leading-tight line-clamp-1">
          {snippet.title || "Untitled"}
        </h3>
        {categoryName && (
          <span className="shrink-0 text-[10px] text-muted-foreground">
            {categoryName}
          </span>
        )}
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground line-clamp-2">
        {snippet.content || "No content"}
      </p>
      {tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                tagColor(tag)
              )}
            >
              {tag}
            </span>
          ))}
          {tags.length > 4 && (
            <span className="text-[10px] text-muted-foreground">
              +{tags.length - 4}
            </span>
          )}
        </div>
      )}
    </button>
  );
}

function LinkedSearchCombobox<T extends { id: number }>({
  items,
  selectedIds,
  onAdd,
  getLabel,
  getSubLabel,
  placeholder,
}: {
  items: T[];
  selectedIds: number[];
  onAdd: (id: number) => void;
  getLabel: (item: T) => string;
  getSubLabel?: (item: T) => string;
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);

  const available = items.filter((item) => !selectedIds.includes(item.id));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between text-muted-foreground"
        >
          {placeholder}
          <ChevronsUpDown className="ml-2 size-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput placeholder={`Search...`} />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup>
              {available.map((item) => (
                <CommandItem
                  key={item.id}
                  value={getLabel(item)}
                  onSelect={() => {
                    onAdd(item.id);
                    setOpen(false);
                  }}
                >
                  <div>
                    <div className="text-sm">{getLabel(item)}</div>
                    {getSubLabel && (
                      <div className="text-xs text-muted-foreground">
                        {getSubLabel(item)}
                      </div>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function LinkedExperienceCard({
  experience,
  onRemove,
}: {
  experience: Experience;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2">
      <div className="min-w-0">
        <div className="text-sm font-medium truncate">{experience.company}</div>
        <div className="text-xs text-muted-foreground truncate">
          {experience.title}
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={onRemove}
        aria-label={`Remove ${experience.company}`}
      >
        <X className="size-3" />
      </Button>
    </div>
  );
}

function LinkedSkillBadge({
  skill,
  onRemove,
}: {
  skill: PoolSkill;
  onRemove: () => void;
}) {
  return (
    <Badge variant="secondary" className="gap-1 pr-1">
      {skill.name}
      <button
        type="button"
        onClick={onRemove}
        className="ml-0.5 rounded-full p-0.5 hover:bg-muted-foreground/20"
        aria-label={`Remove ${skill.name}`}
      >
        <X className="size-3" />
      </button>
    </Badge>
  );
}

function CategorySelector({
  categories,
  value,
  onChange,
  onCreateCategory,
}: {
  categories: SnippetCategory[];
  value: number | null;
  onChange: (id: number | null) => void;
  onCreateCategory: () => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = categories.find((c) => c.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
        >
          {selected ? selected.name : "No category"}
          <ChevronsUpDown className="ml-2 size-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search categories..." />
          <CommandList>
            <CommandEmpty>No categories found.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="__none__"
                onSelect={() => {
                  onChange(null);
                  setOpen(false);
                }}
              >
                <Check
                  className={cn(
                    "mr-2 size-3.5",
                    value === null ? "opacity-100" : "opacity-0"
                  )}
                />
                No category
              </CommandItem>
              {categories.map((cat) => (
                <CommandItem
                  key={cat.id}
                  value={cat.name}
                  onSelect={() => {
                    onChange(cat.id);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 size-3.5",
                      value === cat.id ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {cat.name}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup>
              <CommandItem
                value="__create__"
                onSelect={() => {
                  setOpen(false);
                  onCreateCategory();
                }}
                className="text-blue-600"
              >
                <Plus className="mr-2 size-3.5" />
                Create Category
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function EditCategoryPopover({
  category,
  open,
  onOpenChange,
  onSave,
}: {
  category: SnippetCategory | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (name: string, description: string) => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(
    category?.description ?? ""
  );

  // Reset when category changes
  const categoryId = category?.id ?? null;
  const [lastId, setLastId] = useState(categoryId);
  if (categoryId !== lastId) {
    setLastId(categoryId);
    setName(category?.name ?? "");
    setDescription(category?.description ?? "");
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-sm rounded-lg border border-border bg-popover p-4 shadow-lg">
        <h3 className="text-sm font-semibold mb-3">
          {category ? "Edit Category" : "New Category"}
        </h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground">
              Name
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Category name"
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">
              Description
            </label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
              className="mt-1"
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={() => {
              if (name.trim()) {
                onSave(name.trim(), description.trim());
                onOpenChange(false);
              }
            }}
            disabled={!name.trim()}
          >
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function SnippetManager() {
  // Filter state
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Selection state
  const [selectedSnippetId, setSelectedSnippetId] = useState<number | null>(
    null
  );
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState<SnippetForm>(emptyForm());
  const [copyFeedback, setCopyFeedback] = useState(false);

  // Category editing state
  const [editingCategory, setEditingCategory] =
    useState<SnippetCategory | null>(null);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [isNewCategory, setIsNewCategory] = useState(false);

  // Data fetching
  const {
    data: snippets = [],
    isLoading: snippetsLoading,
  } = useSnippets(
    activeCategoryId !== null ? activeCategoryId : undefined
  );
  const { data: categories = [] } = useSnippetCategories();
  const { data: experiences = [] } = useExperiences();
  const { data: skills = [] } = useSkillPool();

  // Mutations
  const createSnippet = useCreateSnippet();
  const updateSnippet = useUpdateSnippet();
  const deleteSnippet = useDeleteSnippet();
  const createCategory = useCreateSnippetCategory();
  const updateCategory = useUpdateSnippetCategory();
  const deleteCategory = useDeleteSnippetCategory();

  // Filtered snippets
  const filteredSnippets = useMemo(() => {
    if (!searchQuery.trim()) return snippets;
    const q = searchQuery.toLowerCase();
    return snippets.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.content.toLowerCase().includes(q) ||
        (s.tags ?? []).some((t) => t.toLowerCase().includes(q))
    );
  }, [snippets, searchQuery]);

  // Derived
  const selectedSnippet = snippets.find((s) => s.id === selectedSnippetId);
  const wordCount = countWords(form.content);

  const linkedExperiences = experiences.filter((e) =>
    form.linked_experience_ids.includes(e.id)
  );
  const linkedSkills = skills.filter((s) =>
    form.linked_skill_ids.includes(s.id)
  );

  // Handlers
  const handleSelectSnippet = useCallback(
    (snippet: Snippet) => {
      setSelectedSnippetId(snippet.id);
      setIsCreating(false);
      setForm(snippetToForm(snippet));
    },
    []
  );

  const handleNewSnippet = useCallback(() => {
    setSelectedSnippetId(null);
    setIsCreating(true);
    setForm(emptyForm());
  }, []);

  const handleSave = useCallback(() => {
    if (isCreating) {
      createSnippet.mutate(
        {
          title: form.title,
          content: form.content,
          category_id: form.category_id,
          tags: form.tags,
          linked_experience_ids: form.linked_experience_ids,
          linked_skill_ids: form.linked_skill_ids,
        },
        {
          onSuccess: (newSnippet) => {
            setSelectedSnippetId(newSnippet.id);
            setIsCreating(false);
            setForm(snippetToForm(newSnippet));
          },
        }
      );
    } else if (selectedSnippetId !== null) {
      updateSnippet.mutate({
        id: selectedSnippetId,
        title: form.title,
        content: form.content,
        category_id: form.category_id,
        tags: form.tags,
        linked_experience_ids: form.linked_experience_ids,
        linked_skill_ids: form.linked_skill_ids,
      });
    }
  }, [isCreating, selectedSnippetId, form, createSnippet, updateSnippet]);

  const handleDelete = useCallback(() => {
    if (selectedSnippetId === null) return;
    deleteSnippet.mutate(selectedSnippetId, {
      onSuccess: () => {
        setSelectedSnippetId(null);
        setIsCreating(false);
        setForm(emptyForm());
      },
    });
  }, [selectedSnippetId, deleteSnippet]);

  const handleCopyContent = useCallback(async () => {
    await navigator.clipboard.writeText(form.content);
    setCopyFeedback(true);
    setTimeout(() => setCopyFeedback(false), 1500);
  }, [form.content]);

  const handleCategorySave = useCallback(
    (name: string, description: string) => {
      if (isNewCategory) {
        createCategory.mutate({ name, description });
      } else if (editingCategory) {
        updateCategory.mutate({
          id: editingCategory.id,
          name,
          description,
        });
      }
      setEditingCategory(null);
      setIsNewCategory(false);
    },
    [isNewCategory, editingCategory, createCategory, updateCategory]
  );

  const handleCategoryDelete = useCallback(
    (id: number) => {
      deleteCategory.mutate(id);
      if (activeCategoryId === id) {
        setActiveCategoryId(null);
      }
    },
    [activeCategoryId, deleteCategory]
  );

  const updateForm = useCallback(
    <K extends keyof SnippetForm>(key: K, value: SnippetForm[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // Is anything selected or being created?
  const hasEditor = isCreating || selectedSnippet !== undefined;
  const isSaving = createSnippet.isPending || updateSnippet.isPending;

  return (
    <div className="flex h-full flex-col">
      {/* Page header */}
      <div className="shrink-0 border-b border-border px-6 py-4">
        <h1 className="text-2xl font-bold">Snippet Manager</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage reusable content snippets for your resumes
        </p>
      </div>

      {/* Two-panel layout */}
      <div className="flex min-h-0 flex-1">
        {/* Left panel - snippet list */}
        <div className="flex w-[340px] shrink-0 flex-col border-r border-border">
          {/* Category pills */}
          <div className="shrink-0 border-b border-border px-4 py-3">
            <CategoryPillBar
              categories={categories}
              activeCategoryId={activeCategoryId}
              onSelect={setActiveCategoryId}
              onEdit={(cat) => {
                setEditingCategory(cat);
                setIsNewCategory(false);
                setCategoryDialogOpen(true);
              }}
              onDelete={handleCategoryDelete}
            />
          </div>

          {/* Search */}
          <div className="shrink-0 px-4 py-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search snippets..."
                className="pl-8"
              />
            </div>
          </div>

          {/* Snippet list */}
          <ScrollArea className="flex-1">
            <div className="space-y-1.5 px-4 pb-4">
              {snippetsLoading ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Loading...
                </p>
              ) : filteredSnippets.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No snippets found
                </p>
              ) : (
                filteredSnippets.map((snippet) => (
                  <SnippetCard
                    key={snippet.id}
                    snippet={snippet}
                    isSelected={selectedSnippetId === snippet.id}
                    onSelect={() => handleSelectSnippet(snippet)}
                    categories={categories}
                  />
                ))
              )}
            </div>
          </ScrollArea>

          {/* New snippet button */}
          <div className="shrink-0 border-t border-border p-4">
            <Button onClick={handleNewSnippet} className="w-full" size="sm">
              <Plus className="size-4" />
              New Snippet
            </Button>
          </div>
        </div>

        {/* Right panel - editor */}
        <div className="flex min-w-0 flex-1 flex-col">
          {hasEditor ? (
            <>
              {/* Editor header */}
              <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-3">
                <h2 className="text-lg font-semibold">
                  {isCreating ? "New Snippet" : "Edit Snippet"}
                </h2>
                <div className="flex items-center gap-2">
                  {!isCreating && selectedSnippetId !== null && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleDelete}
                      disabled={deleteSnippet.isPending}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                      Delete
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyContent}
                    disabled={!form.content}
                  >
                    {copyFeedback ? (
                      <>
                        <Check className="size-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" />
                        Copy
                      </>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSave}
                    disabled={isSaving || !form.title.trim()}
                  >
                    <Save className="size-3.5" />
                    {isSaving ? "Saving..." : "Save"}
                  </Button>
                </div>
              </div>

              {/* Editor body */}
              <ScrollArea className="flex-1">
                <div className="space-y-6 px-6 py-5">
                  {/* Title */}
                  <div>
                    <label className="text-sm font-medium">Title</label>
                    <Input
                      value={form.title}
                      onChange={(e) => updateForm("title", e.target.value)}
                      placeholder="Snippet title"
                      className="mt-1.5"
                    />
                  </div>

                  {/* Category */}
                  <div>
                    <label className="text-sm font-medium">Category</label>
                    <div className="mt-1.5">
                      <CategorySelector
                        categories={categories}
                        value={form.category_id}
                        onChange={(id) => updateForm("category_id", id)}
                        onCreateCategory={() => {
                          setEditingCategory(null);
                          setIsNewCategory(true);
                          setCategoryDialogOpen(true);
                        }}
                      />
                    </div>
                  </div>

                  {/* Tags */}
                  <div>
                    <label className="text-sm font-medium">Tags</label>
                    <div className="mt-1.5">
                      <TagInput
                        value={form.tags}
                        onChange={(tags) => updateForm("tags", tags)}
                        placeholder="Add tags and press Enter..."
                      />
                    </div>
                    {form.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {form.tags.map((tag) => (
                          <span
                            key={tag}
                            className={cn(
                              "rounded-full px-2 py-0.5 text-xs font-medium",
                              tagColor(tag)
                            )}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div>
                    <label className="text-sm font-medium">Content</label>
                    <Textarea
                      value={form.content}
                      onChange={(e) => updateForm("content", e.target.value)}
                      placeholder="Write your snippet content..."
                      className="mt-1.5 min-h-[200px]"
                      rows={8}
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      {wordCount} words
                    </p>
                  </div>

                  {/* Linked Experiences */}
                  <div>
                    <label className="text-sm font-medium">
                      Linked Experiences
                    </label>
                    <div className="mt-1.5">
                      <LinkedSearchCombobox
                        items={experiences}
                        selectedIds={form.linked_experience_ids}
                        onAdd={(id) =>
                          updateForm("linked_experience_ids", [
                            ...form.linked_experience_ids,
                            id,
                          ])
                        }
                        getLabel={(e) => e.company}
                        getSubLabel={(e) => e.title}
                        placeholder="Add experience..."
                      />
                    </div>
                    {linkedExperiences.length > 0 && (
                      <div className="mt-2 space-y-1.5">
                        {linkedExperiences.map((exp) => (
                          <LinkedExperienceCard
                            key={exp.id}
                            experience={exp}
                            onRemove={() =>
                              updateForm(
                                "linked_experience_ids",
                                form.linked_experience_ids.filter(
                                  (id) => id !== exp.id
                                )
                              )
                            }
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Linked Skills */}
                  <div>
                    <label className="text-sm font-medium">
                      Linked Skills
                    </label>
                    <div className="mt-1.5">
                      <LinkedSearchCombobox
                        items={skills}
                        selectedIds={form.linked_skill_ids}
                        onAdd={(id) =>
                          updateForm("linked_skill_ids", [
                            ...form.linked_skill_ids,
                            id,
                          ])
                        }
                        getLabel={(s) => s.name}
                        placeholder="Add skill..."
                      />
                    </div>
                    {linkedSkills.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {linkedSkills.map((skill) => (
                          <LinkedSkillBadge
                            key={skill.id}
                            skill={skill}
                            onRemove={() =>
                              updateForm(
                                "linked_skill_ids",
                                form.linked_skill_ids.filter(
                                  (id) => id !== skill.id
                                )
                              )
                            }
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </ScrollArea>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center">
              <div className="text-center">
                <p className="text-sm text-muted-foreground">
                  Select a snippet to edit or create a new one
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={handleNewSnippet}
                >
                  <Plus className="size-4" />
                  New Snippet
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Category edit/create dialog */}
      <EditCategoryPopover
        category={isNewCategory ? null : editingCategory}
        open={categoryDialogOpen}
        onOpenChange={setCategoryDialogOpen}
        onSave={handleCategorySave}
      />
    </div>
  );
}
