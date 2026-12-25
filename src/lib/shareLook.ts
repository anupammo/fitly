// How each kind of achievement looks when shared: icon, colours and the words around the number.
import type { IconName } from "./family";

export type ShareLook = { icon: IconName; a: string; b: string; chip: string; unit: string };

export const SHARE_LOOK: Record<string, ShareLook> = {
  streak: { icon: "flame", a: "#fdba74", b: "#ea580c", chip: "Health streak", unit: "days in a row" },
  level: { icon: "star", a: "#fde68a", b: "#d97706", chip: "Level up", unit: "healthy-habit level" },
  perfect: { icon: "medal", a: "#6ee7b7", b: "#059669", chip: "Perfect day", unit: "of today's tasks done" },
  week: { icon: "gauge", a: "#93c5fd", b: "#2563eb", chip: "Weekly report", unit: "of family goals hit" },
  challenge: { icon: "rocket", a: "#fda4af", b: "#e11d48", chip: "Family challenge", unit: "of the family goal" },
  badge: { icon: "trophy", a: "#fde68a", b: "#d97706", chip: "Badge earned", unit: "" },
};
