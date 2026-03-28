import { useState, useCallback } from "react";
import { Outlet } from "react-router-dom";
import Sidebar, { MobileMenuButton } from "@/components/layout/Sidebar";
import { cn } from "@/lib/utils";

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const handleMobileClose = useCallback(() => {
    setMobileOpen(false);
  }, []);

  const handleMobileOpen = useCallback(() => {
    setMobileOpen(true);
  }, []);

  const handleToggleCollapse = useCallback(() => {
    setCollapsed((prev) => !prev);
  }, []);

  return (
    <div className="flex min-h-screen">
      <Sidebar
        mobileOpen={mobileOpen}
        onMobileClose={handleMobileClose}
        collapsed={collapsed}
        onToggleCollapse={handleToggleCollapse}
      />

      {/* Main content area — offset by sidebar width on desktop */}
      <div
        className={cn(
          "flex flex-1 flex-col transition-[padding-left] duration-200 ease-in-out",
          collapsed ? "md:pl-16" : "md:pl-64"
        )}
      >
        {/* Mobile header bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center border-b border-[var(--color-border-app)] bg-[var(--color-bg)] px-4 md:hidden">
          <MobileMenuButton onClick={handleMobileOpen} />
          <span className="ml-3 text-lg font-semibold text-[var(--color-text-primary)]">
            BaanResumeGen
          </span>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
