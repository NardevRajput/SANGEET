# SANGEET

SANGEET is a modern music streaming application built with React, Vite, Spring Boot 3, Java 21 and MySQL 8. It supports Android and Windows, with music discovery, search, albums, playlists, library, profiles and a global audio player.

[![GitHub Release](https://img.shields.io/github/v/release/NardevRajput/SANGEET)](https://github.com/NardevRajput/SANGEET/releases)

## Download

| Platform | Download |
|---|---|
| Android | [Download APK](https://github.com/NardevRajput/SANGEET/releases/latest/download/SANGEET-release.apk) |
| Windows | [Download Installer](https://github.com/NardevRajput/SANGEET/releases/latest/download/SANGEET.Setup.1.0.0.exe) |

[View All Releases](https://github.com/NardevRajput/SANGEET/releases)

## Features

- Music discovery and streaming
- Search, albums and playlists
- Global audio player with queue
- Shuffle and repeat playback
- Personal library and favorites
- User profiles and authentication
- Email OTP registration and password recovery
- Android and Windows applications

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Java 21, Spring Boot 3, Spring Security
- **Database:** MySQL 8, Spring Data JPA, Flyway
- **Authentication:** JWT, BCrypt
- **Music Providers:** Audius, JioSaavn
- **Mobile:** Capacitor
- **Desktop:** Electron
- **Deployment:** Docker, Caddy, Cloudflare Tunnel

## Project Structure

```text
SANGEET/
├── src/          # React frontend
├── backend/      # Spring Boot API
├── android/      # Capacitor Android project
├── electron/     # Windows desktop application
├── server/       # Home server deployment
└── README.md
```

## Local Development

### Requirements

- Node.js 22 LTS
- Java 21
- Maven 3.9+
- MySQL 8 or Docker

### Setup

1. Copy `.env.example` to `.env`.
2. Configure database credentials and a random `JWT_SECRET` of at least 32 characters.
3. Configure SMTP variables to enable email OTP:
   `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM`.
4. Start the database and backend:

```bash
docker compose up --build
```

5. Install frontend dependencies and start Vite:

```bash
npm install
npm run dev
```

Frontend: `http://localhost:5173`  
Backend: `http://localhost:8080`

The Vite development server proxies `/api` requests to the local backend.

## Email OTP Authentication

- Registration: `/api/auth/register/request-otp` and `/api/auth/register/verify-otp`
- Password recovery: `/api/auth/password/forgot` and `/api/auth/password/reset`
- OTP codes expire after 10 minutes.
- Codes are stored as BCrypt hashes.
- Maximum five verification attempts and a 60-second resend cooldown.
- Password resets invalidate previously issued sessions.

Configure a real SMTP provider before production deployment.

## Android Build

1. Configure `.env.production` with your public HTTPS API URL:

```env
VITE_API_URL=https://YOUR-PUBLIC-HOST
```

2. Install dependencies:

```bash
npm install
```

3. Build the Android application:

```bash
npm run build:android
```

4. Configure your Android release keystore using the required environment variables:
   `SANGEET_KEYSTORE_FILE`, `SANGEET_KEYSTORE_PASSWORD`, `SANGEET_KEY_ALIAS` and `SANGEET_KEY_PASSWORD`.

Keep your keystore and passwords outside Git.

The signed APK is generated under:

`android/app/build/outputs/apk/release/`

## Windows Build

1. Configure `.env.production` with your public HTTPS API URL.
2. Install dependencies:

```bash
npm install
```

3. Build the desktop application:

```bash
npm run build:desktop
```

The Windows NSIS installer is generated in `release/`.

The installer is not code-signed, so Windows SmartScreen may display an unknown-publisher warning.

## Home Server Deployment

See [server/README.md](server/README.md) for Docker, Caddy and Cloudflare Tunnel deployment instructions.

## Security

- Never commit `.env`, `.env.server`, SMTP credentials or JWT secrets.
- Never upload Android signing keys or `local.properties`.
- Use HTTPS and strong secrets in production.
- Keep MySQL private and configure regular database backups.
- Follow music provider and rights-holder terms when using third-party music streams.

## Releases

Official Android and Windows builds are available on the [GitHub Releases](https://github.com/NardevRajput/SANGEET/releases) page.

## Author

__Nardev Rajput__ 
[GitHub](https://github.com/NardevRajput)