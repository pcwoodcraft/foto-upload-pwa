# AGENTS.md — PCW Foto-upload (PWA)

Mobile web app (PWA) for uploading assembly/workshop photos to project folders
on the company Shared Drive. Auth via `UPLOAD_KEY`.
Requests go to the old Apps Script `/exec` URL, which **proxies to the Supabase edge function**
(`../woodworking-manager-api/`); the edge function delegates the Drive work back to the Google
worker (`../woodworking-manager-gas/src/PhotoUpload.js`, `SocialPosts.js`).
Live at https://pcwoodcraft.github.io/foto-upload-pwa/
Live overview: `../woodworking-manager-stav-a-plan.md`.

## Critical facts (read first)

- **`UPLOAD_KEY` is a secret and must never be hardcoded or committed** — unlike
  the workshop app. It reaches the build via the `VITE_UPLOAD_KEY` GitHub secret;
  locally via `.env` (gitignored, see `.env.example`). If you see a key in code,
  that's a bug to report, not a pattern to follow.
- **Pushing to `main` deploys to production** (GitHub Actions → GitHub Pages,
  secrets injected at build time). Commit to `main` only when `npm run build` passes.
- **The API allows only the whitelisted upload actions** — `UPLOAD_ACTIONS` in
  `../woodworking-manager-api/supabase/functions/api/perm/permMap.ts` (**not** in the old GAS
  repo). New data needs = backend change + whitelist approval first. This app uses the nested
  `{ uploadKey, action, payload }` envelope (like the web manager, unlike the workshop app's
  flat body).
- **The two-phase upload flow is deliberate** (`src/uploadQueue.js`): the original
  goes straight to Drive via a resumable session URL (PUT), with a base64 fallback
  through GAS when the session or PUT fails; then a watermarked web version
  (canvas, max 1920 px, JPEG 0.82, PCW logo bottom-right) is uploaded separately.
  Every item carries a `clientId` for server-side idempotency — never remove it.
- **PWA specifics:** `vite-plugin-pwa` with `registerType: 'autoUpdate'`;
  `base`/`scope`/`start_url` are `/foto-upload-pwa/` (GitHub Pages subfolder) —
  don't change them. Users may have a stale service worker for one load after deploy.
- **Uploader identity** = 6-digit code verified server-side (`verifyUploaderCode`, table
  `uploaders` in Supabase) + `deviceId`. Codes never leave the server.
- **`Content-Type: text/plain` is intentional** (Apps Script can't handle CORS preflight).

## Commands

- `cp .env.example .env` (fill `VITE_UPLOAD_KEY` from GAS `printKeys()`), then
  `npm install`, `npm run dev`.
- `npm run build` must pass before any commit — it is the definition of "done"
  (no tests, no linter configured).
- Deploy = commit + push to `main`. Report the commit hash in your summary.

## Conventions

- All UI text in **Slovak**, phrased for workers on site (mobile, one hand,
  daylight). Dark theme, minimal screens — keep it that way.
- Match existing file roles: `api.js` (only server access), `uploadQueue.js`
  (upload orchestration + retry backoff), `imageProcessing.js` (canvas/watermark),
  `storage.js` (persistence), `App.jsx` (UI).

## Autonomy & approvals

Work autonomously through the whole approved scope. Search this repo and the
backend repo before asking. **Never without explicit approval:** key/secret
handling changes, manifest/`base` changes, adding dependencies, changing the
GitHub Actions workflow, changes requiring a new backend whitelist entry.

## Testing & completion

Provide a **manual test checklist in Slovak** (including one flaky-network
scenario). State whether a backend deploy is needed. Finish with: what changed
and why, affected files, commit hash, risks, manual steps for Peter.

## Communication

Respond in **Slovak**. Peter has strong technical thinking but is not a
professional developer: lead with what the change means in the app, explain
jargon in one sentence. Never simplify into inaccuracy.

## Git checkpoints

- After a user-approved write task, review the diff and run relevant checks.
- Work on a `codex/*` or `agent/*` branch.
- Commit only files from the current task, then push with
  `git push -u origin HEAD` when the branch cannot deploy production.
- Never automatically push `main` or `master`, force-push, create tags, merge,
  publish, or deploy.
- Do not commit or push a read-only audit, failed checks, incomplete work, or
  unrelated changes; report the exact reason.
