// Pure read-only preflight. Do not print credential values.
import fs from "node:fs";
const app = JSON.parse(fs.readFileSync("app.json", "utf8")).expo;
const prod = JSON.parse(fs.readFileSync("eas.json", "utf8")).build.production;
const env = process.env;
let issues = 0;
function check(ok, label) {
  console.log((ok ? "PASS" : "BLOCKED") + "  " + label);
  if (!ok) issues++;
}
check(
  app.name === "Habirove" && app.ios.bundleIdentifier === app.android.package,
  "Brand and package identity",
);
check(
  prod.distribution === "store" &&
    prod.android.buildType === "app-bundle" &&
    prod.autoIncrement,
  "Store profile, version increments and AAB output",
);
check(
  /^pk_live_/.test(env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || ""),
  "Clerk production publishable key",
);
check(
  /^https:\/\/[^/]+\/?$/.test(env.EXPO_PUBLIC_SUPABASE_URL || ""),
  "Supabase production URL",
);
check(
  /^sb_publishable_/.test(env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ""),
  "Supabase publishable key for public reads",
);
check(
  /^[1-9]\d?$/.test(env.EXPO_PUBLIC_DELETION_DAYS || ""),
  "Confirmed deletion window in days",
);
check(
  !Object.keys(env).some(
    (k) =>
      /^EXPO_PUBLIC_/.test(k) &&
      /(SECRET|SERVICE_ROLE|PRIVATE_KEY|PASSWORD)/.test(k),
  ),
  "No private credential variable exposed to the client",
);
const sites = [
  ["support/", "Habirove app support"],
  ["delete-account/", "Delete your Habirove account"],
  ["privacy.html", "Habirove mobile app"],
];
if (process.argv.includes("--live")) {
  for (const [path, marker] of sites) {
    let ok = false;
    try {
      const r = await fetch("https://www.habirove.com/" + path, {
        signal: AbortSignal.timeout(8000),
      });
      const body = await r.text();
      ok =
        r.ok &&
        body.includes(marker) &&
        (path !== "delete-account/" ||
          body.includes("up to " + env.EXPO_PUBLIC_DELETION_DAYS + " days"));
    } catch {}
    check(ok, "Live " + path);
  }
} else console.log("SKIP  Public links. Add --live after deployment.");
console.log(
  "Separate checks still required for SQL, inbox operations, review credentials, device permissions, privacy declarations and signed builds.",
);
if (issues) process.exitCode = 1;
