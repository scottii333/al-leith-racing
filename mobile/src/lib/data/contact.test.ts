import { CONTACT, websitePage, whatsappLink } from './contact';

describe('contact', () => {
  it("opens the website's legal pages in the app's language", () => {
    expect(websitePage('en', 'privacy')).toBe('https://al-leithracing.com/en/privacy');
    expect(websitePage('ar', 'terms')).toBe('https://al-leithracing.com/ar/terms');
  });

  it("opens the website's contact page in the app's language", () => {
    expect(websitePage('en', 'contact')).toBe('https://al-leithracing.com/en/contact');
    expect(websitePage('ar', 'contact')).toBe('https://al-leithracing.com/ar/contact');
  });

  it('opens WhatsApp with the same number the website shows', () => {
    expect(whatsappLink()).toBe('https://wa.me/971557347459');
    expect(CONTACT.whatsappDisplay.replace(/\D/g, '')).toBe(CONTACT.whatsappNumber);
  });
});
