import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const worker = readFileSync(new URL("../multiplayer/src/index.js", import.meta.url), "utf8");
const auth = readFileSync(new URL("../account-auth.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../developer-panel.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

function extractFunction(source, name) {
  const start = source.indexOf("function " + name + "(");
  assert.notEqual(start, -1, "Missing " + name);
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") depth++;
    else if (source[i] === "}" && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error("Unclosed " + name);
}
const allowSource = extractFunction(worker, "developerUidAllowed");
const commandSource = extractFunction(worker, "isDeveloperCommand");
const context = {};
vm.runInNewContext(allowSource + "\n" + commandSource +
  "\nthis.allowed=developerUidAllowed('firebase-owner-test-uid','firebase-owner-test-uid');" +
  "\nthis.denied=developerUidAllowed('other-uid','firebase-owner-test-uid');" +
  "\nthis.bad=developerUidAllowed('firebase-owner-test-uid','');" +
  "\nthis.command=isDeveloperCommand({type:'dev_teleport'});" +
  "\nthis.normal=!isDeveloperCommand({type:'state'});", context);
assert.equal(context.allowed, true);
assert.equal(context.denied, false);
assert.equal(context.bad, false);
assert.equal(context.command, true);
assert.equal(context.normal, true);

assert.match(worker, /verifyFirebaseIdToken\\(match\\[1\\]\\)/, "Worker must verify the bearer Firebase ID token");
assert.match(worker, /access-control-allow-headers": "Content-Type, Authorization"/, "Developer verification CORS must allow the Firebase Authorization header");
assert.match(worker, /claims\.aud !== FIREBASE_PROJECT_ID/, "Firebase project audience must be checked");
assert.match(worker, /crypto\.subtle\.verify/, "Worker must verify the JWT signature cryptographically");
assert.match(worker, /claims\.exp <= now/, "Expired Firebase tokens must be rejected");
assert.match(worker, /typeof claims\.sub !== "string"/, "Firebase token subject must be a UID string");
assert.match(worker, /if \(!env\.PR_DEVELOPER_UIDS\)[\s\S]*?503/, "Missing server allowlist must fail closed");
assert.ok(worker.indexOf("if (isDeveloperCommand(data))") < worker.indexOf('if (!a.roomCode || a.status !== "room")'), "Developer packets must be rejected even before a WebSocket joins a room");
assert.match(worker, /claims\.iss !== "https:\/\/securetoken\.google\.com\/" \+ FIREBASE_PROJECT_ID/, "Firebase token issuer must be checked");
assert.match(worker, /developerUidAllowed\(uid, env\.PR_DEVELOPER_UIDS\)/, "Worker must use its server-side UID allowlist");
assert.match(worker, /if \(isDeveloperCommand\(data\)\)[\s\S]*?return;/, "Worker must reject developer WebSocket packets");
assert.doesNotMatch(auth, /DEVELOPER_EMAIL|hasVerifiedGoogleDeveloperAccess/, "Client-side email checks must be removed");
assert.match(auth, /currentUser\.getIdToken/, "Client must present a Firebase ID token for server verification");
assert.match(auth, /api\/developer\/verify/, "Client must call the Worker verification endpoint");
assert.doesNotMatch(panel, /localStorage|DEVELOPER_EMAIL|crypticfn2012@gmail\.com/, "Developer panel must not use localStorage or an email allowlist");
assert.match(panel, /!mpOnline/, "Developer tools must require an offline match");
assert.match(panel, /mpSocket\.readyState !== WebSocket\.OPEN/, "Developer tools must reject an active WebSocket");
assert.match(panel, /function offlineMatch\(\)/, "Developer actions must share the offline guard");
assert.match(panel, /if \(!offlineMatch\(\)\) return closePanel\(\)/, "Bot actions must fail closed outside offline matches");
assert.match(html, /developer-panel\.js/, "Developer panel module must be loaded");
assert.match(html, /verifyDeveloperAccess\(\)/, "Existing developer progression grants must verify server permission");

console.log("Developer security checks passed: UID allowlist, Firebase token verification path, offline-only client guards, no email/localStorage authorisation and multiplayer packet rejection.");
