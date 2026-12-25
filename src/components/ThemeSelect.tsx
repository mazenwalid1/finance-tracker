import { useState } from "react";

type Theme = "system" | "light" | "dark";

// index.html applies the saved theme before the page is drawn.
const getTheme = (): Theme => {
  const theme = document.documentElement.dataset.theme;
  return theme === "light" || theme === "dark" ? theme : "system";
};

const applyTheme = (theme: Theme) => {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;

  window.dispatchEvent(new Event("themechange"));

  try {
    if (theme === "system") localStorage.removeItem("theme");
    else localStorage.setItem("theme", theme);
  } catch {
    // The theme still applies until the page is closed.
  }
};

export function ThemeSelect() {
  const [theme, setTheme] = useState(getTheme);

  return (
    <select
      aria-label="Theme"
      value={theme}
      onChange={(event) => {
        const next = event.target.value as Theme;
        applyTheme(next);
        setTheme(next);
      }}
      className="field max-w-xs"
    >
      <option value="system">Device theme</option>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
    </select>
  );
}
