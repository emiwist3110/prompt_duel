"use client";

import { motion } from "framer-motion";
import { payoutForStake, STAKE_OPTIONS, type Stake } from "@/lib/economy";
import { formatCoins } from "@/lib/economy";
import { CoinIcon } from "@/components/icons";

export default function StakePicker({
  value,
  onChange,
  coins,
}: {
  value: Stake;
  onChange: (stake: Stake) => void;
  coins?: number;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        {STAKE_OPTIONS.map((stake) => {
          const selected = value === stake;
          const affordable = coins === undefined || coins >= stake;

          return (
            <motion.button
              key={stake}
              type="button"
              whileTap={affordable ? { scale: 0.97 } : undefined}
              aria-pressed={selected}
              disabled={!affordable}
              onClick={() => onChange(stake)}
              className={`flex flex-col items-start gap-1 rounded-2xl border p-4 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 ${
                selected
                  ? "border-team1 bg-team1/10 shadow-[0_0_0_1px_rgba(255,214,10,0.35)]"
                  : "border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]"
              }`}
            >
              <span className="flex items-center gap-1.5 text-xl font-black text-white">
                <CoinIcon className={`h-4 w-4 ${selected ? "text-team1" : "text-white/40"}`} />
                {formatCoins(stake)}
              </span>
              <span className="text-[11px] font-semibold text-white/45">
                Win {formatCoins(payoutForStake(stake))} coins
              </span>
              {!affordable && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-red-300">
                  Need {formatCoins(stake - (coins ?? 0))} more
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
      <p className="text-center text-[11px] leading-relaxed text-white/35">
        Winner takes 90% of the pot. The house keeps a 10% arena fee.
      </p>
    </div>
  );
}
