import { getFormatter, getTranslations } from "next-intl/server";

import { ACHIEVEMENTS } from "./achievements";
import { formatLongDate } from "./dates";
import { buildRaceDays } from "./race-days";
import type { SearchEntry } from "./search-match";
import { STABLES } from "./stable-stats";

/**
 * Everything the site search can find, in one language: a race report per
 * win (News), each win (Achievements), and the team. Built from the same data the pages show, so a result always
 * matches what you land on. The pages themselves come from the header's menu.
 *
 * In Arabic the English spelling of each name is added as a hidden keyword,
 * so "Karl Burke" finds "كارل بيرك" too.
 */
export async function buildSearchIndex(locale: string): Promise<SearchEntry[]> {
  const format = await getFormatter({ locale });
  // const t = await getTranslations({ locale, namespace: "search" }); // for the hidden horses block
  const tNews = await getTranslations({ locale, namespace: "news" });
  const tWins = await getTranslations({ locale, namespace: "achievements" });
  const tTeam = await getTranslations({ locale, namespace: "team.members" });
  const tCountries = await getTranslations({
    locale,
    namespace: "aboutPage.countries.names",
  });
  const enWins = await getTranslations({
    locale: "en",
    namespace: "achievements",
  });
  const enTeam = await getTranslations({
    locale: "en",
    namespace: "team.members",
  });
  const english = (text: string) => (locale === "en" ? "" : text);

  const news: SearchEntry[] = buildRaceDays((path) => tWins(path), format).map(
    (day) => ({
      group: "news",
      href: `/news#report-${day.key}`,
      title: tNews("headline", { horse: day.horse, venue: day.venue }),
      subtitle: `${day.date} · ${day.race}`,
      keywords: [
        day.category,
        day.detail,
        english(enWins(`items.${day.key}.venue`)),
      ]
        .filter(Boolean)
        .join(" "),
    }),
  );

  const wins: SearchEntry[] = [...ACHIEVEMENTS].reverse().map((win) => ({
    group: "achievements",
    href: `/achievements#win-${win.key}`,
    title: tWins(`items.${win.key}.race`),
    subtitle: [
      win.horse,
      tWins(`items.${win.key}.venue`),
      formatLongDate(format, win.isoDate),
    ].join(" · "),
    keywords: [
      tWins(`items.${win.key}.category`),
      tWins(`items.${win.key}.detail`),
      tCountries(win.country),
      win.grade ?? "",
      english(enWins(`items.${win.key}.venue`)),
    ]
      .filter(Boolean)
      .join(" "),
  }));

  const name = (key: string) => tTeam(`${key}.name`);
  const team: SearchEntry[] = STABLES.flatMap((stable) =>
    stable.trainers.map((key) => ({
      group: "team" as const,
      href: `/team#${key}`,
      title: name(key),
      subtitle: tTeam(`${key}.role`),
      keywords: [
        tTeam(`${key}.bio`),
        tCountries(stable.country),
        english(enTeam(`${key}.name`)),
      ]
        .filter(Boolean)
        .join(" "),
    })),
  );

  // Horses are hidden from search for now, because the Team page no longer
  // lists them under each trainer. Restore this block and `...horses` below.
  /*
  const seen = new Set<string>();
  const horses: SearchEntry[] = STABLES.flatMap((stable) =>
    stable.horses
      .filter((horse) => !seen.has(horse.name) && seen.add(horse.name))
      .map((horse) => ({
        group: "horses" as const,
        href: `/team#${stable.trainers[0]}`,
        title: horse.name,
        subtitle: t("trainedBy", {
          trainers: format.list(stable.trainers.map(name), {
            type: "conjunction",
          }),
        }),
        keywords: [
          tCountries(stable.country),
          ...stable.trainers.map((key) => english(enTeam(`${key}.name`))),
        ]
          .filter(Boolean)
          .join(" "),
      })),
  );
  */

  return [...news, ...wins, ...team];
}
