import { useCallback, useEffect, useRef, useState } from "react";
import {
  Plus,
  Trash2,
  Copy,
  Eye,
  EyeOff,
  Download,
  Upload,
  Sun,
  Moon,
  Monitor,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";

import { useProfiles, profileDisplayName, type Profile } from "@/hooks/useProfiles";
import {
  useCreateProfile,
  useUpdateProfile,
  useDeleteProfile,
  useDuplicateProfile,
  type ProfileLink,
  type ProfileLanguage,
  type CreateProfilePayload,
} from "@/hooks/useProfilesCrud";
import {
  useAppSettings,
  useUpdateSettings,
  useVerifyLlm,
  useDataExport,
  useDataImport,
} from "@/hooks/useSettings";
import { useTemplates } from "@/hooks/useTemplates";
import { useTheme } from "@/components/ThemeProvider";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const CITIZENSHIP_OPTIONS = [
  "US Citizen",
  "US Permanent Resident",
  "Green Card Holder",
  "EAD/OPT",
  "H-1B",
  "Require Sponsorship",
] as const;

const FLUENCY_OPTIONS = [
  "Native",
  "Fluent",
  "Proficient",
  "Conversational",
  "Basic",
] as const;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function emptyProfile(): CreateProfilePayload {
  return {
    first_name: "New",
    last_name: "Profile",
    email: "",
    phone: "",
    links: [],
    citizenship_status: "",
    location_city: "",
    location_state: "",
    languages: [],
    custom_header_text: "",
  };
}

interface ProfileFormState {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  links: ProfileLink[];
  citizenship_status: string;
  location_city: string;
  location_state: string;
  languages: ProfileLanguage[];
  custom_header_text: string;
}

// ---------------------------------------------------------------------------
// Section 1: Profiles
// ---------------------------------------------------------------------------

function ProfileSection() {
  const { data: profiles = [], isLoading: profilesLoading } = useProfiles();
  const [activeProfileId, setActiveProfileId] = useState<number | null>(null);

  // Select first profile when data loads
  const resolvedId =
    activeProfileId ?? (profiles.length > 0 ? profiles[0].id : null);

  const profile = profiles.find((p) => p.id === resolvedId) ?? null;
  const createProfile = useCreateProfile();
  const updateProfile = useUpdateProfile();
  const deleteProfile = useDeleteProfile();
  const duplicateProfile = useDuplicateProfile();

  // Local form state, synced from fetched profile
  const [form, setForm] = useState<ProfileFormState | null>(null);

  // Sync form from fetched profile when switching profiles
  const prevProfileId = useRef<number | null>(null);
  useEffect(() => {
    if (profile && profile.id !== prevProfileId.current) {
      setForm({
        first_name: profile.first_name ?? "",
        last_name: profile.last_name ?? "",
        email: profile.email ?? "",
        phone: profile.phone ?? "",
        links: (profile.links ?? []) as ProfileLink[],
        citizenship_status: profile.citizenship_status ?? "",
        location_city: profile.location_city ?? "",
        location_state: profile.location_state ?? "",
        languages: (profile.languages ?? []) as ProfileLanguage[],
        custom_header_text: profile.custom_header_text ?? "",
      });
      prevProfileId.current = profile.id;
    }
  }, [profile]);

  const handleAddProfile = useCallback(() => {
    createProfile.mutate(emptyProfile(), {
      onSuccess: (created) => {
        setActiveProfileId(created.id);
        prevProfileId.current = null;
        toast.success("Profile created");
      },
      onError: () => toast.error("Failed to create profile"),
    });
  }, [createProfile]);

  const handleSave = useCallback(() => {
    if (!resolvedId || !form) return;
    updateProfile.mutate(
      { id: resolvedId, payload: form },
      {
        onSuccess: () => {
          toast.success("Profile saved");
        },
        onError: () => toast.error("Failed to save profile"),
      }
    );
  }, [resolvedId, form, updateProfile]);

  const handleDuplicate = useCallback(() => {
    if (!resolvedId) return;
    duplicateProfile.mutate(resolvedId, {
      onSuccess: (dup) => {
        setActiveProfileId(dup.id);
        prevProfileId.current = null;
        toast.success("Profile duplicated");
      },
      onError: () => toast.error("Failed to duplicate profile"),
    });
  }, [resolvedId, duplicateProfile]);

  const handleDelete = useCallback(() => {
    if (!resolvedId) return;
    if (!window.confirm("Delete this profile? This cannot be undone.")) return;
    deleteProfile.mutate(resolvedId, {
      onSuccess: () => {
        setActiveProfileId(null);
        prevProfileId.current = null;
        toast.success("Profile deleted");
      },
      onError: () => toast.error("Failed to delete profile"),
    });
  }, [resolvedId, deleteProfile]);

  // Field updaters
  const setField = <K extends keyof typeof form>(
    key: K,
    value: NonNullable<typeof form>[K]
  ) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const updateLink = (idx: number, field: keyof ProfileLink, value: string) => {
    if (!form) return;
    const next = [...form.links];
    next[idx] = { ...next[idx], [field]: value };
    setField("links", next);
  };

  const removeLink = (idx: number) => {
    if (!form) return;
    setField(
      "links",
      form.links.filter((_, i) => i !== idx)
    );
  };

  const addLink = () => {
    if (!form) return;
    setField("links", [...form.links, { label: "", url: "" }]);
  };

  const updateLanguage = (
    idx: number,
    field: keyof ProfileLanguage,
    value: string
  ) => {
    if (!form) return;
    const next = [...form.languages];
    next[idx] = { ...next[idx], [field]: value } as ProfileLanguage;
    setField("languages", next);
  };

  const removeLanguage = (idx: number) => {
    if (!form) return;
    setField(
      "languages",
      form.languages.filter((_, i) => i !== idx)
    );
  };

  const addLanguage = () => {
    if (!form) return;
    setField("languages", [
      ...form.languages,
      { language: "", fluency: "Fluent" as const },
    ]);
  };

  if (profilesLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Profiles</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading profiles...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profiles</CardTitle>
        <CardDescription>
          Manage your personal information profiles for resume generation.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Profile tabs */}
        <div className="flex flex-wrap gap-2">
          {profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setActiveProfileId(p.id);
                prevProfileId.current = null;
              }}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                resolvedId === p.id
                  ? "bg-blue-600 text-white"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              }`}
            >
              {profileDisplayName(p)}
            </button>
          ))}
          <button
            type="button"
            onClick={handleAddProfile}
            disabled={createProfile.isPending}
            className="inline-flex items-center gap-1 rounded-md border border-dashed border-border px-3 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors disabled:opacity-50"
          >
            <Plus className="size-3.5" />
            Add
          </button>
        </div>

        {/* Edit form */}
        {form && resolvedId && (
          <div className="space-y-5">
            {/* First / Last name */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="firstName">First name</Label>
                <Input
                  id="firstName"
                  value={form.first_name}
                  onChange={(e) => setField("first_name", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last name</Label>
                <Input
                  id="lastName"
                  value={form.last_name}
                  onChange={(e) => setField("last_name", e.target.value)}
                />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setField("email", e.target.value)}
              />
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setField("phone", e.target.value)}
              />
            </div>

            {/* Links */}
            <div className="space-y-3">
              <Label>Links</Label>
              {form.links.map((link, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    placeholder="Label"
                    value={link.label}
                    onChange={(e) => updateLink(idx, "label", e.target.value)}
                    className="flex-1"
                  />
                  <Input
                    placeholder="URL"
                    value={link.url}
                    onChange={(e) => updateLink(idx, "url", e.target.value)}
                    className="flex-[2]"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeLink(idx)}
                    aria-label="Remove link"
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addLink}
              >
                <Plus className="size-3.5" />
                Add link
              </Button>
            </div>

            {/* Citizenship status */}
            <div className="space-y-2">
              <Label htmlFor="citizenship">Citizenship status</Label>
              <Select
                value={form.citizenship_status}
                onValueChange={(v) => setField("citizenship_status", v)}
              >
                <SelectTrigger id="citizenship" className="w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {CITIZENSHIP_OPTIONS.map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Location */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  value={form.location_city}
                  onChange={(e) => setField("location_city", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="state">State</Label>
                <Input
                  id="state"
                  value={form.location_state}
                  onChange={(e) => setField("location_state", e.target.value)}
                />
              </div>
            </div>

            {/* Languages */}
            <div className="space-y-3">
              <Label>Languages</Label>
              {form.languages.map((lang, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    placeholder="Language"
                    value={lang.language}
                    onChange={(e) =>
                      updateLanguage(idx, "language", e.target.value)
                    }
                    className="flex-1"
                  />
                  <Select
                    value={lang.fluency}
                    onValueChange={(v) => updateLanguage(idx, "fluency", v)}
                  >
                    <SelectTrigger className="w-[160px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FLUENCY_OPTIONS.map((f) => (
                        <SelectItem key={f} value={f}>
                          {f}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeLanguage(idx)}
                    aria-label="Remove language"
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addLanguage}
              >
                <Plus className="size-3.5" />
                Add language
              </Button>
            </div>

            {/* Custom header text */}
            <div className="space-y-2">
              <Label htmlFor="headerText">Custom header text</Label>
              <Textarea
                id="headerText"
                value={form.custom_header_text}
                onChange={(e) =>
                  setField("custom_header_text", e.target.value)
                }
                rows={3}
              />
            </div>
          </div>
        )}
      </CardContent>

      {form && resolvedId && (
        <CardFooter className="flex flex-wrap gap-2">
          <Button onClick={handleSave} disabled={updateProfile.isPending}>
            {updateProfile.isPending ? "Saving..." : "Save profile"}
          </Button>
          <Button
            variant="outline"
            onClick={handleDuplicate}
            disabled={duplicateProfile.isPending}
          >
            <Copy className="size-4" />
            Duplicate
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={deleteProfile.isPending || profiles.length <= 1}
          >
            <Trash2 className="size-4" />
            Delete
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Section 2: Export & Versioning
// ---------------------------------------------------------------------------

function ExportVersioningSection() {
  const { data: settings } = useAppSettings();
  const updateSettings = useUpdateSettings();

  const [exportPath, setExportPath] = useState<string | undefined>(undefined);
  const [autoExport, setAutoExport] = useState<boolean | undefined>(undefined);
  const [nameFormat, setNameFormat] = useState<string | undefined>(undefined);

  // Sync from server
  const resolvedPath = exportPath ?? settings?.export_root_path ?? "";
  const resolvedAutoExport =
    autoExport ?? settings?.auto_export_on_compile ?? false;
  const resolvedNameFormat = nameFormat ?? settings?.name_format ?? "first_last";

  const handleSave = () => {
    updateSettings.mutate(
      {
        export_root_path: resolvedPath,
        auto_export_on_compile: resolvedAutoExport,
        name_format: resolvedNameFormat as "last_first" | "first_last",
      },
      {
        onSuccess: () => toast.success("Export settings saved"),
        onError: () => toast.error("Failed to save export settings"),
      }
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Export & Versioning</CardTitle>
        <CardDescription>
          Configure how compiled resumes are exported.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="exportPath">Export root path</Label>
          <Input
            id="exportPath"
            value={resolvedPath}
            onChange={(e) => setExportPath(e.target.value)}
            placeholder="/path/to/exports"
          />
        </div>

        <div className="flex items-center gap-3">
          <Switch
            id="autoExport"
            checked={resolvedAutoExport}
            onCheckedChange={(checked) => setAutoExport(checked)}
          />
          <Label htmlFor="autoExport">Auto-export on compile</Label>
        </div>

        <div className="space-y-3">
          <Label>Name format</Label>
          <RadioGroup
            value={resolvedNameFormat}
            onValueChange={(v) => setNameFormat(v)}
            className="flex gap-6"
          >
            <div className="flex items-center gap-2">
              <RadioGroupItem value="last_first" id="nameLF" />
              <Label htmlFor="nameLF" className="font-normal">
                Last, First
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="first_last" id="nameFL" />
              <Label htmlFor="nameFL" className="font-normal">
                First Last
              </Label>
            </div>
          </RadioGroup>
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleSave} disabled={updateSettings.isPending}>
          {updateSettings.isPending ? "Saving..." : "Save"}
        </Button>
      </CardFooter>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Section 3: Templates
// ---------------------------------------------------------------------------

function TemplatesSection() {
  const { data: templates = [] } = useTemplates();
  const { data: settings } = useAppSettings();
  const updateSettings = useUpdateSettings();

  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);

  const firstTemplateId = templates.length > 0 ? String(templates[0].id) : "";
  const savedId =
    settings?.default_template_id != null
      ? String(settings.default_template_id)
      : "";
  const resolvedId = selectedId ?? (savedId || firstTemplateId);
  const isUsingDefault = !savedId && !selectedId && !!firstTemplateId;

  const handleSave = () => {
    const numericId = resolvedId ? Number(resolvedId) : null;
    updateSettings.mutate(
      { default_template_id: numericId },
      {
        onSuccess: () => toast.success("Default template saved"),
        onError: () => toast.error("Failed to save template setting"),
      }
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Templates</CardTitle>
        <CardDescription>
          Choose the default template for new resumes.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <Label htmlFor="defaultTemplate">Default template</Label>
          <Select value={resolvedId} onValueChange={(v) => setSelectedId(v)}>
            <SelectTrigger id="defaultTemplate" className="w-full">
              <SelectValue placeholder="Select a template" />
            </SelectTrigger>
            <SelectContent>
              {templates.map((t) => (
                <SelectItem key={t.id} value={String(t.id)}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {isUsingDefault && (
            <p className="text-xs text-muted-foreground">
              No default set — using the first template. Click Save to confirm.
            </p>
          )}
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleSave} disabled={updateSettings.isPending}>
          {updateSettings.isPending ? "Saving..." : "Save"}
        </Button>
      </CardFooter>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Section 4: AI Integration
// ---------------------------------------------------------------------------

const LLM_PRESETS: Record<string, { url: string; model: string }> = {
  "llama.cpp": { url: "http://localhost:8080/v1", model: "" },
  "LM Studio": { url: "http://localhost:1234/v1", model: "" },
  Ollama: { url: "http://localhost:11434/v1", model: "" },
  Custom: { url: "", model: "" },
};

function friendlyVerifyMessage(result: { valid: boolean; error?: string }): {
  message: string;
  hint?: string;
} {
  if (result.valid) {
    return { message: "Connection successful — AI Rewrite is ready to use." };
  }

  const err = (result.error ?? "").toLowerCase();

  if (err.includes("no llm endpoint")) {
    return {
      message: "No endpoint URL configured.",
      hint: "Enter your LLM server URL above and click Save first.",
    };
  }
  if (err.includes("authentication")) {
    return {
      message: "Authentication failed.",
      hint: "Check that your API key is correct.",
    };
  }
  if (err.includes("could not connect")) {
    return {
      message: "Could not connect to the LLM server.",
      hint: "Make sure your local AI server is running.",
    };
  }
  if (err.includes("permission")) {
    return {
      message: "Permission denied.",
      hint: "Check your API key permissions.",
    };
  }

  return {
    message: "Verification failed.",
    hint: result.error || "An unknown error occurred.",
  };
}

function AIIntegrationSection() {
  const { data: settings } = useAppSettings();
  const updateSettings = useUpdateSettings();
  const verifyLlm = useVerifyLlm();

  const [preset, setPreset] = useState<string | undefined>(undefined);
  const [baseUrl, setBaseUrl] = useState<string | undefined>(undefined);
  const [apiKey, setApiKey] = useState<string | undefined>(undefined);
  const [model, setModel] = useState<string | undefined>(undefined);
  const [showKey, setShowKey] = useState(false);

  const resolvedUrl = baseUrl ?? settings?.llm_base_url ?? "http://localhost:8080/v1";
  const resolvedKey = apiKey ?? settings?.llm_api_key ?? "";
  const resolvedModel = model ?? settings?.llm_model ?? "local-model";

  // Detect preset from URL
  const resolvedPreset =
    preset ??
    Object.entries(LLM_PRESETS).find(([, v]) => v.url === resolvedUrl)?.[0] ??
    "Custom";

  const handlePresetChange = (name: string) => {
    setPreset(name);
    const p = LLM_PRESETS[name];
    if (p) {
      setBaseUrl(p.url);
      if (p.model) setModel(p.model);
    }
    verifyLlm.reset();
  };

  const handleSave = () => {
    verifyLlm.reset();
    updateSettings.mutate(
      {
        llm_base_url: resolvedUrl,
        llm_api_key: resolvedKey || undefined,
        llm_model: resolvedModel,
      },
      {
        onSuccess: () => toast.success("LLM settings saved"),
        onError: () => toast.error("Failed to save LLM settings"),
      }
    );
  };

  const handleVerify = () => {
    verifyLlm.mutate(undefined, {
      onSuccess: (result) => {
        const { message } = friendlyVerifyMessage(result);
        if (result.valid) {
          toast.success(message);
        } else {
          toast.error(message);
        }
      },
      onError: () =>
        toast.error("Could not reach the server. Check your connection and try again."),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI Integration</CardTitle>
        <CardDescription>
          Configure your local AI or OpenAI-compatible LLM for AI-powered features.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Preset selector */}
        <div className="space-y-2">
          <Label htmlFor="llmPreset">Preset</Label>
          <Select value={resolvedPreset} onValueChange={handlePresetChange}>
            <SelectTrigger id="llmPreset" className="w-full">
              <SelectValue placeholder="Select a preset" />
            </SelectTrigger>
            <SelectContent>
              {Object.keys(LLM_PRESETS).map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Endpoint URL */}
        <div className="space-y-2">
          <Label htmlFor="llmUrl">Endpoint URL</Label>
          <Input
            id="llmUrl"
            value={resolvedUrl}
            onChange={(e) => {
              setBaseUrl(e.target.value);
              setPreset("Custom");
              verifyLlm.reset();
            }}
            placeholder="http://localhost:8080/v1"
          />
        </div>

        {/* Model name */}
        <div className="space-y-2">
          <Label htmlFor="llmModel">Model name</Label>
          <Input
            id="llmModel"
            value={resolvedModel}
            onChange={(e) => {
              setModel(e.target.value);
              verifyLlm.reset();
            }}
            placeholder="e.g. mistral, llama3, gpt-4o"
          />
        </div>

        {/* API Key (optional) */}
        <div className="space-y-2">
          <Label htmlFor="llmKey">API key (optional)</Label>
          <div className="relative">
            <Input
              id="llmKey"
              type={showKey ? "text" : "password"}
              value={resolvedKey}
              onChange={(e) => {
                setApiKey(e.target.value);
                verifyLlm.reset();
              }}
              placeholder="Not required for most local models"
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowKey((prev) => !prev)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              aria-label={showKey ? "Hide API key" : "Show API key"}
            >
              {showKey ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
        </div>

        {/* Verification result */}
        {verifyLlm.data &&
          (() => {
            const { message, hint } = friendlyVerifyMessage(verifyLlm.data);
            return (
              <div
                className={`flex items-start gap-2 rounded-md px-3 py-2 text-sm ${
                  verifyLlm.data.valid
                    ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-400"
                    : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400"
                }`}
              >
                {verifyLlm.data.valid ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                ) : (
                  <XCircle className="mt-0.5 size-4 shrink-0" />
                )}
                <div>
                  <p>{message}</p>
                  {hint && <p className="mt-0.5 opacity-80">{hint}</p>}
                </div>
              </div>
            );
          })()}
      </CardContent>
      <CardFooter className="gap-2">
        <Button onClick={handleSave} disabled={updateSettings.isPending}>
          {updateSettings.isPending ? "Saving..." : "Save"}
        </Button>
        <Button
          variant="outline"
          onClick={handleVerify}
          disabled={!resolvedUrl || verifyLlm.isPending}
        >
          {verifyLlm.isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Verifying...
            </>
          ) : (
            "Verify"
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Section 5: Appearance
// ---------------------------------------------------------------------------

function AppearanceSection() {
  const { theme, setTheme } = useTheme();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
        <CardDescription>
          Choose how BaanResumeGen looks on your device.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <RadioGroup
          value={theme}
          onValueChange={(v) => setTheme(v as "system" | "light" | "dark")}
          className="flex gap-6"
        >
          <div className="flex items-center gap-2">
            <RadioGroupItem value="system" id="themeSystem" />
            <Label htmlFor="themeSystem" className="font-normal inline-flex items-center gap-1.5">
              <Monitor className="size-4" />
              System
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="light" id="themeLight" />
            <Label htmlFor="themeLight" className="font-normal inline-flex items-center gap-1.5">
              <Sun className="size-4" />
              Light
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="dark" id="themeDark" />
            <Label htmlFor="themeDark" className="font-normal inline-flex items-center gap-1.5">
              <Moon className="size-4" />
              Dark
            </Label>
          </div>
        </RadioGroup>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Section 6: Data & Backup
// ---------------------------------------------------------------------------

function DataBackupSection() {
  const dataExport = useDataExport();
  const dataImport = useDataImport();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    dataExport.mutate(undefined, {
      onSuccess: () => toast.success("Database exported"),
      onError: () => toast.error("Failed to export database"),
    });
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (
      !window.confirm(
        "Importing a backup will replace your current database. This cannot be undone. Continue?"
      )
    ) {
      // Reset file input
      e.target.value = "";
      return;
    }

    dataImport.mutate(file, {
      onSuccess: () => {
        toast.success("Database restored from backup");
        e.target.value = "";
      },
      onError: () => {
        toast.error("Failed to import backup");
        e.target.value = "";
      },
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Data & Backup</CardTitle>
        <CardDescription>
          Export or restore your complete database.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="mb-4 text-sm text-muted-foreground">
          Download a full JSON snapshot of your data, or restore from a previous
          backup file.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={handleExport}
            disabled={dataExport.isPending}
          >
            <Download className="size-4" />
            {dataExport.isPending ? "Exporting..." : "Export Database"}
          </Button>
          <Button
            variant="outline"
            onClick={handleImportClick}
            disabled={dataImport.isPending}
          >
            <Upload className="size-4" />
            {dataImport.isPending ? "Importing..." : "Import from Backup"}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Select backup file"
          />
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Main Settings Page
// ---------------------------------------------------------------------------

export default function Settings() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6 pb-12">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="mt-1 text-muted-foreground">
          Manage profiles, preferences, and application configuration.
        </p>
      </div>

      <ProfileSection />
      <ExportVersioningSection />
      <TemplatesSection />
      <AIIntegrationSection />
      <AppearanceSection />
      <DataBackupSection />
    </div>
  );
}
