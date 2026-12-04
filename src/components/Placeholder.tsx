import Link from "next/link";

export default function Placeholder({ title, code }: { title: string; code?: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-black uppercase">{title}</h1>
      {code && (
        <p className="max-w-full break-all rounded-xl bg-card px-5 py-3 font-mono text-2xl tracking-widest text-team1">
          {code}
        </p>
      )}
      <p className="text-white/60">Coming soon.</p>
      <Link href="/" className="rounded-xl px-5 py-3 font-semibold text-team2 underline">
        Back to Home
      </Link>
    </main>
  );
}
