import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Fitly — Health & Fitness",
    short_name: "Fitly",
    description: "Family health profiles, a daily checklist with rewards, reminders, Indian food calories and free health calculators.",
    start_url: "/today?source=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait",
    background_color: "#f7f9f8",
    theme_color: "#0f9d6b",
    lang: "en-IN",
    dir: "ltr",
    categories: ["health", "fitness", "lifestyle", "food"],
    // Lets the site detect that its own app is already installed (Chrome on Android).
    related_applications: [{ platform: "webapp", url: `${SITE.url}/manifest.webmanifest` }],
    prefer_related_applications: false,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Share a profile from Instagram, Facebook, X, YouTube or LinkedIn straight into Settings.
    share_target: { action: "/settings", method: "GET", params: { title: "title", text: "text", url: "url" } },
    shortcuts: [
      { name: "Today's checklist", short_name: "Today", url: "/today?source=shortcut", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Add a glass of water", short_name: "Water +1", url: "/today?add=water&source=shortcut", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Family", short_name: "Family", url: "/family?source=shortcut", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "BMI calculator", short_name: "BMI", url: "/tools/bmi-calculator?source=shortcut", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
    screenshots: [
      { src: "/screenshots/tracker-narrow.png", sizes: "824x1830", type: "image/png", form_factor: "narrow", label: "Daily tracker for water, steps, food and sleep" },
      { src: "/screenshots/tools-narrow.png", sizes: "824x1830", type: "image/png", form_factor: "narrow", label: "Free BMI and calorie calculators" },
      { src: "/screenshots/home-wide.png", sizes: "1280x800", type: "image/png", form_factor: "wide", label: "Fitly home" },
    ],
  };
}
