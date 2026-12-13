import { ref, onMounted } from "vue";

export type ThemeMode = "light" | "dark";

const currentTheme = ref<ThemeMode>("light");
const initialized = ref(false);

export const useTheme = () => {
  const applyTheme = (mode: ThemeMode) => {
    currentTheme.value = mode;
    if (import.meta.client) {
      document.documentElement.setAttribute("data-theme", mode);
      try {
        localStorage.setItem("md-theme", mode);
      } catch {
        // Ignore storage errors (e.g. private browsing)
      }
    }
  };

  const toggleTheme = () => {
    applyTheme(currentTheme.value === "dark" ? "light" : "dark");
  };

  const initTheme = () => {
    if (!import.meta.client || initialized.value) return;
    initialized.value = true;
    try {
      const saved = localStorage.getItem("md-theme");
      if (saved === "light" || saved === "dark") {
        applyTheme(saved);
        return;
      }
    } catch {
      // Ignore storage errors
    }
    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    applyTheme(prefersDark ? "dark" : "light");
  };

  onMounted(initTheme);

  return {
    theme: currentTheme,
    toggleTheme,
    applyTheme,
    initTheme,
  };
};
