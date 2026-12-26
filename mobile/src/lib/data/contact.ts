/**
 * How to reach the stable, and the website pages the app opens: the same facts as the website
 * (client/src/lib/contact.ts). Change both places together.
 */
export const CONTACT = {
  whatsappNumber: '971557347459',
  whatsappDisplay: '+971 55 734 7459',
  email: 'info@al-leithracing.com',
  instagramUrl: 'https://www.instagram.com/alleithracing/',
  instagramHandle: '@alleithracing',
} as const;

const WEBSITE = 'https://al-leithracing.com';

/** The website's pages that the app opens. */
export type WebsitePage = 'privacy' | 'terms' | 'contact';

/** A website page in the app's language, for example https://al-leithracing.com/ar/privacy. */
export function websitePage(language: 'en' | 'ar', page: WebsitePage): string {
  return `${WEBSITE}/${language}/${page}`;
}

/** Opens a WhatsApp chat with the stable. */
export function whatsappLink(): string {
  return `https://wa.me/${CONTACT.whatsappNumber}`;
}
