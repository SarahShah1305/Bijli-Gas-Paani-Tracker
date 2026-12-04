# Person 1 implementation status

AI tools were used to scaffold and implement Person 1’s code, review the contracts, and run the checks listed below.

The supplied workspace did not contain a Git checkout or Git remote for `bijli-gas-pani-tracker`. I created a local repository at `work/bijli-gas-pani-tracker` on `feature/person-1-core`. Its commits are reviewable locally, but no GitHub push or teammate merge has happened.

## Done and verified

- Expo SDK 58 app scaffold, JavaScript ES modules, React Navigation, Firebase JS SDK, AsyncStorage, `expo-notifications`, Jest, ESLint, `.gitignore`, `.env.example`, theme colors, app icon, and the shared contract document are present.
- `getNextOutages`, the pure weekly reminder plan, conflict detection, free-slot search, parser validation, planner context, Gemini HTTP errors, and rate-limit messages have unit coverage.
- The Android bundle and Expo development server both start from this checkout. The Person 2 and Person 3 placeholders are included in the successful Android export.
- Person 2 and Person 3 files are only the requested placeholders: `firestore.rules`, Tasks/Insights screens, demo schedules, and the small strings table. No Person 4 files were created.
- Local checks completed:

```text
$ npm test
PASS __tests__/reminders.test.js
PASS __tests__/parser.test.js
Test Suites: 2 passed, 2 total
Tests:       11 passed, 11 total
```

```text
$ npm run lint
(exit 0; no warnings or errors)
```

```text
$ npx expo install --check
Networking has been disabled
Unable to reach well-known versions endpoint. Using local dependency map expo/bundledNativeModules.json for version validation
Dependency validation is unreliable in offline-mode
Dependencies are up to date
```

```text
$ npx expo export --platform android --output-dir dist
Android Bundled 6865ms node_modules/expo/AppEntry.js (1122 modules)
› android bundles (1):
_expo/static/js/android/AppEntry-a6fbd66ab2a4f77a31447f07db822e25.hbc (4MB)
Exported: dist
```

```text
$ CI=1 npx expo start --offline --port 19000
Networking has been disabled
Starting project at .../work/bijli-gas-pani-tracker
Metro is running in CI mode, reloads are disabled. Remove CI=true to enable watch mode.
Starting Metro Bundler
Waiting on http://localhost:19000
```

The Expo dependency check used its bundled local version map because the network endpoint was unavailable. The Android export and Metro startup were local checks, not device checks.

- The Firebase project is on the Spark plan. A Web app named `Bijli Gas Pani Tracker Expo` is registered. Its Web SDK config is stored in the ignored local `.env`; it is not tracked or committed.
- The default Cloud Firestore database was created in `asia-south1` (Mumbai), Standard edition, with production rules. It currently denies client reads and writes until the locally authored UID-scoped rules are published.
- Authenticated, owner-only Firestore rules are now authored in `firestore.rules` for profiles, schedules, tasks, and corrections. They validate each document shape and deny access to unauthenticated users and other users' paths. The rules have not been deployed or emulator-tested.

## Done but not verified

- Permission requests, the Android notification channel, weekly local scheduling, bilingual pre-outage tips, task reminders, and preservation of task reminders during schedule rebuilds are implemented but have not been exercised on native devices.
- Firebase initialization uses the registered project config. Email/Password sign-in is enabled in Firebase Console, but account creation and sign-in from the app have not been tested. Firestore client access remains denied until the secure rules are published.
- Firestore repositories, AsyncStorage fallback, and offline write replay are implemented but have not been integration-tested against this Firebase project. The authored rules are not yet deployed, so remote writes remain denied in the live project.
- Company request submission, owner-provisioned provider approval, provider update publishing, and resident area matching are implemented but have not been checked against the live Firebase project. No company identity or phone was actually verified, no provider account was approved, and no company update was published.
- Core screen flows, navigation, cached reminders on startup, and UI confirmation actions compile in the Android bundle but have not been manually exercised in Expo Go or on a phone.
- Gemini REST requests use the configured model and include current app state, time, planner instructions, and function declarations. Real requests, free-tier limits, model availability, and schedule extraction in English, Urdu, and Roman Urdu were not tested with a real key.
- Expo notification scheduling, permission prompts, Android channel behavior, task reminders, and closed-app delivery were not verified on a phone. Jest checks the scheduling plan, not native delivery.
- Urdu UI coverage is intentionally partial because the translation file is Person 3’s stub. RTL has not been polished.
- The visual refresh, custom illustrated utility mascots (no emoji glyphs), 4-item Home/Routine/Planner/Settings navigation, swipe gestures, chat keyboard dismissal, outage-time entry, and a manual daily-activity form are implemented locally but have not been exercised in Expo Go. Daily activities use the existing task contract and are not recurring weekday schedules.
- Outage countdowns now use familiar hours and minutes (705 minutes is 11 hours 45 minutes). A company request form, company publishing screen, and resident-facing official updates matched to the resident's saved area are implemented. Company approval is a trusted, manual owner action; the app does not claim to verify a company or phone automatically.
- The Person 3 Tasks and Insights placeholder files remain untouched. The new Person 1 `RoutineScreen` provides the manual activity entry needed for the planner.
- Utility company identity checks, SMS/phone OTP, automatic area mapping, and automated company approval are not implemented. Updates match the exact saved area name.

