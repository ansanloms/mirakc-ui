import { useEffect, useState } from "react";
import Icon from "../components/atoms/Icon.tsx";
import type { IconName } from "../assets/images/icons/index.ts";

type ColorScheme = "light" | "dark" | "auto";

const STORAGE_KEY = "color-scheme";

function getStoredScheme(): ColorScheme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark") {
      return stored;
    }
  } catch {
    // localStorage unavailable
  }
  return "auto";
}

function applyScheme(scheme: ColorScheme) {
  if (scheme === "auto") {
    document.documentElement.style.removeProperty("color-scheme");
  } else {
    document.documentElement.style.colorScheme = scheme;
  }
}

const iconMap: Record<ColorScheme, IconName> = {
  light: "sun",
  dark: "moon",
  auto: "contrast",
};

const nextMap: Record<ColorScheme, ColorScheme> = {
  auto: "light",
  light: "dark",
  dark: "auto",
};

export default function ColorSchemeToggle() {
  const [scheme, setScheme] = useState<ColorScheme>("auto");

  useEffect(() => {
    const stored = getStoredScheme();
    setScheme(stored);
    applyScheme(stored);
  }, []);

  const toggle = () => {
    const next = nextMap[scheme];
    setScheme(next);
    applyScheme(next);
    try {
      if (next === "auto") {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, next);
      }
    } catch {
      // localStorage unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="color-scheme-toggle"
      aria-label={`Color scheme: ${scheme}`}
    >
      <Icon name={iconMap[scheme]} size={24} />
    </button>
  );
}
