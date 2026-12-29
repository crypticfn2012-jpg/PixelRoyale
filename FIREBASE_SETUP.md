# PixelRoyale Google account setup

The browser client uses Firebase Authentication (Google provider) and Cloud Firestore. The Firebase web config in `account-auth.js` is public client configuration; do not add a service-account key or OAuth client secret to the repository.

## One-time Firebase setup
1. Open https://console.firebase.google.com/ and select project `pixelroyale-4c994`.
2. Authentication → Get started → Sign-in method → Google → Enable → Save.
3. Authentication → Settings → Authorized domains. Add `crypticfn2012-jpg.github.io`. For local testing, add `localhost`.
4. Firestore Database → Create database. Choose a region and start in production mode.
5. Firestore Database → Rules. Replace the rules with the contents of `firestore.rules` in this repository and click Publish.

## How it behaves
- Google login is available on the normal browser site only; it is hidden in CrazyGames and the desktop build.
- Existing local progress is merged into the signed-in account on first login. For numeric progress, the higher value is retained; owned-item arrays are combined. Existing equipped choices remain local when merging; cloud account settings are restored on other browsers.
- Subsequent game saves are written locally immediately and queued to Firestore.
- The top-left account card opens profile settings when signed in. The display name can be changed there.
- Signing out leaves the local save on the current browser/device.

Firestore's free Spark quotas apply. If the project exceeds those quotas, Firebase may require a billing-plan change; this implementation does not require a paid authentication feature.
