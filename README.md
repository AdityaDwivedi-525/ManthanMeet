# ManthanMeet

Browser-based meeting rooms with React, Express, Socket.IO and WebRTC; MongoDB stores user accounts and meeting history.

## Local development
Install deps with npm ci in both frontend and backend. For normal local development, configure a gitignored backend/.env using backend/.env.example, with your local MongoDB URI, NODE_ENV=development and APP_ORIGINS=http://localhost:5173. Run npm run dev in backend, and npm run dev in frontend. The backend runs on port 8080 by default. For an isolated local sample account (no MongoDB, camera/mic default off), run node backend/demo.mjs from repository root, then npm run dev in frontend. Local sample user: demo / ManthanDemo-2026. In-memory account/history data is disposable, not production.

Run backend integration tests from root: node --test backend/test/ice.test.js backend/test/integration.test.js. Frontend: npm run lint and npm run build.

## Production
Configure a new, rotated MongoDB URI privately as MONGODB_URI in the backend hosting environment. Never commit credentials. Set NODE_ENV=production and APP_ORIGINS to the deployed frontend's exact HTTPS origin(s). Set VITE_API_URL when building the frontend. Deploy the frontend and backend together because signaling and session APIs have changed. Use an SPA fallback for all app routes, including /join/<code>, /meet/<code> and /home. Existing users must sign in again because sessions now use hashed expiring tokens via the Authorization header.

Local WebRTC uses STUN; restrictive networks require a properly configured TURN service with short-lived credentials. No claim of guaranteed HD or universal connectivity. Auth is rate-limited per running backend, rooms are capped at eight peers, meeting chat is ephemeral (last 100 messages; an unexpectedly empty room is retained for two minutes, then erased). A deliberate last leave closes it immediately. Reloading the same browser tab restores an admitted meeting session; reopening the browser offers a short-lived explicit resume option. A mobile operating system can still pause camera/audio in the background; the app cannot force those devices to remain active. Scale-out would need shared rate-limits, Socket.IO adapter and/or media infrastructure. Meeting invitations are links, not an enterprise access-control system.

Important: the previous Git history contained a hardcoded database connection credential. Rotate it in MongoDB Atlas and update the backend environment before any automatic deploy. Do not rewrite shared Git history without approval.

### Optional TURN relay
The signed-in client obtains two-hour, user-scoped ICE credentials through the backend, with a daily issuance cap and cached allocations. Provide Cloudflare Realtime TURN key ID and secret only in the backend host environment after configuring an appropriate usage/spend limit. This is optional and off by default; no secret belongs in Vite settings. Guest calls keep STUN only. A TURN key is not a guaranteed cost cap; configure provider limits before enabling it. The local test mocks the provider and does not consume external relay usage.
