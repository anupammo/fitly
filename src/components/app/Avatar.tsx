"use client";
// Vector family avatars: gradient badge, skin tone and hair style chosen from the profile.
import type { Member } from "@/lib/family";
import { safePhoto, stageOf } from "@/lib/family";
import { useState } from "react";
import { personFor, usePeople } from "@/lib/people";

export const AVATAR_COLORS: [string, string][] = [
  ["#7ee8b8", "#0f9d6b"],
  ["#8ec5ff", "#2563eb"],
  ["#ffb4c8", "#e11d5a"],
  ["#ffd38a", "#ea8a00"],
  ["#c9b8ff", "#7c3aed"],
  ["#8ff0e6", "#0d9488"],
  ["#ffb59a", "#e5532d"],
  ["#d6e0ea", "#64748b"],
];
const SKIN = ["#f3c89b", "#e2ad7a", "#c98c5a", "#a8703f"];

type Look = "man" | "woman" | "boy" | "girl" | "grandpa" | "grandma";

export function lookOf(m: Pick<Member, "sex" | "birthYear">, year: number): Look {
  const st = stageOf(year - m.birthYear);
  if (st === "child" || st === "teen") return m.sex === "female" ? "girl" : "boy";
  if (st === "senior") return m.sex === "female" ? "grandma" : "grandpa";
  return m.sex === "female" ? "woman" : "man";
}

/** Google serves its profile pictures at any size: ask for one sharp enough for this screen. */
const sized = (url: string, px: number) => (/=s\d+(-c)?$/.test(url) ? url.replace(/=s\d+(-c)?$/, `=s${px}-c`) : url);

type AvatarMember = Pick<Member, "sex" | "birthYear" | "avatar" | "id"> & { photo?: string; account?: string };

/** The person's Google photo when their profile is linked to their account, otherwise the drawn avatar. */
export default function Avatar({ member, size = 48, year }: { member: AvatarMember; size?: number; year: number }) {
  // The linked person's current Google picture when we know it, else the one saved with the profile.
  // A profile with no linked account always shows the drawn avatar, never someone else's photo.
  const people = usePeople();
  const live = personFor(people, member.account)?.image;
  const photo = member.account ? safePhoto(live) ?? safePhoto(member.photo) : undefined;
  const [broken, setBroken] = useState<string | null>(null);
  if (photo && broken !== photo)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={sized(photo, Math.min(256, Math.ceil(size * 2)))} alt="" width={size} height={size} className="avatar avatar-photo" referrerPolicy="no-referrer" loading="lazy" onError={() => setBroken(photo)} />
    );
  return <Drawn member={member} size={size} year={year} />;
}

function Drawn({ member, size, year }: { member: AvatarMember; size: number; year: number }) {
  const [a, b] = AVATAR_COLORS[member.avatar % AVATAR_COLORS.length];
  const skin = SKIN[(member.avatar + member.birthYear) % SKIN.length];
  const look = lookOf(member, year);
  const hair = look === "grandpa" || look === "grandma" ? "#d9dde3" : "#2b1d16";
  const small = look === "boy" || look === "girl";
  const headY = small ? 30 : 27;
  const r = small ? 10 : 11;
  const id = `av-${member.avatar % AVATAR_COLORS.length}`;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className="avatar" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
        <clipPath id="av-clip">
          <circle cx="32" cy="32" r="32" />
        </clipPath>
      </defs>
      <circle cx="32" cy="32" r="32" fill={`url(#${id})`} />
      <g clipPath="url(#av-clip)">
        {(look === "woman" || look === "girl") && <path d={`M${32 - r - 4} ${headY}c0-10 6-15 ${r + 4} -15s${r + 4} 5 ${r + 4} 15v18H${32 - r - 4}Z`} fill={hair} />}
        {look === "grandma" && <circle cx="32" cy={headY - r - 2} r="6" fill={hair} />}
        <path d={small ? "M14 66c1-11 8-17 18-17s17 6 18 17Z" : "M10 66c1-13 10-20 22-20s21 7 22 20Z"} fill="#ffffff" fillOpacity="0.92" />
        <rect x="28" y={headY + r - 3} width="8" height="7" rx="3" fill={skin} />
        <circle cx="32" cy={headY} r={r} fill={skin} />
        {(look === "man" || look === "boy") && <path d={`M${32 - r} ${headY - 1}c0-8 5-${r} ${r} -${r}s${r} 3 ${r} ${r}c-3-3-7-4-${r} -4s-${r - 3} 1-${r} 4Z`} fill={hair} />}
        {look === "grandpa" && <path d={`M${32 - r} ${headY - 2}c1-5 4-8 ${r} -8s${r - 1} 3 ${r} 8c-2-2-5-3-${r} -3s-${r - 2} 1-${r} 3Z`} fill={hair} />}
        {(look === "woman" || look === "girl" || look === "grandma") && <path d={`M${32 - r} ${headY - 1}c1-6 5-${r - 1} ${r} -${r - 1}s${r - 1} 4 ${r} ${r - 1}c-4-2-8-5-${r - 2} -5s-${r - 4} 3-${r + 2} 5Z`} fill={hair} />}
        {(look === "grandpa" || look === "grandma") && (
          <g fill="none" stroke="#3b3b3b" strokeWidth="1.3">
            <circle cx={28} cy={headY + 1} r="3" />
            <circle cx={36} cy={headY + 1} r="3" />
            <path d={`M31 ${headY + 1}h2`} />
          </g>
        )}
        <circle cx="28.5" cy={headY + 1} r="1.3" fill="#2b1d16" />
        <circle cx="35.5" cy={headY + 1} r="1.3" fill="#2b1d16" />
        <path d={`M29 ${headY + 5.5}c2 1.6 4 1.6 6 0`} stroke="#8a4b2f" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      </g>
      <circle cx="32" cy="32" r="31" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" />
    </svg>
  );
}
