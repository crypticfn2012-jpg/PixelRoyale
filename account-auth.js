import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDzh1OaEBqP7i38QJT4YjDB0bhA9_-x_vQ",
  authDomain: "pixelroyale-4c994.firebaseapp.com",
  projectId: "pixelroyale-4c994",
  storageBucket: "pixelroyale-4c994.firebasestorage.app",
  messagingSenderId: "562753226206",
  appId: "1:562753226206:web:ea261c17abeaa46310094f"
};

const restrictedBuild = !!window.PIXELROYALE_DESKTOP || !!(window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.environment !== "disabled");
if (restrictedBuild) {
  window.PRAccount = { currentUser: null, username: "", signIn(){}, openPanel(){} };
} else {
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });
let currentUser = null;
let username = "";
let isDeveloper = false;
const DEVELOPER_EMAIL = "crypticfn2012@gmail.com";
let saveTimer = 0;
let lastSave = Promise.resolve();

function ensurePanel() {
  if (document.getElementById("prAccountOverlay")) return;
  const overlay = document.createElement("div");
  overlay.id = "prAccountOverlay";
  overlay.hidden = true;
  overlay.innerHTML = `<section class="pr-account-card" role="dialog" aria-modal="true" aria-labelledby="prAccountTitle">
    <h2 id="prAccountTitle">YOUR ACCOUNT</h2>
    <p>Manage your PixelRoyale profile and cloud progress.</p>
    <div class="pr-account-email" id="prAccountEmail"></div>
    <label for="prAccountUsername">DISPLAY NAME</label>
    <input id="prAccountUsername" maxlength="18" minlength="3" autocomplete="nickname" placeholder="Choose a username">
    <div class="pr-account-status" id="prAccountStatus" role="status"></div>
    <div class="pr-account-actions"><button class="primary" id="prAccountSaveName">SAVE NAME</button><button id="prAccountClose">CLOSE</button><button id="prAccountSignOut">SIGN OUT</button></div>
  </section>`;
  overlay.addEventListener("click", event => { if (event.target === overlay) overlay.hidden = true; });
  overlay.querySelector("#prAccountClose").addEventListener("click", () => { overlay.hidden = true; });
  overlay.querySelector("#prAccountSaveName").addEventListener("click", updateUsername);
  overlay.querySelector("#prAccountSignOut").addEventListener("click", async () => {
    try { await signOut(auth); overlay.hidden = true; } catch (error) { setStatus(error.message); }
  });
  document.body.appendChild(overlay);
}

