import { PLAN_BADGES, PLAN_LABELS, PLAN_STYLES } from "@/lib/economy";
import type { Plan } from "@/lib/types";

export default function PlanBadge({
  plan,
  long = false,
  className = "",
}: {
  plan: Plan;
  long?: boolean;
  className?: string;
}) {
  return (
    <span
      title={`${PLAN_BADGES[plan]} plan — ${PLAN_LABELS[plan]}`}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${PLAN_STYLES[plan]} ${className}`}
    >
      {long ? `${PLAN_BADGES[plan]} · ${PLAN_LABELS[plan]}` : PLAN_BADGES[plan]}
    </span>
  );
}
