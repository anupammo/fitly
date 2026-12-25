// Digital Asset Links for the Fitly Android app, served at /.well-known/assetlinks.json (see the
// rewrite in next.config.ts). It lets the app open this site full screen, without a URL bar.
// ANDROID_CERT_SHA256: the app's signing certificate fingerprints, comma separated
// (AA:BB:...). With Play App Signing, add the fingerprint Play Console shows as well.
export const dynamic = "force-dynamic";

const PACKAGE = process.env.ANDROID_PACKAGE || "app.fitly.android";
const FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

export function GET() {
  const prints = (process.env.ANDROID_CERT_SHA256 ?? "")
    .split(",")
    .map((x) => x.trim().toUpperCase())
    .filter((x) => FINGERPRINT.test(x));
  const body = prints.length
    ? [{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: PACKAGE, sha256_cert_fingerprints: prints } }]
    : [];
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=3600" } });
}
