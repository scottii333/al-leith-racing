import { routing } from "@/i18n/routing";
import { buildSearchIndex } from "@/lib/search-index";

/** The site search's index, one JSON file per language, built once at build time. */
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/search/[locale]">,
) {
  const { locale } = await params;
  return Response.json(await buildSearchIndex(locale));
}
