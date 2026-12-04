"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CoinIcon } from "@/components/icons";

const FLIGHTS = [
  { x: -110, y: -150, rotate: -70, delay: 0.05 },
  { x: 120, y: -130, rotate: 90, delay: 0.1 },
  { x: -150, y: -40, rotate: 40, delay: 0.15 },
  { x: 160, y: -30, rotate: -120, delay: 0.2 },
  { x: -90, y: 100, rotate: 160, delay: 0.25 },
  { x: 95, y: 120, rotate: -160, delay: 0.3 },
  { x: -170, y: 40, rotate: 200, delay: 0.35 },
  { x: 180, y: 60, rotate: -200, delay: 0.4 },
  { x: -40, y: -170, rotate: 60, delay: 0.45 },
  { x: 45, y: -175, rotate: -80, delay: 0.5 },
];

export default function FlyingCoins({ show }: { show: boolean }) {
  const reduced = useReducedMotion();
  if (!show || reduced) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      <div className="absolute left-1/2 top-1/2">
        {FLIGHTS.map((flight, index) => (
          <motion.span
            key={index}
            initial={{ opacity: 0, x: 0, y: 0, scale: 0.5, rotate: 0 }}
            animate={{
              opacity: [0, 1, 1, 0],
              x: flight.x,
              y: flight.y,
              scale: [0.5, 1.15, 0.9],
              rotate: flight.rotate,
            }}
            transition={{
              duration: 1.5,
              delay: flight.delay,
              ease: "easeOut",
              opacity: { times: [0, 0.15, 0.75, 1] },
            }}
            className="absolute -left-4 -top-4 flex h-8 w-8 items-center justify-center rounded-full bg-team1 text-black shadow-[0_4px_18px_rgba(255,214,10,0.5)]"
          >
            <CoinIcon className="h-4 w-4" />
          </motion.span>
        ))}
      </div>
    </div>
  );
}
