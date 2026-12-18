// One place for the Fitly logo files, so every notification, toast, share card and link preview
// carries the same brand.
export const BRAND = {
  name: "Fitly",
  /** Full-colour app icon: the large picture inside a notification. */
  icon: "/icons/icon-192.png",
  /** White-on-transparent mark: Android's small status-bar icon. Android keeps only the shape
   *  (alpha) of this image, so a coloured square shows as a blank grey box. */
  badge: "/icons/notify-badge-96.png",
  /** Default link-preview picture for every page that has no picture of its own. */
  og: "/og.png",
  ogSize: { width: 1200, height: 630 },
} as const;

/** The logo as an SVG data URI, for images drawn on the server (link previews). */
export const LOGO_SVG_URI =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#13b47c"/><stop offset="1" stop-color="#0a7c54"/></linearGradient></defs><rect width="512" height="512" rx="112" fill="url(#g)"/><path d="M190 96h164v52H252v50h90v52h-90v84h-62z" fill="#fff"/><path d="M108 400h88l24-38 32 74 28-56h124" fill="none" stroke="#c9f7e3" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  );

/** Notification options every Fitly notification starts from. */
export const notifyBase = () => ({ icon: BRAND.icon, badge: BRAND.badge, lang: document.documentElement.lang || undefined });
