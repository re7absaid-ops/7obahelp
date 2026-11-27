"use client";
import { useEffect, useState } from "react";

export default function ThemeToggle({ label }: { label: string }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    setTheme((document.documentElement.getAttribute("data-theme") as "light" | "dark") || "light");
  }, []);
  const flip = () => {
    const next = theme === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("7oba-theme", next); } catch {}
    setTheme(next);
  };
  return (
    <button type="button" className="pill" onClick={flip} aria-pressed={theme === "dark"}>
      {label}: {theme === "dark" ? "☾" : "☀"}
    </button>
  );
}
