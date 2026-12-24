import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { DeleteAccountForm } from "@/components/delete-account/DeleteAccountForm";
import { ContactCta } from "@/components/shared/ContactCta";
import { PageHeader } from "@/components/shared/PageHeader";
import { INQUIRY_EMAIL } from "@/lib/contact";
import { localePath } from "@/lib/locale-path";
import { pageMetadata, SITE_NAME } from "@/lib/seo";
import {
  absoluteUrl,
  getOrganizationNode,
  ORGANIZATION_ID,
} from "@/lib/structured-data";

const H2 =
  "font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-3xl";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "deleteAccountPage" });
  return pageMetadata({
    locale,
    path: "/delete-account",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

/**
 * How to delete an app account: in the app, or with a request form for people
 * who cannot open it. Google Play asks for this address (decision 0066 in
 * mobile/docs).
 */
export default async function DeleteAccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "deleteAccountPage" });
  const tContact = await getTranslations({ locale, namespace: "contactPage" });
  const tCta = await getTranslations({ locale, namespace: "contactCta" });

  const [beforeName, afterName] = t("heading").split(SITE_NAME);
  const steps = t.raw("app.steps") as string[];
  const deleted = t.raw("deleted.items") as string[];
  const stays = t.raw("stays.items") as { name: string; text: string }[];

  const pageUrl = absoluteUrl(`/${locale}/delete-account`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: t("metaTitle"),
        url: pageUrl,
        description: t("metaDescription"),
        inLanguage: locale,
        publisher: { "@id": ORGANIZATION_ID },
      },
      await getOrganizationNode(locale),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Al Leith Racing",
            item: absoluteUrl(localePath(locale)),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: t("heading"),
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <main className="flex-1 bg-background pt-28 pb-20 sm:pt-32 lg:pt-36 lg:pb-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <PageHeader
        heading={
          <>
            {beforeName}
            {/* Kept on one line: in Arabic a name split over two lines reads in the wrong order. */}
            <span className="min-[390px]:whitespace-nowrap">{SITE_NAME}</span>
            {afterName}
          </>
        }
        lead={t("intro")}
      />

      {/* On a phone the form comes last, so people read what goes before they ask for it. */}
      <div className="mx-auto mt-14 grid max-w-6xl items-start gap-12 px-4 sm:px-6 lg:mt-20 lg:grid-cols-[7fr_5fr] lg:gap-14 lg:px-8">
        <div className="min-w-0 space-y-12">
          <section aria-labelledby="delete-in-app">
            <h2 id="delete-in-app" className={H2}>
              {t("app.title")}
            </h2>
            <ol className="mt-5 flex flex-col gap-4">
              {steps.map((step, i) => (
                <li key={step} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className="w-10 shrink-0 font-serif text-2xl leading-none text-accent italic"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <p className="border-s border-accent/30 ps-4 text-base text-pretty text-foreground/80">
                    {step}
                  </p>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-base font-semibold text-pretty text-foreground">
              {t("app.after")}
            </p>
            <a
              href="#request"
              className="mt-2 inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4 transition-colors hover:text-accent lg:hidden"
            >
              {t("app.noApp")}
            </a>
          </section>

          <section
            aria-labelledby="delete-goes"
            className="border-t border-foreground/15 pt-10"
          >
            <h2 id="delete-goes" className={H2}>
              {t("deleted.title")}
            </h2>
            <ul className="mt-5 list-disc space-y-2 ps-6 text-base text-pretty text-foreground/80 marker:text-accent">
              {deleted.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="delete-stays"
            className="border-t border-foreground/15 pt-10"
          >
            <h2 id="delete-stays" className={H2}>
              {t("stays.title")}
            </h2>
            <dl className="mt-5 space-y-4 text-base text-pretty">
              {stays.map((item) => (
                <div key={item.name}>
                  <dt className="font-semibold text-foreground">{item.name}</dt>
                  <dd className="mt-0.5 text-foreground/80">{item.text}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-base text-pretty text-foreground/80">
              {t("stays.after")}
            </p>
          </section>
        </div>

        <section
          id="request"
          aria-labelledby="delete-request"
          className="relative scroll-mt-28 border border-accent/40 bg-beige-100/50 p-5 before:pointer-events-none before:absolute before:inset-1.5 before:border before:border-accent/20 sm:p-6 lg:sticky lg:top-24 keep-light dark:bg-beige-100"
        >
          <h2
            id="delete-request"
            className="font-serif text-2xl font-semibold tracking-tight text-foreground"
          >
            {t("form.title")}
          </h2>
          <p className="mt-2 mb-5 text-sm text-pretty text-muted-foreground">
            {t("form.text")}
          </p>
          <DeleteAccountForm
            recaptchaSiteKey={process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY}
          />
          <p className="mt-5 border-t border-foreground/15 pt-4 text-sm text-muted-foreground">
            {tContact("emailLine")}{" "}
            <a
              href={`mailto:${INQUIRY_EMAIL}`}
              dir="ltr"
              className="font-semibold whitespace-nowrap text-foreground underline underline-offset-4 transition-colors hover:text-accent"
            >
              {INQUIRY_EMAIL}
            </a>
          </p>
        </section>
      </div>

      <ContactCta
        heading={tCta("heading")}
        text={tCta("text")}
        cta={tCta("cta")}
      />
    </main>
  );
}
