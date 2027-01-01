// Personal settings that belong to one signed-in person, not the shared family:
// contact numbers (with verification), social profiles and language. Pure helpers, used on both sides.

export type SocialNetwork = "instagram" | "facebook" | "x" | "youtube" | "linkedin";
export type Socials = Partial<Record<SocialNetwork, string>>;

export const SOCIALS: Record<SocialNetwork, { label: string; url: (h: string) => string; hint: string }> = {
  instagram: { label: "Instagram", url: (h) => `https://instagram.com/${h}`, hint: "@yourname" },
  facebook: { label: "Facebook", url: (h) => `https://facebook.com/${h}`, hint: "your.profile" },
  x: { label: "X (Twitter)", url: (h) => `https://x.com/${h}`, hint: "@yourname" },
  youtube: { label: "YouTube", url: (h) => `https://youtube.com/@${h}`, hint: "@channel" },
  linkedin: { label: "LinkedIn", url: (h) => `https://linkedin.com/in/${h}`, hint: "your-name" },
};

const HOSTS: Record<SocialNetwork, RegExp> = {
  instagram: /instagram\.com$/,
  facebook: /(facebook|fb)\.com$/,
  x: /(x|twitter)\.com$/,
  youtube: /youtube\.com$/,
  linkedin: /linkedin\.com$/,
};

/** A handle from "@name", "name" or a profile link. Null when it is not a usable handle. */
export function cleanHandle(network: SocialNetwork, input: string): string | null {
  let v = input.trim();
  if (!v) return null;
  if (/^(https?:\/\/)?([\w-]+\.)*[\w-]+\.\w+\//i.test(v)) {
    try {
      const u = new URL(/^https?:/i.test(v) ? v : `https://${v}`);
      if (!HOSTS[network].test(u.hostname.replace(/^(www|m)\./, ""))) return null;
      const parts = u.pathname.split("/").filter(Boolean);
      v = network === "linkedin" && parts[0] === "in" ? parts[1] ?? "" : parts[0] ?? "";
      if (network === "facebook" && v === "profile.php") v = u.searchParams.get("id") ?? "";
    } catch {
      return null;
    }
  }
  v = v.replace(/^@/, "");
  return /^[\w.\-]{1,60}$/.test(v) ? v : null;
}

/** Which network a pasted or shared profile link belongs to, and its handle. */
export function detectSocial(text: string): { network: SocialNetwork; handle: string } | null {
  const url = text.match(/https?:\/\/\S+|(?:www\.|m\.)?(?:instagram|facebook|fb|x|twitter|youtube|linkedin)\.com\/\S+/i)?.[0];
  if (!url) return null;
  for (const network of Object.keys(SOCIALS) as SocialNetwork[]) {
    const handle = cleanHandle(network, url.replace(/[).,]+$/, ""));
    if (handle && !["share", "p", "reel", "watch", "status", "posts", "stories"].includes(handle.toLowerCase())) return { network, handle };
  }
  return null;
}

export type CountryCode = { code: string; name: string; digits: [number, number] };
export const DIAL_CODES: CountryCode[] = [
  { code: "+91", name: "India", digits: [10, 10] },
  { code: "+880", name: "Bangladesh", digits: [10, 10] },
  { code: "+977", name: "Nepal", digits: [10, 10] },
  { code: "+94", name: "Sri Lanka", digits: [9, 9] },
  { code: "+971", name: "United Arab Emirates", digits: [9, 9] },
  { code: "+966", name: "Saudi Arabia", digits: [9, 9] },
  { code: "+974", name: "Qatar", digits: [8, 8] },
  { code: "+968", name: "Oman", digits: [8, 8] },
  { code: "+965", name: "Kuwait", digits: [8, 8] },
  { code: "+65", name: "Singapore", digits: [8, 8] },
  { code: "+60", name: "Malaysia", digits: [9, 10] },
  { code: "+44", name: "United Kingdom", digits: [10, 10] },
  { code: "+1", name: "USA or Canada", digits: [10, 10] },
  { code: "+61", name: "Australia", digits: [9, 9] },
];

/** "+91 98765 43210", "098765 43210" or "9876543210" with a dial code -> "+919876543210", or null. */
export function normalizePhone(input: string, dial = "+91"): string | null {
  const raw = input.trim();
  let digits = raw.replace(/[^\d]/g, "");
  let code = dial;
  if (raw.startsWith("+") || raw.startsWith("00")) {
    if (raw.startsWith("00")) digits = digits.slice(2);
    const known = [...DIAL_CODES].sort((a, b) => b.code.length - a.code.length).find((c) => digits.startsWith(c.code.slice(1)));
    if (!known) return /^\d{8,15}$/.test(digits) ? `+${digits}` : null;
    code = known.code;
    digits = digits.slice(code.length - 1);
  }
  digits = digits.replace(/^0+/, "");
  const c = DIAL_CODES.find((x) => x.code === code);
  if (!c) return /^\d{6,14}$/.test(digits) ? `${code}${digits}` : null;
  if (code === "+91" && digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length < c.digits[0] || digits.length > c.digits[1]) return null;
  if (code === "+91" && !/^[6-9]/.test(digits)) return null;
  return `${code}${digits}`;
}

/** "+919876543210" -> "+91 ••••• •3210" for showing on screen. */
export const maskPhone = (e164: string | null | undefined) => (e164 ? `${e164.slice(0, e164.length - 10 > 1 ? e164.length - 10 : 3)} ••••• •${e164.slice(-4)}` : "");

/** The person's own number, spaced for reading: "+91 98765 43210". */
export function formatPhone(e164: string | null | undefined): string {
  if (!e164) return "";
  const d = [...DIAL_CODES].sort((a, b) => b.code.length - a.code.length).find((c) => e164.startsWith(c.code));
  const code = d?.code ?? "";
  const rest = e164.slice(code.length);
  const local = rest.length === 10 ? `${rest.slice(0, 5)} ${rest.slice(5)}` : rest.replace(/(\d{3,4})(?=\d{3})/g, "$1 ");
  return `${code} ${local}`.trim();
}

/** What GET /api/settings returns. */
export type SettingsView = {
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  lang: "en" | "hi" | "bn" | null;
  phone: string | null;
  phoneVerified: boolean;
  whatsapp: string | null;
  whatsappVerified: boolean;
  whatsappSame: boolean;
  whatsappTips: boolean;
  socials: Socials;
  verifyAvailable: boolean;
};
