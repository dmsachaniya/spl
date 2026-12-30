import type { Metadata } from "next";
import { Pitch } from "@/components/Pitch";
import { league } from "@/data/league";

export const metadata: Metadata = {
  title: "Sponsors",
  description: `See your brand on the boundary boards and team shirts of the ${league.name}, and tell the committee you are interested.`,
};

export default function Sponsors() {
  return <Pitch />;
}
