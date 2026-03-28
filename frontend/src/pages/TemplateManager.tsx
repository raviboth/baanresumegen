import { useState, useRef, useCallback } from "react";
import {
  useTemplates,
  useTemplate,
  useCreateTemplate,
  useUpdateTemplate,
  useDeleteTemplate,
} from "@/hooks/useTemplates";
import type { TemplateSummary } from "@/types/template";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Plus,
  Save,
  Eye,
  Trash2,
  Upload,
  FileCode2,
  Loader2,
} from "lucide-react";

const DEFAULT_HTML = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body>
  <h1>{{ name }}</h1>
  <p>{{ summary }}</p>
</body>
</html>`;

const DEFAULT_CSS = `body {
  font-family: 'Helvetica Neue', Arial, sans-serif;
  margin: 40px;
  color: #333;
}

h1 {
  font-size: 24px;
  margin-bottom: 8px;
}`;

export default function TemplateManager() {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  // Editor state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [htmlContent, setHtmlContent] = useState("");
  const [cssContent, setCssContent] = useState("");

  const htmlFileRef = useRef<HTMLInputElement>(null);
  const cssFileRef = useRef<HTMLInputElement>(null);

  // Queries and mutations
  const { data: templates, isLoading: listLoading } = useTemplates();
  const { data: fullTemplate, isLoading: templateLoading } =
    useTemplate(selectedId);
  const createMutation = useCreateTemplate();
  const updateMutation = useUpdateTemplate();
  const deleteMutation = useDeleteTemplate();

  // Load full template data into editor when fetched
  const lastLoadedId = useRef<number | null>(null);
  if (
    fullTemplate &&
    selectedId !== null &&
    lastLoadedId.current !== selectedId
  ) {
    lastLoadedId.current = selectedId;
    setName(fullTemplate.name);
    setDescription(fullTemplate.description);
    setHtmlContent(fullTemplate.html_content);
    setCssContent(fullTemplate.css_content);
  }

  const handleSelectTemplate = useCallback(
    (template: TemplateSummary) => {
      setSelectedId(template.id);
      setIsCreating(false);
      setDeleteConfirmId(null);
      // Reset loaded marker so data will populate when fetched
      lastLoadedId.current = null;
    },
    [],
  );

  const handleNewTemplate = useCallback(() => {
    setSelectedId(null);
    setIsCreating(true);
    setDeleteConfirmId(null);
    lastLoadedId.current = null;
    setName("");
    setDescription("");
    setHtmlContent(DEFAULT_HTML);
    setCssContent(DEFAULT_CSS);
  }, []);

  const handleSave = useCallback(() => {
    const payload = {
      name: name.trim(),
      html_content: htmlContent,
      css_content: cssContent,
      description: description.trim(),
    };

    if (isCreating) {
      createMutation.mutate(payload, {
        onSuccess: (created) => {
          setIsCreating(false);
          setSelectedId(created.id);
          lastLoadedId.current = created.id;
        },
      });
    } else if (selectedId !== null) {
      updateMutation.mutate({ id: selectedId, payload });
    }
  }, [
    name,
    description,
    htmlContent,
    cssContent,
    isCreating,
    selectedId,
    createMutation,
    updateMutation,
  ]);

  const handleDelete = useCallback(
    (id: number) => {
      deleteMutation.mutate(id, {
        onSuccess: () => {
          if (selectedId === id) {
            setSelectedId(null);
            setIsCreating(false);
            setName("");
            setDescription("");
            setHtmlContent("");
            setCssContent("");
            lastLoadedId.current = null;
          }
          setDeleteConfirmId(null);
        },
      });
    },
    [deleteMutation, selectedId],
  );

  const handleFileUpload = useCallback(
    (type: "html" | "css") => (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        if (type === "html") {
          setHtmlContent(content);
        } else {
          setCssContent(content);
        }
      };
      reader.readAsText(file);

      // Reset the input so the same file can be re-uploaded
      e.target.value = "";
    },
    [],
  );

  const handlePreview = useCallback(() => {
    // Open a new window with an iframe that displays the compiled template
    const previewWindow = window.open("", "_blank");
    if (!previewWindow) return;

    const combined = htmlContent.includes("</head>")
      ? htmlContent.replace(
          "</head>",
          `<style>${cssContent}</style></head>`,
        )
      : `<style>${cssContent}</style>${htmlContent}`;

    previewWindow.document.open();
    previewWindow.document.write(combined);
    previewWindow.document.close();
  }, [htmlContent, cssContent]);

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const hasEditor = isCreating || selectedId !== null;
  const isEditorLoading = selectedId !== null && templateLoading;

  return (
    <div className="flex h-full">
      {/* Left panel - Template list */}
      <div className="flex w-[280px] shrink-0 flex-col border-r border-border">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold">Templates</h2>
          <Button size="sm" variant="outline" onClick={handleNewTemplate}>
            <Plus className="mr-1 h-3.5 w-3.5" />
            New
          </Button>
        </div>

        <ScrollArea className="flex-1">
          {listLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : templates && templates.length > 0 ? (
            <div className="flex flex-col gap-1 p-2">
              {templates.map((t) => (
                <div key={t.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => handleSelectTemplate(t)}
                    className={`w-full rounded-md px-3 py-2.5 text-left transition-colors ${
                      selectedId === t.id && !isCreating
                        ? "bg-accent text-accent-foreground"
                        : "hover:bg-muted"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <FileCode2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {t.name}
                        </p>
                        {t.description && (
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {t.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Delete button */}
                  {deleteConfirmId === t.id ? (
                    <div className="absolute right-1 top-1 flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="destructive"
                        className="h-6 px-2 text-xs"
                        onClick={() => handleDelete(t.id)}
                        disabled={deleteMutation.isPending}
                      >
                        {deleteMutation.isPending ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          "Delete"
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-xs"
                        onClick={() => setDeleteConfirmId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteConfirmId(t.id);
                      }}
                      className="absolute right-2 top-2 hidden rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive group-hover:block"
                      aria-label={`Delete template ${t.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
              No templates yet.
              <br />
              Click "New" to create one.
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Right panel - Editor */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {hasEditor ? (
          <>
            {/* Editor header */}
            <div className="flex items-center justify-between border-b border-border px-6 py-3">
              <h1 className="text-lg font-semibold">
                {isCreating ? "New Template" : "Edit Template"}
              </h1>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handlePreview}
                  disabled={!htmlContent.trim()}
                >
                  <Eye className="mr-1 h-3.5 w-3.5" />
                  Preview
                </Button>
                <Button
                  size="sm"
                  onClick={handleSave}
                  disabled={isSaving || !name.trim()}
                >
                  {isSaving ? (
                    <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="mr-1 h-3.5 w-3.5" />
                  )}
                  Save
                </Button>
              </div>
            </div>

            {isEditorLoading ? (
              <div className="flex flex-1 items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="flex flex-1 flex-col overflow-hidden">
                {/* Name and description */}
                <div className="grid gap-3 border-b border-border px-6 py-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="template-name"
                      className="mb-1.5 block text-sm font-medium"
                    >
                      Name
                    </label>
                    <Input
                      id="template-name"
                      placeholder="e.g. Modern Professional"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="template-description"
                      className="mb-1.5 block text-sm font-medium"
                    >
                      Description
                    </label>
                    <Input
                      id="template-description"
                      placeholder="Brief description of this template"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>
                </div>

                {/* Tabbed code editor */}
                <Tabs
                  defaultValue="html"
                  className="flex flex-1 flex-col overflow-hidden px-6 py-4"
                >
                  <div className="flex items-center justify-between">
                    <TabsList>
                      <TabsTrigger value="html">HTML</TabsTrigger>
                      <TabsTrigger value="css">CSS</TabsTrigger>
                    </TabsList>

                    {/* Upload buttons */}
                    <div className="flex items-center gap-2">
                      <input
                        ref={htmlFileRef}
                        type="file"
                        accept=".html,.htm"
                        className="hidden"
                        onChange={handleFileUpload("html")}
                      />
                      <input
                        ref={cssFileRef}
                        type="file"
                        accept=".css"
                        className="hidden"
                        onChange={handleFileUpload("css")}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => htmlFileRef.current?.click()}
                      >
                        <Upload className="mr-1 h-3.5 w-3.5" />
                        Upload HTML
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => cssFileRef.current?.click()}
                      >
                        <Upload className="mr-1 h-3.5 w-3.5" />
                        Upload CSS
                      </Button>
                    </div>
                  </div>

                  <TabsContent
                    value="html"
                    className="flex-1 overflow-hidden"
                  >
                    <Textarea
                      value={htmlContent}
                      onChange={(e) => setHtmlContent(e.target.value)}
                      placeholder="Paste or type your HTML template here..."
                      className="h-full min-h-0 flex-1 resize-none rounded-lg border-none bg-[#1e1e2e] p-4 font-mono text-sm text-[#cdd6f4] shadow-none placeholder:text-[#585b70] focus-visible:ring-0"
                      style={{ fieldSizing: "fixed" }}
                      spellCheck={false}
                    />
                  </TabsContent>

                  <TabsContent value="css" className="flex-1 overflow-hidden">
                    <Textarea
                      value={cssContent}
                      onChange={(e) => setCssContent(e.target.value)}
                      placeholder="Paste or type your CSS styles here..."
                      className="h-full min-h-0 flex-1 resize-none rounded-lg border-none bg-[#1e1e2e] p-4 font-mono text-sm text-[#cdd6f4] shadow-none placeholder:text-[#585b70] focus-visible:ring-0"
                      style={{ fieldSizing: "fixed" }}
                      spellCheck={false}
                    />
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </>
        ) : (
          /* Empty state */
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
            <FileCode2 className="h-12 w-12 opacity-30" />
            <p className="text-sm">
              Select a template from the left or create a new one.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
