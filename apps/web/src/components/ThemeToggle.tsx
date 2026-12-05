import { useTheme } from "../contexts/useTheme";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === "light" ? "dark" : "light";

  return (
    <button
      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
      type="button"
      aria-label={`Switch to ${nextTheme} mode`}
      aria-pressed={theme === "dark"}
      onClick={toggleTheme}
    >
      <svg
        className="size-4"
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
      >
        {theme === "light" ? (
          <path
            d="M16.4 12.1A6.7 6.7 0 0 1 7.9 3.6 6.8 6.8 0 1 0 16.4 12Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <>
            <circle cx="10" cy="10" r="3.2" stroke="currentColor" strokeWidth="1.5" />
            <path
              d="M10 2v1.5m0 13V18m8-8h-1.5m-13 0H2m13.7-5.7-1.1 1.1m-9.2 9.2-1.1 1.1m11.4 0-1.1-1.1m-9.2-9.2L4.3 4.3"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>
      <span className="hidden sm:inline">
        {theme === "light" ? "Dark mode" : "Light mode"}
      </span>
    </button>
  );
}