function setStatus(message) {
  const el = document.getElementById("prAccountStatus");
  if (el) el.textContent = message || "";
}
function isCrazyGames() {
  return !!(window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.environment !== "disabled");
}
function updateLobby() {
  const prompt = document.getElementById("googleSignInPrompt");
  const lobby = document.getElementById("mn");
  const crazy = isCrazyGames();
  if (prompt) prompt.classList.toggle("h", !!(currentUser || crazy || window.PIXELROYALE_DESKTOP || !lobby || lobby.classList.contains("h")));
  const name = document.getElementById("un");
  const sub = document.getElementById("us");
  const badge = document.getElementById("loginBadge");
  if (currentUser) {
    if (name) name.textContent = username || currentUser.displayName || "PLAYER";
    if (sub) sub.textContent = "Google account · Cloud saves";
    if (badge) badge.textContent = "ACCOUNT";
  }
}
function saveSnapshot(save) {
  const clean = JSON.parse(JSON.stringify(save || {}));
  return clean;
}
async function fetchAndMerge(user) {
  const ref = doc(db, "players", user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const data = snap.data();
    username = String(data.username || user.displayName || "PLAYER").slice(0,18);
    if (data.save && typeof window.pixelAccountMergeSave === "function") window.pixelAccountMergeSave(data.save);
  } else {
    username = String(user.displayName || (user.email || "PLAYER").split("@")[0]).slice(0,18);
    const local = typeof window.pixelAccountGetSave === "function" ? window.pixelAccountGetSave() : null;
    await setDoc(ref, { username, email: user.email || "", save: saveSnapshot(local), createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true });
  }
  const input = document.getElementById("prAccountUsername");
  if (input) input.value = username;
  updateLobby();
  if (typeof window.pixelAccountGetSave === "function") queueSave(window.pixelAccountGetSave());
}
function queueSave(save) {
  if (!currentUser || !save) return;
  const uid = currentUser.uid;
  const snapshot = saveSnapshot(save);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    lastSave = setDoc(doc(db, "players", uid), { save: snapshot, updatedAt: serverTimestamp() }, { merge: true })
      .catch(error => console.warn("PixelRoyale cloud save failed:", error));
  }, 1100);
}
async function updateUsername() {
  if (!currentUser) return;
  const input = document.getElementById("prAccountUsername");
  const next = String(input && input.value || "").trim().replace(/\s+/g, " ");
  if (next.length < 3 || next.length > 18) { setStatus("Username must be 3–18 characters."); return; }
  if (!/^[\p{L}\p{N}_ -]+$/u.test(next)) { setStatus("Use letters, numbers, spaces, _ or - only."); return; }
  try {
    await setDoc(doc(db, "players", currentUser.uid), { username: next, updatedAt: serverTimestamp() }, { merge: true });
    username = next;
    updateLobby();
    setStatus("Username saved.");
  } catch (error) { setStatus("Could not save username: " + error.message); }
}
async function signIn() {
  if (isCrazyGames() || window.PIXELROYALE_DESKTOP) return;
  try {
    const result = await signInWithPopup(auth, provider);
    currentUser = result.user;
    await fetchAndMerge(currentUser);
    updateLobby();
  } catch (error) {
    console.error("Google sign-in failed:", error);
    const message = error.code === "auth/popup-closed-by-user" ? "Sign-in cancelled." :
      error.code === "auth/unauthorized-domain" ? "Add this website domain in Firebase Authentication → Settings → Authorized domains." :
      error.code === "auth/operation-not-allowed" ? "Enable Google in Firebase Authentication → Sign-in method." :
      "Google sign-in failed: " + error.message;
    window.alert(message);
  }
}
function openPanel() {
  if (!currentUser) {
    if (isCrazyGames()) { const btn = document.getElementById("pf"); if (btn) btn.setAttribute("aria-label", "Use CrazyGames sign-in"); }
    else signIn();
    return;
  }
  ensurePanel();
  const overlay = document.getElementById("prAccountOverlay");
  const input = document.getElementById("prAccountUsername");
  const email = document.getElementById("prAccountEmail");
  if (input) input.value = username || currentUser.displayName || "";
  if (email) email.textContent = currentUser.email || "";
  setStatus("");
  overlay.hidden = false;
  input && input.focus();
}
function hasVerifiedGoogleDeveloperAccess(user) {
  return !!(user && user.emailVerified && String(user.email || "").trim().toLowerCase() === DEVELOPER_EMAIL &&
    Array.isArray(user.providerData) && user.providerData.some(provider => provider.providerId === "google.com"));
}
onAuthStateChanged(auth, async user => {
  currentUser = user || null;
  username = "";
  isDeveloper = hasVerifiedGoogleDeveloperAccess(currentUser);
  if (currentUser) {
    try { await fetchAndMerge(currentUser); }
    catch (error) { console.error("PixelRoyale account sync failed:", error); window.alert("Signed in, but cloud save could not load. Check your Firestore setup and security rules."); }
  }
  // Re-apply after cloud merge so a previous cloud snapshot cannot remove developer entitlements.
  if (isDeveloper && typeof window.pixelAccountApplyDeveloper === "function") window.pixelAccountApplyDeveloper();
  updateLobby();
  if (typeof window.ui === "function") window.ui();
});
window.PRAccount = { get currentUser(){ return currentUser; }, get username(){ return username; }, get isDeveloper(){ return isDeveloper; }, signIn, openPanel, queueSave, async flush(){ clearTimeout(saveTimer); await lastSave; } };
}
