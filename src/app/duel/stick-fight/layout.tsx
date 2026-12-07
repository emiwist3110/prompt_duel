import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Stick Fight",
  description:
    "Forge a stick fighter from one prompt and battle six AI egos in a best-of-three Phaser arena.",
};

export default function StickFightLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return children;
}
