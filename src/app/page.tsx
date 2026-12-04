import Link from "next/link";
import HomeActions from "@/components/HomeActions";

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  className: "h-6 w-6",
} as const;

const steps = [
  {
    title: "Pick Your AI",
    color: "text-team1",
    icon: (
      <svg {...iconProps}>
        <rect x="5" y="8" width="14" height="11" rx="3" />
        <path d="M12 8V4M9 13h.01M15 13h.01M2 13v2M22 13v2" />
      </svg>
    ),
  },
  {
    title: "Coach It In 2 Mins",
    color: "text-team2",
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l3 2M9 2h6" />
      </svg>
    ),
  },
  {
    title: "Crowd Votes Winner",
    color: "text-team1",
    icon: (
      <svg {...iconProps}>
        <path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H4a4 4 0 0 0 4 4M16 6h4a4 4 0 0 1-4 4M12 13v4M8 20h8" />
      </svg>
    ),
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5">
      <main className="flex flex-1 flex-col gap-10 py-10">
        <header className="text-center">
          <h1 className="text-6xl font-black uppercase italic leading-[0.95] tracking-tight">
            <span className="block text-team1">Prompt</span>{" "}
            <span className="block text-team2">Duel</span>
          </h1>
          <p className="mt-4 text-base font-medium text-white/75">
            Out-prompt. Out-play. Out-smart.
          </p>
        </header>

        <div className="flex flex-col gap-4">
          <HomeActions />
          <Link
            href="/leaderboard"
            className="text-center text-sm font-semibold text-white/45 underline-offset-4 transition hover:text-white hover:underline"
          >
            View leaderboard →
          </Link>
        </div>

        <section aria-labelledby="how-to-play">
          <h2 id="how-to-play" className="mb-3 text-xl font-extrabold">
            How to Play
          </h2>
          <ol className="flex flex-col gap-3">
            {steps.map((step, index) => (
              <li key={step.title} className="flex items-center gap-4 rounded-2xl bg-card p-4">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-background ${step.color}`}>
                  {step.icon}
                </span>
                <span className="font-semibold">
                  {index + 1}. {step.title}
                </span>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t border-white/10 py-5 text-center text-sm text-white/50">
        Built with Next.js · Local demo mode
      </footer>
    </div>
  );
}
