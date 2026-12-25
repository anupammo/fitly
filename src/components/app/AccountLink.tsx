"use client";
// "Google account" on a profile: who it is linked to, and link or unlink it. Each person can link
// their own account; the family owner can also link a profile to someone who joined, or undo a
// wrong link. The linked person's Google photo then shows on that profile on every phone.
import { useState } from "react";
import Link from "next/link";
import { linkAccount } from "@/lib/family";
import type { Member } from "@/lib/family";
import { personFor, usePeople } from "@/lib/people";
import { createInvite, setMyProfile, syncNow, unlinkMember, useSync } from "@/lib/sync";
import { fx, updateFamily, useFamily } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";

export default function AccountLink({ m }: { m: Member }) {
  useLang();
  const s = useFamily();
  const sync = useSync();
  const info = usePeople();
  const me = sync.user;
  if (!me)
    return (
      <section className="card acct-link">
        <h2>{tr("Google account")}</h2>
        <p className="muted small">{tr("Sign in with Google to link this profile to its owner's account and show their photo.")}</p>
        <Link href="/account" className="btn btn-sm">
          {tr("Sign in")}
        </Link>
      </section>
    );
  const linked = personFor(info, m.account);
  const mine = m.account === me.id;
  const owner = Boolean(info?.owner);
  const isSelf = m.relation === "self";
  const hasSelf = s.members.some((x) => x.relation === "self");
  // The "Me" profile is the family owner's. Someone who joined links one of the other profiles.
  const canBeMe = info ? (owner ? isSelf || !hasSelf : !isSelf) : false;
  const whereIs = (account: string) => s.members.find((x) => x.account === account && x.id !== m.id);
  // The owner can link any profile (except "Me") to anyone who shares the family, moving the link if needed.
  const others = owner && !isSelf ? (info?.people ?? []).filter((p) => !p.owner && p.id !== m.account) : [];

  const assign = (accountId: string | null, image: string | null) => {
    if (accountId === me.id) setMyProfile(m.id);
    else {
      updateFamily((st) => (accountId ? linkAccount(st, m.id, accountId, image) : unlinkMember(st, m.id)));
      void syncNow();
    }
    fx({ kind: "toast", text: accountId ? tr("Linked. The photo shows on every phone after the next sync.") : tr("Unlinked. The drawn avatar is back.") });
  };

  return (
    <section className="card acct-link">
      <h2>{tr("Google account")}</h2>
      {m.account ? (
        <div className="acct-row">
          {linked?.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={linked.image} alt="" width={36} height={36} className="avatar avatar-photo" referrerPolicy="no-referrer" />
          ) : null}
          <span>
            <b>{mine ? tr("You ({name})", { name: me.name }) : linked?.name ?? tr("Someone in your family")}</b>
            {linked?.email && <small className="muted">{linked.email}</small>}
          </span>
          {(mine || owner) && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => assign(null, null)}>
              {tr("Unlink")}
            </button>
          )}
        </div>
      ) : (
        <p className="muted small">{tr("Not linked. Link it to show this person's Google photo instead of the drawn avatar.")}</p>
      )}
      {canBeMe && !mine && (
        <button type="button" className="btn btn-sm" onClick={() => assign(me.id, me.image ?? null)}>
          {m.account ? tr("This is me: link my Google account instead") : tr("This is me: link my Google account")}
        </button>
      )}
      {canBeMe && !mine && whereIs(me.id) && (
        <small className="muted">{tr("Your account moves here from {name}'s profile.", { name: whereIs(me.id)!.name })}</small>
      )}
      {others.length > 0 && (
        <div className="chips who">
          <span className="label">{tr(m.account ? "Link to someone else instead:" : "Link to a family account:")}</span>
          {others.map((p) => (
            <button key={p.id} type="button" onClick={() => assign(p.id, p.image)}>
              {p.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image} alt="" width={22} height={22} className="avatar avatar-photo" referrerPolicy="no-referrer" />
              ) : null}{" "}
              {p.name}
              {whereIs(p.id) && <small className="muted"> · {tr("now on {name}", { name: whereIs(p.id)!.name })}</small>}
            </button>
          ))}
        </div>
      )}
      {owner && !isSelf && !mine && <ProfileInvite m={m} />}
    </section>
  );
}

/** "Invite Priya": a link that, when Priya opens it and signs in with Google, links her account to this profile. */
export function ProfileInvite({ m }: { m: Member }) {
  const [state, setState] = useState<"idle" | "busy" | "ready" | "failed">("idle");
  const [url, setUrl] = useState("");
  const make = async () => {
    setState("busy");
    const link = await createInvite(m.id);
    if (!link) return setState("failed");
    setUrl(link);
    setState("ready");
    const text = tr("Join our family on Fitly and link your Google account to your profile ({name}):", { name: m.name });
    if (navigator.share) await navigator.share({ title: "Fitly", text, url: link }).catch(() => {});
    else await navigator.clipboard?.writeText(`${text} ${link}`).catch(() => {});
  };
  return (
    <div className="acct-invite">
      <button type="button" className="btn btn-sm btn-ghost" disabled={state === "busy"} onClick={() => void make()}>
        📨 {m.account ? tr("Send {name} a new link to sign in", { name: m.name }) : tr("Invite {name} to link their Google account", { name: m.name })}
      </button>
      {state === "ready" && (
        <p className="small">
          {tr("Send this link to {name}. When they open it and sign in with Google, their account and photo are linked to this profile.", { name: m.name })}{" "}
          <a href={`https://wa.me/?text=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">
            {tr("Send on WhatsApp")}
          </a>
          <br />
          <code className="acct-url">{url}</code>
        </p>
      )}
      {state === "failed" && <p className="small backup-msg is-bad">{tr("Could not make the link. Check your internet and try again.")}</p>}
    </div>
  );
}
