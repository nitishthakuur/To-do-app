import type { PropsWithChildren } from "react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "../../../components/ThemeToggle";

const benefits = [
  "Keep every task in one calm, focused place",
  "Know what matters today and what can wait",
  "Build a routine that works for your real life",
];

export function AuthLayout({ children }: PropsWithChildren) {
  return (
    <main className="grid min-h-screen bg-[#f7f8fc] lg:grid-cols-[minmax(0,1.05fr)_minmax(420px,0.95fr)]">
      <section className="flex min-h-screen flex-col px-5 py-7 sm:px-10 lg:px-14 xl:px-20">
        <header className="flex items-center justify-between gap-3">
          <Link
            to="/login"
            className="inline-flex w-fit items-center gap-3 text-sm font-bold tracking-tight text-slate-900 no-underline"
            aria-label="Daymark home"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-[#315ce8] text-white shadow-sm">
              <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
                <path
                  d="m6 12.5 4 4L18.5 8"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="text-base">daymark</span>
          </Link>
          <ThemeToggle />
        </header>

        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[410px]">{children}</div>
        </div>

        <p className="text-center text-xs text-slate-400 sm:text-left">
          A little progress, every day.
        </p>
      </section>

      <aside className="auth-aside-pattern relative hidden overflow-hidden bg-[#17213d] px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="absolute -right-32 -top-32 size-[440px] rounded-full border border-white/10" />
        <div className="absolute -right-16 -top-16 size-[310px] rounded-full border border-white/10" />
        <div className="absolute -right-4 top-4 size-[190px] rounded-full bg-[#315ce8]/30 blur-3xl" />

        <div className="relative z-10 ml-auto flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200">
          <span className="size-2 rounded-full bg-emerald-400" />
          Make room for what matters
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-100">
            <span className="text-amber-300">✦</span>
            Your day, with a little more clarity
          </div>
          <h1 className="max-w-lg text-4xl font-semibold leading-[1.13] tracking-[-0.04em] xl:text-5xl">
            Small steps add up to meaningful progress.
          </h1>
          <p className="mt-5 max-w-md text-sm leading-6 text-slate-300">
            A thoughtful space to organize your day, keep your priorities close,
            and finish with a sense of accomplishment.
          </p>

          <ul className="mt-10 space-y-4">
            {benefits.map((benefit) => (
              <li key={benefit} className="flex items-center gap-3 text-sm text-slate-200">
                <span className="grid size-5 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
                  <svg viewBox="0 0 16 16" fill="none" className="size-3" aria-hidden="true">
                    <path
                      d="m3.5 8 3 3 6-6"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                {benefit}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          Built for your everyday momentum.
        </p>
      </aside>
    </main>
  );
}
