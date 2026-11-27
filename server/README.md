# SANGEET home-server deployment

This profile runs the React site, Spring Boot API, MySQL database, Caddy reverse proxy and Cloudflare Tunnel on the shared `home-proxy` Docker network. The web client and API share one public origin, so the browser uses same-origin `/api` requests and HttpOnly cookies. CORS also permits the secure Capacitor origin (`https://localhost`) and desktop shell origin (`app://sangeet`) for native clients.

## First-time setup on the old PC

1. Install Ubuntu Server 24.04 LTS (recommended for this 8 GB machine) or supported 64-bit Windows 11. On Ubuntu install Docker Engine + the Compose plugin; on Windows install Docker Desktop and enable WSL2. Keep the PC wired to the router if possible.
2. In Cloudflare, add your domain, create a Tunnel, and create a Public Hostname for the same hostname in `DOMAIN` (sample: `sangeet.com`) pointing to `http://caddy:80`. Copy the tunnel token. Create a DNS route for each additional subdomain you later add.
3. Copy `.env.server.example` to `.env.server`, fill every value, and use unique long random database passwords plus a JWT secret of at least 64 random characters.
4. For Gmail SMTP, enable 2-step verification and create an App Password. Put that app password in `MAIL_PASSWORD`; never use your normal Gmail password.
5. From this directory run:
   `docker compose --env-file .env.server up -d --build`
6. Check:
   `docker compose --env-file .env.server ps`
   `docker compose --env-file .env.server logs -f backend`
7. Open `https://sangeet.com`. Flyway applies database migrations automatically, including the OTP tables.

## Android and Windows builds

The Android and Windows clients are separate builds and need the public HTTPS server URL embedded at build time.

1. In the project root create `.env.production` with:
   `VITE_API_URL=https://sangeet.com`
2. Install Node.js 22 LTS and run `npm install`.
3. Android: run `npm run build:android`. Create a private release key once with `keytool -genkeypair -v -keystore sangeet-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias sangeet`. Keep this file outside Git. In PowerShell set `SANGEET_KEYSTORE_FILE`, `SANGEET_KEYSTORE_PASSWORD`, `SANGEET_KEY_ALIAS` and `SANGEET_KEY_PASSWORD`, then run `cd android; .\\gradlew.bat assembleRelease`. The signed APK is at `android/app/build/outputs/apk/release/app-release.apk`. For Play Store use Android Studio > Build > Generate Signed Bundle / APK and choose AAB. Never lose the keystore; updates must be signed with the same key.
4. Windows: run `npm run build:desktop`. The NSIS installer is written to `release/`. It includes a license acceptance page, install-directory selection, Start Menu shortcut and Desktop shortcut.

The Windows installer is not code-signed in this project. Windows SmartScreen may show an unknown-publisher warning until you obtain and use a code-signing certificate. Do not instruct users to disable Windows security.

## Hosting more projects on this PC

Keep each project in its own Git repository and Docker Compose stack, with persistent volumes for its databases. This stack creates a shared Docker network named `home-proxy`. In another project's compose file, join that network:

```yaml
networks:
  home-proxy:
    external: true
    name: home-proxy
```

Attach that project's web container to `home-proxy`, then add a host block to `Caddyfile`, for example:

```caddyfile
portfolio.sangeet.com {
    reverse_proxy portfolio-web:80
}
```

Add `portfolio.sangeet.com` as another Cloudflare Tunnel Public Hostname pointing to `http://caddy:80`, then reload Caddy. Use unique service names for every project. Do not expose MySQL or application admin ports publicly. Back up Docker volumes and Git repositories to a separate drive.

## Important operating notes

- This PC must remain powered on and connected to the internet. Sleep/hibernate must be disabled; configure BIOS power recovery after power loss.
- Cloudflare Tunnel avoids router port-forwarding and does not expose the home PC's public IP directly. Domain DNS and tunnel hostname routing are configured in Cloudflare.
- The current home server is a single point of failure; use a UPS and external backups for reliable availability.
- Do not upload `.env`, `.env.server`, Android `local.properties`, signing keys, keystores, or SMTP credentials to GitHub.
