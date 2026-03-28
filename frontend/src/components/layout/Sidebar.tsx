import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Briefcase,
  Wrench,
  FileText,
  FileCode,
  FileOutput,
  Target,
  GitCompare,
  Settings,
  ChevronDown,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useActiveProfile, useSwitchProfile, profileDisplayName } from "@/hooks/useProfiles";
import type { Profile } from "@/hooks/useProfiles";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import ThemeToggle from "@/components/ThemeToggle";

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
  disabledReason?: string;
  /** Custom function to determine if this nav item is active based on the current pathname. */
  activeMatcher?: (pathname: string) => boolean;
}

/** Extract resume ID from paths like /resumes/5, /resumes/5/optimize, /resumes/5/compare */
function extractResumeId(pathname: string): string | null {
  const match = pathname.match(/^\/resumes\/(\d+)/);
  return match ? match[1] : null;
}

function getNavItems(pathname: string): NavItem[] {
  const currentResumeId = extractResumeId(pathname);
  const lastResumeId = currentResumeId ?? localStorage.getItem("lastResumeId");
  const resumePath = lastResumeId ? `/resumes/${lastResumeId}` : "/resumes";
  const hasResumeContext = !!lastResumeId;

  return [
  { label: "Dashboard", to: "/", icon: LayoutDashboard },
  { label: "Experiences", to: "/experiences", icon: Briefcase },
  { label: "Skills", to: "/skills", icon: Wrench },
  { label: "Snippets", to: "/snippets", icon: FileText },
  { label: "Templates", to: "/templates", icon: FileCode },
  { label: "Resume Builder", to: resumePath, icon: FileOutput, activeMatcher: (p) => /^\/resumes\/\d+$/.test(p) },
  {
    label: "Job Optimizer",
    to: hasResumeContext ? `/resumes/${lastResumeId}/optimize` : "#",
    icon: Target,
    disabled: !hasResumeContext,
    disabledReason: "Select a resume first",
    activeMatcher: (p) => /^\/resumes\/\d+\/optimize$/.test(p),
  },
  {
    label: "Variant Comparison",
    to: hasResumeContext ? `/resumes/${lastResumeId}/compare` : "#",
    icon: GitCompare,
    disabled: !hasResumeContext,
    disabledReason: "Select a resume first",
    activeMatcher: (p) => /^\/resumes\/\d+\/compare$/.test(p),
  },
  { label: "Settings", to: "/settings", icon: Settings },
  ];
}

