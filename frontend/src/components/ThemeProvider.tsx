import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { get, put } from "@/lib/api";

type Theme = "system" | "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function applyThemeToDOM(theme: Theme): void {
  const root = document.documentElement;

  if (theme === "system") {
    root.classList.remove("dark", "light");
  } else if (theme === "dark") {
    root.classList.remove("light");
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
    root.classList.add("light");
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("system");
  const queryClient = useQueryClient();

  // On mount, fetch theme from backend settings
  useEffect(() => {
    let cancelled = false;

    async function fetchTheme() {
      try {
        const settings = await get<{ theme?: string }>("/api/settings");
        if (cancelled) return;
        const saved = settings.theme;
        if (saved === "light" || saved === "dark" || saved === "system") {
          setThemeState(saved);
          applyThemeToDOM(saved);
        }
      } catch {
        // Backend unavailable — keep "system" default
      }
    }

    fetchTheme();
    return () => {
      cancelled = true;
    };
  }, []);

  // Apply theme class whenever theme state changes
  useEffect(() => {
    applyThemeToDOM(theme);
  }, [theme]);

  // Listen for OS color-scheme changes when in "system" mode
  useEffect(() => {
    if (theme !== "system") return;

    const mql = window.matchMedia("(prefers-color-scheme: dark)");

    function handleChange() {
      // In system mode, no explicit class needed — CSS handles it via
      // prefers-color-scheme. But we ensure no stale class lingers.
      applyThemeToDOM("system");
    }

    mql.addEventListener("change", handleChange);
    return () => mql.removeEventListener("change", handleChange);
  }, [theme]);

  const setTheme = useCallback(
    (next: Theme) => {
      setThemeState(next);
      applyThemeToDOM(next);

      // Persist to backend (fire-and-forget, but invalidate cache on success)
      put("/api/settings", { theme: next })
        .then(() => {
          queryClient.invalidateQueries({ queryKey: ["settings"] });
        })
        .catch(() => {
          // Backend unavailable — local state is still updated
        });
    },
    [queryClient],
  );

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (ctx === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
