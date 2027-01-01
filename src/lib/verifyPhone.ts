// Sends and checks one-time codes for phone and WhatsApp numbers through Twilio Verify.
// Twilio creates, sends and checks the code itself, so Fitly never stores a code.
// Off until TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_VERIFY_SID are set on the deployment.

export type Channel = "sms" | "whatsapp";

export const verifyConfigured = () => Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_VERIFY_SID);

async function call(path: "Verifications" | "VerificationCheck", form: Record<string, string>): Promise<{ ok: boolean; status?: string; code?: number }> {
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");
  const res = await fetch(`https://verify.twilio.com/v2/Services/${process.env.TWILIO_VERIFY_SID}/${path}`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form),
    cache: "no-store",
  });
  const j = (await res.json().catch(() => ({}))) as { status?: string; code?: number };
  return { ok: res.ok, status: j.status, code: j.code };
}

/** Send a code. Returns an error message for the person, or null when it was sent. */
export async function sendCode(to: string, channel: Channel): Promise<string | null> {
  const r = await call("Verifications", { To: to, Channel: channel });
  if (r.ok) return null;
  if (r.code === 60200 || r.code === 60205) return "This number can't receive codes. Check it and try again.";
  if (r.code === 60203) return "Too many codes sent to this number. Try again later.";
  return channel === "whatsapp" ? "Couldn't send the WhatsApp code. Is WhatsApp set up on this number?" : "Couldn't send the code. Try again in a minute.";
}

/** True when the code is right. */
export async function checkCode(to: string, code: string): Promise<boolean> {
  const r = await call("VerificationCheck", { To: to, Code: code });
  return r.ok && r.status === "approved";
}
