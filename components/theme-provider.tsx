"use client";

import { useEffect } from "react";

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Dark mode is the only per-device preference. Old color themes (rosa, esmeralda…) were retired.
    try {
      if (localStorage.getItem("nexo-dark") === "true") document.documentElement.classList.add("dark");
      localStorage.removeItem("nexo-theme");
    } catch { /* storage blocked */ }
    document.documentElement.removeAttribute("data-theme");
  }, []);

  return <>{children}</>;
}
