# Plugin Registration Queue

A shared booking queue built from [Ruudstack](https://github.com/kalleruud/ruudstack/tree/fb8e8892ed97590d32f2322a40aacb41bf9fc31b). Bun serves React, tRPC and live updates on one port. Drizzle manages SQLite. Run one app instance per data directory. The subscription event bus and expiry timer run in that process.

## Start a new installation

Copy `.env.example` to `.env`, set a private `GODMODE` password and list the queues in `TABS` as comma-separated display names. Use a trusted network and HTTPS. Anyone with access can read the queues and create a browser identity. The optional godmode password in settings is saved in that browser, so use it only on a trusted device.

For Docker, create the data directory and give the container's `bun` user (UID 1000) read and write access. The default bind mount is `./data`. Set `DATA_DIR` for a different host directory or `HOST_PORT` to change the published port.

- To build locally, run `docker compose up --build -d`.
- To use the published image, set `APP_IMAGE=<DOCKER_USERNAME>/pluginregistrationapp:<tag>` in `.env`. Main publishes multi-architecture tags for each commit SHA and `latest`. Run `docker compose pull app` followed by `docker compose up -d --no-build`.

Open http://localhost:5173. New logins take 2–8 characters. Settings and bookings accept any nonblank name to preserve names saved by older browsers. Restart the app after editing the event retention policy.

The dark queue view shows the seat holder, local finish time, time remaining and waiting list. Open the disclosure below the booking controls for history and optional uptime. Open settings from your name to change visibility, language or sound mode.

Tobias mode is on by default. Browser notifications are optional. Enable them in settings, allow the browser prompt and save. Keep the selected queue open over HTTPS or localhost, including in a background tab. Alerts follow the queue sounds when you move into the seat or lose it. Leaving voluntarily is silent. The app does not send push alerts after the page closes.

Use Bun 1.3.14 for local development.

```sh
bun install --frozen-lockfile
bun run dev
```

Open http://localhost:3101. Run `bun run fix`, `bun run check`, `bun run test` and `bun run build` before committing. Use `bun run start` for the production bundle. For Docker development, run `bun run docker:dev`.

| Setting         | Default with Bun                         |
| --------------- | ---------------------------------------- |
| APP_HOST        | 127.0.0.1 (0.0.0.0 inside Docker)        |
| APP_PORT        | 3101                                     |
| APP_CONFIG_PATH | ./data                                   |
| APP_DB_URL      | database/sqlite.db under APP_CONFIG_PATH |

Keep the data directory outside the build output. Startup runs Drizzle migrations and loads event retention from `config.yaml`. Generate changes with `bun run db:gen`.

## Upgrade the JSON installation

**The offline migration deletes the imported JSON files.** Stop both legacy containers and prevent automatic restarts. Take a restorable, private backup of the entire directory outside the bind mount. Never run the two applications on the same directory concurrently.

1. Set `DATA_DIR` to the existing application data directory on the deployment host. Ensure UID 1000 can read the files and write the directory. Keep SQLite on local storage. Do not run the importer on a live network share.
2. Carry over `GODMODE`. For migration, set `TABS` to cover **every** queue file, including archived queues. A label maps to its trimmed, lowercased filename plus `.json`. The directory must contain exactly those JSON files, `auth.json` and `uptime.json`. Keep unrelated JSON outside this directory. Use an empty target database. Once the environment is configured, run `docker compose build` for a local image or set `APP_IMAGE` and run `docker compose pull app` for a published image.
3. Run the command below with the old app stopped. Confirm its per-file counts against the backup **before starting the new app**. On first start, the app records a heartbeat, prunes samples older than 30 days and expires overdue bookings.

```sh
docker compose run --rm app bun index.js --migrate-legacy
```

For a source checkout, set `APP_CONFIG_PATH` to that directory and run `bun run migrate:legacy` instead. Use the same database path when serving the app.

4. Set `TABS` to the queues to display. Start with `docker compose up -d --no-build`. Keep the old public origin, including scheme and port, to retain browser identities, settings and the last queue. Proxy the entire site to the new container, including `/api/*`, with response buffering disabled for server-sent events. Retire the old backend route. Reload existing clients.
5. Check history, identity ownership, two-browser handoff and the uptime timeline. To roll back, stop the new app and set aside its entire data directory, including any SQLite WAL files. Restore the backup with the old images. Reconcile any bookings made after cutover before resuming writes.

The importer checks the entire file set, rejects links and invalid records, writes all rows and file digests in one transaction, reads back the data and checks each file again before unlinking it. A retry after interrupted cleanup verifies remaining files against the committed receipts and rows. It reports only those files, or `[]` when cleanup has already finished. A mismatch stops cleanup. Investigate against the backup before retrying. Serving refuses to start while JSON files remain. The importer preserves ordering, missing start times, old estimates and duplicate uptime samples. It stores a digest of each random identity key so existing credentials still authenticate.

## Feature inventory

The baseline is the merged application through PR #64. Earlier hotfixes and reverts are reflected in that behavior.

| Merged work                                | Behavior in this build                                                                                                                                                                                               |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #2, #13, #16, #17, #28, #32, #46, #53, #58 | Register a named browser, take over or wait for 1–8 hours, enforce one booking per identity per queue and five places, confirm removal by ticket, start the next timer on promotion and expire holders every minute. |
| #9, #25, #26, #47, #54                     | Localized finish times, five most recent departures, owner and administrator removal, independent live queues, URL selection with remembered fallback.                                                               |
| #34, #39, #44, #48, #57, #59, #63          | Editable name, normal and Tobias notifications on promotion or loss of the holder role, history and uptime visibility, responsive settings, English, Norwegian Bokmål and Dutch, issue reporting.                    |
| #61, #64                                   | Hourly heartbeats, 30 UTC days of status, one count per hour, today starting at the first recorded slot, daily percentages and a five-minute refresh.                                                                |
| #1, #3, #30, #36, #52, #56                 | Container builds, persistent data, activity logging, typed client and server, environment configuration and CI.                                                                                                      |
