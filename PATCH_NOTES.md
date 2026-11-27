SANGEET source patch — 20 November 2026

Changes included:
- Updated integration tests to exercise email OTP registration instead of the intentionally retired direct-registration endpoint.
- Added a password-reset integration test that verifies old JWT sessions are invalidated.
- Added JWT token-version support and Flyway V6 migration; password reset increments the user's token version.
- Removed Spring Boot's generated in-memory user auto-configuration because this application uses its own stateless JWT-cookie authentication.
- Hardened the request authentication filter by clearing request security context and validating token version against the current user record.
- Improved OTP verification concurrency by locking the token row during verification; narrowed missing-token exception handling.
- Implemented JioSaavn album-detail retrieval through the configured JioSaavn API.
- Removed frontend iTunes API requests from Home, Search, Library, Collection and Detail. Album discovery now uses SANGEET's JioSaavn search results and JioSaavn album-detail endpoint.
- Corrected the home-server environment example so PUBLIC_ORIGIN and DOMAIN are separate lines.

Important:
- Apply these files over the existing project; do not replace the entire project.
- Run `npm install` and `npm run build` from the SANGEET root.
- Run `mvn test` from `backend`.
- For Android, run `npm run build:android`, then build from Android Studio or `android/gradlew.bat assembleDebug`.
- Flyway V6 is applied automatically when the backend starts against the existing MySQL database.
- The frontend JS/JSX syntax was parsed successfully in this review. Full Vite, Maven and Android builds could not be executed in this environment (the uploaded Windows node_modules does not contain Linux Rollup binaries; Maven/Android SDK are unavailable here).
- Music-provider APIs are third-party services and can change or rate-limit requests. No code change can guarantee their future uptime or licensing.
- Android WebView Media Session metadata/actions are present in the player, but a dedicated native foreground media playback service is not part of this patch; OS-level background playback cannot be guaranteed if Android suspends or kills the WebView process.
