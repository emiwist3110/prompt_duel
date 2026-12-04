import Link from "next/link";
import { BoltIcon } from "@/components/icons";
import { button } from "@/components/styles";

export function LoadingScreen({ label = "Loading the arena" }: { label?: string }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-team1/10 text-team1">
        <BoltIcon className="h-6 w-6" />
      </span>
      <div className="flex items-center gap-1.5" role="status" aria-label={label}>
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            className="h-2 w-2 animate-blink rounded-full bg-white/50"
            style={{ animationDelay: `${dot * 160}ms` }}
          />
        ))}
      </div>
      <p className="text-sm font-medium text-white/40">{label}…</p>
    </main>
  );
}

export default function ScreenState({
  eyebrow = "Prompt Duel",
  title,
  message,
  href = "/",
  action = "Back to home",
  secondaryHref,
  secondaryLabel,
}: {
  eyebrow?: string;
  title: string;
  message: string;
  href?: string;
  action?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-card text-white/50">
        <BoltIcon className="h-7 w-7" />
      </span>
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-white/35">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-black uppercase tracking-tight">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-white/50">
          {message}
        </p>
      </div>
      <div className="flex w-full max-w-xs flex-col gap-3">
        <Link href={href} className={`${button} bg-team1 text-black`}>
          {action}
        </Link>
        {secondaryHref && secondaryLabel && (
          <Link
            href={secondaryHref}
            className="text-sm font-semibold text-white/45 underline-offset-4 transition hover:text-white hover:underline"
          >
            {secondaryLabel}
          </Link>
        )}
      </div>
    </main>
  );
}
