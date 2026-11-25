import { getTranslations } from "next-intl/server";

import { routing } from "@/i18n/routing";

import { APP_URL } from "./app-site";
import {
  FACEBOOK_URL,
  INQUIRY_EMAIL,
  INSTAGRAM_URL,
  TIKTOK_URL,
} from "./contact";
import type { CalendarEntry } from "./race-calendar";
import { SITE_ALTERNATE_NAMES, SITE_NAME, SITE_URL } from "./seo";
import { HORSES_TEXT, STABLE_STATS } from "./stable-stats";

/** A full web address on this site (for structured data and social images). */
export const absoluteUrl = (path: string) => new URL(path, SITE_URL).toString();

/**
 * The one address every page, in both languages, uses to say "Al Leith
 * Racing". It is the English homepage (the site's main address), so the
 * English and Arabic pages describe one organization, not two.
 */
const ORGANIZATION_URL = absoluteUrl(`/${routing.defaultLocale}`);
export const ORGANIZATION_ID = `${ORGANIZATION_URL}#organization`;

/**
 * Al Leith Racing as a structured-data entity, written the same on every page
 * that includes it, so search engines and AI answers see one consistent
 * description. Only the description changes with the page's language.
 */
export function organizationNode(description: string) {
  return {
    "@type": "SportsOrganization",
    "@id": ORGANIZATION_ID,
    name: SITE_NAME,
    alternateName: SITE_ALTERNATE_NAMES,
    sport: "Horse racing",
    url: ORGANIZATION_URL,
    logo: absoluteUrl("/leith-logo.png"),
    image: absoluteUrl("/leith-logo.png"),
    description,
    email: INQUIRY_EMAIL,
    sameAs: [INSTAGRAM_URL, TIKTOK_URL, FACEBOOK_URL],
  };
}

/** The organization with the same description the About page gives, in the visitor's language. */
export async function getOrganizationNode(locale: string) {
  const t = await getTranslations({ locale, namespace: "aboutPage" });
  return organizationNode(
    t("lead", {
      horses: HORSES_TEXT,
      stables: STABLE_STATS.stables,
      wins: STABLE_STATS.wins,
    }),
  );
}

/**
 * What a win's structured data says about it: the horse, the category the card
 * shows ("Group 3 · France") and the result note, so the grade a visitor reads
 * is also what search engines and AI answers read.
 */
export const raceDescription = (race: {
  horse: string;
  category: string;
  detail: string;
}) => `${race.horse}: ${race.category}. ${race.detail}`;

/**
 * The fields Google asks for on a race, shared by every page that lists wins:
 * a one-day event that took place, run by its racecourse, won by our horse.
 */
export function raceEventFields(race: {
  isoDate: string;
  horse: string;
  venue: string;
  image: { src: string };
}) {
  return {
    endDate: race.isoDate,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    image: absoluteUrl(race.image.src),
    performer: { "@type": "Thing", name: race.horse },
    organizer: { "@type": "Organization", name: race.venue },
  };
}

/**
 * The upcoming UAE races, one event per race, as the Calendar page lists them.
 * Only what is known is said: the race, its day, its racecourse (which holds
 * the race day), the owner's photo from that racecourse and the race details.
 * No runner or ticket is named, because the published calendar gives neither.
 */
export function upcomingRaceEvents(
  entries: readonly CalendarEntry[],
  pageUrl: string,
) {
  return entries.flatMap((day) =>
    day.races.map((race) => ({
      "@type": "SportsEvent",
      name: race.title,
      url: pageUrl,
      startDate: day.date,
      endDate: day.date,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      sport: "Horse racing",
      description: race.details,
      ...(day.venuePhotoSrc && { image: absoluteUrl(day.venuePhotoSrc) }),
      organizer: { "@type": "Organization", name: day.venueName },
      location: {
        "@type": "Place",
        name: day.venueName,
        address: { "@type": "PostalAddress", addressCountry: "AE" },
      },
    })),
  );
}

/**
 * The members app's page as structured data: the app (named as in the app
 * stores) and the organization that makes it. The page shows the same facts.
 */
export function membersAppJsonLd({
  locale,
  description,
  organization,
}: {
  locale: string;
  description: string;
  organization: ReturnType<typeof organizationNode>;
}) {
  const pageUrl = new URL(`/${locale}`, APP_URL).toString();
  return {
    "@context": "https://schema.org",
    "@graph": [
      organization,
      {
        "@type": "MobileApplication",
        "@id": `${pageUrl}#app`,
        name: SITE_NAME,
        description,
        url: pageUrl,
        inLanguage: locale,
        operatingSystem: "iOS, Android",
        applicationCategory: "SportsApplication",
        publisher: { "@id": ORGANIZATION_ID },
      },
    ],
  };
}
