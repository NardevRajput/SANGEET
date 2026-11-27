SANGEET Android replacement files

Copy the contents of this folder into the ROOT of your existing SANGEET project,
keeping the same directory structure, and choose Replace when Windows asks.

Files changed:
- src/main.jsx
- src/components/BrandLoader.jsx
- src/components/BrandLoader.css (new)
- src/components/StartupGate.jsx (new)
- android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml
- android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml
- android/app/src/main/res/drawable/ic_launcher_background.xml
- android/app/src/main/res/values/ic_launcher_background.xml
- android/app/src/main/res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher*.png

Startup behaviour:
- Shows the animated SANGEET loader for at least 2 seconds after React starts.
- Keeps it visible longer if the initial /api/auth/me session check is still pending.
- Existing auth, library, player providers and app routes remain in place.

Icon:
- Dark full-bleed background with a glossy orange 3D equalizer.
- Android applies its own adaptive icon shape mask; no white border is included.

Backend requirement:
The frontend API URL comes from VITE_API_URL. Set it to the reachable backend HTTPS
address before creating a distributable native APK. Review secure cross-origin cookies
and CORS on the backend. Never put database, JWT, SMTP or provider secrets in Vite
variables or in the APK.
