# Person 1 implementation status

This status covers the local checkout at work/bijli-gas-pani-tracker on branch integration/person-1-core. The branch is connected to the GitHub repository and the app changes have been pushed.

## Done and verified

- The Expo SDK 58 app uses JavaScript ES modules, React Navigation, Firebase JS SDK, AsyncStorage, local notifications, and the shared utility mascots.
- Core Person 1 flows include sign-in, onboarding, schedule entry, dashboard, routine entry, planner, settings, and provider access. Browser feedback and confirmation now work in the Person 1 screens rather than relying on native-only alerts.
- Onboarding offers a one-time GPS lookup and a manual-area choice. GPS coordinates, accuracy, and the editable area label are included in the signed-in user's profile. GPS is requested only after tapping the location button; this is not background tracking.
- Firestore rules in firestore.rules now allow an optional validated location object while keeping profile reads and writes owner-only. firebase.json points Firebase CLI at that rules file.
- The complete 200-line Firestore rules file was published in the Firebase Console for project `bijli-gas-paani-tracker`; Firebase showed a new published version and cleared the unpublished-changes banner.
- The website now sends Gemini requests through `api/gemini.js`, which checks Firebase ID-token signatures and reads the Gemini key only from a server environment variable. The Expo app can continue using its ignored local `.env` key.
- The app theme now uses a warm background, soft yellow electricity, coral gas, clear blue water, pink accents, and more space between headings, descriptions, cards, and fields.
- Expo web export completed successfully after the changes:

  EXPO_PUBLIC_GEMINI_API_KEY='' npx expo export --platform web
  Web Bundled 1116ms node_modules/expo/AppEntry.js (1176 modules)
  Exported: dist

- Expo iOS JavaScript export completed successfully:

  EXPO_PUBLIC_GEMINI_API_KEY='' npx expo export --platform ios --output-dir /private/tmp/bijli-gas-pani-ios-export
  iOS Bundled 10155ms node_modules/expo/AppEntry.js (1494 modules)
  Exported: /private/tmp/bijli-gas-pani-ios-export

- A private check confirmed the local Gemini API key value is not embedded in that web export.
- npm run lint completes with 0 errors and 4 warnings. Warnings are in the existing Insights, Provider, Settings, and Tasks screens.
- Previous local checks recorded in this status include an Android export, Expo server startup, and 11 passing Jest unit tests. No tests were added or run during the latest UI/location changes.
- .env is ignored by Git. Firebase config and Gemini secrets must not be committed.

## Done but not verified

- The GPS permission prompt, location accuracy, reverse geocoding, and coordinate save have not been tried on a real iPhone, Expo Go, or a browser with location access enabled.
- Firebase Authentication, profile writes, schedule/task writes, provider updates, and the new location profile field have not been verified against the live Firebase project after rules publication.
- The production website was deployed to https://bijli-gas-pani-tracker.vercel.app. The deployment reached READY and the public URL returned HTTP 200. Website buttons have not been clicked through in the browser during this update.
- The new Vercel Gemini endpoint has not been deployed or tested with an authenticated user. Vercel project settings showed no environment variables, so Firebase login and the AI proxy need production configuration before they will work.
- Company onboarding and area matching need a real authorized company account and a reviewed provider application.
- Gemini was not tested with a real API key. The public website build deliberately omits the Gemini key; the chat needs a protected server endpoint before a real key is used in production.
- Notifications, including closed-app delivery, have not been verified on a physical phone. Expo Go behavior can differ by iOS version and permissions.

## Not done

- Live Firebase integration checks and GPS capture on a real phone remain outstanding.
- No continuous or background location tracking is implemented.
- GPS can fill the area's display name on iOS and Android. On web, the user may need to type or correct the area label because Expo's reverse-geocoding API is not supported in web browsers.
- Provider updates still match the saved area name exactly. GPS does not automatically map a point to a utility-company territory.
- Automatic utility-company identity or phone verification is not implemented. Provider approval remains a project-owner review step.
- Person 2/3-owned files were not changed as part of this update, and no Person 4 files were created.

## Needs human action

1. **Confirm Firebase setup:** verify Email/Password is enabled under Authentication → Sign-in method and the app's Web configuration values are present in the ignored .env file. Do not share or commit API keys.
2. **Try location on iPhone:** start Expo from the project folder, scan its QR code in Expo Go, sign in, tap Use my current location, and allow location while using the app. Review the area label before continuing; utility updates match the text label. The app does not need Always/background location access.
3. **Configure the website in Vercel:** add the six `EXPO_PUBLIC_FIREBASE_*` values from `.env` to the Production environment. Add `GEMINI_API_KEY` as a **Secret** using the existing Gemini key, and add `GEMINI_MODEL` with the existing model name. Do not add `EXPO_PUBLIC_GEMINI_API_KEY` to Vercel. Redeploy after saving the variables. The Vercel project currently has no environment variables configured.
4. **Set up Gemini locally for Expo:** keep `EXPO_PUBLIC_GEMINI_API_KEY` and `EXPO_PUBLIC_GEMINI_MODEL` in the ignored local `.env` file. Avoid sharing or committing the file.
5. **Check closed-app notifications on a real iPhone:** allow notifications, schedule the test reminder from Settings, close Expo Go, and wait 10 seconds. Record the iPhone/iOS version and result.
6. **Check battery settings if testing Android:** open Settings → Apps → Bijli Gas Pani Tracker → Battery, allow unrestricted/background activity if available, and repeat the closed-app reminder check. iPhone has no equivalent per-app unrestricted battery setting.

## Known risks

- Exact GPS coordinates are sensitive personal data. They are saved to the user's Firebase profile only after the user chooses GPS and grants permission. Manual entry stores no coordinates.
- Expo public environment variables are visible in the app bundle. Never include the Gemini secret in a public build; rotate a key that has already been exposed.
- The Vercel site is public. Firebase Authentication and owner-only rules must remain enabled before real user data is entered.
- AsyncStorage supports offline use. Network failures can be queued, but permission or authentication failures now show an error instead of being silently treated as offline saves.
- OS permission settings, device accuracy, battery management, and manufacturer behavior can affect location and notification delivery. Only a real-device check can confirm them.
- The dependency install reported 15 audit findings (11 moderate and 4 high). No automatic audit fixes were applied.
