"use client";

import { useEffect, useState } from "react";
import styles from "./ThemeToggle.module.css";

type Theme = "light" | "dark";
type Accent = "aqua" | "pink";

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

function applyAccent(accent: Accent) {
  document.documentElement.dataset.accent = accent;
}

function save(key: string, value: Theme | Accent) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The choice still applies for the current visit.
  }
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  const [accent, setAccent] = useState<Accent>("aqua");

  useEffect(() => {
    const { dataset } = document.documentElement;
    setTheme(dataset.theme === "dark" ? "dark" : "light");
    setAccent(dataset.accent === "pink" ? "pink" : "aqua");
    function sync(event: StorageEvent) {
      if (event.key === "cqa-theme" || event.key === null) {
        const next = event.newValue === "dark" ? "dark" : "light";
        applyTheme(next);
        setTheme(next);
      }
      if (event.key === "cqa-accent" || event.key === null) {
        const next = event.newValue === "pink" ? "pink" : "aqua";
        applyAccent(next);
        setAccent(next);
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function toggleMode() {
    const next = theme === "light" ? "dark" : "light";
    applyTheme(next);
    save("cqa-theme", next);
    setTheme(next);
  }

  function toggleAccent() {
    const next = accent === "aqua" ? "pink" : "aqua";
    applyAccent(next);
    save("cqa-accent", next);
    setAccent(next);
  }

  return (
    <div className={styles.controls} role="group" aria-label="Appearance">
      <button type="button" className={styles.toggle} onClick={toggleMode} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`} aria-pressed={theme === "dark"} title="Toggle dark mode">
        <span aria-hidden="true">{theme === "light" ? "☀" : "☾"}</span>
        <span className={styles.label} aria-hidden="true">{theme === "light" ? "Light" : "Dark"}</span>
      </button>
      <button type="button" className={styles.toggle} onClick={toggleAccent} aria-label="Pink accent" aria-pressed={accent === "pink"} title="Switch between aqua and pink">
        <span className={styles.swatch} aria-hidden="true" />
        <span className={styles.label} aria-hidden="true">{accent === "aqua" ? "Aqua" : "Pink"}</span>
      </button>
    </div>
  );
}
