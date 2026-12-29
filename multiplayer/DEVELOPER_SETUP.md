# PixelRoyale Developer Panel — Worker setup

The developer panel uses Firebase Authentication ID tokens and a Cloudflare Worker-side UID allowlist. The Firebase UID is intentionally not stored in public game JavaScript.

After deploying the updated Worker, set the allowlist as a Cloudflare Worker secret (not a Wrangler `vars` entry):

```powershell
cd multiplayer
npx wrangler secret put PR_DEVELOPER_UIDS
```

When prompted, enter the developer Firebase UID supplied to the project owner. For multiple developers, use comma-separated Firebase UIDs. Then deploy the Worker:

```powershell
npx wrangler deploy
```

The Worker fails closed: without the secret, the verification endpoint returns HTTP 503 and no developer access is granted. The browser game can be published independently, but the panel will remain unavailable until the Worker secret is configured and the Worker is redeployed.

## Security model and limits

- The Worker validates the Firebase ID token signature against Google's Secure Token JWKs and checks the Firebase project audience, issuer, expiry, issue time and subject.
- Only a verified token whose subject UID appears in `PR_DEVELOPER_UIDS` is authorised.
- The verification endpoint only answers whether the authenticated UID is authorised; it has no gameplay mutation actions.
- The Worker rejects every `dev_*` WebSocket packet before normal multiplayer handling.
- Cheats are local browser code and only operate during an offline Battle Royale or Box Fights match. They do not alter server state or send developer commands.
- Browser JavaScript is delivered to players and can be inspected or copied. This design prevents ordinary accounts from obtaining server-verified authorisation; it cannot guarantee that client-side code is secret or prevent a modified local client from changing its own offline game.
