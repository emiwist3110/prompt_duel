import { formatCoins } from "@/lib/economy";
import { CoinIcon } from "@/components/icons";

export default function CoinBalance({
  coins,
  className = "",
  iconClassName = "h-4 w-4",
}: {
  coins: number;
  className?: string;
  iconClassName?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-team1/25 bg-team1/10 px-3 py-1.5 text-sm font-black text-team1 ${className}`}
      aria-label={`${formatCoins(coins)} duel coins`}
    >
      <CoinIcon className={iconClassName} />
      {formatCoins(coins)}
    </span>
  );
}
