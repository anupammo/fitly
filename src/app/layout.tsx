import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { BRAND } from "@/lib/brand";
import PwaManager from "@/components/PwaManager";
import LangToggle, { T } from "@/components/app/LangToggle";
import HeaderInstall from "@/components/HeaderInstall";
import { HeaderShare } from "@/components/app/LinkShare";
import TabBar from "@/components/app/TabBar";
import Celebrations from "@/components/app/Celebrations";
import ReminderAgent from "@/components/app/ReminderAgent";
import OldDataProbe from "@/components/app/OldDataProbe";
import AlertWatcher from "@/components/app/AlertWatcher";
import SyncAgent from "@/components/app/SyncAgent";
import AppNotice from "@/components/app/AppNotice";
import HealthBridge from "@/components/app/HealthBridge";
import SiteAnalytics from "@/components/SiteAnalytics";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description:
    "Your family's daily health game: health profiles and scores, a daily checklist with XP and badges, reminders, free calculators and calories in Indian food.",
  openGraph: { siteName: SITE.name, type: "website", locale: "en_IN", images: [{ url: BRAND.og, ...BRAND.ogSize, alt: "Fitly" }] },
  twitter: { card: "summary_large_image", images: [BRAND.og] },
  alternates: { canonical: "/" },
  applicationName: SITE.name,
  appleWebApp: { capable: true, title: SITE.name, statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0f9d6b" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1513" },
  ],
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        {/* Before first paint: mark returning families so the homepage shows their day, not sign-up prompts. */}
        <script dangerouslySetInnerHTML={{ __html: `try{var f=JSON.parse(localStorage.getItem("fitly:family:v1")||"null");if(f&&f.members&&f.members.length)document.documentElement.dataset.family="1"}catch(e){}` }} />
      </head>
      <body>
        <header className="site-header">
          <div className="container">
            <Link href="/" className="logo">
              Fit<span>ly</span>
            </Link>
            <nav className="nav" aria-label="Main">
              <Link href="/today"><T>Today</T></Link>
              <Link href="/family"><T>Family</T></Link>
              <Link href="/rewards"><T>Rewards</T></Link>
              <Link href="/dashboard" className="nav-returning"><T>Insights</T></Link>
              <Link href="/tools"><T>Tools</T></Link>
              <Link href="/calories"><T>Food calories</T></Link>
              <Link href="/blog"><T>Blog</T></Link>
            </nav>
            <HeaderShare />
            <Link href="/dashboard" className="header-settings header-dash" aria-label="Insights dashboard" title="Insights dashboard">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M5 20V11M12 20V5M19 20v-6" />
              </svg>
            </Link>
            <Link href="/settings" className="header-settings" aria-label="Settings" title="Settings">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
              </svg>
            </Link>
            <LangToggle compact />
            <HeaderInstall />
          </div>
        </header>
        <main>
          <div className="container">
            <AppNotice />
            <HealthBridge />
            {children}
          </div>
        </main>
        <footer className="site-footer">
          <div className="container">
            <nav aria-label="Footer">
              <Link href="/today"><T>Daily checklist</T></Link>
              <Link href="/family"><T>Family health</T></Link>
              <Link href="/reminders"><T>Reminders</T></Link>
              <Link href="/tools"><T>All tools</T></Link>
              <Link href="/tracker"><T>Food and water tracker</T></Link>
              <Link href="/calories"><T>Indian food calories</T></Link>
              <Link href="/blog"><T>Blog</T></Link>
              <Link href="/settings"><T>Settings</T></Link>
              <Link href="/account"><T>Account and backup</T></Link>
              <Link href="/install"><T>Install the app</T></Link>
              <Link href="/about"><T>About & disclaimer</T></Link>
              <Link href="/privacy"><T>Privacy</T></Link>
              <Link href="/terms"><T>Terms</T></Link>
              <Link href="/help"><T>Help and feedback</T></Link>
            </nav>
            <p>
              <T>Fitly provides general health information, not medical advice. Always consult a qualified doctor for diagnosis or treatment.</T>
            </p>
            <p>
              © {new Date().getFullYear()} Fitly · <a href="https://anupammondal.in/" target="_blank" rel="noopener"><T>Made by Anupam Mondal</T></a>
            </p>
          </div>
        </footer>
        <TabBar />
        <Celebrations />
        <ReminderAgent />
        <AlertWatcher />
        <OldDataProbe />
        <SyncAgent />
        <PwaManager />
        <SiteAnalytics />
      </body>
    </html>
  );
}
