export type CqaTheme = "dark" | "light";
export const CQA_DEFAULT_THEME: CqaTheme = "dark";
export const CQA_THEME_KEY = "cqa-theme";
export const CQA_THEME_COLOURS = { dark: "#101018", light: "#ffffff" } as const;

export function resolveCqaTheme(value: string | null): CqaTheme {
  return value === "light" ? "light" : CQA_DEFAULT_THEME;
}

export function applyCqaTheme(theme: CqaTheme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", CQA_THEME_COLOURS[theme]);
}

// Run before paint. The SSR fallback also stays dark if storage or JS is disabled.
export const CQA_THEME_BOOT_SCRIPT = `(()=>{let t=${JSON.stringify(CQA_DEFAULT_THEME)};try{if(localStorage.getItem(${JSON.stringify(CQA_THEME_KEY)})==="light")t="light"}catch{}document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;document.querySelector('meta[name="theme-color"]')?.setAttribute("content",${JSON.stringify(CQA_THEME_COLOURS)}[t])})()`;