function ProfileSwitcher({ collapsed }: { collapsed: boolean }) {
  const { activeProfile, profiles, isLoading, isError } = useActiveProfile();
  const switchProfile = useSwitchProfile();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="px-3 py-2">
        <div className={cn("animate-pulse rounded-md bg-[var(--color-surface)]", collapsed ? "mx-auto h-9 w-9" : "h-9")} />
      </div>
    );
  }

  if (isError || profiles.length === 0) {
    return (
      <div className="px-3 py-2">
        <Button
          variant="outline"
          className={cn("w-full text-[var(--color-text-muted)]", collapsed ? "justify-center px-0" : "justify-between")}
          onClick={() => navigate("/settings")}
          title={isError ? "Unable to load profiles" : "No profiles yet"}
        >
          {collapsed ? (
            <ChevronDown className="size-4 shrink-0" />
          ) : (
            <>
              <span className="truncate">
                {isError ? "Unable to load profiles" : "No profiles yet"}
              </span>
              <ChevronDown className="ml-2 size-4 shrink-0" />
            </>
          )}
        </Button>
      </div>
    );
  }

  const displayName = activeProfile ? profileDisplayName(activeProfile) : "Select a profile";
  const initials = activeProfile
    ? `${activeProfile.first_name?.[0] ?? ""}${activeProfile.last_name?.[0] ?? ""}`.toUpperCase()
    : "?";

  function handleSelect(profile: Profile) {
    if (profile.id !== activeProfile?.id) {
      switchProfile.mutate(profile.id);
    }
  }

  return (
    <div className="px-3 py-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            className={cn("w-full", collapsed ? "justify-center px-0" : "justify-between")}
            aria-label="Switch profile"
            title={collapsed ? displayName : undefined}
          >
            {collapsed ? (
              <span className="text-xs font-semibold">{initials}</span>
            ) : (
              <>
                <span className="truncate">{displayName}</span>
                <ChevronDown className="ml-2 size-4 shrink-0" />
              </>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[224px]">
          {profiles.map((profile) => (
            <DropdownMenuItem
              key={profile.id}
              onClick={() => handleSelect(profile)}
              className={cn(
                profile.id === activeProfile?.id && "font-semibold"
              )}
            >
              {profileDisplayName(profile)}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => navigate("/settings")}>
            Manage Profiles
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

interface SidebarProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export default function Sidebar({ mobileOpen, onMobileClose, collapsed, onToggleCollapse }: SidebarProps) {
  const location = useLocation();
  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[var(--color-border-app)] bg-[var(--color-bg)]",
          "transition-all duration-200 ease-in-out",
          "md:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          collapsed ? "w-16" : "w-64"
        )}
        role="navigation"
        aria-label="Main navigation"
      >
        {/* Header */}
        <div className={cn("flex h-14 items-center border-b border-[var(--color-border-app)]", collapsed ? "justify-center px-2" : "justify-between px-4")}>
          {!collapsed && (
            <span className="text-lg font-semibold text-[var(--color-text-primary)]">
              BaanResumeGen
            </span>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            className="hidden md:inline-flex"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className="md:hidden"
            onClick={onMobileClose}
            aria-label="Close navigation"
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* Profile switcher */}
        <ProfileSwitcher collapsed={collapsed} />

        <Separator />

        {/* Navigation links */}
        <ScrollArea className="flex-1">
          <nav className={cn("flex flex-col gap-1", collapsed ? "items-center p-2" : "p-3")} aria-label="Sidebar">
            {getNavItems(location.pathname).map((item) => {
              const Icon = item.icon;

              if (item.disabled) {
                return (
                  <span
                    key={item.label}
                    className={cn(
                      "flex items-center rounded-md text-sm text-[#71717A] opacity-50 cursor-not-allowed",
                      collapsed ? "size-10 justify-center" : "gap-3 px-3 py-2"
                    )}
                    title={collapsed ? item.label : item.disabledReason}
                    aria-disabled="true"
                  >
                    <Icon className="size-4 shrink-0" />
                    {!collapsed && <span>{item.label}</span>}
                  </span>
                );
              }

              const isActiveOverride = item.activeMatcher
                ? item.activeMatcher(location.pathname)
                : undefined;

              return (
                <NavLink
                  key={item.label}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={onMobileClose}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) => {
                    const active = isActiveOverride ?? isActive;
                    return cn(
                      "flex items-center rounded-md text-sm font-medium transition-colors",
                      "hover:bg-[var(--color-surface)]",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-blue-primary)]",
                      active
                        ? "bg-[var(--color-nav-active-bg)] text-[#3B82F6]"
                        : "text-[#71717A]",
                      collapsed ? "size-10 justify-center" : "gap-3 px-3 py-2"
                    );
                  }}
                >
                  <Icon className="size-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>
        </ScrollArea>

        {/* Footer with theme toggle */}
        <Separator />
        <div className={cn("flex items-center py-3", collapsed ? "justify-center px-2" : "justify-between px-4")}>
          {!collapsed && <span className="text-xs text-[var(--color-text-muted)]">Theme</span>}
          <ThemeToggle />
        </div>
      </aside>
    </>
  );
}

/** Mobile hamburger trigger — placed in the main content header on small screens */
export function MobileMenuButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="md:hidden"
      onClick={onClick}
      aria-label="Open navigation"
    >
      <Menu className="size-5" />
    </Button>
  );
}
