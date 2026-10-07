export const WHATSAPP_NUMBER = "971557347459";
export const WHATSAPP_DISPLAY = "+971 55 734 7459";
export const INSTAGRAM_URL = "https://www.instagram.com/alleithracing/";
export const INSTAGRAM_HANDLE = "@alleithracing";
/** Where website enquiries go, and what they are sent from (sending uses Resend). */
export const INQUIRY_EMAIL = "info@al-leithracing.com";
export const TIKTOK_URL = "https://www.tiktok.com/@.al.laith.stables";
export const TIKTOK_HANDLE = "@.al.laith.stables";
export const FACEBOOK_URL =
  "https://www.facebook.com/profile.php?id=61575973918382";

/** The stable's social profiles, in the order they are shown everywhere. */
export const SOCIAL_LINKS = [
  { key: "instagram", href: INSTAGRAM_URL, handle: INSTAGRAM_HANDLE },
  { key: "tiktok", href: TIKTOK_URL, handle: TIKTOK_HANDLE },
  { key: "facebook", href: FACEBOOK_URL, handle: undefined },
] as const;
