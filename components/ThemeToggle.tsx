"use client";
import { useEffect, useState } from "react";
import styles from "./ThemeToggle.module.css";
import { applyCqaTheme, CQA_DEFAULT_THEME, CQA_THEME_KEY, resolveCqaTheme, type CqaTheme } from "@/lib/cqa-theme";
export function ThemeToggle() {
  const [theme, setTheme] = useState<CqaTheme>(CQA_DEFAULT_THEME);
  useEffect(() => {
    const current = resolveCqaTheme(document.documentElement.dataset.theme ?? null);
    applyCqaTheme(current);
    setTheme(current);
    const storage = (event: StorageEvent) => {
      if (event.key !== CQA_THEME_KEY && event.key !== null) return;
      const next = resolveCqaTheme(event.newValue);
      applyCqaTheme(next);
      setTheme(next);
    };
    window.addEventListener("storage", storage);
    return () => window.removeEventListener("storage", storage);
  }, []);
  function toggle() {
    const next = theme === "light" ? "dark" : "light";
    applyCqaTheme(next);
    try { localStorage.setItem(CQA_THEME_KEY, next); } catch { /* The choice still works when storage is blocked. */ }
    setTheme(next);
  }
  return <button type="button" className={styles.toggle} onClick={toggle} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`} aria-pressed={theme === "dark"} title={`Current theme: ${theme}`}>
    <span aria-hidden="true">{theme === "light" ? "☀" : "☾"}</span><span className={styles.label}>{theme === "light" ? "Light" : "Dark"}</span>
  </button>;
}