## Not done

- The GitHub repository URL/owner was not available in the workspace, so no remote was configured, no branch was pushed, and no collaborators were invited.
- Firebase setup is partial: the project, Web app registration, local Firebase config, Email/Password sign-in provider, and private production-mode Firestore database are done. Owner-scoped rules are authored locally but still need review and deployment in Firebase Console before the app can sync remote data.
- Person 3’s Tasks and Insights experiences, full reviewed translations, and verified demo data remain TODO stubs.
- The company request and publishing flow is implemented locally but is not usable against the live Firebase project until the updated rules below are published and at least one provider account is manually reviewed and approved.
- No Person 4 pitch deck, video, or submission files were created.
- Gemini image input for schedule slips is not implemented.

## Needs human action

1. **Connect the GitHub repository:** create or locate `bijli-gas-pani-tracker`, then from this local repository add its actual URL and push the branch: `git remote add origin <repository-url>` followed by `git push -u origin feature/person-1-core`. Replace the placeholder with the real URL. Invite the rest of the team through GitHub.
2. **Deploy Firestore data access rules:** review `firestore.rules`, paste the full file into Firebase Console → Build → Firestore Database → Rules, and click Publish. The rules keep user data owner-only, let residents read official updates only for their saved area, and let only approved provider accounts publish for their assigned utility and area. Do not switch Firestore to test mode.
3. **Review a utility company request:** have a company representative create/sign in to an app account, open Home → “For utility companies”, and submit the legal company name, registration/licence number, official phone number, utility, and exact service-area label. In Firebase Console → Firestore Database → Data, inspect `providerApplications/{the account UID}` and independently check the registration and official contact. A phone number entered in the form is not phone verification. After review, create `providerAccess/{the account UID}` yourself with these fields: `approved: true`, `companyName: <verified company name>`, `registrationNumber: <verified number>`, `contactPhone: <verified contact>`, `utility: electricity|gas|water`, and `area: <exact area label>`. Do not let applicants write this collection. This manual step is the approval gate; disable access by deleting the providerAccess document.
4. **Match the area:** the provider's approved `area` must exactly match the resident's saved area, including spelling and spacing. The current version uses this simple exact-name match; it does not determine location from GPS or map company territories.
5. **Finish `.env` and Gemini:** Firebase Web config values are already in the ignored `.env` file. In Google AI Studio, create an API key, add it as `EXPO_PUBLIC_GEMINI_API_KEY`, and set `EXPO_PUBLIC_GEMINI_MODEL` to a model available to that key. Keep `.env` uncommitted. Expo public variables are bundled into the app; use the Gemini key only for the demo and rotate it afterward. Restart Expo after editing `.env`.
6. **Verify a closed-app notification on a real iPhone:** install/open the app with Expo Go, allow notification permissions, complete app setup, then open Settings. Long-press “About this demo” to reveal “Send test reminder in 10 seconds”, tap it, force-close Expo Go, and wait at least 10 seconds. Record the iPhone model, iOS version, permission state, and whether the alert appeared.
7. **Check battery/background settings:** on iPhone, check Settings → Notifications → Expo Go and confirm notifications are allowed; iOS has no Android-style per-app unrestricted battery control. If also testing Android, open Settings → Apps → Bijli Gas Pani Tracker → Battery, choose Unrestricted/Allow background activity (wording varies by manufacturer), and repeat the closed-app check.

## Known risks

- Expo public environment variables are visible in the app bundle. The Gemini key is not a server-side secret and must be limited to demo use and rotated afterward.
- Firestore is in production mode and currently denies all client reads and writes until the authored rules are published. The app will not sync until then; do not replace these with public test-mode rules.
- The repository setup reported 15 dependency audit findings (11 moderate, 4 high). No automatic audit fix was run; review and update dependencies with the team.
- AsyncStorage data is device-local. Queued changes retry on foreground/repository reads, but cross-device behavior and long offline sessions have not been integration-tested.
- OS permissions, battery management, and manufacturer policies can delay or suppress local notifications. Only a real-phone closed-app check can establish demo-device delivery.
- Model outputs can be wrong or rate-limited. Schedule parsing requires human review and confirmation; the Gemini key/model and live function-calling behavior remain unverified.
