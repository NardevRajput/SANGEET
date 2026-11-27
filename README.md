# SANGEET

SANGEET is a React + Vite music application with a Spring Boot 3 / Java 21 API, MySQL 8 database and Capacitor Android wrapper. The existing UI, player queue, shuffle/repeat, search, library, profile and music provider integrations are retained. Music discovery and album artwork are served through the configured SANGEET music providers; the frontend no longer calls the iTunes Search API.

## Project layout

- `src/` — React application and audio player
- `backend/` — Spring Boot API, JWT cookie authentication, Flyway migrations, Audius and JioSaavn providers
- `android/` — Capacitor Android project
- `electron/` — Windows desktop shell
- `server/` — home-server Docker/Caddy/Cloudflare Tunnel deployment

## Local development

1. Install Node.js 22 LTS, Java 21, Maven 3.9+, and MySQL 8 (or Docker).
2. Copy `.env.example` to `.env`; configure the database values and a random `JWT_SECRET` of at least 32 characters.
3. Configure SMTP (`MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM`) to enable registration verification and password-reset OTP emails.
4. Start database and backend: `docker compose up --build`.
5. In the project root run `npm install`, then `npm run dev`.

The frontend is served at `http://localhost:5173`; the backend listens on port 8080. The Vite development server proxies `/api` to the local backend.

## Email OTP flows

- Signup: `/api/auth/register/request-otp` then `/api/auth/register/verify-otp`. A new account is created only after the six-digit email code is validated.
- Password recovery: `/api/auth/password/forgot` then `/api/auth/password/reset`.
- Codes expire after 10 minutes, are stored as BCrypt hashes, allow at most five attempts and have a 60-second resend cooldown. Password resets invalidate all previously issued sessions.
- Existing accounts remain usable; new signup must pass email verification.
- Configure a real SMTP provider before production. Gmail requires an App Password.

## Android build

1. Set `.env.production` to `VITE_API_URL=https://YOUR-PUBLIC-HOST`.
2. Run `npm install`.
3. Run `npm run build:android`.
4. Generate a release keystore once with `keytool -genkeypair -v -keystore sangeet-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias sangeet`. Keep it outside Git. Set `SANGEET_KEYSTORE_FILE`, `SANGEET_KEYSTORE_PASSWORD`, `SANGEET_KEY_ALIAS` and `SANGEET_KEY_PASSWORD`, then run `cd android; .\\gradlew.bat assembleRelease`. The signed APK is at `android/app/build/outputs/apk/release/app-release.apk`. For Play Store, use Android Studio > Build > Generate Signed Bundle / APK and choose AAB.
5. The Android app uses HTTPS for its local WebView origin and requires a public HTTPS backend URL.

`MainActivity` handles the Android hardware Back action using WebView navigation history. The player publishes Media Session metadata and play/pause/previous/next actions when supported by the Android System WebView.

## Windows desktop installer

1. Set `.env.production` to the same public HTTPS API origin.
2. Run `npm install`.
3. Run `npm run build:desktop`.
4. Find the NSIS installer in `release/`.

The installer has a license-acceptance page, allows the user to choose the installation directory, and creates Start Menu/Desktop shortcuts. A code-signing certificate is not included; Windows may show an unknown-publisher SmartScreen warning until the installer is signed.

## Home server

See [`server/README.md`](server/README.md). It deploys the web app, API and database behind Caddy and a Cloudflare Tunnel. The web frontend and API share one HTTPS origin. The same PC can host additional project stacks by adding reverse-proxy routes and separate Docker Compose services.

## Security reminders

- Never commit `.env`, `.env.server`, SMTP credentials, JWT secrets, Android signing keys or `local.properties`.
- Use HTTPS for production, unique long random secrets, database backups and a UPS.
- Keep MySQL private; only expose the public web endpoint through the reverse proxy/tunnel.
- Do not assume third-party music streams are permanent or licensed for redistribution. Follow the music provider and rights-holder terms.
