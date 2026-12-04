import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeftIcon } from "@/components/icons";

export default function AppHeader({
  title,
  eyebrow = "Prompt Duel",
  backHref = "/",
  right,
}: {
  title: string;
  eyebrow?: string;
  backHref?: string;
  right?: ReactNode;
}) {
  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {backHref && (
          <Link
            href={backHref}
            aria-label="Back"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/60 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </Link>
        )}
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-white/35">
            {eyebrow}
          </p>
          <h1 className="truncate text-xl font-black uppercase tracking-tight">
            {title}
          </h1>
        </div>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </header>
  );
}
