import type { TeamSide } from "@/lib/types";

const SIZES = {
  sm: "h-9 w-9 text-sm",
  md: "h-11 w-11 text-base",
  lg: "h-16 w-16 text-2xl",
} as const;

const COLORS: Record<TeamSide, string> = {
  A: "bg-team1/15 text-team1 ring-team1/30",
  B: "bg-team2/15 text-team2 ring-team2/30",
};

export default function TeamAvatar({
  name,
  side,
  size = "md",
}: {
  name?: string | null;
  side: TeamSide;
  size?: keyof typeof SIZES;
}) {
  const initial = name?.trim().charAt(0).toUpperCase() || "?";

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-black ring-1 ${SIZES[size]} ${COLORS[side]}`}
    >
      {initial}
    </span>
  );
}
