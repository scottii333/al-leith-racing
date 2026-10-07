import type { Achievement } from "@/lib/achievements";

import { AchievementsRoadmap } from "./AchievementsRoadmap";

export type { Achievement };

export function Achievements(props: {
  heading: string;
  intro: string;
  items: Achievement[];
  viewAllLabel: string;
}) {
  return (
    <section className="bg-background py-16 sm:py-20 lg:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <AchievementsRoadmap {...props} />
      </div>
    </section>
  );
}
