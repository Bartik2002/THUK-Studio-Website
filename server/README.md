# Studio publishing

Use Node 22.13 or newer. Run `npm ci`, `npm run build`, then `npm start` behind HTTPS. The same API runs with the local Vite dev and preview servers.

Set `ADMIN_PASSWORD` privately on the host. Point `STUDIO_DATA_DIR` at a persistent writable volume for the single Node instance. SQLite stores the posts and uploaded images there. Back up that directory. Sessions last eight hours and expire on restart. Static-only hosting cannot process sign-ins or save posts.

Social loads the public @thuk.studio Instagram profile embed when a visitor selects Load Instagram feed. No social API credentials are required.
