import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ContactChannels } from "@/components/contact/ContactChannels";
import { ContactForm } from "@/components/contact/ContactForm";
import { INQUIRY_EMAIL, WHATSAPP_DISPLAY } from "@/lib/contact";
import { CONCERNS } from "@/lib/contact-fields";
import { pageMetadata } from "@/lib/seo";
import {
  absoluteUrl,
  getOrganizationNode,
  ORGANIZATION_ID,
} from "@/lib/structured-data";
import stables from "../../../../public/images/stable/dirt-track-close-finish.jpg";
import { localePath } from "@/lib/locale-path";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contactPage" });
  return pageMetadata({
    locale,
    path: "/contact",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "contactPage" });
  const tForm = await getTranslations({
    locale,
    namespace: "contactPage.form",
  });
  const tWhatsapp = await getTranslations({ locale, namespace: "contact" });
  const tFooter = await getTranslations({ locale, namespace: "footer" });
  const tCalendar = await getTranslations({ locale, namespace: "calendar" });

  const tNav = await getTranslations({ locale, namespace: "nav" });
  const pageUrl = absoluteUrl(`/${locale}/contact`);
  const organization = await getOrganizationNode(locale);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ContactPage",
        name: t("metaTitle"),
        url: pageUrl,
        description: t("metaDescription"),
        inLanguage: locale,
        mainEntity: { "@id": ORGANIZATION_ID },
      },
      { ...organization, telephone: WHATSAPP_DISPLAY, email: INQUIRY_EMAIL },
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
            name: tNav("contact"),
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <main className="flex-1 bg-background pt-28 pb-16 sm:pt-32 sm:pb-20 lg:pt-36 lg:pb-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div>
          <p className="font-serif text-lg text-accent italic">
            {t("eyebrow")}
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            {t("heading")}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-muted-foreground">
            {t("intro")}
          </p>
        </div>

        <div className="mt-12 grid items-start gap-10 lg:mt-16 lg:grid-cols-[7fr_5fr] lg:gap-14">
          <div className="lg:sticky lg:top-24">
            <section
              aria-labelledby="contact-form-title"
              className="relative border border-accent/40 bg-beige-100/50 p-5 before:pointer-events-none before:absolute before:inset-1.5 before:border before:border-accent/20 sm:p-6 keep-light dark:bg-beige-100"
            >
              <h2
                id="contact-form-title"
                className="mb-3 font-serif text-2xl font-semibold tracking-tight text-foreground"
              >
                {t("formTitle")}
              </h2>
              <ContactForm
                labels={{
                  required: tForm("required"),
                  fullName: tForm("fullName"),
                  fullNamePlaceholder: tForm("fullNamePlaceholder"),
                  email: tForm("email"),
                  emailPlaceholder: tForm("emailPlaceholder"),
                  mobile: tForm("mobile"),
                  mobilePlaceholder: tForm("mobilePlaceholder"),
                  countryCode: tForm("countryCode"),
                  countrySearch: tForm("countrySearch"),
                  countryEmpty: tForm("countryEmpty"),
                  phoneCheck: tForm("phoneCheck"),
                  phoneCheckInvalid: tForm.raw("phoneCheckInvalid") as string,
                  whatsapp: tForm("whatsapp"),
                  yes: tForm("yes"),
                  no: tForm("no"),
                  concern: tForm("concern"),
                  concernPlaceholder: tForm("concernPlaceholder"),
                  concerns: Object.fromEntries(
                    CONCERNS.map((key) => [key, t(`concerns.${key}`)]),
                  ) as Record<(typeof CONCERNS)[number], string>,
                  message: tForm("message"),
                  messagePlaceholder: tForm("messagePlaceholder"),
                  counter: tForm.raw("counter") as string,
                  submit: tForm("submit"),
                  errors: Object.fromEntries(
                    (
                      ["required", "invalid", "tooShort", "tooLong"] as const
                    ).map((key) => [key, t(`errors.${key}`)]),
                  ),
                  successTitle: tForm("successTitle"),
                  successText: tForm("successText"),
                  another: tForm("another"),
                  sending: tForm("sending"),
                  sendError: tForm("sendError", { email: INQUIRY_EMAIL }),
                  captchaRequired: tForm("captchaRequired"),
                }}
                recaptchaSiteKey={process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY}
              />
            </section>
          </div>

          <div>
            <aside aria-labelledby="contact-side-title">
              <h2
                id="contact-side-title"
                className="font-serif text-2xl font-semibold tracking-tight text-foreground"
              >
                {t("sideTitle")}
              </h2>
              <p className="mt-2 max-w-md text-sm text-pretty text-muted-foreground">
                {t("sideText")}
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                {t("emailLine")}{" "}
                <a
                  href={`mailto:${INQUIRY_EMAIL}`}
                  dir="ltr"
                  className="font-semibold text-foreground underline underline-offset-4 transition-colors hover:text-accent"
                >
                  {INQUIRY_EMAIL}
                </a>
              </p>
              <ContactChannels
                className="mt-6"
                whatsapp={{
                  label: tWhatsapp("whatsapp.label"),
                  hint: tWhatsapp("whatsapp.hint"),
                }}
                socials={{
                  instagram: tFooter("social.instagram"),
                  tiktok: tFooter("social.tiktok"),
                  facebook: tFooter("social.facebook"),
                }}
                followHint={tWhatsapp("instagram.hint")}
                openInNewTab={tCalendar("labels.openInNewTab")}
              />
              <div className="mt-10">
                <h3 className="font-serif text-xl font-semibold text-foreground">
                  {t("nextTitle")}
                </h3>
                <ol className="mt-4 flex flex-col gap-4">
                  {(["read", "reply", "meet"] as const).map((step, i) => (
                    <li key={step} className="flex gap-4">
                      <span
                        aria-hidden="true"
                        className="w-10 shrink-0 font-serif text-2xl leading-none text-accent italic"
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <div className="border-s border-accent/30 ps-4">
                        <p className="font-semibold text-foreground">
                          {t(`steps.${step}.title`)}
                        </p>
                        <p className="mt-0.5 text-sm text-pretty text-muted-foreground">
                          {t(`steps.${step}.text`)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <figure className="relative mt-10 border border-accent/40 bg-beige-100/50 p-2 keep-light dark:bg-beige-100">
                <div className="relative aspect-video overflow-hidden bg-navy-800">
                  <Image
                    src={stables}
                    alt={t("visitAlt")}
                    fill
                    sizes="(min-width: 1024px) 440px, 92vw"
                    placeholder="blur"
                    className="object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-navy-950/75 to-transparent"
                  />
                </div>
                <figcaption className="px-3 pt-4 pb-2">
                  <h3 className="font-serif text-xl font-semibold text-foreground">
                    {t("visitTitle")}
                  </h3>
                  <p className="mt-1.5 text-sm text-pretty text-foreground/80">
                    {t("visitText")}
                  </p>
                </figcaption>
              </figure>
            </aside>
          </div>
        </div>
      </div>
    </main>
  );
}
