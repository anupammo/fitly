import * as webpush from "web-push";

let ready = false;

export const pushEnabled = () => Boolean(process.env.VAPID_PRIVATE_KEY && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY);

export function getWebPush() {
  if (!ready) {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "https://fitly-virid-phi.vercel.app", process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
    ready = true;
  }
  return webpush;
}
