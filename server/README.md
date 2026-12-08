# Studio publishing

Use Node 22.13 or newer. Run `npm ci`, `npm run build`, then `npm start` behind HTTPS. The same API runs with the local Vite dev and preview servers.

Set `ADMIN_PASSWORD` privately on the host. Point `STUDIO_DATA_DIR` at a persistent writable volume for the single Node instance. SQLite stores the posts and uploaded images there. Back up that directory. Sessions last eight hours and expire on restart. Static-only hosting cannot process sign-ins or save posts.

For Instagram, set `INSTAGRAM_TOKEN` to an Instagram Login token for the studio professional account with media read access. For LinkedIn, set `LINKEDIN_TOKEN` with organization social read permission and `LINKEDIN_ORG_ID` to the company's numeric ID. Set `LINKEDIN_VERSION` when changing API version. Restart after configuring credentials. The feeds paginate through available posts and cache results for five minutes. Each profile link remains available when its provider is disconnected.
