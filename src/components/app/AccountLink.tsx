"use client";
// "Google account" on a profile: who it is linked to, and link or unlink it. Each person can link
// their own account; the family owner can also link a profile to someone who joined, or undo a
// wrong link. The linked person's Google photo then shows on that profile on every phone.
import Link from "next/link";
import { linkAccount } from "@/lib/family";
import type { Member } from "@/lib/family";
import { personFor, usePeople } from "@/lib/people";
import { setMyProfile, syncNow, useSync } from "@/lib/sync";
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
        <h3>{tr("Google account")}</h3>
        <p className="muted small">{tr("Sign in with Google to link this profile to its owner's account and show their photo.")}</p>
        <Link href="/account" className="btn btn-sm">
          {tr("Sign in")}
        </Link>
      </section>
    );
  const linked = personFor(info, m.account);
  const mine = m.account === me.id;
  const owner = Boolean(info?.owner);
  const myProfile = s.members.find((x) => x.account === me.id);
  const taken = new Set(s.members.filter((x) => x.account && x.id !== m.id).map((x) => x.account));
  const free = (info?.people ?? []).filter((p) => !taken.has(p.id) && p.id !== m.account);

  const assign = (accountId: string | null, image: string | null) => {
    if (accountId === me.id || (accountId === null && mine)) setMyProfile(accountId ? m.id : null);
    else {
      updateFamily((st) => (accountId ? linkAccount(st, m.id, accountId, image) : unlink(st, m.id)));
      void syncNow();
    }
    fx({ kind: "toast", text: accountId ? tr("Linked. The photo shows on every phone after the next sync.") : tr("Unlinked. The drawn avatar is back.") });
  };

  return (
    <section className="card acct-link">
      <h3>{tr("Google account")}</h3>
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
      {!m.account && !myProfile && (
        <button type="button" className="btn btn-sm" onClick={() => assign(me.id, me.image ?? null)}>
          {tr("This is me: link my Google account")}
        </button>
      )}
      {owner && free.filter((p) => p.id !== me.id).length > 0 && (
        <div className="chips who">
          <span className="label">{tr(m.account ? "Link to someone else instead:" : "Link to a family account:")}</span>
          {free
            .filter((p) => p.id !== me.id)
            .map((p) => (
              <button key={p.id} type="button" onClick={() => assign(p.id, p.image)}>
                {p.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image} alt="" width={22} height={22} className="avatar avatar-photo" referrerPolicy="no-referrer" />
                ) : null}{" "}
                {p.name}
              </button>
            ))}
        </div>
      )}
      {owner && (info?.people.length ?? 0) < 2 && (
        <p className="muted small">
          {tr("To link someone else, invite them first so they sign in with their own Google account.")} <Link href="/account">{tr("Invite to the family")}</Link>
        </p>
      )}
    </section>
  );
}

function unlink(s: ReturnType<typeof useFamily>, memberId: string) {
  const at = new Date().toISOString();
  return {
    ...s,
    members: s.members.map((x) => {
      if (x.id !== memberId) return x;
      const { account: _a, photo: _p, ...rest } = x;
      return { ...rest, linkedAt: at };
    }),
  };
}
